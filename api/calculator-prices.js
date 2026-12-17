'use strict';
const {readFileSync}=require('node:fs'),{join}=require('node:path'),{createHash}=require('node:crypto');
function headers(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Cache-Control','no-store');res.setHeader('CDN-Cache-Control','no-store');res.setHeader('Vercel-CDN-Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');}
function send(res,status,data){res.statusCode=status;res.end(JSON.stringify(data));}
function literal(text,name){const m=new RegExp('^\\s*(?:/\\*[\\s\\S]*?\\*/\\s*)*window\\.'+name+'\\s*=\\s*(\\{[\\s\\S]*\\})\\s*;?\\s*$').exec(text);if(!m)throw Error('Формат каталога сайта изменился.');return JSON.parse(m[1]);}
async function download(url,init={}){const r=await fetch(url,{...init,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok && r.status!==422){const e=Error(r.status===429?'Слишком много запросов. Повторите через минуту.':'Сервер расчёта недоступен.');e.status=r.status===429?429:502;throw e;}const text=await r.text();if(Buffer.byteLength(text)>512000)throw Error('Ответ сайта превышает допустимый размер.');return text;}
const keys=['type','material','width','height','sashes','fan','colorIn','colorOut','glass','glassOut','glassIn','handleColor','handleType','hingeType','hingeColor','quant','profileColor','profileFP','fanNet','netColor','doorUp','doorDown','bead','sillGroove','dripGroove','noDrip','lowSill','brassSill','aluSill','reverseBead','sealColor','sashWidths','falseHor','falseVert','falseFanHor','falseFanVert','falseType','alum','slopeGroove','mnt','dem'];
module.exports=async(req,res)=>{headers(res);if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}try{
 if(req.method==='GET'){
  const options=literal(await download('https://svokna.com/calc/options.js?_check='+Date.now()),'SV_OPTIONS');
  const baseline=literal(readFileSync(join(__dirname,'../js/calculator/prices.js'),'utf8'),'SV_PRICES');
  for(const[name,width]of Object.entries({colors:4,glassOut:4,glassIn:4,profile:6,grilling:6})){
   const rows=options[name];if(!Array.isArray(rows)||!rows.length||rows.length>2000||rows.some(row=>!Array.isArray(row)||row.length!==width||typeof row[0]!=='string')||new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Структура вариантов сайта изменилась: '+name);
  }
  // These legacy shape fields support our local drawing only, never the final price.
  const prices={...options,coeff:1,handles:baseline.handles.map(r=>[r[0],r[1],0]),hinges:baseline.hinges.map(r=>[r[0],0])};
  const version=createHash('sha256').update(JSON.stringify(prices)).digest('hex');
  return send(res,200,{kind:'prices',prices,version,formulas:{mode:'server-v1'},checkedAt:new Date().toISOString(),source:'https://svokna.com/calc/options.js',pricingMode:'server-v1'});
 }
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST, OPTIONS');return send(res,405,{kind:'priceError',text:'Метод не поддерживается.'});}
 let body=req.body;if(typeof body==='string'||Buffer.isBuffer(body)){if(Buffer.byteLength(body)>32768)return send(res,413,{text:'Слишком большой запрос.'});body=JSON.parse(body.toString());}
 if(!body||typeof body!=='object'||Array.isArray(body))return send(res,400,{text:'Некорректная конфигурация.'});
 const order=Object.fromEntries(keys.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));order.short=true; if(JSON.stringify(order).length>32768) return send(res,413,{text:'Слишком большой запрос.'});
 if(!Number.isInteger(order.quant)||order.quant<1||order.quant>100||!Array.isArray(order.sashes)||order.sashes.length<1||order.sashes.length>4)return send(res,422,{text:'Некорректное количество изделий или створок.'});
 const text=await download('https://svokna.com/calc/api.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(order)}).catch(e=>{throw e;});
 const data=JSON.parse(text),p=data.price;
 if(data.ok!==true||!p){return send(res,422,{text:Array.isArray(data.errors)?String(data.errors[0]).slice(0,300):'Сайт отклонил конфигурацию.'});}
 if(!['one','quant','windows','montage','demontage','total'].every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1e10)||p.quant!==order.quant||p.windows!==p.one*p.quant||Math.abs(p.total-p.windows-p.montage-p.demontage)>1)throw Error('Формат стоимости сайта изменился.');
 return send(res,200,{ok:true,price:p,checkedAt:new Date().toISOString(),source:'https://svokna.com/calc/api.php',mode:'server-v1'});
 }catch(e){send(res,e.status||502,{kind:'priceError',reason:e.status?'server':['TimeoutError','AbortError'].includes(e.name)?'timeout':e.name==='TypeError'?'network':'schema',text:e.message&&/[А-Яа-я]/.test(e.message)?e.message:'Не удалось получить расчёт сайта. Проверьте соединение.'});}
};
