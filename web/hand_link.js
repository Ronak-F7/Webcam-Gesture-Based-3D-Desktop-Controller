// Receive hand data from Python and show it in the status box.

const ADDRESS = "ws://127.0.0.1:8765";
const RETRY_MS = 1000;

const gestureText = document.getElementById("gesture");
const trackingText = document.getElementById("tracking");

// The latest hands. The 3D scene will read this in the next step.
export const link = { hands: [] };

function showStatus(connected) {
  const names = link.hands.map((hand) => hand.gesture.replace("_", " "));
  gestureText.textContent = names.join(" + ") || "none";

  if (!connected) {
    trackingText.textContent = "Not connected";
  } else if (names.length === 0) {
    trackingText.textContent = "No hand in view";
  } else {
    trackingText.textContent = names.length === 1 ? "1 hand tracked" : "2 hands tracked";
  }
}

function connect() {
  const socket = new WebSocket(ADDRESS);

  socket.onmessage = (event) => {
    link.hands = JSON.parse(event.data).hands;
    showStatus(true);
  };

  // Python isn't running or has stopped: clear the hands and try again.
  socket.onclose = () => {
    link.hands = [];
    showStatus(false);
    setTimeout(connect, RETRY_MS);
  };
}

connect();