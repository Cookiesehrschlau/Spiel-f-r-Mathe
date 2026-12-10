// Supermarkt Simulator - Mathe Edition
// Three.js 3D Character System + Game Logic

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============ GAME STATE ============
const GameState = {
  currentScreen: 'menu', // menu, customize, stats, game
  character: {
    body: 0, head: 0, outfit: 0, accessory: 0,
    colors: { skin: '#fdbe8c', hair: '#3d2b1f', outfit: '#ff6b35', accessory: '#ffd700' }
  },
  stats: { speed: 5, math: 5, luck: 5 },
  money: 50, level: 1, xp: 0, cart: [],
  maxCart: 5,
  customer: null,
  mathProblem: null,
  products: [],
  shelves: [],
  keys: { w: false, a: false, s: false, d: false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false }
};

// ============ THREE.JS SETUP ============
let scene, camera, renderer, character, mixer, clock;
let animations = {};

// Customization options (using procedural geometry for 3D characters)
const CustomizationData = {
  bodies: [
    { name: 'Normal', geometry: 'capsule', scale: { x: 1, y: 1, z: 1 }, stats: { speed: 0, math: 0, luck: 0 } },
    { name: 'Sportlich', geometry: 'capsule', scale: { x: 0.9, y: 1.1, z: 0.9 }, stats: { speed: 2, math: -1, luck: 0 } },
    { name: 'Stark', geometry: 'capsule', scale: { x: 1.2, y: 1, z: 1.2 }, stats: { speed: -1, math: 1, luck: 1 } },
    { name: 'Klein', geometry: 'capsule', scale: { x: 0.8, y: 0.9, z: 0.8 }, stats: { speed: 1, math: 0, luck: 2 } },
    { name: 'Groß', geometry: 'capsule', scale: { x: 1.1, y: 1.2, z: 1.1 }, stats: { speed: -1, math: 2, luck: -1 } },
    { name: 'Rund', geometry: 'sphere', scale: { x: 1.1, y: 1, z: 1.1 }, stats: { speed: -2, math: 0, luck: 3 } }
  ],
  heads: [
    { name: 'Standard', geometry: 'sphere', scale: 1, stats: { speed: 0, math: 0, luck: 0 } },
    { name: 'Brille', geometry: 'sphere', scale: 1, accessory: 'glasses', stats: { speed: 0, math: 2, luck: 0 } },
    { name: 'Mütze', geometry: 'sphere', scale: 1, accessory: 'cap', stats: { speed: 0, math: 0, luck: 2 } },
    { name: 'Kopfhörer', geometry: 'sphere', scale: 1, accessory: 'headphones', stats: { speed: 1, math: -1, luck: 1 } },
    { name: 'Hut', geometry: 'sphere', scale: 1.1, accessory: 'hat', stats: { speed: -1, math: 1, luck: 1 } },
    { name: 'Krone', geometry: 'sphere', scale: 1, accessory: 'crown', stats: { speed: 0, math: 0, luck: 3 } }
  ],
  outfits: [
    { name: 'Casual', color: '#ff6b35', stats: { speed: 0, math: 0, luck: 0 } },
    { name: 'Supermarkt', color: '#2e7d32', stats: { speed: 1, math: 1, luck: 0 } },
    { name: 'Sport', color: '#1976d2', stats: { speed: 2, math: -1, luck: 0 } },
    { name: 'Schick', color: '#7b1fa2', stats: { speed: -1, math: 2, luck: 1 } },
    { name: 'Arbeiter', color: '#f57f17', stats: { speed: 0, math: 1, luck: 2 } },
    { name: 'Gold', color: '#ffd700', stats: { speed: 1, math: 1, luck: 2 } }
  ],
  accessories: [
    { name: 'Nichts', type: 'none', stats: { speed: 0, math: 0, luck: 0 } },
    { name: 'Rucksack', type: 'backpack', stats: { speed: -1, math: 0, luck: 1 } },
    { name: 'Einkaufstasche', type: 'bag', stats: { speed: 0, math: 1, luck: 1 } },
    { name: 'Taschenrechner', type: 'calculator', stats: { speed: 0, math: 3, luck: 0 } },
    { name: 'Glücksbringer', type: 'charm', stats: { speed: 0, math: 0, luck: 3 } },
    { name: 'Skateboard', type: 'skateboard', stats: { speed: 3, math: -1, luck: -1 } }
  ]
};

// ============ SUPERMARKET PRODUCTS ============
const ProductData = [
  { name: '🍎 Äpfel', price: 1.99, category: 'obst', color: '#e53935' },
  { name: '🍌 Bananen', price: 1.49, category: 'obst', color: '#fdd835' },
  { name: '🥛 Milch', price: 1.29, category: 'molkerei', color: '#ffffff' },
  { name: '🧀 Käse', price: 2.49, category: 'molkerei', color: '#fff176' },
  { name: '🍞 Brot', price: 1.79, category: 'brot', color: '#d4a574' },
  { name: '🥚 Eier (10er)', price: 2.29, category: 'molkerei', color: '#f5f5f5' },
  { name: '🥕 Karotten', price: 0.99, category: 'gemüse', color: '#ff9800' },
  { name: '🍅 Tomaten', price: 1.89, category: 'gemüse', color: '#e53935' },
  { name: '🥦 Brokkoli', price: 1.59, category: 'gemüse', color: '#4caf50' },
  { name: '🍗 Hähnchen', price: 4.99, category: 'fleisch', color: '#ffccbc' },
  { name: '🥩 Rindfleisch', price: 6.99, category: 'fleisch', color: '#b71c1c' },
  { name: '🐟 Lachs', price: 5.49, category: 'fisch', color: '#ff8a65' },
  { name: '🥫 Bohnen', price: 0.89, category: 'konserven', color: '#8d6e63' },
  { name: '🍚 Reis (1kg)', price: 1.99, category: 'trocken', color: '#fafafa' },
  { name: '🍝 Nudeln', price: 1.29, category: 'trocken', color: '#f5e6a3' },
  { name: '🍪 Kekse', price: 1.69, category: 'snacks', color: '#d7ccc8' },
  { name: '🍫 Schokolade', price: 1.39, category: 'snacks', color: '#5d4037' },
  { name: '🥤 Cola', price: 1.19, category: 'getränke', color: '#b71c1c' },
  { name: '🧃 Saft', price: 1.59, category: 'getränke', color: '#ff9800' },
  { name: '💧 Wasser', price: 0.49, category: 'getränke', color: '#81d4fa' }
];

// ============ INIT ============
async function init() {
  await loadCharacterData();
  setupThreeJS();
  createCharacter();
  createSupermarket();
  setupEventListeners();
  setupUI();
  hideLoading();
  animate();
}

function hideLoading() {
  const loading = document.getElementById('loading');
  const progress = document.getElementById('loadProgress');
  let width = 0;
  const interval = setInterval(() => {
    width += Math.random() * 15 + 5;
    if (width >= 100) { width = 100; clearInterval(interval); }
    progress.style.width = width + '%';
  }, 100);
  setTimeout(() => {
    loading.classList.add('hidden');
    setTimeout(() => loading.remove(), 500);
  }, 1500);
}

// ============ THREE.JS SETUP ============
function setupThreeJS() {
  const container = document.getElementById('app');
  
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);
  scene.fog = new THREE.FogExp2(0x1a1a2e, 0.02);
  
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 3, 8);
  camera.lookAt(0, 1.5, 0);
  
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  container.appendChild(renderer.domElement);
  
  // Lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambient);
  
  const sun = new THREE.DirectionalLight(0xfff8e7, 1.5);
  sun.position.set(10, 20, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 50;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  scene.add(sun);
  
  const fillLight = new THREE.DirectionalLight(0x88aaff, 0.5);
  fillLight.position.set(-10, 10, -10);
  scene.add(fillLight);
  
  // Supermarket fluorescent lights
  for (let x = -15; x <= 15; x += 10) {
    for (let z = -15; z <= 15; z += 10) {
      const light = new THREE.RectAreaLight(0xffffee, 5, 4, 4);
      light.position.set(x, 4.5, z);
      light.rotation.x = -Math.PI / 2;
      scene.add(light);
    }
  }
  
  clock = new THREE.Clock();
  
  window.addEventListener('resize', onResize);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============ CHARACTER SYSTEM ============
function createCharacter() {
  character = new THREE.Group();
  character.name = 'player';
  
  // Body
  const bodyData = CustomizationData.bodies[GameState.character.body];
  const bodyMat = new THREE.MeshStandardMaterial({ 
    color: GameState.character.colors.skin,
    roughness: 0.8,
    metalness: 0.1
  });
  
  let bodyGeo;
  if (bodyData.geometry === 'sphere') {
    bodyGeo = new THREE.SphereGeometry(0.5, 16, 16);
  } else {
    bodyGeo = new THREE.CapsuleGeometry(0.35, 1, 8, 16);
  }
  
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(bodyData.scale.x, bodyData.scale.y, bodyData.scale.z);
  body.position.y = bodyData.scale.y * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  character.add(body);
  character.userData.bodyMesh = body;
  
  // Head
  createHead();
  
  // Outfit
  createOutfit();
  
  // Accessory
  createAccessory();
  
  // Arms (simple)
  createArms();
  
  // Legs (simple)
  createLegs();
  
  scene.add(character);
  
  // Idle animation
  animateIdle();
}

function createHead() {
  const headData = CustomizationData.heads[GameState.character.head];
  const headGroup = new THREE.Group();
  headGroup.name = 'head';
  
  const headMat = new THREE.MeshStandardMaterial({ 
    color: GameState.character.colors.skin,
    roughness: 0.8,
    metalness: 0.1
  });
  
  const headGeo = new THREE.SphereGeometry(0.25, 16, 16);
  const head = new THREE.Mesh(headGeo, headMat);
  head.scale.setScalar(headData.scale);
  head.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y;
  head.castShadow = true;
  headGroup.add(head);
  
  // Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3 });
  const eyeGeo = new THREE.SphereGeometry(0.04, 8, 8);
  
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.08 * headData.scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0.22 * headData.scale);
  headGroup.add(leftEye);
  
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.08 * headData.scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0.22 * headData.scale);
  headGroup.add(rightEye);
  
  // Hair
  const hairMat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.hair, roughness: 0.9 });
  const hairGeo = new THREE.SphereGeometry(0.27 * headData.scale, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.05;
  hair.rotation.x = -Math.PI / 2;
  headGroup.add(hair);
  
  // Head accessory
  if (headData.accessory) {
    addHeadAccessory(headGroup, headData.accessory, headData.scale);
  }
  
  character.add(headGroup);
  character.userData.headGroup = headGroup;
  character.userData.headMesh = head;
}

function addHeadAccessory(headGroup, type, scale) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5 });
  
  switch(type) {
    case 'glasses':
      const frameGeo = new THREE.TorusGeometry(0.09 * scale, 0.01, 8, 16);
      const leftFrame = new THREE.Mesh(frameGeo, mat);
      leftFrame.position.set(-0.1 * scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0.25 * scale);
      leftFrame.rotation.y = Math.PI / 2;
      headGroup.add(leftFrame);
      
      const rightFrame = new THREE.Mesh(frameGeo, mat);
      rightFrame.position.set(0.1 * scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0.25 * scale);
      rightFrame.rotation.y = Math.PI / 2;
      headGroup.add(rightFrame);
      
      const bridgeGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.06 * scale, 8);
      const bridge = new THREE.Mesh(bridgeGeo, mat);
      bridge.position.set(0, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0.25 * scale);
      bridge.rotation.z = Math.PI / 2;
      headGroup.add(bridge);
      break;
      
    case 'cap':
      const capGeo = new THREE.CylinderGeometry(0.28 * scale, 0.26 * scale, 0.12, 16);
      const cap = new THREE.Mesh(capGeo, new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.7 }));
      cap.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.2;
      headGroup.add(cap);
      
      const brimGeo = new THREE.CylinderGeometry(0.32 * scale, 0.32 * scale, 0.02, 16);
      const brim = new THREE.Mesh(brimGeo, cap.material);
      brim.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.14;
      headGroup.add(brim);
      break;
      
    case 'headphones':
      const bandGeo = new THREE.TorusGeometry(0.3 * scale, 0.015, 8, 32, Math.PI);
      const band = new THREE.Mesh(bandGeo, mat);
      band.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.1;
      band.rotation.x = Math.PI / 2;
      headGroup.add(band);
      
      const leftEar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), mat);
      leftEar.position.set(-0.3 * scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0);
      leftEar.rotation.z = Math.PI / 2;
      headGroup.add(leftEar);
      
      const rightEar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16), mat);
      rightEar.position.set(0.3 * scale, 1.62 * CustomizationData.bodies[GameState.character.body].scale.y, 0);
      rightEar.rotation.z = Math.PI / 2;
      headGroup.add(rightEar);
      break;
      
    case 'hat':
      const hatGeo = new THREE.CylinderGeometry(0.3 * scale, 0.25 * scale, 0.3, 16);
      const hat = new THREE.Mesh(hatGeo, new THREE.MeshStandardMaterial({ color: 0x2c1810, roughness: 0.8 }));
      hat.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.3;
      headGroup.add(hat);
      
      const brim2Geo = new THREE.CylinderGeometry(0.4 * scale, 0.4 * scale, 0.03, 16);
      const brim2 = new THREE.Mesh(brim2Geo, hat.material);
      brim2.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.15;
      headGroup.add(brim2);
      break;
      
    case 'crown':
      const crownGeo = new THREE.ConeGeometry(0.2 * scale, 0.3, 5);
      const crown = new THREE.Mesh(crownGeo, new THREE.MeshStandardMaterial({ color: 0xffd700, metalness: 0.8, roughness: 0.2 }));
      crown.position.y = 1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.3;
      headGroup.add(crown);
      
      for (let i = 0; i < 5; i++) {
        const gem = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.03 * scale),
          new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xff0000, emissiveIntensity: 0.5 })
        );
        gem.position.set(
          Math.cos(i * Math.PI * 2 / 5) * 0.15 * scale,
          1.6 * CustomizationData.bodies[GameState.character.body].scale.y + 0.2,
          Math.sin(i * Math.PI * 2 / 5) * 0.15 * scale
        );
        headGroup.add(gem);
      }
      break;
  }
}

function createOutfit() {
  const outfitData = CustomizationData.outfits[GameState.character.outfit];
  const bodyScale = CustomizationData.bodies[GameState.character.body].scale;
  
  const outfitMat = new THREE.MeshStandardMaterial({ 
    color: outfitData.color,
    roughness: 0.7,
    metalness: 0.1
  });
  
  // Torso
  const torsoGeo = new THREE.CapsuleGeometry(0.36 * bodyScale.x, 0.8 * bodyScale.y, 8, 16);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 0.9 * bodyScale.y;
  torso.castShadow = true;
  character.add(torso);
  character.userData.torsoMesh = torso;
  
  // Sleeves
  const sleeveGeo = new THREE.CylinderGeometry(0.1 * bodyScale.x, 0.08 * bodyScale.x, 0.6 * bodyScale.y, 8);
  
  const leftSleeve = new THREE.Mesh(sleeveGeo, outfitMat);
  leftSleeve.position.set(-0.45 * bodyScale.x, 0.9 * bodyScale.y, 0);
  leftSleeve.rotation.z = Math.PI / 6;
  character.add(leftSleeve);
  
  const rightSleeve = new THREE.Mesh(sleeveGeo, outfitMat);
  rightSleeve.position.set(0.45 * bodyScale.x, 0.9 * bodyScale.y, 0);
  rightSleeve.rotation.z = -Math.PI / 6;
  character.add(rightSleeve);
}

function createAccessory() {
  const accData = CustomizationData.accessories[GameState.character.accessory];
  if (accData.type === 'none') return;
  
  const bodyScale = CustomizationData.bodies[GameState.character.body].scale;
  const accGroup = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.accessory, roughness: 0.5, metalness: 0.3 });
  
  switch(accData.type) {
    case 'backpack':
      const packGeo = new THREE.BoxGeometry(0.35 * bodyScale.x, 0.5 * bodyScale.y, 0.15 * bodyScale.z);
      const pack = new THREE.Mesh(packGeo, mat);
      pack.position.set(0, 0.9 * bodyScale.y, -0.5 * bodyScale.z);
      pack.castShadow = true;
      accGroup.add(pack);
      
      const strapGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8);
      const leftStrap = new THREE.Mesh(strapGeo, mat);
      leftStrap.position.set(-0.15 * bodyScale.x, 1.1 * bodyScale.y, -0.4 * bodyScale.z);
      leftStrap.rotation.x = -0.3;
      accGroup.add(leftStrap);
      
      const rightStrap = new THREE.Mesh(strapGeo, mat);
      rightStrap.position.set(0.15 * bodyScale.x, 1.1 * bodyScale.y, -0.4 * bodyScale.z);
      rightStrap.rotation.x = -0.3;
      accGroup.add(rightStrap);
      break;
      
    case 'bag':
      const bagGeo = new THREE.BoxGeometry(0.25, 0.3, 0.1);
      const bag = new THREE.Mesh(bagGeo, mat);
      bag.position.set(0.5 * bodyScale.x, 0.7 * bodyScale.y, 0.3 * bodyScale.z);
      bag.rotation.z = -0.2;
      bag.castShadow = true;
      accGroup.add(bag);
      
      const handleGeo = new THREE.TorusGeometry(0.1, 0.015, 8, 16, Math.PI);
      const handle = new THREE.Mesh(handleGeo, mat);
      handle.position.set(0.5 * bodyScale.x, 1.0 * bodyScale.y, 0.3 * bodyScale.z);
      handle.rotation.x = Math.PI / 2;
      accGroup.add(handle);
      break;
      
    case 'calculator':
      const calcGeo = new THREE.BoxGeometry(0.12, 0.18, 0.02);
      const calc = new THREE.Mesh(calcGeo, new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.3 }));
      calc.position.set(0.4 * bodyScale.x, 0.8 * bodyScale.y, 0.4 * bodyScale.z);
      calc.castShadow = true;
      accGroup.add(calc);
      
      const screenGeo = new THREE.PlaneGeometry(0.1, 0.14);
      const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ color: 0x00ff00 }));
      screen.position.set(0.4 * bodyScale.x, 0.8 * bodyScale.y, 0.42 * bodyScale.z);
      accGroup.add(screen);
      break;
      
    case 'charm':
      const charmGeo = new THREE.OctahedronGeometry(0.06);
      const charm = new THREE.Mesh(charmGeo, new THREE.MeshStandardMaterial({ 
        color: 0xffd700, emissive: 0xffd700, emissiveIntensity: 0.3, metalness: 0.9, roughness: 0.1 
      }));
      charm.position.set(-0.35 * bodyScale.x, 1.2 * bodyScale.y, 0.3 * bodyScale.z);
      charm.castShadow = true;
      accGroup.add(charm);
      character.userData.charm = charm;
      break;
      
    case 'skateboard':
      const boardGeo = new THREE.BoxGeometry(0.6, 0.03, 0.2);
      const board = new THREE.Mesh(boardGeo, new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 }));
      board.position.set(0, 0.15, 0);
      board.castShadow = true;
      accGroup.add(board);
      
      // Wheels
      const wheelGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 8);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
      [-0.25, 0.25].forEach(x => {
        [-0.08, 0.08].forEach(z => {
          const wheel = new THREE.Mesh(wheelGeo, wheelMat);
          wheel.position.set(x, 0.05, z);
          wheel.rotation.x = Math.PI / 2;
          board.add(wheel);
        });
      });
      break;
  }
  
  character.add(accGroup);
  character.userData.accessory = accGroup;
}

function createArms() {
  const bodyScale = CustomizationData.bodies[GameState.character.body].scale;
  const armMat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.skin, roughness: 0.8 });
  const armGeo = new THREE.CylinderGeometry(0.07 * bodyScale.x, 0.05 * bodyScale.x, 0.7 * bodyScale.y, 8);
  
  const leftArm = new THREE.Mesh(armGeo, armMat);
  leftArm.position.set(-0.45 * bodyScale.x, 1.0 * bodyScale.y, 0);
  leftArm.rotation.z = 0.3;
  leftArm.castShadow = true;
  character.add(leftArm);
  character.userData.leftArm = leftArm;
  
  const rightArm = new THREE.Mesh(armGeo, armMat);
  rightArm.position.set(0.45 * bodyScale.x, 1.0 * bodyScale.y, 0);
  rightArm.rotation.z = -0.3;
  rightArm.castShadow = true;
  character.add(rightArm);
  character.userData.rightArm = rightArm;
  
  // Hands
  const handGeo = new THREE.SphereGeometry(0.08 * bodyScale.x, 8, 8);
  const leftHand = new THREE.Mesh(handGeo, armMat);
  leftHand.position.set(-0.5 * bodyScale.x, 0.6 * bodyScale.y, 0.1);
  leftHand.scale.set(1, 0.8, 1);
  character.add(leftHand);
  character.userData.leftHand = leftHand;
  
  const rightHand = new THREE.Mesh(handGeo, armMat);
  rightHand.position.set(0.5 * bodyScale.x, 0.6 * bodyScale.y, 0.1);
  rightHand.scale.set(1, 0.8, 1);
  character.add(rightHand);
  character.userData.rightHand = rightHand;
}

function createLegs() {
  const bodyScale = CustomizationData.bodies[GameState.character.body].scale;
  const legMat = new THREE.MeshStandardMaterial({ 
    color: CustomizationData.outfits[GameState.character.outfit].color,
    roughness: 0.7
  });
  const legGeo = new THREE.CylinderGeometry(0.1 * bodyScale.x, 0.08 * bodyScale.x, 0.9 * bodyScale.y, 8);
  
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.15 * bodyScale.x, 0.45 * bodyScale.y, 0);
  leftLeg.castShadow = true;
  character.add(leftLeg);
  character.userData.leftLeg = leftLeg;
  
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.15 * bodyScale.x, 0.45 * bodyScale.y, 0);
  rightLeg.castShadow = true;
  character.add(rightLeg);
  character.userData.rightLeg = rightLeg;
  
  // Feet
  const footGeo = new THREE.BoxGeometry(0.15 * bodyScale.x, 0.05 * bodyScale.y, 0.25 * bodyScale.z);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5 });
  
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  leftFoot.position.set(-0.15 * bodyScale.x, 0.03 * bodyScale.y, 0.1 * bodyScale.z);
  character.add(leftFoot);
  
  const rightFoot = new THREE.Mesh(footGeo, footMat);
  rightFoot.position.set(0.15 * bodyScale.x, 0.03 * bodyScale.y, 0.1 * bodyScale.z);
  character.add(rightFoot);
}

function animateIdle() {
  if (!character) return;
  const time = clock.getElapsedTime();
  
  // Body sway
  character.rotation.y = Math.sin(time * 0.5) * 0.05;
  
  // Head bob
  if (character.userData.headGroup) {
    character.userData.headGroup.rotation.y = Math.sin(time * 0.7) * 0.1;
    character.userData.headGroup.position.y = Math.sin(time * 2) * 0.02;
  }
  
  // Arm swing
  if (character.userData.leftArm) {
    character.userData.leftArm.rotation.x = Math.sin(time * 2) * 0.2;
    character.userData.rightArm.rotation.x = Math.sin(time * 2 + Math.PI) * 0.2;
  }
  
  // Leg bounce
  if (character.userData.leftLeg) {
    character.userData.leftLeg.rotation.x = Math.sin(time * 2 + Math.PI) * 0.1;
    character.userData.rightLeg.rotation.x = Math.sin(time * 2) * 0.1;
  }
  
  // Charm spin
  if (character.userData.charm) {
    character.userData.charm.rotation.y = time;
    character.userData.charm.position.y = 1.2 + Math.sin(time * 3) * 0.05;
  }
}

// ============ SUPERMARKET ENVIRONMENT ============
function createSupermarket() {
  // Floor with supermarket texture feel
  const floorGeo = new THREE.PlaneGeometry(50, 50);
  const floorMat = new THREE.MeshStandardMaterial({ 
    color: 0xd4c4a8,
    roughness: 0.9,
    metalness: 0.05
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  
  // Floor tiles pattern
  for (let x = -25; x < 25; x += 2) {
    for (let z = -25; z < 25; z += 2) {
      if ((x + z) % 4 === 0) {
        const tileGeo = new THREE.PlaneGeometry(2, 2);
        const tileMat = new THREE.MeshStandardMaterial({ 
          color: 0xc4b498,
          roughness: 0.95
        });
        const tile = new THREE.Mesh(tileGeo, tileMat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(x + 1, 0.01, z + 1);
        tile.receiveShadow = true;
        scene.add(tile);
      }
    }
  }
  
  // Walls
  const wallMat = new THREE.MeshStandardMaterial({ 
    color: 0xf5f0e8,
    roughness: 0.8
  });
  
  // Back wall
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(50, 8), wallMat);
  backWall.position.set(0, 4, -25);
  backWall.receiveShadow = true;
  scene.add(backWall);
  
  // Side walls
  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(50, 8), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-25, 4, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);
  
  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(50, 8), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(25, 4, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);
  
  // Shelves
  createShelves();
  
  // Checkout counter
  createCheckout();
  
  // Entrance
  createEntrance();
  
  // Decorations
  createDecorations();
}

function createShelves() {
  const shelfMat = new THREE.MeshStandardMaterial({ 
    color: 0x8b4513,
    roughness: 0.8
  });
  
  const shelfPositions = [
    // Aisles
    { x: -12, z: -10, w: 3, h: 3, d: 1, rot: 0 },
    { x: -12, z: 2, w: 3, h: 3, d: 1, rot: 0 },
    { x: -4, z: -10, w: 3, h: 3, d: 1, rot: 0 },
    { x: -4, z: 2, w: 3, h: 3, d: 1, rot: 0 },
    { x: 4, z: -10, w: 3, h: 3, d: 1, rot: 0 },
    { x: 4, z: 2, w: 3, h: 3, d: 1, rot: 0 },
    { x: 12, z: -10, w: 3, h: 3, d: 1, rot: 0 },
    { x: 12, z: 2, w: 3, h: 3, d: 1, rot: 0 },
    // Wall shelves
    { x: 0, z: -22, w: 30, h: 3, d: 0.8, rot: 0 },
    { x: 0, z: 22, w: 30, h: 3, d: 0.8, rot: 0 },
    { x: -22, z: 0, w: 0.8, h: 3, d: 30, rot: 0 },
    { x: 22, z: 0, w: 0.8, h: 3, d: 30, rot: 0 },
  ];
  
  shelfPositions.forEach((pos, i) => {
    const shelfGeo = new THREE.BoxGeometry(pos.w, pos.h, pos.d);
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.position.set(pos.x, pos.h / 2, pos.z);
    shelf.rotation.y = pos.rot;
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    shelf.userData.isShelf = true;
    shelf.userData.shelfId = i;
    scene.add(shelf);
    GameState.shelves.push(shelf);
    
    // Add products to shelves
    addProductsToShelf(shelf, pos, i);
  });
}

function addProductsToShelf(shelf, pos, shelfId) {
  const productsPerShelf = 6;
  const spacing = pos.w / (productsPerShelf + 1);
  
  for (let i = 0; i < productsPerShelf; i++) {
    const productData = ProductData[(shelfId * productsPerShelf + i) % ProductData.length];
    const x = pos.x - pos.w / 2 + spacing * (i + 1);
    const y = pos.h / 2 + 0.3;
    const z = pos.z + (pos.d / 2 + 0.2) * (pos.rot === 0 ? 1 : 0);
    const z2 = pos.z + (pos.d / 2 + 0.2) * (pos.rot === 0 ? -1 : 0);
    
    createProductMesh(productData, x, y, z);
    if (pos.d > 0.9) createProductMesh(productData, x, y, z2);
  }
}

function createProductMesh(data, x, y, z) {
  const colors = [
    new THREE.Color(data.color),
    new THREE.Color(data.color).multiplyScalar(0.8),
    new THREE.Color(data.color).multiplyScalar(1.2)
  ];
  
  const geo = new THREE.BoxGeometry(0.3, 0.4, 0.2);
  const mats = colors.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
  const product = new THREE.Mesh(geo, mats);
  product.position.set(x, y, z);
  product.castShadow = true;
  product.userData = { ...data, interactable: true };
  scene.add(product);
  GameState.products.push(product);
}

function createCheckout() {
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, roughness: 0.7 });
  const counterGeo = new THREE.BoxGeometry(6, 1.2, 2);
  const counter = new THREE.Mesh(counterGeo, counterMat);
  counter.position.set(0, 0.6, 18);
  counter.castShadow = true;
  counter.receiveShadow = true;
  scene.add(counter);
  
  // Cash register
  const registerGeo = new THREE.BoxGeometry(0.5, 0.4, 0.4);
  const registerMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5, roughness: 0.3 });
  const register = new THREE.Mesh(registerGeo, registerMat);
  register.position.set(-1.5, 1.4, 18);
  register.castShadow = true;
  scene.add(register);
  
  // Screen
  const screenGeo = new THREE.PlaneGeometry(0.3, 0.2);
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(-1.5, 1.5, 18.21);
  scene.add(screen);
  
  // Conveyor belt
  const beltGeo = new THREE.BoxGeometry(3, 0.05, 0.8);
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });
  const belt = new THREE.Mesh(beltGeo, beltMat);
  belt.position.set(0, 1.25, 17);
  scene.add(belt);
  
  // Queue line markers
  for (let i = 1; i <= 4; i++) {
    const markerGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.05, 8);
    const markerMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, emissive: 0xff6b35, emissiveIntensity: 0.3 });
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set(-2.5 + i * 1.2, 0.03, 15);
    scene.add(marker);
  }
  
  GameState.checkoutPos = new THREE.Vector3(0, 0, 18);
}

function createEntrance() {
  // Automatic doors
  const doorMat = new THREE.MeshStandardMaterial({ 
    color: 0x88aaff, 
    metalness: 0.8, 
    roughness: 0.1,
    transparent: true,
    opacity: 0.3
  });
  
  const doorGeo = new THREE.BoxGeometry(2.5, 3, 0.1);
  
  const leftDoor = new THREE.Mesh(doorGeo, doorMat);
  leftDoor.position.set(-1.25, 1.5, -24.9);
  scene.add(leftDoor);
  
  const rightDoor = new THREE.Mesh(doorGeo, doorMat);
  rightDoor.position.set(1.25, 1.5, -24.9);
  scene.add(rightDoor);
  
  // Welcome mat
  const matGeo = new THREE.PlaneGeometry(4, 1.5);
  const matMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.9 });
  const mat = new THREE.Mesh(matGeo, matMat);
  mat.rotation.x = -Math.PI / 2;
  mat.position.set(0, 0.02, -23);
  scene.add(mat);
  
  // "EINGANG" sign
  const signGeo = new THREE.PlaneGeometry(3, 0.5);
  const signMat = new THREE.MeshBasicMaterial({ color: 0xff6b35, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 5, -24);
  scene.add(sign);
}

function createDecorations() {
  // Shopping carts near entrance
  for (let i = 0; i < 3; i++) {
    createShoppingCart(-3 + i * 2.5, 0, -20);
  }
  
  // Plants
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const r = 20;
    createPlant(Math.cos(angle) * r, 0, Math.sin(angle) * r);
  }
  
  // Ceiling lights
  for (let x = -20; x <= 20; x += 10) {
    for (let z = -20; z <= 20; z += 10) {
      const lightGeo = new THREE.BoxGeometry(2, 0.1, 0.5);
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffffee });
      const light = new THREE.Mesh(lightGeo, lightMat);
      light.position.set(x, 4.9, z);
      scene.add(light);
      
      // Point light
      const pl = new THREE.PointLight(0xffffee, 0.5, 15);
      pl.position.set(x, 4.8, z);
      scene.add(pl);
    }
  }
  
  // Promotional stands
  createPromoStand(-15, 0, 15, '🍎', '#e53935');
  createPromoStand(15, 0, 15, '🍞', '#d4a574');
  createPromoStand(-15, 0, -15, '🥛', '#fff');
  createPromoStand(15, 0, -15, '🥕', '#ff9800');
}

function createShoppingCart(x, y, z) {
  const cartMat = new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.7, roughness: 0.3 });
  const cart = new THREE.Group();
  
  // Basket
  const basketGeo = new THREE.BoxGeometry(0.8, 0.5, 0.5);
  const basket = new THREE.Mesh(basketGeo, cartMat);
  basket.position.y = 0.4;
  cart.add(basket);
  
  // Handle
  const handleGeo = new THREE.TorusGeometry(0.2, 0.02, 8, 16, Math.PI);
  const handle = new THREE.Mesh(handleGeo, cartMat);
  handle.position.y = 0.9;
  handle.rotation.x = Math.PI / 2;
  cart.add(handle);
  
  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
  [-0.3, 0.3].forEach(x => {
    [-0.2, 0.2].forEach(z => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(x, 0.08, z);
      wheel.rotation.x = Math.PI / 2;
      cart.add(wheel);
    });
  });
  
  cart.position.set(x, y, z);
  scene.add(cart);
}

function createPlant(x, y, z) {
  const potGeo = new THREE.CylinderGeometry(0.2, 0.15, 0.3, 8);
  const potMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 });
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.position.set(x, 0.15, z);
  pot.castShadow = true;
  scene.add(pot);
  
  // Leaves
  for (let i = 0; i < 5; i++) {
    const leafGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.7 });
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(
      x + (Math.random() - 0.5) * 0.3,
      0.4 + i * 0.15,
      z + (Math.random() - 0.5) * 0.3
    );
    leaf.scale.set(1, 0.5, 1);
    leaf.castShadow = true;
    scene.add(leaf);
  }
}

function createPromoStand(x, y, z, emoji, color) {
  const standMat = new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.8 });
  const baseGeo = new THREE.CylinderGeometry(0.6, 0.8, 0.5, 8);
  const base = new THREE.Mesh(baseGeo, standMat);
  base.position.set(x, 0.25, z);
  base.castShadow = true;
  scene.add(base);
  
  const topGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.1, 16);
  const top = new THREE.Mesh(topGeo, standMat);
  top.position.set(x, 0.65, z);
  scene.add(top);
  
  // Products on stand
  for (let i = 0; i < 4; i++) {
    const prodGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const prodMat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.5 });
    const prod = new THREE.Mesh(prodGeo, prodMat);
    const angle = (i / 4) * Math.PI * 2;
    prod.position.set(x + Math.cos(angle) * 0.4, 0.85, z + Math.sin(angle) * 0.4);
    prod.castShadow = true;
    scene.add(prod);
  }
  
  // Sign
  const signGeo = new THREE.PlaneGeometry(1, 0.5);
  const signMat = new THREE.MeshBasicMaterial({ color: 0xff6b35, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(x, 1.2, z + 0.8);
  sign.rotation.y = -Math.PI / 4;
  scene.add(sign);
}

// ============ CUSTOMER SYSTEM ============
function spawnCustomer() {
  if (GameState.customer) return;
  
  const customer = new THREE.Group();
  customer.name = 'customer';
  
  // Simple customer body
  const bodyMat = new THREE.MeshStandardMaterial({ color: getRandomSkinColor(), roughness: 0.8 });
  const bodyGeo = new THREE.CapsuleGeometry(0.3, 1, 8, 16);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1;
  body.castShadow = true;
  customer.add(body);
  
  // Head
  const headGeo = new THREE.SphereGeometry(0.2, 16, 16);
  const head = new THREE.Mesh(headGeo, bodyMat);
  head.position.y = 1.8;
  head.castShadow = true;
  customer.add(head);
  
  // Random outfit color
  const outfitColors = ['#e53935', '#1976d2', '#7b1fa2', '#f57f17', '#2e7d32', '#5d4037'];
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitColors[Math.floor(Math.random() * outfitColors.length)], roughness: 0.7 });
  const torsoGeo = new THREE.CapsuleGeometry(0.3, 0.6, 8, 16);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 1.1;
  customer.add(torso);
  
  // Position at checkout queue
  const queuePos = GameState.cart.length % 4;
  customer.position.set(-2.5 + queuePos * 1.2, 0, 15 - GameState.cart.length * 1.5);
  customer.userData.targetPos = new THREE.Vector3(0, 0, 18);
  customer.userData.state = 'queue';
  customer.userData.waitTime = 0;
  
  scene.add(customer);
  GameState.customer = customer;
  
  // Generate math problem for this customer
  generateMathProblem();
  showCustomerBubble();
}

function getRandomSkinColor() {
  const colors = ['#fdbe8c', '#e8c4a0', '#d4a574', '#c68642', '#8d5524', '#5d4037'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function generateMathProblem() {
  const level = GameState.level;
  let a, b, op, answer;
  
  if (level === 1) {
    a = Math.floor(Math.random() * 10) + 1;
    b = Math.floor(Math.random() * 10) + 1;
    op = '+';
    answer = a + b;
  } else if (level === 2) {
    a = Math.floor(Math.random() * 20) + 1;
    b = Math.floor(Math.random() * 20) + 1;
    op = Math.random() > 0.5 ? '+' : '-';
    answer = op === '+' ? a + b : a - b;
  } else if (level === 3) {
    a = Math.floor(Math.random() * 12) + 1;
    b = Math.floor(Math.random() * 12) + 1;
    op = '×';
    answer = a * b;
  } else {
    a = Math.floor(Math.random() * 20) + 5;
    b = Math.floor(Math.random() * 10) + 2;
    op = Math.random() > 0.5 ? '+' : (Math.random() > 0.5 ? '-' : '×');
    if (op === '+') answer = a + b;
    else if (op === '-') answer = a - b;
    else answer = a * b;
  }
  
  GameState.mathProblem = { a, b, op, answer, customer: GameState.customer };
}

function showCustomerBubble() {
  if (!GameState.customer || !GameState.mathProblem) return;
  
  const bubble = document.createElement('div');
  bubble.className = 'customer-bubble';
  bubble.innerHTML = `
    <strong>Kunde:</strong><br>
    "Ich kaufe ${GameState.cart.length + 1} Artikel.<br>
    ${GameState.mathProblem.a} ${GameState.mathProblem.op} ${GameState.mathProblem.b} = ?"
  `;
  bubble.style.left = '50%';
  bubble.style.top = '150px';
  bubble.style.transform = 'translateX(-50%)';
  document.getElementById('notificationArea').appendChild(bubble);
  
  setTimeout(() => bubble.remove(), 5000);
}

function showNotification(message, isError = false) {
  const area = document.getElementById('notificationArea');
  const notif = document.createElement('div');
  notif.className = 'notification' + (isError ? ' error' : '');
  notif.textContent = message;
  area.appendChild(notif);
  setTimeout(() => {
    notif.style.animation = 'slideUp 0.3s ease-out reverse';
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}

// ============ GAME LOGIC ============
function startGame() {
  GameState.currentScreen = 'game';
  document.getElementById('menuOverlay').classList.add('hidden');
  document.getElementById('gameHud').classList.remove('hidden');
  
  // Position character at entrance
  character.position.set(0, 0, -20);
  camera.position.set(0, 5, -12);
  camera.lookAt(0, 1.5, -18);
  
  // Spawn first customer
  setTimeout(spawnCustomer, 2000);
  
  updateHUD();
}

function updateHUD() {
  document.getElementById('hudMoney').textContent = `€${GameState.money.toFixed(2)}`;
  document.getElementById('hudLevel').textContent = GameState.level;
  document.getElementById('hudXP').textContent = `${GameState.xp}/${GameState.level * 100}`;
  document.getElementById('hudCart').textContent = `${GameState.cart.length}/${GameState.maxCart}`;
}

function updateCharacterPosition() {
  if (GameState.currentScreen !== 'game') return;
  
  const speed = 0.1 + (GameState.stats.speed / 10) * 0.1;
  const move = new THREE.Vector3();
  
  if (GameState.keys.w || GameState.keys.ArrowUp) move.z -= 1;
  if (GameState.keys.s || GameState.keys.ArrowDown) move.z += 1;
  if (GameState.keys.a || GameState.keys.ArrowLeft) move.x -= 1;
  if (GameState.keys.d || GameState.keys.ArrowRight) move.x += 1;
  
  if (move.length() > 0) {
    move.normalize().multiplyScalar(speed);
    
    // Rotate character to face movement direction
    const targetAngle = Math.atan2(move.x, move.z);
    character.rotation.y = THREE.MathUtils.lerp(character.rotation.y, targetAngle, 0.15);
    
    // Animate walking
    const time = clock.getElapsedTime() * 10;
    character.userData.leftArm.rotation.x = Math.sin(time) * 0.5;
    character.userData.rightArm.rotation.x = Math.sin(time + Math.PI) * 0.5;
    character.userData.leftLeg.rotation.x = Math.sin(time + Math.PI) * 0.4;
    character.userData.rightLeg.rotation.x = Math.sin(time) * 0.4;
    character.position.y = Math.abs(Math.sin(time)) * 0.05;
    
    // Check collisions
    const newPos = character.position.clone().add(move);
    if (checkCollisions(newPos)) {
      character.position.copy(newPos);
    }
    
    // Update camera to follow
    const camTarget = new THREE.Vector3().copy(character.position);
    camTarget.y += 3;
    camera.position.lerp(camTarget, 0.08);
    camera.lookAt(character.position.x, 1.5, character.position.z);
  } else {
    // Idle animation
    animateIdle();
    character.position.y = 0;
  }
  
  // Check product pickup
  checkProductPickup();
  
  // Check checkout interaction
  checkCheckout();
  
  // Update customer
  updateCustomer();
}

function checkCollisions(newPos) {
  // Wall boundaries
  if (newPos.x < -23 || newPos.x > 23 || newPos.z < -23 || newPos.z > 23) return false;
  
  // Shelf collisions
  for (const shelf of GameState.shelves) {
    const box = new THREE.Box3().setFromObject(shelf).expandByScalar(0.5);
    if (box.containsPoint(newPos)) return false;
  }
  
  return true;
}

function checkProductPickup() {
  const charPos = character.position;
  for (let i = GameState.products.length - 1; i >= 0; i--) {
    const product = GameState.products[i];
    if (product.userData.interactable && charPos.distanceTo(product.position) < 1.5) {
      if (GameState.cart.length < GameState.maxCart) {
        GameState.cart.push(product.userData);
        showNotification(`🛒 ${product.userData.name} hinzugefügt! (${product.userData.price.toFixed(2)}€)`);
        scene.remove(product);
        GameState.products.splice(i, 1);
        updateHUD();
      } else {
        showNotification('Warenkorb voll! Zur Kasse gehen.', true);
      }
      break;
    }
  }
}

function checkCheckout() {
  if (GameState.cart.length === 0) return;
  
  const dist = character.position.distanceTo(GameState.checkoutPos);
  if (dist < 2) {
    // At checkout - trigger math problem
    if (!GameState.mathProblem || GameState.mathProblem.solved) {
      generateMathProblem();
      showMathOverlay();
    }
  }
}

function showMathOverlay() {
  if (!GameState.mathProblem) return;
  document.getElementById('mathOverlay').classList.remove('hidden');
  document.getElementById('mathProblem').innerHTML = `
    <span class="number">${GameState.mathProblem.a}</span> ${GameState.mathProblem.op} 
    <span class="number">${GameState.mathProblem.b}</span> = ?
  `;
  document.getElementById('answerInput').value = '';
  document.getElementById('answerInput').className = 'answer-input';
  document.getElementById('answerInput').focus();
  document.getElementById('mathFeedback').textContent = '';
}

function hideMathOverlay() {
  document.getElementById('mathOverlay').classList.add('hidden');
}

function submitAnswer() {
  const input = document.getElementById('answerInput');
  const answer = parseInt(input.value);
  const feedback = document.getElementById('mathFeedback');
  
  if (isNaN(answer)) {
    input.className = 'answer-input wrong';
    feedback.textContent = 'Bitte eine Zahl eingeben!';
    feedback.style.color = '#f87171';
    return;
  }
  
  if (answer === GameState.mathProblem.answer) {
    input.className = 'answer-input correct';
    feedback.textContent = '✅ Richtig!';
    feedback.style.color = '#4ade80';
    
    // Calculate earnings
    let total = 0;
    GameState.cart.forEach(item => total += item.price);
    const bonus = 1 + (GameState.stats.math / 20);
    const earned = Math.round(total * bonus * 100) / 100;
    
    GameState.money += earned;
    GameState.xp += 10 + GameState.level * 2;
    
    if (GameState.xp >= GameState.level * 100) {
      GameState.level++;
      GameState.xp -= (GameState.level - 1) * 100;
      showNotification(`🎉 Level Up! Jetzt Level ${GameState.level}`);
    }
    
    showNotification(`✅ Kasse: €${earned.toFixed(2)} verdient! (Bonus: ${(bonus * 100 - 100).toFixed(0)}%)`);
    GameState.cart = [];
    GameState.mathProblem.solved = true;
    GameState.customer = null;
    
    updateHUD();
    hideMathOverlay();
    
    // Spawn next customer
    setTimeout(spawnCustomer, 3000);
  } else {
    input.className = 'answer-input wrong';
    feedback.textContent = `❌ Falsch! Richtig: ${GameState.mathProblem.answer}`;
    feedback.style.color = '#f87171';
    GameState.money = Math.max(0, GameState.money - 1);
    updateHUD();
  }
}

function updateCustomer() {
  if (!GameState.customer) return;
  
  const cust = GameState.customer;
  const speed = 0.05;
  
  if (cust.userData.state === 'queue') {
    const target = cust.userData.targetPos;
    const dir = new THREE.Vector3().subVectors(target, cust.position);
    const dist = dir.length();
    
    if (dist > 0.5) {
      dir.normalize().multiplyScalar(speed);
      cust.position.add(dir);
    } else {
      cust.userData.state = 'waiting';
      cust.userData.waitTime = 0;
    }
  } else if (cust.userData.state === 'waiting') {
    cust.userData.waitTime += 1/60;
    if (cust.userData.waitTime > 10) {
      // Customer leaves
      scene.remove(cust);
      GameState.customer = null;
      showNotification('😞 Kunde ging weg...', true);
    }
  }
}

// ============ UI & CUSTOMIZATION ============
function setupUI() {
  // Menu buttons
  document.getElementById('btnPlay').onclick = startGame;
  document.getElementById('btnCustomize').onclick = () => showScreen('customize');
  document.getElementById('btnStats').onclick = () => showScreen('stats');
  
  // Customize
  document.getElementById('btnSaveChar').onclick = () => {
    saveCharacter();
    showScreen('menu');
  };
  
  // Stats
  document.getElementById('btnBackFromStats').onclick = () => showScreen('menu');
  
  // Math overlay
  document.getElementById('btnSubmitAnswer').onclick = submitAnswer;
  document.getElementById('answerInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') submitAnswer();
  });
  
  // Build customization grids
  buildCustomizationGrid('bodyOptions', CustomizationData.bodies, 'body');
  buildCustomizationGrid('headOptions', CustomizationData.heads, 'head');
  buildCustomizationGrid('outfitOptions', CustomizationData.outfits, 'outfit');
  buildCustomizationGrid('accessoryOptions', CustomizationData.accessories, 'accessory');
  
  // Update previews
  updateMenuPreview();
  updateCustomizePreview();
  updateStatsDisplay();
}

function showScreen(screen) {
  document.querySelectorAll('.overlay').forEach(o => o.classList.add('hidden'));
  document.getElementById(screen + 'Overlay').classList.remove('hidden');
  GameState.currentScreen = screen;
  
  if (screen === 'customize') updateCustomizePreview();
  if (screen === 'stats') updateStatsDisplay();
}

function buildCustomizationGrid(containerId, options, type) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  
  options.forEach((opt, i) => {
    const div = document.createElement('div');
    div.className = 'custom-option' + (GameState.character[type] === i ? ' selected' : '');
    div.dataset.index = i;
    div.dataset.type = type;
    
    // Create preview icon using canvas
    const canvas = document.createElement('canvas');
    canvas.width = 60;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    drawOptionIcon(ctx, opt, type);
    
    div.innerHTML = `<img src="${canvas.toDataURL()}" alt="${opt.name}"><span>${opt.name}</span>`;
    div.onclick = () => selectOption(type, i);
    container.appendChild(div);
  });
}

function drawOptionIcon(ctx, opt, type) {
  ctx.clearRect(0, 0, 60, 60);
  ctx.save();
  ctx.translate(30, 30);
  
  if (type === 'body') {
    ctx.fillStyle = '#fdbe8c';
    if (opt.geometry === 'sphere') {
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(-15, -20, 30, 40, 15);
      ctx.fill();
    }
  } else if (type === 'head') {
    ctx.fillStyle = '#fdbe8c';
    ctx.beginPath();
    ctx.arc(0, -5, 18, 0, Math.PI * 2);
    ctx.fill();
    if (opt.accessory === 'glasses') {
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-8, -5, 8, 0, Math.PI * 2);
      ctx.arc(8, -5, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(0, -5);
      ctx.stroke();
    } else if (opt.accessory === 'cap') {
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(-18, -18);
      ctx.lineTo(18, -18);
      ctx.lineTo(15, -28);
      ctx.lineTo(-15, -28);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-20, -18);
      ctx.lineTo(20, -18);
      ctx.lineTo(20, -16);
      ctx.lineTo(-20, -16);
      ctx.closePath();
      ctx.fill();
    }
  } else if (type === 'outfit') {
    ctx.fillStyle = opt.color;
    ctx.beginPath();
    ctx.roundRect(-15, -10, 30, 35, 8);
    ctx.fill();
    // Sleeves
    ctx.beginPath();
    ctx.roundRect(-22, -5, 10, 20, 5);
    ctx.roundRect(12, -5, 10, 20, 5);
    ctx.fill();
  } else if (type === 'accessory') {
    if (opt.type === 'backpack') {
      ctx.fillStyle = '#ffd700';
      ctx.fillRect(-12, -5, 15, 25);
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(-12, 0); ctx.lineTo(-20, 10); ctx.lineTo(-20, 15); ctx.lineTo(-12, 5); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(3, 0); ctx.lineTo(11, 10); ctx.lineTo(11, 15); ctx.lineTo(3, 5); ctx.fill();
    } else if (opt.type === 'bag') {
      ctx.fillStyle = '#2e7d32';
      ctx.fillRect(-10, -5, 18, 18);
      ctx.beginPath();
      ctx.arc(-1, 5, 8, 0, Math.PI);
      ctx.stroke();
    } else if (opt.type === 'calculator') {
      ctx.fillStyle = '#333';
      ctx.fillRect(-8, -10, 16, 20);
      ctx.fillStyle = '#0f0';
      ctx.fillRect(-6, -8, 12, 14);
      ctx.fillStyle = '#000';
      ctx.font = '10px monospace';
      ctx.fillText('123', -4, 2);
    } else if (opt.type === 'charm') {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
    } else if (opt.type === 'skateboard') {
      ctx.fillStyle = '#8b4513';
      ctx.fillRect(-20, -5, 40, 10);
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.ellipse(-15, 5, 5, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(15, 5, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  
  ctx.restore();
}

function selectOption(type, index) {
  GameState.character[type] = index;
  
  // Update UI
  document.querySelectorAll(`[data-type="${type}"]`).forEach(el => {
    el.classList.toggle('selected', parseInt(el.dataset.index) === index);
  });
  
  // Update stats display
  updateStatsFromCustomization();
  
  // Recreate character
  scene.remove(character);
  createCharacter();
  updateMenuPreview();
  updateCustomizePreview();
}

function updateStatsFromCustomization() {
  let speed = 5, math = 5, luck = 5;
  
  const bodyStats = CustomizationData.bodies[GameState.character.body].stats;
  const headStats = CustomizationData.heads[GameState.character.head].stats;
  const outfitStats = CustomizationData.outfits[GameState.character.outfit].stats;
  const accStats = CustomizationData.accessories[GameState.character.accessory].stats;
  
  speed += bodyStats.speed + headStats.speed + outfitStats.speed + accStats.speed;
  math += bodyStats.math + headStats.math + outfitStats.math + accStats.math;
  luck += bodyStats.luck + headStats.luck + outfitStats.luck + accStats.luck;
  
  GameState.stats = {
    speed: Math.max(1, Math.min(10, speed)),
    math: Math.max(1, Math.min(10, math)),
    luck: Math.max(1, Math.min(10, luck))
  };
  
  document.getElementById('statSpeed').textContent = GameState.stats.speed;
  document.getElementById('statMath').textContent = GameState.stats.math;
  document.getElementById('statLuck').textContent = GameState.stats.luck;
}

function updateMenuPreview() {
  const container = document.getElementById('menuCharPreview');
  renderCharacterPreview(container, true);
}

function updateCustomizePreview() {
  const container = document.getElementById('customizeCharPreview');
  renderCharacterPreview(container, false);
}

function renderCharacterPreview(container, small) {
  // Create a mini Three.js scene for preview
  if (container._renderer) {
    container._renderer.dispose();
    container.innerHTML = '';
  }
  
  const width = small ? 150 : 200;
  const height = small ? 150 : 200;
  
  const previewScene = new THREE.Scene();
  previewScene.background = new THREE.Color(0x1a1a2e);
  
  const previewCamera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  previewCamera.position.set(0, 1.5, 3);
  previewCamera.lookAt(0, 1.5, 0);
  
  const previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  previewRenderer.setSize(width, height);
  previewRenderer.shadowMap.enabled = true;
  container.appendChild(previewRenderer.domElement);
  container._renderer = previewRenderer;
  
  // Lights
  previewScene.add(new THREE.AmbientLight(0xffffff, 0.8));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(2, 5, 3);
  dirLight.castShadow = true;
  previewScene.add(dirLight);
  
  // Create preview character
  const previewChar = createPreviewCharacter();
  previewScene.add(previewChar);
  
  // Animate
  let previewTime = 0;
  function renderPreview() {
    previewTime += 0.016;
    previewChar.rotation.y = Math.sin(previewTime * 0.5) * 0.3;
    if (previewChar.userData.headGroup) {
      previewChar.userData.headGroup.rotation.y = Math.sin(previewTime * 0.7) * 0.2;
    }
    previewRenderer.render(previewScene, previewCamera);
    container._animId = requestAnimationFrame(renderPreview);
  }
  renderPreview();
}

function createPreviewCharacter() {
  const group = new THREE.Group();
  
  const bodyData = CustomizationData.bodies[GameState.character.body];
  const bodyMat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.skin, roughness: 0.8 });
  let bodyGeo;
  if (bodyData.geometry === 'sphere') bodyGeo = new THREE.SphereGeometry(0.5, 16, 16);
  else bodyGeo = new THREE.CapsuleGeometry(0.35, 1, 8, 16);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.scale.set(bodyData.scale.x, bodyData.scale.y, bodyData.scale.z);
  body.position.y = bodyData.scale.y * 0.5;
  group.add(body);
  
  // Head
  const headData = CustomizationData.heads[GameState.character.head];
  const headGroup = new THREE.Group();
  const headMat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.skin, roughness: 0.8 });
  const headGeo = new THREE.SphereGeometry(0.25, 16, 16);
  const head = new THREE.Mesh(headGeo, headMat);
  head.scale.setScalar(headData.scale);
  head.position.y = 1.6 * bodyData.scale.y;
  headGroup.add(head);
  
  // Hair
  const hairMat = new THREE.MeshStandardMaterial({ color: GameState.character.colors.hair, roughness: 0.9 });
  const hairGeo = new THREE.SphereGeometry(0.27 * headData.scale, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const hair = new THREE.Mesh(hairGeo, hairMat);
  hair.position.y = 1.6 * bodyData.scale.y + 0.05;
  hair.rotation.x = -Math.PI / 2;
  headGroup.add(hair);
  
  if (headData.accessory) addHeadAccessory(headGroup, headData.accessory, headData.scale);
  
  group.add(headGroup);
  group.userData.headGroup = headGroup;
  
  // Outfit
  const outfitData = CustomizationData.outfits[GameState.character.outfit];
  const outfitMat = new THREE.MeshStandardMaterial({ color: outfitData.color, roughness: 0.7 });
  const torsoGeo = new THREE.CapsuleGeometry(0.36 * bodyData.scale.x, 0.8 * bodyData.scale.y, 8, 16);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 0.9 * bodyData.scale.y;
  group.add(torso);
  
  return group;
}

function saveCharacter() {
  localStorage.setItem('supermarket_character', JSON.stringify({
    character: GameState.character,
    stats: GameState.stats
  }));
  showNotification('💾 Charakter gespeichert!');
}

function loadCharacterData() {
  const saved = localStorage.getItem('supermarket_character');
  if (saved) {
    const data = JSON.parse(saved);
    GameState.character = data.character;
    GameState.stats = data.stats;
  }
}

function updateStatsDisplay() {
  const content = document.getElementById('statsContent');
  content.innerHTML = `
    <div style="margin-bottom: 1rem;"><strong>💰 Geld:</strong> €${GameState.money.toFixed(2)}</div>
    <div style="margin-bottom: 1rem;"><strong>📈 Level:</strong> ${GameState.level}</div>
    <div style="margin-bottom: 1rem;"><strong>⭐ XP:</strong> ${GameState.xp}/${GameState.level * 100}</div>
    <div style="margin-bottom: 1rem;"><strong>🏃 Geschwindigkeit:</strong> ${GameState.stats.speed}/10</div>
    <div style="margin-bottom: 1rem;"><strong>🧮 Mathe Bonus:</strong> ${GameState.stats.math}/10</div>
    <div style="margin-bottom: 1rem;"><strong>🍀 Glück:</strong> ${GameState.stats.luck}/10</div>
    <div style="margin-bottom: 1rem;"><strong>🛒 Warenkorb:</strong> ${GameState.cart.length}/${GameState.maxCart}</div>
    <hr style="border-color: #3a3a5a; margin: 1rem 0;">
    <div><strong>Charakter:</strong></div>
    <div>Körper: ${CustomizationData.bodies[GameState.character.body].name}</div>
    <div>Kopf: ${CustomizationData.heads[GameState.character.head].name}</div>
    <div>Outfit: ${CustomizationData.outfits[GameState.character.outfit].name}</div>
    <div>Accessoire: ${CustomizationData.accessories[GameState.character.accessory].name}</div>
  `;
}

// ============ EVENT LISTENERS ============
function setupEventListeners() {
  document.addEventListener('keydown', (e) => {
    if (GameState.keys.hasOwnProperty(e.key)) GameState.keys[e.key] = true;
    if (e.key === 'Escape' && GameState.currentScreen === 'game') {
      showScreen('menu');
      document.getElementById('gameHud').classList.add('hidden');
      GameState.currentScreen = 'menu';
    }
  });
  
  document.addEventListener('keyup', (e) => {
    if (GameState.keys.hasOwnProperty(e.key)) GameState.keys[e.key] = false;
  });
  
  // Touch controls for mobile
  let touchStart = null;
  renderer.domElement.addEventListener('touchstart', (e) => {
    touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  });
  
  renderer.domElement.addEventListener('touchmove', (e) => {
    if (!touchStart) return;
    const dx = e.touches[0].clientX - touchStart.x;
    const dy = e.touches[0].clientY - touchStart.y;
    
    if (Math.abs(dx) > Math.abs(dy)) {
      GameState.keys.ArrowLeft = dx < -10;
      GameState.keys.ArrowRight = dx > 10;
    } else {
      GameState.keys.ArrowUp = dy < -10;
      GameState.keys.ArrowDown = dy > 10;
    }
  });
  
  renderer.domElement.addEventListener('touchend', () => {
    touchStart = null;
    GameState.keys.ArrowLeft = GameState.keys.ArrowRight = GameState.keys.ArrowUp = GameState.keys.ArrowDown = false;
  });
}

// ============ ANIMATION LOOP ============
function animate() {
  requestAnimationFrame(animate);
  
  const delta = clock.getDelta();
  
  if (GameState.currentScreen === 'game') {
    updateCharacterPosition();
  }
  
  renderer.render(scene, camera);
}

// ============ START ============
init();