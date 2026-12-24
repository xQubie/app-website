(function () {
  "use strict";

  for (const menu of document.querySelectorAll("select[data-dimension]")) {
    const input = document.getElementById(menu.dataset.dimension);
    const min = Number(input.min), max = Number(input.max);
    for (let size = min; size <= max; size += 50) {
      menu.add(new Option(size + " мм", String(size)));
    }

    // Keep manually entered sizes selectable without rounding to the preset step.
    let custom;
    function sync() {
      const value = input.valueAsNumber;
      if (custom) {
        custom.remove();
        custom = null;
      }
      if (!Number.isInteger(value) || value < min || value > max) {
        menu.selectedIndex = -1;
        return;
      }
      if ((value - min) % 50) {
        custom = new Option(value + " мм", String(value));
        menu.add(custom, Math.ceil((value - min) / 50));
      }
      menu.value = String(value);
    }

    input.addEventListener("input", sync);
    menu.addEventListener("pointerdown", sync);
    menu.addEventListener("focus", sync);
    menu.addEventListener("change", () => {
      input.value = menu.value;
      input.dispatchEvent(new Event("input", {bubbles:true}));
      input.dispatchEvent(new Event("change", {bubbles:true}));
    });
    sync();
  }
})();
