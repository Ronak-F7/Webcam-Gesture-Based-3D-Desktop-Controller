// Light up a small picture of the hand sign the camera sees right now.

import { link } from "./hand_link.js";

// Each sign's picture is signs/<name>.svg, and the text says what the sign does.
// A resting hand looks like an open palm, so any other sign is shown before it.
const SIGNS = [
  ["two_pinches", "Resize"],
  ["pinch", "Move"],
  ["peace", "Turn"],
  ["pointing", "Select"],
  ["fist", "Reset"],
  ["open_palm", "Let go"],
];

const light = document.getElementById("sign-light");
const picture = light.querySelector("img");
const action = light.querySelector("span");
let shown = null;    // the sign on the page now, or null

function findSign() {
  const seen = link.hands.map((hand) => hand.gesture);
  if (seen.filter((name) => name === "pinch").length === 2) seen.push("two_pinches");
  return SIGNS.find(([name]) => seen.includes(name)) ?? null;
}

function update() {
  const sign = findSign();
  // Touch the page only when the sign changes, not on every screen refresh.
  if (sign !== shown) {
    shown = sign;
    light.classList.toggle("on", sign !== null);
    if (sign) {
      picture.src = `signs/${sign[0]}.svg`;
      action.textContent = sign[1];
    }
  }
  requestAnimationFrame(update);
}

update();
