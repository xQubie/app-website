'use strict';
const {readFileSync}=require('node:fs'),{join}=require('node:path'),{createHash}=require('node:crypto');
function headers(res){res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Cache-Control','no-store');res.setHeader('CDN-Cache-Control','no-store');res.setHeader('Vercel-CDN-Cache-Control','no-store');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');}
function send(res,status,data){res.statusCode=status;res.end(JSON.stringify(data));}
function literal(text,name){const m=new RegExp('^\\s*(?:/\\*[\\s\\S]*?\\*/\\s*)*window\\.'+name+'\\s*=\\s*(\\{[\\s\\S]*\\})\\s*;?\\s*$').exec(text);if(!m)throw Error('Формат каталога сайта изменился.');return JSON.parse(m[1]);}
async function download(url,init={}){const r=await fetch(url,{...init,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok && r.status!==422){const e=Error(r.status===429?'Слишком много запросов. Повторите через минуту.':'Сервер расчёта недоступен.');e.status=r.status===429?429:502;throw e;}const text=await r.text();if(Buffer.byteLength(text)>512000)throw Error('Ответ сайта превышает допустимый размер.');return text;}
const keys=['type','material','width','height','sashes','fan','colorIn','colorOut','glass','glassOut','glassIn','handleColor','handleType','hingeType','hingeColor','quant','profileColor','profileFP','fanNet','netColor','doorUp','doorDown','bead','sillGroove','dripGroove','noDrip','lowSill','brassSill','aluSill','reverseBead','sealColor','sashWidths','falseHor','falseVert','falseFanHor','falseFanVert','falseType','alum','slopeGroove','mnt','dem'];
// Convert the developer's bottom selector to data. Never execute downloaded JS.
function bottomRules(source) {
 const invalid=()=>{throw Error('Изменились правила низа рамы на сайте. Требуется обновление калькулятора.');};
 const line=source.split('\n').find(l=>l.includes('function botOk('))||'';
 const code=line.replace(/\/\*.*?\*\//g,'').split('//')[0].replace(/\s/g,'');
 const prefix='functionbotOk(n){varopen=state.sashes.length&&state.sashes.every(function(s){returns.type>0&&!isFort(s)&&s.type!==6;});varS=state.sashes,pair=S.length===2&&((PAIR[S[0].type]&&S[0].left&&!S[1].left)||(PAIR[S[1].type]&&!S[1].left&&S[0].left));return';
 const compact=source.replace(/\s/g,'');
 if(!code.startsWith(prefix)||!code.endsWith(';}')||
    !compact.includes('functionisFort(s){returns.type===4||s.type===5;}')||
    !compact.includes('varPAIR={7:[1,2],9:[8],11:[10]};')||
    !compact.includes('functionbotOn(){returnbotOk(state.bot)?state.bot:0;}'))invalid();
 const expr=code.slice(prefix.length,-2).replaceAll('S.some(function(s){returns.type===3;})','tilt');
 const tokens=expr.match(/state\.type===\d+|S\.length===1|n===\d+|alOn\(\)|open|pair|tilt|n|true|false|&&|\|\||[()!?:]/g);
 if(!tokens||tokens.length>150||tokens.join('')!==expr)invalid();
 // Bits in the row index: EURO, opening, single, stulp pair, tilt, cladding.
 function allowed(row,n){
   const vars={'state.type===78':row&1,'state.type===70':!(row&1),open:row&2,'S.length===1':row&4,pair:row&8,tilt:row&16,'alOn()':row&32,n,true:true,false:false};
   let i=0;
   function atom(){
     const t=tokens[i++];
     if(t==='!')return !atom();
     if(t==='('){const v=choice();if(tokens[i++]!==')')invalid();return v;}
     if(/^n===\d+$/.test(t))return n===Number(t.slice(4));
     if(!Object.hasOwn(vars,t))invalid();
     return !!vars[t];
   }
   function and(){let v=atom();while(tokens[i]==='&&'){i++;v=atom()&&v;}return v;}
   function or(){let v=and();while(tokens[i]==='||'){i++;v=and()||v;}return v;}
   function choice(){const v=or();if(tokens[i]!=='?')return v;i++;const yes=choice();if(tokens[i++]!==':')invalid();const no=choice();return v?yes:no;}
   const result=choice();if(i!==tokens.length)invalid();return result;
 }
 return Array.from({length:64},(_,row)=>{
   if(!allowed(row,0))invalid();
   return [1,2,3,4].reduce((mask,n)=>allowed(row,n)?mask|(1<<n):mask,1);
 });
}
module.exports=async(req,res)=>{headers(res);if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}try{
 if(req.method==='GET'){
  const [catalog,ui]=await Promise.all(['options','ui'].map(name=>download('https://svokna.com/calc/'+name+'.js?_check='+Date.now())));
  const options=literal(catalog,'SV_OPTIONS');
  const baseline=literal(readFileSync(join(__dirname,'../js/calculator/prices.js'),'utf8'),'SV_PRICES');
  for(const[name,width]of Object.entries({colors:4,glassOut:4,glassIn:4,profile:6,grilling:6})){
   const rows=options[name];if(!Array.isArray(rows)||!rows.length||rows.length>2000||rows.some(row=>!Array.isArray(row)||row.length!==width||typeof row[0]!=='string')||new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Структура вариантов сайта изменилась: '+name);
  }
  // These legacy shape fields support our local drawing only, never the final price.
  const prices={...options,bottomMasks:bottomRules(ui),coeff:1,handles:baseline.handles.map(r=>[r[0],r[1],0]),hinges:baseline.hinges.map(r=>[r[0],0])};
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
