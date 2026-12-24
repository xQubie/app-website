(function(){'use strict';
 const endpoint=location.hostname==='app.local'?'https://sv-okna-calculator.vercel.app/api/calculator-prices':'/api/calculator-prices';
 const cache=new Map(),pending=new Map();let previewKey='',timer,sequence=0;
 const key=o=>JSON.stringify(o);
 async function quote(config,{force=false}={}){
  const id=key(config),saved=cache.get(id);if(!force&&saved&&Date.now()-saved.time<30000)return saved.value;
  if(pending.has(id))return pending.get(id);
  const job=(async()=>{const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',signal:controller.signal,body:id});
   let value;try{value=await response.json();}catch{throw Error('Сервер вернул несовместимый ответ.');}
   if(!response.ok||value.ok!==true)throw Error(value.text||'Не удалось получить цену сайта.');
   const p=value.price;if(value.mode!=='server-v1'||!p||!['one','windows','montage','demontage','total'].every(k=>Number.isFinite(p[k])&&p[k]>=0)||p.quant!==config.quant||p.windows!==p.one*p.quant||Math.abs(p.total-p.windows-p.montage-p.demontage)>1)throw Error('Формат цены изменился. Требуется обновление приложения.');
   cache.set(id,{time:Date.now(),value});if(cache.size>100)cache.delete(cache.keys().next().value);return value;
  }catch(e){throw Error(e.name==='AbortError'?'Сервер расчёта не ответил. Повторите попытку.':e.message==='Failed to fetch'?'Нет связи с сервером расчёта. Для новой цены нужен интернет.':e.message);}finally{clearTimeout(timeout);pending.delete(id);}})();pending.set(id,job);return job;
 }
 function preview(){
  if(!window.svCalcOrder)return;const config=window.svCalcOrder(),id=key(config);if(id===previewKey)return;previewKey=id;const serial=++sequence;clearTimeout(timer);
  const total=document.getElementById('svc-total'),info=document.getElementById('svc-info');
  total.textContent='';
  info.textContent='';
  timer=setTimeout(async()=>{
   try {
    await quote(config);
   } catch(e) {
    if(sequence!==serial)return;
    total.textContent=e.message;
    info.textContent='Цена не подтверждена';
    previewKey='';
   }
  },250);
 }
 window.ServerPricing={quote,preview,key};
})();
