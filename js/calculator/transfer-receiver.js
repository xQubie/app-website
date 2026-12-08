(function () {
  'use strict';
  const SOURCE_ORIGIN='https://sv-okna-web.vercel.app';
  const PROTOCOL='svokna-calculator-transfer';
  const query=new URL(location.href),nonce=query.searchParams.get('transfer');
  let resume;
  window.CalculatorTransferReady=new Promise(resolve=>{resume=resolve;});
  if(nonce===null){resume();return;}
  const transfer=window.StorageTransfer,opener=window.opener;
  let active=true,handling=false,timer,deadline;
  const panel=document.createElement('section');panel.id='calculator-transfer-panel';
  panel.style.cssText='position:fixed;inset:0;z-index:2147483647;overflow:auto;background:#f4f6f7;color:#17212b;display:grid;align-content:center;padding:24px;font:16px/1.5 system-ui';
  const content=document.createElement('div');content.style.cssText='width:min(100%,520px);margin:auto;display:grid;gap:16px';
  const heading=document.createElement('h1');heading.textContent='Перенос заказов';heading.style.cssText='font-size:24px;margin:0';
  const status=document.createElement('p');status.id='transfer-status';status.setAttribute('role','status');status.textContent='Получаем сохранённые данные со старого адреса…';
  const label=document.createElement('label');label.textContent='Импортировать JSON-файл';label.style.cssText='display:grid;gap:8px';
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.id='transfer-file';input.style.cssText='font:inherit;max-width:100%';label.append(input);
  const proceed=document.createElement('button');proceed.id='transfer-continue';proceed.type='button';proceed.textContent='Продолжить без переноса';proceed.style.cssText='min-height:48px;font:inherit;border:1px solid #8794a1;border-radius:12px;padding:12px;background:white;color:#17212b';
  content.append(heading,status,label,proceed);panel.append(content);document.body.append(panel);
  function stop(){active=false;clearInterval(timer);clearTimeout(deadline);window.removeEventListener('message',receive);}
  function fallback(text){clearInterval(timer);clearTimeout(deadline);status.textContent=text;handling=false;}
  function ack(ok,text){if(opener)opener.postMessage({protocol:PROTOCOL,version:1,kind:'ack',nonce,ok,text},SOURCE_ORIGIN);}
  function success(){stop();status.textContent='Данные сохранены. Открываем калькулятор…';setTimeout(()=>location.replace(transfer.cleanUrl()),80);}
  proceed.onclick=()=>{stop();history.replaceState(null,'',transfer.cleanUrl());panel.remove();resume();};
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file||handling)return;
    handling=true;
    try{if(file.size>transfer.MAX_BYTES)throw Error('Файл переноса слишком большой.');const text=await file.text();if(!active)return;const result=await transfer.replace(text,{isActive:()=>active});if(result.success){ack(true);success();}else if(active)fallback('Импорт отменён. Вы можете выбрать другой файл или продолжить.');}catch(e){if(active)fallback(e.message);}finally{input.value='';if(active)handling=false;}
  };
  async function receive(event){
    const m=event.data;
    if(!active||handling||event.origin!==SOURCE_ORIGIN||event.source!==opener||!m||m.protocol!==PROTOCOL||m.version!==1||m.kind!=='data'||m.nonce!==nonce)return;
    handling=true;clearInterval(timer);clearTimeout(deadline);
    try{const result=await transfer.replace(m.payload,{isActive:()=>active});if(!active)return;if(result.success){ack(true);success();}else{ack(false,'Перенос отменён на новом адресе.');fallback('Перенос отменён. Прежние данные сохранены.');}}catch(e){if(active){ack(false,e.message);fallback(e.message);}}finally{if(active)handling=false;}
  }
  if(!transfer){status.textContent='Не удалось загрузить модуль переноса. Обновите страницу.';proceed.disabled=true;input.disabled=true;return;}
  if(!/^[a-f0-9]{48}$/.test(nonce)||!opener){fallback('Связь со старой вкладкой недоступна. Сохраните JSON-файл на старом адресе и выберите его здесь.');return;}
  window.addEventListener('message',receive);
  const ready=()=>{if(active&&!handling)opener.postMessage({protocol:PROTOCOL,version:1,kind:'ready',nonce},SOURCE_ORIGIN);};
  ready();timer=setInterval(ready,500);deadline=setTimeout(()=>fallback('Данные не получены. Сохраните JSON-файл на старом адресе и выберите его здесь.'),10000);
})();
