(function () {
  "use strict";
  function fail(text) {
    const gate=document.querySelector(".price-gate");
    const heading=gate?.querySelector("h2");
    if(heading)heading.textContent=text;
    const spinner=gate?.querySelector(".price-gate-icon");
    if(spinner)spinner.hidden=true;
    if(gate&&!gate.querySelector("button")){
      const button=document.createElement("button");
      button.type="button";button.className="primary";button.textContent="Повторить";
      button.addEventListener("click",()=>location.reload());gate.appendChild(button);
    }
  }
  async function boot() {
    if(window.CalculatorRedirecting)return;
    if(window.CalculatorHostPending){fail("Новый адрес калькулятора готовится");return;}
    await window.CalculatorTransferReady;
    for(const placeholder of document.querySelectorAll("script[data-calculator-module]")){
      const url=new URL(placeholder.getAttribute("src"),location.href);
      if(url.origin!==location.origin)throw Error("Unexpected calculator module");
      await new Promise((resolve,reject)=>{
        const script=document.createElement("script");script.src=url.href;script.async=false;
        script.addEventListener("load",resolve,{once:true});
        script.addEventListener("error",()=>reject(Error("Calculator module unavailable")),{once:true});
        placeholder.after(script);
      });
    }
    window.CalculatorApplicationReady=true;
  }
  boot().catch(()=>fail("Не удалось загрузить калькулятор"));
})();
