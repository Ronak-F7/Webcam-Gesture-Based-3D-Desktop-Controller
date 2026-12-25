// Open and close the panel that shows how to make each hand sign.

const openButton = document.getElementById("signs-open");
const closeButton = document.getElementById("signs-close");
const panel = document.getElementById("signs");

function show(visible) {
  panel.hidden = !visible;
  openButton.setAttribute("aria-expanded", visible);    // tells screen readers the state
  // Move the keyboard focus too, so the page can be used without a mouse.
  (visible ? closeButton : openButton).focus();
}

openButton.addEventListener("click", () => show(true));
closeButton.addEventListener("click", () => show(false));
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !panel.hidden) show(false);
});
