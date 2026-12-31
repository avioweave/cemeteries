// AvioWeave Cemeteries demo. window.demo exposes a small API for headless screenshots.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';
import { planCemetery, buildCemetery, createMarker, MARKER_STYLES, AGE_PRESETS } from './src/index.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
} catch (e) { $('scene').hidden = true; document.querySelector('.nogl').hidden = false; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fb4c4);
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500);
camera.position.set(14, 10, 16);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1, 0);
controls.enableDamping = false;
controls.maxPolarAngle = Math.PI * 0.49;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xd6e6ff, 0x55533f, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 2.0);
sun.position.set(20, 30, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30; sun.shadow.camera.top = 30; sun.shadow.camera.bottom = -30;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ color: 0x4a5d3a, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

let current = new THREE.Group();
scene.add(current);

function enableShadows(group) {
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
}

function readState() {
  const rows = +$('rows').value, cols = +$('cols').value;
  const ageMin = +$('ageMin').value, ageMax = +$('ageMax').value;
  const boundaryType = $('boundary').value === 'none' ? null : $('boundary').value;
  const seed = +$('seed').value;
  const familyPlots = $('familyPlots').checked;
  return { rows, cols, ageMin, ageMax, boundaryType, seed, familyPlots, scene: $('viewSel').value };
}

function rebuild() {
  scene.remove(current);
  current = new THREE.Group();
  const s = readState();
  $('rowsOut').textContent = s.rows;
  $('colsOut').textContent = s.cols;
  $('ageMinOut').textContent = s.ageMin.toFixed(2);
  $('ageMaxOut').textContent = s.ageMax.toFixed(2);
  $('grp-grid').style.display = s.scene === 'grid' ? '' : 'none';

  let plan;
  if (s.scene === 'grid') {
    plan = planCemetery({
      rows: s.rows, cols: s.cols, seed: s.seed, age: [Math.min(s.ageMin, s.ageMax), Math.max(s.ageMin, s.ageMax)],
      familyPlots: s.familyPlots,
    });
    const cemetery = buildCemetery(plan, { boundaryType: s.boundaryType });
    enableShadows(cemetery);
    current.add(cemetery);
    $('specOut').textContent = JSON.stringify({ rows: plan.rows, cols: plan.cols, plots: plan.plots.length, paths: plan.paths.length, seed: plan.seed }, null, 2);
    $('stats').textContent = `${plan.plots.length} markers  |  ${plan.paths.length} paths`;
  } else if (s.scene === 'styles') {
    MARKER_STYLES.forEach((style, i) => {
      const m = createMarker(style, { seed: s.seed + i, age: (s.ageMin + s.ageMax) / 2 });
      m.position.x = (i - (MARKER_STYLES.length - 1) / 2) * 1.6;
      current.add(m);
    });
    enableShadows(current);
    $('specOut').textContent = MARKER_STYLES.join('\n');
    $('stats').textContent = `${MARKER_STYLES.length} marker styles`;
  } else if (s.scene === 'agebands') {
    const bands = Object.entries(AGE_PRESETS);
    bands.forEach(([name, age], i) => {
      const m = createMarker('upright_slab', { seed: s.seed, age });
      m.position.x = (i - (bands.length - 1) / 2) * 1.2;
      current.add(m);
    });
    enableShadows(current);
    $('specOut').textContent = bands.map(([n, a]) => `${n}: ${a}`).join('\n');
    $('stats').textContent = `${bands.length} age bands, same style/seed`;
  }
  scene.add(current);
  location.hash = encodeURIComponent(JSON.stringify(s));
}

function restoreFromHash() {
  if (!location.hash) return;
  try {
    const s = JSON.parse(decodeURIComponent(location.hash.slice(1)));
    if (s.rows) $('rows').value = s.rows;
    if (s.cols) $('cols').value = s.cols;
    if (s.ageMin !== undefined) $('ageMin').value = s.ageMin;
    if (s.ageMax !== undefined) $('ageMax').value = s.ageMax;
    if (s.boundaryType !== undefined) $('boundary').value = s.boundaryType || 'none';
    if (s.seed !== undefined) $('seed').value = s.seed;
    if (s.familyPlots !== undefined) $('familyPlots').checked = s.familyPlots;
    if (s.scene) $('viewSel').value = s.scene;
  } catch (e) { /* ignore bad hash */ }
}

['rows', 'cols', 'ageMin', 'ageMax', 'boundary', 'seed', 'familyPlots', 'viewSel'].forEach((id) => {
  $(id).addEventListener('input', rebuild);
  $(id).addEventListener('change', rebuild);
});
$('randomize').addEventListener('click', () => { $('seed').value = Math.floor(Math.random() * 100000); rebuild(); });
$('presetTended').addEventListener('click', () => { $('ageMin').value = 0; $('ageMax').value = 0.12; $('boundary').value = 'iron'; rebuild(); });
$('presetOvergrown').addEventListener('click', () => { $('ageMin').value = 0.75; $('ageMax').value = 1; $('boundary').value = 'stone'; rebuild(); });

function resize() {
  const r = canvas.getBoundingClientRect();
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

function loop() {
  requestAnimationFrame(loop);
  controls.update();
  renderer.render(scene, camera);
}

restoreFromHash();
resize();
rebuild();
loop();

// Small API used by headless tests/screenshots.
window.demo = {
  rebuild,
  setState(partial) {
    Object.entries(partial).forEach(([k, v]) => {
      const el = k === 'scene' ? $('viewSel') : $(k === 'boundaryType' ? 'boundary' : k);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = v; else el.value = v;
    });
    rebuild();
  },
  getState: readState,
  camera, controls,
};
