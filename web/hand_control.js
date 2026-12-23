// Move the object with a pinch and turn it with the peace sign.

import * as THREE from "three";
import { link } from "./hand_link.js";

const REACH = 1.4;           // how close to the object's centre a pinch must be
const CAMERA_AREA = 0.7;     // the middle 70% of the webcam view covers the whole page
const FOLLOW_SPEED = 15;     // higher reacts faster, lower is smoother
const TURN_SPEED = Math.PI;  // crossing half the page turns the object by 180 degrees
const LOST_SECONDS = 0.25;   // how long the hand may vanish before we let go
const LIMIT_LOW = new THREE.Vector3(-4, -0.7, -4);
const LIMIT_HIGH = new THREE.Vector3(4, 3, 4);

const EDGE_NORMAL = "#cfe6fb";
const EDGE_NEAR = "#ffd166";
const GLOW_ACTIVE = "#1f4f7d";

const UP = new THREE.Vector3(0, 1, 0);

export function createHandControl(camera, object, edges) {
  const dot = document.createElement("div");
  dot.className = "hand-dot";
  document.body.appendChild(dot);

  const cursor = new THREE.Vector2();       // smoothed hand position, from -1 to 1
  const lastCursor = new THREE.Vector2();   // where it was one screen refresh ago
  const target = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane();
  const offset = new THREE.Vector3();
  const point = new THREE.Vector3();
  const right = new THREE.Vector3();

  let side = null;           // the hand we are following
  let held = false;
  let wasPinching = false;
  let turning = false;
  let missing = 0;           // seconds since we last saw the hand

  // Convert the webcam's 0 to 1 position to Three.js's -1 to 1 position.
  function toPage(value) {
    return THREE.MathUtils.clamp((value - 0.5) * 2 / CAMERA_AREA, -1, 1);
  }

  function grab() {
    // Slide the object on an invisible sheet of glass that faces the camera.
    camera.getWorldDirection(point);
    plane.setFromNormalAndCoplanarPoint(point, object.position);
    if (raycaster.ray.intersectPlane(plane, point)) {
      offset.copy(object.position).sub(point);
      held = true;
    }
  }

  function turn() {
    // Sideways spins it like a top. Up and down tips it away from or towards us.
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    object.rotateOnWorldAxis(UP, (cursor.x - lastCursor.x) * TURN_SPEED);
    object.rotateOnWorldAxis(right, -(cursor.y - lastCursor.y) * TURN_SPEED);
  }

  function show(visible, near) {
    const active = held || turning;
    dot.style.display = visible ? "block" : "none";
    dot.classList.toggle("holding", active);
    edges.material.color.set(near || active ? EDGE_NEAR : EDGE_NORMAL);
    object.material.emissive.set(active ? GLOW_ACTIVE : "#000000");
  }

  // Runs once per screen refresh.
  return function update(seconds) {
    // Keep following the same hand while we can still see it.
    let hand = link.hands.find((item) => item.side === side);
    missing = hand ? 0 : missing + seconds;
    if (!hand && side && missing < LOST_SECONDS) return;    // wait: it may come back
    if (!hand) {
      held = false;
      wasPinching = false;
      turning = false;
      hand = link.hands[0];
      side = hand ? hand.side : null;
      if (hand) cursor.set(toPage(hand.x), -toPage(hand.y));
    }
    if (!hand) {
      show(false, false);
      return;
    }

    // Move part of the way to the hand each time, which hides small shakes.
    lastCursor.copy(cursor);
    target.set(toPage(hand.x), -toPage(hand.y));
    cursor.lerp(target, 1 - Math.exp(-FOLLOW_SPEED * seconds));
    dot.style.left = `${(cursor.x + 1) * 50}%`;
    dot.style.top = `${(1 - cursor.y) * 50}%`;

    raycaster.setFromCamera(cursor, camera);
    const near = raycaster.ray.distanceToPoint(object.position) < REACH;
    const pinching = hand.gesture === "pinch";

    if (!pinching) held = false;
    if (pinching && !wasPinching && near) grab();
    wasPinching = pinching;

    if (held && raycaster.ray.intersectPlane(plane, point)) {
      object.position.copy(point).add(offset).clamp(LIMIT_LOW, LIMIT_HIGH);
    }

    turning = hand.gesture === "peace";
    if (turning) turn();

    show(true, near);
  };
}