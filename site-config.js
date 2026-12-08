(function () {
  "use strict";
  window.CalculatorSite = Object.freeze({
    productionOrigin:"https://sv-okna-calculator.vercel.app/",
    warehouseOrigin:"https://sv-okna-web.vercel.app",
    legacyOrigin:"https://sv-okna-web.vercel.app"
  });
  if (location.hostname === "xqubie.github.io" && location.pathname.startsWith("/app-website/")) {
    const target = window.CalculatorSite.productionOrigin;
    if (target) {
      window.CalculatorRedirecting = true;
      location.replace(new URL("./", target).href + location.search + location.hash);
    } else window.CalculatorHostPending = true;
  }
})();
