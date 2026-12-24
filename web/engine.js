// Build a single-cylinder engine from four named parts.

import * as THREE from "three";

const CRANK_RADIUS = 0.45;   // crank centre to crank pin
const ROD_LENGTH = 1.75;     // crank pin to piston pin
const CRANK_ANGLE = 0.85;    // radians turned from top dead centre
const CRANK_Y = -1.0;        // height of the crank centre, puts the engine's middle near 0

const ENGINE_REACH = 1.7;    // how close to the engine's centre a pinch must be
const SNAP_DISTANCE = 0.5;   // a part released closer than this goes back to its place
const RETURN_SPEED = 10;     // how fast it goes back
const FULL_SIZE = new THREE.Vector3(1, 1, 1);

const EDGE_NORMAL = "#0e1216";
const EDGE_YELLOW = "#ffd166";
const GLOW_ACTIVE = "#1f4f7d";

// Shape helpers. All pins and shafts lie along z, towards the front.
function cylinder(radius, length, x = 0, y = 0, z = 0) {
  return new THREE.CylinderGeometry(radius, radius, length, 40)
    .rotateX(Math.PI / 2)
    .translate(x, y, z);
}

function plate(shape, thickness, z) {
  // Give a flat 2D outline some thickness, starting at depth z.
  return new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: false, curveSegments: 32,
  }).translate(0, 0, z);
}

function ring(outer, inner, y) {
  const shape = new THREE.Shape().absarc(0, y, outer, 0, Math.PI * 2);
  shape.holes.push(new THREE.Path().absarc(0, y, inner, 0, Math.PI * 2, true));
  return shape;
}

function outline(points) {
  return points.map(([x, y]) => new THREE.Vector2(x, y));
}

function pistonShape() {
  // Half of the cross-section, spun around the y axis. The notches are ring grooves.
  return new THREE.LatheGeometry(outline([
    [0, 0.62], [0.6, 0.62], [0.6, 0.5], [0.56, 0.5], [0.56, 0.44], [0.6, 0.44],
    [0.6, 0.36], [0.56, 0.36], [0.56, 0.3], [0.6, 0.3], [0.6, -0.42],
    [0.5, -0.42], [0.5, 0.34], [0, 0.34],
  ]), 56);
}

function crankWebShape() {
  // A round counterweight at the bottom, narrowing to the crank pin at the top.
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.62, Math.PI + 0.35, -0.35);
  shape.lineTo(0.27, CRANK_RADIUS);
  shape.absarc(0, CRANK_RADIUS, 0.27, 0, Math.PI);
  shape.closePath();
  return shape;
}

function createPart(name, color, geometries) {
  // One part = one group, so its pieces always move together.
  const part = new THREE.Group();
  part.name = name;
  const material = new THREE.MeshStandardMaterial({
    color, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide,
  });
  const line = new THREE.LineBasicMaterial({
    color: EDGE_NORMAL, transparent: true, opacity: 0.55,
  });
  for (const geometry of geometries) {
    part.add(new THREE.Mesh(geometry, material));
    part.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), line));
  }

  // The ball around the part tells us how close a pinch must be to grab it.
  const ball = new THREE.Box3().setFromObject(part).getBoundingSphere(new THREE.Sphere());
  part.userData = { material, line, centre: ball.center, reach: ball.radius };
  return part;
}

export function createEngine() {
  // Slider-crank geometry: the crank angle decides where everything sits.
  const pinX = CRANK_RADIUS * Math.sin(CRANK_ANGLE);
  const pinY = CRANK_Y + CRANK_RADIUS * Math.cos(CRANK_ANGLE);
  const rodHeight = Math.sqrt(ROD_LENGTH ** 2 - pinX ** 2);
  const pistonY = pinY + rodHeight;

  const piston = createPart("Piston", "#aeb9c4", [pistonShape()]);
  piston.position.set(0, pistonY, 0);

  const pistonPin = createPart("Piston pin", "#e0a458", [cylinder(0.13, 1.26)]);
  pistonPin.position.set(0, pistonY, 0);

  const beam = new THREE.Shape(outline([
    [-0.17, 0.24], [-0.1, ROD_LENGTH - 0.18], [0.1, ROD_LENGTH - 0.18], [0.17, 0.24],
  ]));
  const rod = createPart("Connecting rod", "#3d8bd4", [
    plate(beam, 0.16, -0.08),
    plate(ring(0.33, 0.2, 0), 0.28, -0.14),             // big end, on the crank pin
    plate(ring(0.23, 0.13, ROD_LENGTH), 0.28, -0.14),   // small end, on the piston pin
  ]);
  rod.position.set(pinX, pinY, 0);
  rod.rotation.z = Math.atan2(pinX, rodHeight);

  const crankshaft = createPart("Crankshaft", "#7f8b97", [
    plate(crankWebShape(), 0.18, 0.18),
    plate(crankWebShape(), 0.18, -0.36),
    cylinder(0.2, 0.4, 0, CRANK_RADIUS),   // crank pin
    cylinder(0.24, 0.7, 0, 0, 0.7),        // front shaft
    cylinder(0.24, 0.7, 0, 0, -0.7),       // back shaft
  ]);
  crankshaft.position.set(0, CRANK_Y, 0);
  crankshaft.rotation.z = -CRANK_ANGLE;

  const parts = [piston, pistonPin, rod, crankshaft];
  const model = new THREE.Group();
  model.name = "Whole engine";
  model.userData = { centre: new THREE.Vector3(), reach: ENGINE_REACH };
  model.add(...parts);

  // Remember where everything belongs, so it can go back there.
  for (const object of [model, ...parts]) {
    object.userData.homePosition = object.position.clone();
    object.userData.homeTurn = object.quaternion.clone();
  }
  const meshes = parts.flatMap((part) => part.children.filter((child) => child.isMesh));
  const returning = new Set();    // whatever is sliding back to its place

  // The part under the hand, or the whole engine if the hand is over empty space.
  function pick(raycaster) {
    const hit = raycaster.intersectObjects(meshes, false)[0];
    return hit ? hit.object.parent : model;
  }

  function pickUp(object) {
    returning.delete(object);
  }

  function letGo(object) {
    if (object === model) return;    // the whole engine stays where it is released
    const home = object.userData.homePosition;
    if (object.position.distanceTo(home) < SNAP_DISTANCE) returning.add(object);
  }

  // Send the engine and all its parts back to the start, however far they are.
  function reset() {
    returning.add(model);
    for (const part of parts) returning.add(part);
  }

  // Runs once per screen refresh and moves returning objects a little closer.
  function update(seconds) {
    const step = 1 - Math.exp(-RETURN_SPEED * seconds);
    for (const object of returning) {
      const { homePosition, homeTurn } = object.userData;
      object.position.lerp(homePosition, step);
      object.quaternion.slerp(homeTurn, step);
      object.scale.lerp(FULL_SIZE, step);
    }
  }

  // Yellow edges = selected, or the hand can grab the whole engine.
  // Blue glow = the hand is controlling it.
  function highlight(selected, near, active) {
    for (const part of parts) {
      const { material, line } = part.userData;
      const chosen = selected === part || selected === model;
      const yellow = selected === part || (chosen && near);
      line.color.set(yellow ? EDGE_YELLOW : EDGE_NORMAL);
      line.opacity = yellow ? 1 : 0.55;
      material.emissive.set(chosen && active ? GLOW_ACTIVE : "#000000");
    }
  }

  return { model, pick, pickUp, letGo, reset, update, highlight };
}
