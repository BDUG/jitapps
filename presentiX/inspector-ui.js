(function () {
  "use strict";

  const panel = document.querySelector("#inspector");
  const openButton = document.querySelector("#openInspector");
  const closeButton = document.querySelector("#closeInspector");
  const scrim = document.querySelector("#inspectorScrim");
  const mobile = window.matchMedia("(max-width: 720px)");

  if (!panel || !openButton || !closeButton || !scrim) return;

  function isOpen() {
    return document.body.classList.contains("presentix-inspector-open");
  }

  function close(restoreFocus = true) {
    document.body.classList.remove("presentix-inspector-open");
    scrim.hidden = true;
    openButton.setAttribute("aria-expanded", "false");
    panel.removeAttribute("role");
    panel.removeAttribute("aria-modal");
    if (restoreFocus && mobile.matches) openButton.focus();
  }

  function open() {
    if (!mobile.matches || isOpen()) return;
    document.body.classList.add("presentix-inspector-open");
    scrim.hidden = false;
    openButton.setAttribute("aria-expanded", "true");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    closeButton.focus();
  }

  openButton.addEventListener("click", open);
  closeButton.addEventListener("click", () => close());
  scrim.addEventListener("click", () => close());

  panel.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key !== "Tab") return;

    const controls = [
      ...panel.querySelectorAll(
        'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),summary,[tabindex]:not([tabindex="-1"])',
      ),
    ].filter((control) => control.getClientRects().length);
    if (!controls.length) {
      event.preventDefault();
      closeButton.focus();
      return;
    }

    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  mobile.addEventListener("change", (event) => {
    if (!event.matches && isOpen()) close(false);
  });
})();
