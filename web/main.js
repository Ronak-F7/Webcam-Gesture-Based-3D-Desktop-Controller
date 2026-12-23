// Show a 3D cube that can be viewed from any side with the mouse.

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createHandControl } from "./hand_control.js";

// Scene: the 3D world that holds everything.
const scene = new THREE.Scene();
scene.background = new THREE.Color("#14181d");

// Camera: where we look from.
const camera = new THREE.PerspectiveCamera(
  50, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.set(3, 2.5, 5);

// Renderer: draws the scene onto the page.
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Lights: a soft one everywhere, and a strong one from one side.
scene.add(new THREE.HemisphereLight("#ffffff", "#30363d", 1.5));
const sun = new THREE.DirectionalLight("#ffffff", 2.5);
sun.position.set(4, 6, 3);
scene.add(sun);

// The object we will control: a cube with visible edges.
const geometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
const cube = new THREE.Mesh(
  geometry,
  new THREE.MeshStandardMaterial({ color: "#3d8bd4", roughness: 0.5 })
);
const edges = new THREE.LineSegments(
  new THREE.EdgesGeometry(geometry),
  new THREE.LineBasicMaterial({ color: "#cfe6fb" })
);
cube.add(edges);
scene.add(cube);

// A floor grid makes movement and depth easier to see.
const grid = new THREE.GridHelper(12, 12, "#4a545f", "#2b323a");
grid.position.y = -1.5;
scene.add(grid);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const updateHand = createHandControl(camera, cube, edges);
let lastTime = 0;

// Draw again and again, once per screen refresh.
renderer.setAnimationLoop((time) => {
  const seconds = Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;

  updateHand(seconds);
  controls.update();
  renderer.render(scene, camera);
});