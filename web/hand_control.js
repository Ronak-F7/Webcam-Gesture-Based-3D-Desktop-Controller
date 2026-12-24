// Point to select, pinch to move, peace sign to turn, two pinches to resize,
// hold a fist to reset.

import * as THREE from "three";
import { link } from "./hand_link.js";

const CAMERA_AREA = 0.7;     // the middle 70% of the webcam view covers the whole page
const FOLLOW_SPEED = 15;     // higher reacts faster, lower is smoother
const TURN_SPEED = Math.PI;  // crossing half the page turns the object by 180 degrees
const LOST_SECONDS = 0.25;   // how long the hand may vanish before we let go
const SELECT_SECONDS = 0.5;  // how long to point at something to select it
const RESET_SECONDS = 1;     // how long to hold a fist to reset everything
const CAMERA_SHAPE = 640 / 480;    // the webcam picture is wider than it is tall
const SMALLEST = 0.4;
const LARGEST = 2;
const LOWEST_ENGINE = -0.85;
const LOWEST_PART = -1.9;    // parts are smaller, so they can go nearer the floor
const LIMIT_HIGH = new THREE.Vector3(4, 3, 4);

const UP = new THREE.Vector3(0, 1, 0);

export function createHandControl(camera, engine) {
  const selectedText = document.getElementById("selected");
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
  const axis = new THREE.Vector3();
  const place = new THREE.Vector3();
  const low = new THREE.Vector3();
  const high = new THREE.Vector3();
  const parentTurn = new THREE.Quaternion();
  const extraTurn = new THREE.Quaternion();

  let selected = engine.model;   // the whole engine or one part
  let pointedAt = null;
  let pointedSeconds = 0;
  let fistSeconds = 0;

  let side = null;           // the hand we are following
  let held = false;
  let wasPinching = false;
  let turning = false;
  let missing = 0;           // seconds since we last saw the hand
  let scaling = false;
  let scaleMissing = 0;      // seconds since we last saw both pinches
  let startGap = 1;          // gap between the hands when scaling began
  let startSize = 1;         // its size when scaling began

  // Convert the webcam's 0 to 1 position to Three.js's -1 to 1 position.
  function toPage(value) {
    return THREE.MathUtils.clamp((value - 0.5) * 2 / CAMERA_AREA, -1, 1);
  }

  function choose(object) {
    selected = object;
    selectedText.textContent = object.name;
  }

  function select(seconds) {
    // Pointing at the same thing for long enough selects it.
    const found = engine.pick(raycaster);
    pointedSeconds = found === pointedAt ? pointedSeconds + seconds : 0;
    pointedAt = found;
    if (pointedSeconds >= SELECT_SECONDS) choose(found);
  }

  function countFist(seconds) {
    // Reset only at the moment the count passes one second, so one fist = one reset.
    const before = fistSeconds;
    fistSeconds += seconds;
    if (before < RESET_SECONDS && fistSeconds >= RESET_SECONDS) {
      engine.reset();
      choose(engine.model);
    }
  }

  function isNear() {
    const { centre, reach } = selected.userData;
    const size = selected.getWorldScale(place).x;
    selected.localToWorld(point.copy(centre));
    return raycaster.ray.distanceToPoint(point) < reach * size;
  }

  function grab() {
    // Slide the selection on an invisible sheet of glass that faces the camera.
    selected.getWorldPosition(place);
    camera.getWorldDirection(point);
    plane.setFromNormalAndCoplanarPoint(point, place);
    if (raycaster.ray.intersectPlane(plane, point)) {
      offset.copy(place).sub(point);
      // Include the starting place in the limits, so grabbing never makes it jump.
      const lowest = selected === engine.model ? LOWEST_ENGINE : LOWEST_PART;
      low.set(-4, lowest, -4).min(place);
      high.copy(LIMIT_HIGH).max(place);
      held = true;
    }
  }

  function move() {
    if (!raycaster.ray.intersectPlane(plane, point)) return;
    place.copy(point).add(offset).clamp(low, high);
    // A part's position is measured from the engine, not from the world.
    selected.position.copy(selected.parent.worldToLocal(place));
  }

  function release() {
    if (held) engine.letGo(selected);
    held = false;
  }

  function turnAround(worldAxis, angle) {
    // Express the axis in the parent's directions, because the engine may be turned.
    selected.parent.getWorldQuaternion(parentTurn).invert();
    axis.copy(worldAxis).applyQuaternion(parentTurn);
    selected.quaternion.premultiply(extraTurn.setFromAxisAngle(axis, angle));
  }

  function turn() {
    // Sideways spins it like a top. Up and down tips it away from or towards us.
    turnAround(UP, (cursor.x - lastCursor.x) * TURN_SPEED);
    point.setFromMatrixColumn(camera.matrixWorld, 0);    // the camera's right
    turnAround(point, -(cursor.y - lastCursor.y) * TURN_SPEED);
  }

  function resize(seconds) {
    // Returns true while two pinches are controlling the size.
    const pinches = link.hands.filter((item) => item.gesture === "pinch");
    if (pinches.length < 2) {
      scaleMissing += seconds;
      const handLost = link.hands.length < 2;
      scaling = scaling && handLost && scaleMissing < LOST_SECONDS;
      return scaling;
    }

    scaleMissing = 0;
    const [a, b] = pinches;
    const gap = Math.max(Math.hypot((a.x - b.x) * CAMERA_SHAPE, a.y - b.y), 0.05);
    if (!scaling) {
      scaling = true;
      startGap = gap;
      startSize = selected.scale.x;
    }
    const wanted = THREE.MathUtils.clamp(startSize * gap / startGap, SMALLEST, LARGEST);
    const step = 1 - Math.exp(-FOLLOW_SPEED * seconds);
    selected.scale.setScalar(THREE.MathUtils.lerp(selected.scale.x, wanted, step));
    return true;
  }

  function show(visible, near) {
    const active = held || turning || scaling;
    dot.style.display = visible ? "block" : "none";
    dot.classList.toggle("holding", active);
    if (active) engine.pickUp(selected);
    engine.highlight(selected, near || active, active);
  }

  // Runs once per screen refresh.
  return function update(seconds) {
    // Keep following the same hand while we can still see it.
    let hand = link.hands.find((item) => item.side === side);
    missing = hand ? 0 : missing + seconds;
    if (!hand && side && missing < LOST_SECONDS) return;    // wait: it may come back
    if (!hand) {
      release();
      pointedAt = null;
      fistSeconds = 0;
      wasPinching = scaling;    // a pinch left over from scaling must not grab
      turning = false;
      scaling = false;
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

    // Two pinches resize, so moving and turning wait.
    if (resize(seconds)) {
      held = false;
      wasPinching = true;
      pointedAt = null;
      fistSeconds = 0;
      turning = false;
      show(true, true);
      return;
    }

    raycaster.setFromCamera(cursor, camera);
    if (hand.gesture === "pointing") select(seconds);
    else pointedAt = null;

    if (hand.gesture === "fist") countFist(seconds);
    else fistSeconds = 0;

    const near = isNear();
    const pinching = hand.gesture === "pinch";

    if (!pinching) release();
    if (pinching && !wasPinching && near) grab();
    wasPinching = pinching;

    if (held) move();

    turning = hand.gesture === "peace";
    if (turning) turn();

    show(true, near);
  };
}
