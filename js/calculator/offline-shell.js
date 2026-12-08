(function () {
  "use strict";
  // Keep this equal to calculator-sw.js; updated by the release hash helper.
  const BUILD = "standalone-v1-0cc552c026e52e7f";
  if (!window.isSecureContext || !("serviceWorker" in navigator)) return;
  const source = document.currentScript?.src;
  if (!source) return;
  // The script's own URL is stable even when HTML opened through /calculator.
  const base = new URL("../../", source);
  function register() {
    // Optional installation runs after parsing and never gates price checking.
    navigator.serviceWorker.register(new URL("calculator-sw.js?v=" + BUILD, base).href,
      {scope:base.pathname, updateViaCache:"none"}).catch(() => {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", register, {once:true});
  else setTimeout(register, 0);
})();
