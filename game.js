// Supermarkt Simulator - Fixed Loading System
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============ GAME STATE ============
const GameState = {
  currentScreen: 'mainMenu',
  isPaused: false,
  character: {
    height: 1.75, headSize: 0.24, torsoHeight: 0.65, legLength: 0.85,
    armLength: 0.65, shoulderWidth: 0.45, hipWidth: 0.35,
    skinTone: 0, hairStyle: 0, hairColor: 0, eyeColor: 0,
    shirtStyle: 0, shirtColor: 0, pantsStyle: 0, pantsColor: 0,
    shoesStyle: 0, shoesColor: 0,
  },
  player: { position: new THREE.Vector3(0,0,0), rotation: new THREE.Euler(0,0,0), velocity: new THREE.Vector3(0,0,0), isGrounded: true, isSprinting: false, isCrouching: false },
  camera: { yaw: 0, pitch: 0, sensitivity: 0.002, fov: 75 },
  settings: { masterVolume: 0.8, sfxVolume: 0.7, musicVolume: 0.5, mouseSensitivity: 0.002, invertMouse: false, fov: 75, renderScale: 1.0, shadowQuality: 'medium', autoSave: true, showFPS: true },
  keybinds: { forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', sprint: 'ShiftLeft', crouch: 'ControlLeft', interact: 'KeyE', inventory: 'KeyI', pause: 'Escape' },
  saves: [], currentSaveId: null,
  supermarket: {
    money: 5000, day: 1, time: 8*60, timeSpeed: 1, isOpen: false, openHour: 8, closeHour: 22,
    inventory: [], maxInventoryWeight: 20, currentWeight: 0, cart: [], maxCartItems: 20,
    shelves: [], products: [], employees: [], upgrades: [], reputation: 50,
    dailyCustomers: 0, dailyRevenue: 0, totalRevenue: 0,
    pendingOrders: [], backroomStorage: [], researchPoints: 0,
    expectedCustomers: 0, nextCustomerSpawn: 0
  }
};

// ============ THREE.JS SETUP ============
let scene, camera, renderer, character, clock;
let raycaster, pointerLockEnabled = false;
const inputState = { moveX: 0, moveZ: 0, sprint: false, crouch: false, jump: false, interact: false };

// ============ PRODUCT CATALOG ============
const ProductCatalog = [
  { id: 'apple', name: 'Äpfel', category: 'produce', buyPrice: 80, sellPrice: 150, weight: 0.2, icon: '🍎', perishable: true, shelfLife: 7 },
  { id: 'banana', name: 'Bananen', category: 'produce', buyPrice: 60, sellPrice: 120, weight: 0.15, icon: '🍌', perishable: true, shelfLife: 5 },
  { id: 'orange', name: 'Orangen', category: 'produce', buyPrice: 90, sellPrice: 160, weight: 0.2, icon: '🍊', perishable: true, shelfLife: 7 },
  { id: 'tomato', name: 'Tomaten', category: 'produce', buyPrice: 100, sellPrice: 180, weight: 0.15, icon: '🍅', perishable: true, shelfLife: 4 },
  { id: 'lettuce', name: 'Salat', category: 'produce', buyPrice: 70, sellPrice: 140, weight: 0.3, icon: '🥬', perishable: true, shelfLife: 3 },
  { id: 'carrot', name: 'Möhren', category: 'produce', buyPrice: 50, sellPrice: 100, weight: 0.2, icon: '🥕', perishable: true, shelfLife: 10 },
  { id: 'onion', name: 'Zwiebeln', category: 'produce', buyPrice: 40, sellPrice: 90, weight: 0.2, icon: '🧅', perishable: true, shelfLife: 14 },
  { id: 'potato', name: 'Kartoffeln', category: 'produce', buyPrice: 30, sellPrice: 80, weight: 0.5, icon: '🥔', perishable: true, shelfLife: 21 },
  { id: 'milk', name: 'Vollmilch 1L', category: 'dairy', buyPrice: 90, sellPrice: 149, weight: 1.0, icon: '🥛', perishable: true, shelfLife: 5 },
  { id: 'cheese', name: 'Gouda 200g', category: 'dairy', buyPrice: 150, sellPrice: 249, weight: 0.2, icon: '🧀', perishable: true, shelfLife: 14 },
  { id: 'butter', name: 'Butter 250g', category: 'dairy', buyPrice: 120, sellPrice: 199, weight: 0.25, icon: '🧈', perishable: true, shelfLife: 21 },
  { id: 'yogurt', name: 'Joghurt 500g', category: 'dairy', buyPrice: 80, sellPrice: 139, weight: 0.5, icon: '🥣', perishable: true, shelfLife: 10 },
  { id: 'eggs', name: 'Eier 10er', category: 'dairy', buyPrice: 180, sellPrice: 279, weight: 0.6, icon: '🥚', perishable: true, shelfLife: 14 },
  { id: 'bread', name: 'Vollkornbrot', category: 'bakery', buyPrice: 120, sellPrice: 229, weight: 0.5, icon: '🍞', perishable: true, shelfLife: 3 },
  { id: 'bun', name: 'Brötchen 6er', category: 'bakery', buyPrice: 90, sellPrice: 169, weight: 0.3, icon: '🥖', perishable: true, shelfLife: 2 },
  { id: 'croissant', name: 'Croissants 4er', category: 'bakery', buyPrice: 110, sellPrice: 199, weight: 0.2, icon: '🥐', perishable: true, shelfLife: 2 },
  { id: 'chicken', name: 'Hähnchenbrust 500g', category: 'meat', buyPrice: 350, sellPrice: 599, weight: 0.5, icon: '🍗', perishable: true, shelfLife: 4 },
  { id: 'beef', name: 'Rinderhack 500g', category: 'meat', buyPrice: 400, sellPrice: 699, weight: 0.5, icon: '🥩', perishable: true, shelfLife: 3 },
  { id: 'salami', name: 'Salami 150g', category: 'meat', buyPrice: 150, sellPrice: 269, weight: 0.15, icon: '🥩', perishable: true, shelfLife: 14 },
  { id: 'ham', name: 'Kochschinken 100g', category: 'meat', buyPrice: 120, sellPrice: 219, weight: 0.1, icon: '🍖', perishable: true, shelfLife: 7 },
  { id: 'water', name: 'Wasser 1.5L', category: 'drinks', buyPrice: 30, sellPrice: 69, weight: 1.5, icon: '💧', perishable: false, shelfLife: 365 },
  { id: 'cola', name: 'Cola 1L', category: 'drinks', buyPrice: 70, sellPrice: 149, weight: 1.0, icon: '🥤', perishable: false, shelfLife: 180 },
  { id: 'juice', name: 'Orangensaft 1L', category: 'drinks', buyPrice: 100, sellPrice: 189, weight: 1.0, icon: '🧃', perishable: true, shelfLife: 30 },
  { id: 'beer', name: 'Bier 6x0.5L', category: 'drinks', buyPrice: 350, sellPrice: 599, weight: 3.5, icon: '🍺', perishable: false, shelfLife: 180 },
  { id: 'wine', name: 'Rotwein 0.75L', category: 'drinks', buyPrice: 400, sellPrice: 799, weight: 1.2, icon: '🍷', perishable: false, shelfLife: 365 },
  { id: 'pasta', name: 'Nudeln 500g', category: 'pantry', buyPrice: 70, sellPrice: 139, weight: 0.5, icon: '🍝', perishable: false, shelfLife: 365 },
  { id: 'rice', name: 'Reis 1kg', category: 'pantry', buyPrice: 120, sellPrice: 219, weight: 1.0, icon: '🍚', perishable: false, shelfLife: 365 },
  { id: 'flour', name: 'Mehl 1kg', category: 'pantry', buyPrice: 50, sellPrice: 99, weight: 1.0, icon: '🌾', perishable: false, shelfLife: 180 },
  { id: 'sugar', name: 'Zucker 1kg', category: 'pantry', buyPrice: 80, sellPrice: 149, weight: 1.0, icon: '🍬', perishable: false, shelfLife: 365 },
  { id: 'oil', name: 'Sonnenblumenöl 1L', category: 'pantry', buyPrice: 180, sellPrice: 329, weight: 1.0, icon: '🫒', perishable: false, shelfLife: 365 },
  { id: 'chips', name: 'Kartoffelchips 200g', category: 'snacks', buyPrice: 100, sellPrice: 199, weight: 0.2, icon: '🍟', perishable: false, shelfLife: 90 },
  { id: 'chocolate', name: 'Schokolade 100g', category: 'snacks', buyPrice: 80, sellPrice: 159, weight: 0.1, icon: '🍫', perishable: false, shelfLife: 180 },
  { id: 'cookies', name: 'Kekse 200g', category: 'snacks', buyPrice: 90, sellPrice: 179, weight: 0.2, icon: '🍪', perishable: false, shelfLife: 120 },
  { id: 'icecream', name: 'Eiscreme 500ml', category: 'snacks', buyPrice: 200, sellPrice: 379, weight: 0.5, icon: '🍦', perishable: true, shelfLife: 30 },
  { id: 'soap', name: 'Flüssigseife 500ml', category: 'household', buyPrice: 150, sellPrice: 279, weight: 0.5, icon: '🧴', perishable: false, shelfLife: 365 },
  { id: 'shampoo', name: 'Shampoo 250ml', category: 'household', buyPrice: 200, sellPrice: 369, weight: 0.25, icon: '🧴', perishable: false, shelfLife: 365 },
  { id: 'toothpaste', name: 'Zahnpasta 75ml', category: 'household', buyPrice: 120, sellPrice: 229, weight: 0.1, icon: '🦷', perishable: false, shelfLife: 365 },
  { id: 'detergent', name: 'Waschmittel 1.5L', category: 'household', buyPrice: 350, sellPrice: 599, weight: 1.5, icon: '🧺', perishable: false, shelfLife: 365 },
  { id: 'toilet_paper', name: 'Toilettenpapier 8 Rollen', category: 'household', buyPrice: 250, sellPrice: 449, weight: 0.8, icon: '🧻', perishable: false, shelfLife: 365 },
  { id: 'pizza', name: 'Pizza Salami', category: 'frozen', buyPrice: 250, sellPrice: 449, weight: 0.4, icon: '🍕', perishable: true, shelfLife: 60 },
  { id: 'fries', name: 'Pommes frites 1kg', category: 'frozen', buyPrice: 150, sellPrice: 279, weight: 1.0, icon: '🍟', perishable: true, shelfLife: 90 },
  { id: 'veggies_frozen', name: 'Gemüse-Mix 1kg', category: 'frozen', buyPrice: 180, sellPrice: 329, weight: 1.0, icon: '🥦', perishable: true, shelfLife: 120 },
];
const ProductById = {}; ProductCatalog.forEach(p => ProductById[p.id] = p);

const EmployeeRoles = [
  { id: 'cashier', name: 'Kassierer', baseSalary: 1200, icon: '💳' },
  { id: 'stocker', name: 'Regalauffüller', baseSalary: 1100, icon: '📦' },
  { id: 'cleaner', name: 'Reinigungskraft', baseSalary: 1000, icon: '🧹' },
  { id: 'manager', name: 'Filialleiter', baseSalary: 2000, icon: '👔' },
  { id: 'security', name: 'Sicherheit', baseSalary: 1300, icon: '🛡️' },
];
const EmployeeNames = ['Anna','Bernd','Claudia','Dieter','Elke','Frank','Gabi','Hans','Inge','Jörg','Karin','Lutz','Monika','Norbert','Olga','Peter','Renate','Stefan','Tanja','Uwe'];

const Upgrades = [
  { id: 'bigger_store', name: 'Größere Filiale', desc: 'Mehr Regalplatz (+50% Kapazität)', cost: 50000, category: 'store', req: { reputation: 20 }, effect: () => { GameState.supermarket.shelves.forEach(s => s.maxQuantity = Math.round(s.maxQuantity * 1.5)); }},
  { id: 'better_lightning', name: 'Bessere Beleuchtung', desc: 'Kunden bleiben länger (+10% Umsatz)', cost: 15000, category: 'store', req: { reputation: 10 }, effect: () => { GameState.supermarket.reputation += 5; }},
  { id: 'ac_system', name: 'Klimaanlage', desc: 'Mitarbeiter effizienter (+15% Speed)', cost: 25000, category: 'store', req: { reputation: 30 }, effect: () => { GameState.supermarket.employees.forEach(e => e.efficiency *= 1.15); }},
  { id: 'self_checkout', name: 'SB-Kassen', desc: '2 Selbstbedienungskassen', cost: 30000, category: 'equipment', req: { reputation: 25 }, effect: () => {} },
  { id: 'better_scanners', name: 'Schnellere Scanner', desc: 'Kassieren 25% schneller', cost: 12000, category: 'equipment', req: { reputation: 15 }, effect: () => {} },
  { id: 'cooling_system', name: 'Profikühlung', desc: 'Verderb um 50% reduziert', cost: 40000, category: 'equipment', req: { reputation: 35 }, effect: () => {} },
  { id: 'local_ads', name: 'Lokale Werbung', desc: 'Täglich +5 Kunden', cost: 5000, category: 'marketing', req: { reputation: 5 }, effect: () => {} },
  { id: 'loyalty_card', name: 'Treuekarte', desc: 'Kunden kommen öfter (+20% Wiederkehr)', cost: 20000, category: 'marketing', req: { reputation: 40 }, effect: () => {} },
  { id: 'online_shop', name: 'Online-Shop', desc: 'Zusätzliche Einnahmen €200/Tag', cost: 50000, category: 'marketing', req: { reputation: 50 }, effect: () => {} },
  { id: 'training_room', name: 'Schulungsraum', desc: 'Mitarbeiter lernen 2x schneller', cost: 15000, category: 'staff', req: { reputation: 20 }, effect: () => {} },
  { id: 'break_room', name: 'Pausenraum', desc: 'Mitarbeiter-Laune +20%', cost: 10000, category: 'staff', req: { reputation: 15 }, effect: () => {} },
  { id: 'hire_manager', name: 'Filialleiter einstellen', desc: 'Auto-Management, Marketing +10%', cost: 80000, category: 'staff', req: { reputation: 60 }, effect: () => {} },
];

// ============ CHARACTER SYSTEM ============
class RealisticCharacter {
  constructor(options = {}) {
    this.options = { height: options.height || 1.75, skinTone: options.skinTone || 0, hairStyle: options.hairStyle || 0, hairColor: options.hairColor || 0, eyeColor: options.eyeColor || 0, shirtStyle: options.shirtStyle || 0, shirtColor: options.shirtColor || 0, pantsStyle: options.pantsStyle || 0, pantsColor: options.pantsColor || 0, shoesStyle: options.shoesStyle || 0, shoesColor: options.shoesColor || 0 };
    this.group = new THREE.Group(); this.group.name = 'playerCharacter';
    this.bones = { hips: null, spine: null, spine1: null, spine2: null, neck: null, head: null, leftShoulder: null, leftArm: null, leftForearm: null, leftHand: null, rightShoulder: null, rightArm: null, rightForearm: null, rightHand: null, leftThigh: null, leftShin: null, leftFoot: null, leftToes: null, rightThigh: null, rightShin: null, rightFoot: null, rightToes: null };
    this.meshes = {}; this.materials = {}; this.createMaterials(); this.createSkeleton(); this.createBodyMeshes(); this.setupAnimationMixer();
    this.group.position.y = this.options.height * 0.5;
  }
  createMaterials() {
    const skinTones = [ {color:0xFDF2E9}, {color:0xE8C4A0}, {color:0xD4A574}, {color:0xC68642}, {color:0x8D5524}, {color:0x5D4037} ];
    const hairColors = [ 0x1A1A1A, 0x2C1B1B, 0x3D2B1F, 0x5D4E37, 0x8B6914, 0xC9B037, 0xE8D4A0, 0xF0E68C, 0xFFF8DC, 0x8B0000, 0xA52A2A, 0xCD5C5C, 0xFF6347, 0x4B0082, 0x8A2BE2 ];
    const eyeColors = [ 0x8B4513, 0xA0522D, 0xD2691E, 0xCD853F, 0x4682B4, 0x5F9EA0, 0x87CEEB, 0x00BFFF, 0x2E8B57, 0x32CD32, 0xDAA520, 0xF4A460 ];
    const shirtColors = [ 0xFFFFFF, 0xF5F5F5, 0xE0E0E0, 0xD3D3D3, 0x4682B4, 0x5F9EA0, 0x87CEEB, 0x00BFFF, 0x2E8B57, 0x32CD32, 0xDC143C, 0xFF6347, 0xFFD700, 0xFFA500, 0x9370DB, 0x2F4F4F ];
    const pantsColors = [ 0x1A1A2E, 0x2C2C44, 0x3D3D5C, 0x4A4A4A, 0x5A5A5A, 0x696969, 0x3D2B1F, 0x5D4E37, 0x2F4F4F, 0x4B0082 ];
    const shoeColors = [ 0x1A1A1A, 0x2F2F2F, 0x3D3D3D, 0x3D2B1F, 0x5D4E37, 0xFFFFFF, 0xF5F5F5, 0x4682B4, 0xDC143C ];
    const skin = skinTones[this.options.skinTone] || skinTones[0];
    const hair = hairColors[this.options.hairColor] || hairColors[0];
    const eyes = eyeColors[this.options.eyeColor] || eyeColors[0];
    const shirt = shirtColors[this.options.shirtColor] || shirtColors[0];
    const pants = pantsColors[this.options.pantsColor] || pantsColors[0];
    const shoes = shoeColors[this.options.shoesColor] || shoeColors[0];
    this.materials = { skin: new THREE.MeshStandardMaterial({color:skin.color, roughness:0.7, metalness:0.05}), hair: new THREE.MeshStandardMaterial({color:hair, roughness:0.9}), eyes: new THREE.MeshStandardMaterial({color:eyes, roughness:0.3}), eyeWhite: new THREE.MeshStandardMaterial({color:0xFFFFFF, roughness:0.5}), pupil: new THREE.MeshStandardMaterial({color:0x000000, roughness:0.1}), shirt: new THREE.MeshStandardMaterial({color:shirt, roughness:0.8}), pants: new THREE.MeshStandardMaterial({color:pants, roughness:0.85}), shoes: new THREE.MeshStandardMaterial({color:shoes, roughness:0.6, metalness:0.1}) };
  }
  createSkeleton() {
    const h = this.options.height;
    const p = { head:h*0.137, neck:h*0.045, torso:h*0.37, pelvis:h*0.11, upperLeg:h*0.26, lowerLeg:h*0.26, foot:h*0.045, upperArm:h*0.19, lowerArm:h*0.17, hand:h*0.065, shoulderWidth:h*0.25, hipWidth:h*0.20, headSize:h*0.137 };
    this.bones.hips = new THREE.Group(); this.bones.hips.name='hips'; this.bones.hips.position.y = p.pelvis+p.upperLeg+p.lowerLeg+p.foot; this.group.add(this.bones.hips);
    this.bones.spine = new THREE.Group(); this.bones.spine.name='spine'; this.bones.spine.position.y = p.pelvis*0.3; this.bones.hips.add(this.bones.spine);
    this.bones.spine1 = new THREE.Group(); this.bones.spine1.name='spine1'; this.bones.spine1.position.y = p.torso*0.33; this.bones.spine.add(this.bones.spine1);
    this.bones.spine2 = new THREE.Group(); this.bones.spine2.name='spine2'; this.bones.spine2.position.y = p.torso*0.33; this.bones.spine1.add(this.bones.spine2);
    this.bones.neck = new THREE.Group(); this.bones.neck.name='neck'; this.bones.neck.position.y = p.torso*0.34; this.bones.spine2.add(this.bones.neck);
    this.bones.head = new THREE.Group(); this.bones.head.name='head'; this.bones.head.position.y = p.neck+p.head*0.5; this.bones.neck.add(this.bones.head);
    this.bones.leftShoulder = new THREE.Group(); this.bones.leftShoulder.name='leftShoulder'; this.bones.leftShoulder.position.set(-p.shoulderWidth*0.5, p.torso*0.9, 0); this.bones.spine2.add(this.bones.leftShoulder);
    this.bones.rightShoulder = new THREE.Group(); this.bones.rightShoulder.name='rightShoulder'; this.bones.rightShoulder.position.set(p.shoulderWidth*0.5, p.torso*0.9, 0); this.bones.spine2.add(this.bones.rightShoulder);
    this.bones.leftArm = new THREE.Group(); this.bones.leftArm.name='leftArm'; this.bones.leftArm.position.y = -p.upperArm*0.5; this.bones.leftShoulder.add(this.bones.leftArm);
    this.bones.leftForearm = new THREE.Group(); this.bones.leftForearm.name='leftForearm'; this.bones.leftForearm.position.y = -p.upperArm*0.5; this.bones.leftArm.add(this.bones.leftForearm);
    this.bones.leftHand = new THREE.Group(); this.bones.leftHand.name='leftHand'; this.bones.leftHand.position.y = -p.lowerArm*0.5; this.bones.leftForearm.add(this.bones.leftHand);
    this.bones.rightArm = new THREE.Group(); this.bones.rightArm.name='rightArm'; this.bones.rightArm.position.y = -p.upperArm*0.5; this.bones.rightShoulder.add(this.bones.rightArm);
    this.bones.rightForearm = new THREE.Group(); this.bones.rightForearm.name='rightForearm'; this.bones.rightForearm.position.y = -p.upperArm*0.5; this.bones.rightArm.add(this.bones.rightForearm);
    this.bones.rightHand = new THREE.Group(); this.bones.rightHand.name='rightHand'; this.bones.rightHand.position.y = -p.lowerArm*0.5; this.bones.rightForearm.add(this.bones.rightHand);
    this.bones.leftThigh = new THREE.Group(); this.bones.leftThigh.name='leftThigh'; this.bones.leftThigh.position.set(-p.hipWidth*0.5, -p.pelvis*0.5, 0); this.bones.hips.add(this.bones.leftThigh);
    this.bones.leftShin = new THREE.Group(); this.bones.leftShin.name='leftShin'; this.bones.leftShin.position.y = -p.upperLeg; this.bones.leftThigh.add(this.bones.leftShin);
    this.bones.leftFoot = new THREE.Group(); this.bones.leftFoot.name='leftFoot'; this.bones.leftFoot.position.y = -p.lowerLeg; this.bones.leftShin.add(this.bones.leftFoot);
    this.bones.leftToes = new THREE.Group(); this.bones.leftToes.name='leftToes'; this.bones.leftToes.position.set(0, -p.foot*0.5, p.foot*0.4); this.bones.leftFoot.add(this.bones.leftToes);
    this.bones.rightThigh = new THREE.Group(); this.bones.rightThigh.name='rightThigh'; this.bones.rightThigh.position.set(p.hipWidth*0.5, -p.pelvis*0.5, 0); this.bones.hips.add(this.bones.rightThigh);
    this.bones.rightShin = new THREE.Group(); this.bones.rightShin.name='rightShin'; this.bones.rightShin.position.y = -p.upperLeg; this.bones.rightThigh.add(this.bones.rightShin);
    this.bones.rightFoot = new THREE.Group(); this.bones.rightFoot.name='rightFoot'; this.bones.rightFoot.position.y = -p.lowerLeg; this.bones.rightShin.add(this.bones.rightFoot);
    this.bones.rightToes = new THREE.Group(); this.bones.rightToes.name='rightToes'; this.bones.rightToes.position.set(0, -p.foot*0.5, p.foot*0.4); this.bones.rightFoot.add(this.bones.rightToes);
    this.proportions = p;
  }
  createBodyMeshes() { const p=this.proportions; const m=this.materials; const tapered=(rt,rb,h)=>new THREE.CylinderGeometry(rt,rb,h,8);
    this.meshes.hips = new THREE.Mesh(tapered(p.hipWidth*0.6,p.hipWidth*0.5,p.pelvis), m.pants); this.meshes.hips.position.y=p.pelvis*0.5; this.meshes.hips.castShadow=true; this.bones.hips.add(this.meshes.hips);
    this.meshes.lowerTorso = new THREE.Mesh(tapered(p.shoulderWidth*0.35,p.hipWidth*0.5,p.torso*0.4), m.shirt); this.meshes.lowerTorso.position.y=p.pelvis+p.torso*0.2; this.meshes.lowerTorso.castShadow=true; this.bones.spine.add(this.meshes.lowerTorso);
    this.meshes.midTorso = new THREE.Mesh(tapered(p.shoulderWidth*0.4,p.shoulderWidth*0.35,p.torso*0.3), m.shirt); this.meshes.midTorso.position.y=p.pelvis+p.torso*0.55; this.meshes.midTorso.castShadow=true; this.bones.spine1.add(this.meshes.midTorso);
    this.meshes.upperTorso = new THREE.Mesh(tapered(p.shoulderWidth*0.45,p.shoulderWidth*0.4,p.torso*0.3), m.shirt); this.meshes.upperTorso.position.y=p.pelvis+p.torso*0.85; this.meshes.upperTorso.castShadow=true; this.bones.spine2.add(this.meshes.upperTorso);
    this.meshes.neck = new THREE.Mesh(tapered(p.headSize*0.4,p.headSize*0.35,p.neck), m.skin); this.meshes.neck.position.y=p.neck*0.5; this.meshes.neck.castShadow=true; this.bones.neck.add(this.meshes.neck);
    const headGeo = new THREE.SphereGeometry(p.headSize*0.5,32,32); headGeo.scale(1,1.1,0.9); this.meshes.head = new THREE.Mesh(headGeo, m.skin); this.meshes.head.position.y=p.headSize*0.55; this.meshes.head.scale.y=1.1; this.meshes.head.castShadow=true; this.bones.head.add(this.meshes.head);
    this.createFace(p,m); this.createHair(p,m);
    const shoulderGeo = new THREE.SphereGeometry(p.headSize*0.25,16,16); this.meshes.leftShoulder = new THREE.Mesh(shoulderGeo, m.shirt); this.meshes.leftShoulder.position.set(-p.shoulderWidth*0.5,0,0); this.meshes.leftShoulder.castShadow=true; this.bones.leftShoulder.add(this.meshes.leftShoulder); this.meshes.rightShoulder = new THREE.Mesh(shoulderGeo, m.shirt); this.meshes.rightShoulder.position.set(p.shoulderWidth*0.5,0,0); this.meshes.rightShoulder.castShadow=true; this.bones.rightShoulder.add(this.meshes.rightShoulder);
    this.createArm('left',p,m); this.createArm('right',p,m); this.createLeg('left',p,m); this.createLeg('right',p,m);
  }
  createFace(p,m){ const eWG=new THREE.SphereGeometry(p.headSize*0.065,16,16); eWG.scale(1.3,1,0.6); this.meshes.leftEyeWhite=new THREE.Mesh(eWG,m.eyeWhite); this.meshes.leftEyeWhite.position.set(-p.headSize*0.18,p.headSize*0.1,p.headSize*0.45); this.meshes.leftEyeWhite.rotation.y=0.15; this.bones.head.add(this.meshes.leftEyeWhite); this.meshes.rightEyeWhite=new THREE.Mesh(eWG,m.eyeWhite); this.meshes.rightEyeWhite.position.set(p.headSize*0.18,p.headSize*0.1,p.headSize*0.45); this.meshes.rightEyeWhite.rotation.y=-0.15; this.bones.head.add(this.meshes.rightEyeWhite); const pG=new THREE.SphereGeometry(p.headSize*0.035,12,12); pG.scale(1,1,0.5); this.meshes.leftPupil=new THREE.Mesh(pG,m.pupil); this.meshes.leftPupil.position.set(-p.headSize*0.18,p.headSize*0.1,p.headSize*0.48); this.bones.head.add(this.meshes.leftPupil); this.meshes.rightPupil=new THREE.Mesh(pG,m.pupil); this.meshes.rightPupil.position.set(p.headSize*0.18,p.headSize*0.1,p.headSize*0.48); this.bones.head.add(this.meshes.rightPupil); const bG=new THREE.BoxGeometry(p.headSize*0.22,p.headSize*0.02,p.headSize*0.02); const bM=new THREE.MeshStandardMaterial({color:m.hair.color,roughness:0.9}); this.meshes.leftBrow=new THREE.Mesh(bG,bM); this.meshes.leftBrow.position.set(-p.headSize*0.18,p.headSize*0.22,p.headSize*0.44); this.bones.head.add(this.meshes.leftBrow); this.meshes.rightBrow=new THREE.Mesh(bG,bM); this.meshes.rightBrow.position.set(p.headSize*0.18,p.headSize*0.22,p.headSize*0.44); this.bones.head.add(this.meshes.rightBrow); const nG=new THREE.ConeGeometry(p.headSize*0.035,p.headSize*0.12,8); this.meshes.nose=new THREE.Mesh(nG,m.skin); this.meshes.nose.position.set(0,0,p.headSize*0.48); this.meshes.nose.rotation.x=-Math.PI/2; this.bones.head.add(this.meshes.nose); const mG=new THREE.BoxGeometry(p.headSize*0.1,p.headSize*0.015,p.headSize*0.02); const mM=new THREE.MeshStandardMaterial({color:0x8B4513,roughness:0.8}); this.meshes.mouth=new THREE.Mesh(mG,mM); this.meshes.mouth.position.set(0,-p.headSize*0.15,p.headSize*0.45); this.bones.head.add(this.meshes.mouth); const eG=new THREE.SphereGeometry(p.headSize*0.05,12,12); eG.scale(0.6,1,0.3); this.meshes.leftEar=new THREE.Mesh(eG,m.skin); this.meshes.leftEar.position.set(-p.headSize*0.48,p.headSize*0.05,0); this.meshes.leftEar.rotation.y=Math.PI/2; this.bones.head.add(this.meshes.leftEar); this.meshes.rightEar=new THREE.Mesh(eG,m.skin); this.meshes.rightEar.position.set(p.headSize*0.48,p.headSize*0.05,0); this.meshes.rightEar.rotation.y=-Math.PI/2; this.bones.head.add(this.meshes.rightEar); }
  createHair(p,m){ const styles=[{create:()=>this.createShortHair(p,m)},{create:()=>this.createMediumHair(p,m)},{create:()=>this.createLongHair(p,m)},{create:()=>this.createBuzzHair(p,m)},{create:()=>this.createCurlyHair(p,m)},{create:()=>this.createPonytailHair(p,m)}]; this.hairGroup=new THREE.Group(); this.hairGroup.name='hair'; styles[this.options.hairStyle]?.create(); this.bones.head.add(this.hairGroup); }
  createShortHair(p,m){ const tG=new THREE.SphereGeometry(p.headSize*0.55,24,16,0,Math.PI*2,0,Math.PI*0.55); const t=new THREE.Mesh(tG,m.hair); t.position.y=p.headSize*0.15; t.scale.set(1.05,0.7,1.05); this.hairGroup.add(t); const sG=new THREE.SphereGeometry(p.headSize*0.52,16,12,0,Math.PI*2,Math.PI*0.3,Math.PI*0.7); const s=new THREE.Mesh(sG,m.hair); s.position.y=p.headSize*0.05; s.scale.set(1.02,0.8,1.02); this.hairGroup.add(s); const bG=new THREE.SphereGeometry(p.headSize*0.5,16,12,0,Math.PI*2,Math.PI*0.5,Math.PI*0.5); const b=new THREE.Mesh(bG,m.hair); b.position.y=0; b.scale.set(1.02,0.6,1.1); this.hairGroup.add(b); }
  createMediumHair(p,m){ const bG=new THREE.SphereGeometry(p.headSize*0.58,24,16,0,Math.PI*2,0,Math.PI*0.65); const b=new THREE.Mesh(bG,m.hair); b.position.y=p.headSize*0.1; b.scale.set(1.08,0.8,1.1); this.hairGroup.add(b); const fG=new THREE.BoxGeometry(p.headSize*0.6,p.headSize*0.3,p.headSize*0.2); const f=new THREE.Mesh(fG,m.hair); f.position.set(0,p.headSize*0.25,p.headSize*0.45); f.rotation.x=-0.2; this.hairGroup.add(f); const b2G=new THREE.SphereGeometry(p.headSize*0.55,16,12,0,Math.PI*2,Math.PI*0.4,Math.PI*0.6); const b2=new THREE.Mesh(b2G,m.hair); b2.position.y=-p.headSize*0.05; b2.scale.set(1.05,1.2,1.15); this.hairGroup.add(b2); }
  createLongHair(p,m){ const fG=new THREE.SphereGeometry(p.headSize*0.62,24,20,0,Math.PI*2,0,Math.PI*0.75); const f=new THREE.Mesh(fG,m.hair); f.position.y=p.headSize*0.05; f.scale.set(1.1,1.0,1.15); this.hairGroup.add(f); for(let i=0;i<8;i++){ const sG=new THREE.CapsuleGeometry(p.headSize*0.04,p.headSize*0.6,4,8); const s=new THREE.Mesh(sG,m.hair); const a=(i/8)*Math.PI*0.8-Math.PI*0.4; s.position.set(Math.sin(a)*p.headSize*0.55,-p.headSize*0.2,Math.cos(a)*p.headSize*0.55); s.rotation.x=0.1; this.hairGroup.add(s); } const bG=new THREE.BoxGeometry(p.headSize*0.7,p.headSize*0.35,p.headSize*0.15); const b=new THREE.Mesh(bG,m.hair); b.position.set(0,p.headSize*0.2,p.headSize*0.5); b.rotation.x=-0.15; this.hairGroup.add(b); }
  createBuzzHair(p,m){ const bG=new THREE.SphereGeometry(p.headSize*0.51,24,16,0,Math.PI*2,0,Math.PI*0.5); const b=new THREE.Mesh(bG,m.hair); b.position.y=p.headSize*0.05; b.scale.set(1.01,0.3,1.01); this.hairGroup.add(b); }
  createCurlyHair(p,m){ const bG=new THREE.SphereGeometry(p.headSize*0.6,20,16,0,Math.PI*2,0,Math.PI*0.6); const b=new THREE.Mesh(bG,m.hair); b.position.y=p.headSize*0.1; b.scale.set(1.15,0.9,1.15); this.hairGroup.add(b); for(let i=0;i<30;i++){ const cG=new THREE.TorusGeometry(p.headSize*(0.03+Math.random()*0.04),p.headSize*0.015,6,12); const c=new THREE.Mesh(cG,m.hair); const t=Math.random()*Math.PI*2, ph=Math.random()*Math.PI*0.6, r=p.headSize*(0.55+Math.random()*0.1); c.position.set(r*Math.sin(ph)*Math.cos(t),p.headSize*0.1+r*Math.cos(ph),r*Math.sin(ph)*Math.sin(t)); c.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI); this.hairGroup.add(c); } }
  createPonytailHair(p,m){ const bG=new THREE.SphereGeometry(p.headSize*0.53,24,16,0,Math.PI*2,0,Math.PI*0.5); const b=new THREE.Mesh(bG,m.hair); b.position.y=p.headSize*0.1; b.scale.set(1.03,0.5,1.03); this.hairGroup.add(b); const tG=new THREE.CapsuleGeometry(p.headSize*0.12,p.headSize*0.4,6,12); const t=new THREE.Mesh(tG,m.hair); t.position.set(0,-p.headSize*0.1,p.headSize*0.1); t.rotation.x=0.2; this.hairGroup.add(t); const tieG=new THREE.TorusGeometry(p.headSize*0.13,p.headSize*0.02,8,16); const tieM=new THREE.MeshStandardMaterial({color:0x8B0000,roughness:0.5}); const tie=new THREE.Mesh(tieG,tieM); tie.position.set(0,p.headSize*0.05,p.headSize*0.15); this.hairGroup.add(tie); }
  createArm(side,p,m){ const isLeft=side==='left'; const sign=isLeft?1:-1; const armBone=isLeft?this.bones.leftArm:this.bones.rightArm; const foreBone=isLeft?this.bones.leftForearm:this.bones.rightForearm; const handBone=isLeft?this.bones.leftHand:this.bones.rightHand; const pre=isLeft?'left':'right'; const uG=tapered(p.headSize*0.16,p.headSize*0.13,p.upperArm); this.meshes[pre+'UpperArm']=new THREE.Mesh(uG,m.shirt); this.meshes[pre+'UpperArm'].position.y=-p.upperArm*0.5; this.meshes[pre+'UpperArm'].castShadow=true; armBone.add(this.meshes[pre+'UpperArm']); const fG=tapered(p.headSize*0.13,p.headSize*0.1,p.lowerArm); this.meshes[pre+'Forearm']=new THREE.Mesh(fG,m.skin); this.meshes[pre+'Forearm'].position.y=-p.lowerArm*0.5; this.meshes[pre+'Forearm'].castShadow=true; foreBone.add(this.meshes[pre+'Forearm']); const hG=new THREE.BoxGeometry(p.headSize*0.18,p.hand*0.5,p.headSize*0.09); this.meshes[pre+'Hand']=new THREE.Mesh(hG,m.skin); this.meshes[pre+'Hand'].position.y=-p.hand*0.25; this.meshes[pre+'Hand'].castShadow=true; handBone.add(this.meshes[pre+'Hand']); for(let i=0;i<4;i++){ const fg=tapered(p.headSize*0.02,p.headSize*0.015,p.hand*0.7); const fi=new THREE.Mesh(fg,m.skin); fi.position.set((i-1.5)*p.headSize*0.045,-p.hand*0.6,0); fi.rotation.x=0.1; handBone.add(fi); } const tG=tapered(p.headSize*0.025,p.headSize*0.015,p.hand*0.5); const th=new THREE.Mesh(tG,m.skin); th.position.set(sign*p.headSize*0.09,-p.hand*0.4,p.headSize*0.02); th.rotation.z=sign*-0.5; th.rotation.x=0.2; handBone.add(th); }
  createLeg(side,p,m){ const isLeft=side==='left'; const thighBone=isLeft?this.bones.leftThigh:this.bones.rightThigh; const shinBone=isLeft?this.bones.leftShin:this.bones.rightShin; const footBone=isLeft?this.bones.leftFoot:this.bones.rightFoot; const toesBone=isLeft?this.bones.leftToes:this.bones.rightToes; const pre=isLeft?'left':'right'; const tG=tapered(p.headSize*0.22,p.headSize*0.18,p.upperLeg); this.meshes[pre+'Thigh']=new THREE.Mesh(tG,m.pants); this.meshes[pre+'Thigh'].position.y=-p.upperLeg*0.5; this.meshes[pre+'Thigh'].castShadow=true; thighBone.add(this.meshes[pre+'Thigh']); const sG=tapered(p.headSize*0.16,p.headSize*0.12,p.lowerLeg); this.meshes[pre+'Shin']=new THREE.Mesh(sG,m.pants); this.meshes[pre+'Shin'].position.y=-p.lowerLeg*0.5; this.meshes[pre+'Shin'].castShadow=true; shinBone.add(this.meshes[pre+'Shin']); const fG=new THREE.BoxGeometry(p.headSize*0.18,p.foot*0.5,p.headSize*0.3); this.meshes[pre+'Foot']=new THREE.Mesh(fG,m.shoes); this.meshes[pre+'Foot'].position.set(0,-p.foot*0.25,p.foot*0.15); this.meshes[pre+'Foot'].castShadow=true; footBone.add(this.meshes[pre+'Foot']); const t2G=new THREE.BoxGeometry(p.headSize*0.16,p.foot*0.3,p.foot*0.5); this.meshes[pre+'Toes']=new THREE.Mesh(t2G,m.shoes); this.meshes[pre+'Toes'].position.set(0,-p.foot*0.15,p.foot*0.5); this.meshes[pre+'Toes'].castShadow=true; toesBone.add(this.meshes[pre+'Toes']); }
  setupAnimationMixer(){ this.mixer=new THREE.AnimationMixer(this.group); this.animationTime=0; this.currentAnimation='idle'; this.animationSpeed=1; this.animationBlend=0; this.targetAnimation='idle'; }
  update(delta,input){ this.animationTime+=delta*this.animationSpeed; const moveSpeed=new THREE.Vector2(input.moveX,input.moveZ).length(); const isMoving=moveSpeed>0.1; const isSprinting=input.sprint&&isMoving; const isCrouching=input.crouch; if(isCrouching){this.targetAnimation='crouch';this.animationSpeed=0.5;}else if(isSprinting){this.targetAnimation='run';this.animationSpeed=1.8;}else if(isMoving){this.targetAnimation='walk';this.animationSpeed=1;}else{this.targetAnimation='idle';this.animationSpeed=1;} this.animationBlend=THREE.MathUtils.lerp(this.animationBlend,this.currentAnimation===this.targetAnimation?1:0,delta*8); if(this.animationBlend>0.99&&this.currentAnimation!==this.targetAnimation){this.currentAnimation=this.targetAnimation;} this.applyProceduralAnimation(input,moveSpeed); this.mixer.update(delta); }
  applyProceduralAnimation(input,moveSpeed){ const t=this.animationTime; const p=this.proportions; const breath=Math.sin(t*2)*0.02; if(this.bones.spine)this.bones.spine.rotation.x=breath*0.5; if(this.bones.spine1)this.bones.spine1.rotation.x=breath*0.3; if(this.bones.spine2)this.bones.spine2.rotation.x=breath*0.2; if(this.bones.head){this.bones.head.rotation.y=Math.sin(t*0.7)*0.02; this.bones.head.rotation.x=Math.sin(t*1.1)*0.01;} if(this.currentAnimation==='idle'){ const shift=Math.sin(t*0.5)*0.03; this.bones.hips.rotation.z=shift; this.bones.hips.rotation.x=Math.sin(t*0.7)*0.02; const arm=Math.sin(t*0.8)*0.1; if(this.bones.leftArm)this.bones.leftArm.rotation.x=arm*0.5; if(this.bones.rightArm)this.bones.rightArm.rotation.x=-arm*0.5; if(this.bones.leftForearm)this.bones.leftForearm.rotation.x=-arm*0.2; if(this.bones.rightForearm)this.bones.rightForearm.rotation.x=arm*0.2; } else if(this.currentAnimation==='walk'||this.currentAnimation==='run'){ const sp=this.currentAnimation==='run'?1.5:1; const str=this.currentAnimation==='run'?1.2:0.8; const lp=t*8*sp; const llr=Math.sin(lp)*str, rlr=Math.sin(lp+Math.PI)*str; if(this.bones.leftThigh)this.bones.leftThigh.rotation.x=llr; if(this.bones.rightThigh)this.bones.rightThigh.rotation.x=rlr; if(this.bones.leftShin)this.bones.leftShin.rotation.x=Math.max(0,-llr*0.8)+Math.sin(lp*2)*0.1; if(this.bones.rightShin)this.bones.rightShin.rotation.x=Math.max(0,-rlr*0.8)+Math.sin(lp*2+Math.PI)*0.1; if(this.bones.leftFoot)this.bones.leftFoot.rotation.x=-Math.max(0,llr*0.5); if(this.bones.rightFoot)this.bones.rightFoot.rotation.x=-Math.max(0,rlr*0.5); if(this.bones.leftToes)this.bones.leftToes.rotation.x=Math.sin(lp)*0.3; if(this.bones.rightToes)this.bones.rightToes.rotation.x=Math.sin(lp+Math.PI)*0.3; const ap=lp+Math.PI; const astr=str*0.7; if(this.bones.leftArm)this.bones.leftArm.rotation.x=Math.sin(ap)*astr; if(this.bones.rightArm)this.bones.rightArm.rotation.x=Math.sin(ap+Math.PI)*astr; if(this.bones.leftForearm)this.bones.leftForearm.rotation.x=Math.sin(ap)*astr*0.3; if(this.bones.rightForearm)this.bones.rightForearm.rotation.x=Math.sin(ap+Math.PI)*astr*0.3; this.bones.hips.rotation.z=Math.sin(lp*2)*0.04*moveSpeed; this.bones.hips.rotation.x=Math.cos(lp)*0.05*moveSpeed; this.bones.hips.position.y=Math.abs(Math.sin(lp))*0.02*moveSpeed; this.bones.spine.rotation.z=-Math.sin(lp*2)*0.03*moveSpeed; this.bones.spine1.rotation.z=-Math.sin(lp*2)*0.02*moveSpeed; } else if(this.currentAnimation==='crouch'){ this.bones.hips.position.y=-0.4; this.bones.hips.rotation.x=0.3; if(this.bones.leftThigh)this.bones.leftThigh.rotation.x=0.8; if(this.bones.rightThigh)this.bones.rightThigh.rotation.x=0.8; if(this.bones.leftShin)this.bones.leftShin.rotation.x=-0.6; if(this.bones.rightShin)this.bones.rightShin.rotation.x=-0.6; if(this.bones.leftFoot)this.bones.leftFoot.rotation.x=0.2; if(this.bones.rightFoot)this.bones.rightFoot.rotation.x=0.2; if(this.bones.leftArm)this.bones.leftArm.rotation.x=-0.5; if(this.bones.rightArm)this.bones.rightArm.rotation.x=-0.5; if(this.bones.leftForearm)this.bones.leftForearm.rotation.x=0.3; if(this.bones.rightForearm)this.bones.rightForearm.rotation.x=0.3; if(input.moveX!==0||input.moveZ!==0){ const wp=t*6, ws=0.4; if(this.bones.leftThigh)this.bones.leftThigh.rotation.x=0.8+Math.sin(wp)*ws; if(this.bones.rightThigh)this.bones.rightThigh.rotation.x=0.8+Math.sin(wp+Math.PI)*ws; } } if(input.lookYaw!==undefined&&input.lookPitch!==undefined){ const hy=THREE.MathUtils.clamp(input.lookYaw*0.3,-0.8,0.8); const hp=THREE.MathUtils.clamp(-input.lookPitch*0.4,-0.6,0.6); if(this.bones.neck){this.bones.neck.rotation.y=hy; this.bones.neck.rotation.x=hp;} } }
  getEyePosition(){ const ep=new THREE.Vector3(0,this.proportions.headSize*0.6,this.proportions.headSize*0.45); this.bones.head.getWorldPosition(ep); return ep; }
}

// ============ INIT SYSTEM ============
function initMenu() {
  setupUI();
  showScreen('mainMenu');
  const loading = document.getElementById('loading');
  if (loading) { loading.classList.add('hidden'); }
}

async function initGame() {
  const loading = document.getElementById('loading');
  const progress = document.getElementById('loadProgress');
  const percentText = document.getElementById('loadPercent');
  const stageText = document.getElementById('loadStage');
  const tip = document.getElementById('loadTip');
  
  if (loading) { loading.classList.remove('hidden'); loading.style.display = 'flex'; }
  if (progress) progress.style.width = '0%';
  if (percentText) percentText.textContent = '0%';
  if (stageText) stageText.textContent = 'Starte...';
  
  const stages = [
    { name: 'Three.js initialisieren...', progress: 10, fn: setupThreeJS },
    { name: 'Renderer & Lichter...', progress: 25, fn: () => {} },
    { name: 'Charakter erstellen...', progress: 45, fn: createCharacter },
    { name: 'Supermarkt bauen...', progress: 70, fn: createEnvironment },
    { name: 'Regale & Kassen...', progress: 90, fn: () => {} },
    { name: 'Fertig!', progress: 100, fn: () => {} }
  ];
  
  let currentStage = 0; let currentProgress = 0;
  
  async function animateProgress() {
    currentProgress += (stages[currentStage]?.progress - currentProgress) * 0.1;
    
    if (progress) progress.style.width = Math.min(currentProgress, 100) + '%';
    if (percentText) percentText.textContent = Math.round(Math.min(currentProgress, 100)) + '%';
    
    if (currentStage < stages.length && currentProgress >= (stages[currentStage]?.progress || 100) - 1) {
      if (stageText) stageText.textContent = stages[currentStage]?.name || 'Fertig!';
      
      if (stages[currentStage]?.fn) {
        try { await stages[currentStage].fn(); } catch (e) { console.error('Stage failed:', e); }
      }
      await new Promise(r => setTimeout(r, 150));
      currentStage++;
    }
    
    if (currentStage < stages.length || currentProgress < 99) {
      requestAnimationFrame(animateProgress);
    } else {
      if (progress) progress.style.width = '100%';
      if (percentText) percentText.textContent = '100%';
      if (stageText) stageText.textContent = 'Fertig!';
      
      setTimeout(() => {
        if (loading) { loading.classList.add('hidden'); loading.style.display = 'none'; }
      }, 300);
      
      setupEventListeners();
      animate();
    }
    if (currentStage < stages.length || currentProgress < 99) {
      requestAnimationFrame(animateProgress);
    }
  }
  
  const tips = [ '💡 Tipp: Drücke ESC für Menü', '💡 Tipp: WASD zum Bewegen, Maus zum Schauen', '💡 Tipp: Shift = Sprinten, Strg = Ducken', '💡 Tipp: E zum Interagieren (Regale, Kassen, Lager)', '💡 Tipp: F1 = Cheat Menu', '💡 Tipp: F2 = +1.000€, F3 = Regale füllen', '💡 Tipp: Einkaufswagen am Eingang nehmen', '💡 Tipp: Im Lager Bestellungen aufgeben', '💡 Tipp: Mitarbeiter füllen Regale automatisch', '💡 Tipp: Upgrades freischalten mit Ruf & Geld' ];
  let tipIndex = 0;
  const tipInterval = setInterval(() => { if (tip) tip.textContent = tips[tipIndex % tips.length]; tipIndex++; }, 800);
  setTimeout(() => clearInterval(tipInterval), 6000);
  
  animateProgress();
}

// ============ THREE.JS SETUP ============
function setupThreeJS() {
  const container = document.getElementById('app');
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x87CEEB); scene.fog = new THREE.FogExp2(0x87CEEB, 0.008);
  camera = new THREE.PerspectiveCamera(GameState.camera.fov, window.innerWidth/window.innerHeight, 0.05, 500);
  renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight); renderer.setPixelRatio(Math.min(window.devicePixelRatio * GameState.settings.renderScale, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0; renderer.physicallyCorrectLights = true;
  container.appendChild(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xFFFFFF, 0.5));
  const sun = new THREE.DirectionalLight(0xFFF8E7, 2.5); sun.position.set(50,100,50); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.near=1; sun.shadow.camera.far=200; sun.shadow.camera.left=-50; sun.shadow.camera.right=50; sun.shadow.camera.top=50; sun.shadow.camera.bottom=-50; sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.02; scene.add(sun);
  scene.add(new THREE.HemisphereLight(0x87CEEB, 0x8FBC8F, 0.8));
  clock = new THREE.Clock(); raycaster = new THREE.Raycaster();
  window.addEventListener('resize', onResize);
}
function onResize(){ camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); }

// ============ CHARACTER CREATION ============
function createCharacter() { character = new RealisticCharacter(GameState.character); scene.add(character.group); updateCameraPosition(); }
function updateCameraPosition(){ if(!character) return; const ep=character.getEyePosition(); camera.position.copy(ep); camera.rotation.order='YXZ'; camera.rotation.y=GameState.camera.yaw; camera.rotation.x=GameState.camera.pitch; }

// ============ ENVIRONMENT ============
function createEnvironment(){
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), new THREE.MeshStandardMaterial({color:0x8FBC8F,roughness:0.9})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  createSupermarketBuilding(); createParkingLot(); createSupermarketInterior(); createProps();
}
function createSupermarketBuilding(){
  const bMat = new THREE.MeshStandardMaterial({color:0xE8E8E8,roughness:0.8,metalness:0.1});
  const rMat = new THREE.MeshStandardMaterial({color:0x8B0000,roughness:0.7,metalness:0.2});
  const gMat = new THREE.MeshStandardMaterial({color:0x88CCFF,roughness:0.1,metalness:0.9,transparent:true,opacity:0.3,side:THREE.DoubleSide});
  const building = new THREE.Mesh(new THREE.BoxGeometry(60,12,40), bMat); building.position.set(0,6,30); building.castShadow=true; building.receiveShadow=true; scene.add(building);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(64,1,44), rMat); roof.position.set(0,12.5,30); roof.castShadow=true; scene.add(roof);
  const entrance = new THREE.Mesh(new THREE.BoxGeometry(12,8,0.5), gMat); entrance.position.set(0,4,10); scene.add(entrance);
  for(let x=-22;x<=22;x+=11){ const w=new THREE.Mesh(new THREE.BoxGeometry(8,4,0.3),gMat); w.position.set(x,6,50); scene.add(w); const w2=w.clone(); w2.position.set(x,6,10); scene.add(w2); }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(20,3,0.3), new THREE.MeshStandardMaterial({color:0xFF6B35,emissive:0xFF6B35,emissiveIntensity:0.5,roughness:0.3})); sign.position.set(0,16,30.2); scene.add(sign);
  const dMat = new THREE.MeshStandardMaterial({color:0x88CCFF,roughness:0.1,metalness:0.9,transparent:true,opacity:0.4}); const dGeo = new THREE.BoxGeometry(3,7,0.1);
  const ld = new THREE.Mesh(dGeo,dMat); ld.position.set(-3,3.5,10.25); scene.add(ld); const rd = new THREE.Mesh(dGeo,dMat); rd.position.set(3,3.5,10.25); scene.add(rd);
}
function createParkingLot(){
  const aMat = new THREE.MeshStandardMaterial({color:0x3A3A3A,roughness:0.95,metalness:0.05});
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(80,50), aMat); lot.rotation.x=-Math.PI/2; lot.position.set(0,0.02,-15); lot.receiveShadow=true; scene.add(lot);
  const lMat = new THREE.MeshBasicMaterial({color:0xFFFFFF}); const lGeo = new THREE.PlaneGeometry(0.15,5);
  for(let x=-35;x<=35;x+=5){ const l=new THREE.Mesh(lGeo,lMat); l.rotation.x=-Math.PI/2; l.position.set(x,0.03,-15); scene.add(l); }
  for(let i=0;i<5;i++) createShoppingCart(-25+i*10,0,-12);
}
function createShoppingCart(x,y,z){
  const cMat = new THREE.MeshStandardMaterial({color:0xCCCCCC,metalness:0.7,roughness:0.3});
  const cart = new THREE.Group(); const basket = new THREE.Mesh(new THREE.BoxGeometry(0.7,0.5,0.5), cMat); basket.position.y=0.4; basket.castShadow=true; cart.add(basket);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.18,0.015,8,16,Math.PI), cMat); handle.position.y=0.95; handle.rotation.x=Math.PI/2; cart.add(handle);
  const wMat = new THREE.MeshStandardMaterial({color:0x111111}); const wGeo = new THREE.CylinderGeometry(0.07,0.07,0.05,8);
  [-0.25,0.25].forEach(wx=>[-0.2,0.2].forEach(wz=>{ const w=new THREE.Mesh(wGeo,wMat); w.position.set(wx,0.07,wz); w.rotation.x=Math.PI/2; w.castShadow=true; cart.add(w); }));
  cart.position.set(x,y,z); scene.add(cart);
}
function createSupermarketInterior(){
  initializeStoreShelves(); createCheckoutCounters(); createEntranceArea(); createBackroom();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(55,35), new THREE.MeshStandardMaterial({color:0xE8E8E8,roughness:0.3,metalness:0.1})); floor.rotation.x=-Math.PI/2; floor.position.set(0,0.02,30); floor.receiveShadow=true; scene.add(floor);
}
function initializeStoreShelves(){
  const layout = [ {x:-22,z:15,rot:Math.PI/2,len:25,cat:'produce'}, {x:-15,z:40,rot:0,len:15,cat:'dairy'}, {x:0,z:40,rot:0,len:15,cat:'bakery'}, {x:15,z:40,rot:0,len:15,cat:'meat'}, {x:22,z:10,rot:-Math.PI/2,len:20,cat:'drinks'}, {x:-10,z:25,rot:0,len:12,cat:'pantry'}, {x:2,z:25,rot:0,len:12,cat:'snacks'}, {x:14,z:25,rot:0,len:12,cat:'household'}, {x:-5,z:12,rot:0,len:20,cat:'frozen'} ];
  const sMat = new THREE.MeshStandardMaterial({color:0x8B7355,roughness:0.7,metalness:0.1}); const bMat = new THREE.MeshStandardMaterial({color:0xD4C4A8,roughness:0.8});
  const catNames = {produce:'🥦 Obst & Gemüse',dairy:'🥛 Molkerei',bakery:'🍞 Bäckerei',meat:'🥩 Fleisch & Wurst',drinks:'🥤 Getränke',pantry:'🍚 Trockenwaren',snacks:'🍫 Snacks',household:'🧽 Haushalt',frozen:'🧊 Tiefkühl'};
  layout.forEach((L,li)=>{ const prods = ProductCatalog.filter(p=>p.category===L.cat); if(!prods.length) return; const sc=Math.ceil(L.len/3); const sp=L.len/sc;
    for(let s=0;s<sc;s++){ const sx=L.x+(s-(sc-1)/2)*sp, sz=L.z; const sg=new THREE.Group(); sg.position.set(sx,0,sz); sg.rotation.y=L.rot;
      const pGeo=new THREE.CylinderGeometry(0.08,0.08,2.2,8); [-1.2,1.2].forEach(px=>[-0.4,0.4].forEach(pz=>{ const p=new THREE.Mesh(pGeo,sMat); p.position.set(px,1.1,pz); p.castShadow=true; sg.add(p); }));
      for(let lvl=0;lvl<4;lvl++){ const y=0.4+lvl*0.5; const b=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.04,0.8), bMat); b.position.set(0,y,0); b.receiveShadow=true; b.castShadow=true; sg.add(b);
        const pp=5; prods.slice(lvl*pp,(lvl+1)*pp).forEach((prod,pi)=>{ if(!prod) return; const px=-1.1+(pi+1)*(2.2/(pp+1)); const pm=createProductMesh(prod); pm.position.set(px,y+0.15,0); pm.userData={...prod,shelfId:`${li}-${s}-${lvl}-${pi}`,interactable:true,type:'product',onShelf:true}; sg.add(pm); GameState.supermarket.shelves.push({id:`${li}-${s}-${lvl}-${pi}`,productId:prod.id,quantity:10+Math.floor(Math.random()*10),maxQuantity:20,position:new THREE.Vector3(sx+px,y+0.15,sz),rotation:L.rot,restockPrice:prod.buyPrice,productMesh:pm}); });
      } const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5,0.4), new THREE.MeshStandardMaterial({color:0x2C3E50,roughness:0.5,emissive:0x2C3E50,emissiveIntensity:0.2})); sign.position.set(0,2.3,0.45); sign.rotation.x=-Math.PI/12; sg.add(sign);
      const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=64; const ctx=canvas.getContext('2d'); ctx.fillStyle='#ECF0F1'; ctx.font='bold 32px Arial'; ctx.textAlign='center'; ctx.fillText(catNames[L.cat]||L.cat,128,40); const tex=new THREE.CanvasTexture(canvas); const lMat=new THREE.SpriteMaterial({map:tex,transparent:true}); const lbl=new THREE.Sprite(lMat); lbl.position.set(0,2.3,0.5); lbl.scale.set(2.5,0.4,1); sg.add(lbl);
      scene.add(sg);
    }});
}
function createProductMesh(prod){
  const g=new THREE.Group(); let mesh; const scale=0.12; const col=getProductColor(prod.id);
  switch(prod.category){ case'produce': mesh=new THREE.Mesh(new THREE.SphereGeometry(scale,12,12), new THREE.MeshStandardMaterial({color:col,roughness:0.6})); mesh.scale.set(1,0.8,1); break; case'dairy': mesh=new THREE.Mesh(new THREE.BoxGeometry(scale*1.2,scale*1.8,scale), new THREE.MeshStandardMaterial({color:col,roughness:0.5})); break; case'bakery': mesh=new THREE.Mesh(new THREE.BoxGeometry(scale*1.5,scale*0.8,scale*1.2), new THREE.MeshStandardMaterial({color:0xD4A574,roughness:0.7})); break; case'meat': mesh=new THREE.Mesh(new THREE.BoxGeometry(scale*1.3,scale*0.5,scale*1.5), new THREE.MeshStandardMaterial({color:0xC0392B,roughness:0.8})); break; case'drinks': mesh=new THREE.Mesh(new THREE.CylinderGeometry(scale*0.5,scale*0.5,scale*2.2,12), new THREE.MeshStandardMaterial({color:col,roughness:0.3,metalness:0.2})); break; case'frozen': mesh=new THREE.Mesh(new THREE.BoxGeometry(scale*1.4,scale*1.2,scale*0.8), new THREE.MeshStandardMaterial({color:0x87CEEB,roughness:0.4,metalness:0.1})); break; default: mesh=new THREE.Mesh(new THREE.BoxGeometry(scale,scale*1.5,scale), new THREE.MeshStandardMaterial({color:col,roughness:0.6})); }
  mesh.castShadow=true; mesh.receiveShadow=true; g.add(mesh);
  const canvas=document.createElement('canvas'); canvas.width=128; canvas.height=64; const ctx=canvas.getContext('2d'); ctx.fillStyle='rgba(0,0,0,0.7)'; ctx.fillRect(0,0,128,64); ctx.fillStyle='#FFF'; ctx.font='11px Arial'; ctx.textAlign='center'; const n=prod.name.length>12?prod.name.substring(0,10)+'..':prod.name; ctx.fillText(n,64,22); ctx.fillText(`${(prod.sellPrice/100).toFixed(2)}€`,64,42); const tex=new THREE.CanvasTexture(canvas); const lMat=new THREE.SpriteMaterial({map:tex,transparent:true}); const lbl=new THREE.Sprite(lMat); lbl.position.set(0,scale*1.5,0); lbl.scale.set(0.4,0.2,1); g.add(lbl); return g;
}
function getProductColor(id){ const c={apple:0xE74C3C,banana:0xF1C40F,orange:0xE67E22,tomato:0xC0392B,lettuce:0x27AE60,carrot:0xE67E22,onion:0xF5E6C8,potato:0xD4A574,milk:0xFFFFFF,cheese:0xF39C12,butter:0xFDEBD0,yogurt:0xFFFFFF,eggs:0xFFF8DC,bread:0xD4A574,bun:0xE8C58E,croissant:0xF5DEB3,chicken:0xF5E6C8,beef:0x8B0000,salami:0xC0392B,ham:0xE67E22,water:0x87CEEB,cola:0x2C3E50,juice:0xF39C12,beer:0xF39C12,wine:0x8B0000,pasta:0xF5DEB3,rice:0xFFFFFF,flour:0xFFFFFF,sugar:0xFFFFFF,oil:0xF39C12,chips:0xE67E22,chocolate:0x4A2C2A,cookies:0xD4A574,icecream:0xF5E6C8,soap:0x87CEEB,shampoo:0xF39C12,toothpaste:0xFFFFFF,detergent:0x3498DB,toilet_paper:0xFFFFFF,pizza:0xE67E22,fries:0xF5DEB3,veggies_frozen:0x27AE60}; return c[id]||0xBDC3C7; }
function createCheckoutCounters(){
  const cMat=new THREE.MeshStandardMaterial({color:0x2C3E50,roughness:0.6,metalness:0.1}); const sMat=new THREE.MeshStandardMaterial({color:0x000000,emissive:0x00FF88,emissiveIntensity:0.5,roughness:0.1}); const bMat=new THREE.MeshStandardMaterial({color:0x1A1A2E,roughness:0.9});
  for(let i=0;i<3;i++){ const x=-6+i*6, z=18; const ctr=new THREE.Group(); ctr.position.set(x,0,z);
    const body=new THREE.Mesh(new THREE.BoxGeometry(3.5,1.1,1.5), cMat); body.position.y=0.55; body.castShadow=true; body.receiveShadow=true; ctr.add(body);
    const belt=new THREE.Mesh(new THREE.BoxGeometry(3.5,0.05,2.5), bMat); belt.position.set(0,1.1,0.8); ctr.add(belt);
    const scanner=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.15,0.3), new THREE.MeshStandardMaterial({color:0x1A1A1A})); scanner.position.set(-1.2,1.2,0.5); ctr.add(scanner);
    const glass=new THREE.Mesh(new THREE.BoxGeometry(0.25,0.02,0.25), new THREE.MeshStandardMaterial({color:0x00FF88,emissive:0x00FF88,emissiveIntensity:1,transparent:true,opacity:0.5})); glass.position.set(-1.2,1.25,0.5); ctr.add(glass);
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(0.6,0.4), sMat); screen.position.set(1.2,1.5,0.76); screen.rotation.y=Math.PI; ctr.add(screen);
    const canvas=document.createElement('canvas'); canvas.width=128; canvas.height=64; const ctx=canvas.getContext('2d'); ctx.fillStyle='#ECF0F1'; ctx.font='bold 40px Arial'; ctx.textAlign='center'; ctx.fillText(`Kasse ${i+1}`,64,40); const tex=new THREE.CanvasTexture(canvas); const lMat=new THREE.SpriteMaterial({map:tex,transparent:true}); const lbl=new THREE.Sprite(lMat); lbl.position.set(0,1.6,-0.8); lbl.scale.set(1.5,0.75,1); ctr.add(lbl);
    for(let q=1;q<=4;q++){ const m=new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.15,0.05,8), new THREE.MeshStandardMaterial({color:0xE74C3C,emissive:0xE74C3C,emissiveIntensity:0.3})); m.position.set(x-1.5+q*0.8,0.03,z-3); scene.add(m); }
    ctr.userData={type:'checkout',registerId:i,interactable:true}; scene.add(ctr);
  }
}
function createEntranceArea(){
  const rMat=new THREE.MeshStandardMaterial({color:0x7F8C8D,metalness:0.7,roughness:0.3}); const rack=new THREE.Group(); rack.position.set(-10,0,8);
  const base=new THREE.Mesh(new THREE.BoxGeometry(8,0.3,2), rMat); base.position.y=0.15; rack.add(base);
  const pGeo=new THREE.CylinderGeometry(0.05,0.05,1.5,8); [-3.5,3.5].forEach(px=>[-0.8,0.8].forEach(pz=>{ const p=new THREE.Mesh(pGeo,rMat); p.position.set(px,0.9,pz); rack.add(p); }));
  const signC=document.createElement('canvas'); signC.width=300; signC.height=60; const sctx=signC.getContext('2d'); sctx.fillStyle='#2C3E50'; sctx.fillRect(0,0,300,60); sctx.fillStyle='#ECF0F1'; sctx.font='bold 32px Arial'; sctx.textAlign='center'; sctx.fillText('🛒 Einkaufswagen',150,40); const st=new THREE.CanvasTexture(signC); const sMat=new THREE.MeshStandardMaterial({map:st,transparent:true}); const sign=new THREE.Mesh(new THREE.PlaneGeometry(3,0.5), sMat); sign.position.set(0,1.8,1.1); rack.add(sign); scene.add(rack);
  for(let i=0;i<4;i++) createShoppingCart(-12+i*2.5,0,6);
  const mat=new THREE.Mesh(new THREE.PlaneGeometry(4,1.5), new THREE.MeshStandardMaterial({color:0xE74C3C,roughness:0.9})); mat.rotation.x=-Math.PI/2; mat.position.set(0,0.02,8); scene.add(mat);
}
function createBackroom(){
  const door=new THREE.Mesh(new THREE.BoxGeometry(1.5,2.5,0.1), new THREE.MeshStandardMaterial({color:0x8B4513,roughness:0.7})); door.position.set(20,1.25,45); door.userData={type:'backroom',interactable:true}; scene.add(door);
  const signC=document.createElement('canvas'); signC.width=200; signC.height=60; const sctx=signC.getContext('2d'); sctx.fillStyle='#2C3E50'; sctx.fillRect(0,0,200,60); sctx.fillStyle='#ECF0F1'; sctx.font='bold 28px Arial'; sctx.textAlign='center'; sctx.fillText('🚪 Lager',100,40); const st=new THREE.CanvasTexture(signC); const sMat=new THREE.MeshStandardMaterial({map:st,transparent:true}); const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.3), sMat); sign.position.set(20,1.5,45.1); scene.add(sign);
  const delivery=new THREE.Mesh(new THREE.PlaneGeometry(8,6), new THREE.MeshStandardMaterial({color:0x95A5A6,roughness:0.9})); delivery.rotation.x=-Math.PI/2; delivery.position.set(20,0.02,52); scene.add(delivery); createDeliveryTruck(20,0,56);
}
function createDeliveryTruck(x,y,z){
  const tMat=new THREE.MeshStandardMaterial({color:0xFFFFFF,roughness:0.5,metalness:0.3}); const tdMat=new THREE.MeshStandardMaterial({color:0x34495E,roughness:0.5});
  const truck=new THREE.Group(); const cab=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.5,2),tMat); cab.position.set(0,1.25,1.5); cab.castShadow=true; truck.add(cab);
  const ws=new THREE.Mesh(new THREE.PlaneGeometry(2,1.5), new THREE.MeshStandardMaterial({color:0x87CEEB,transparent:true,opacity:0.3,side:THREE.DoubleSide})); ws.position.set(0,1.5,2.51); truck.add(ws);
  const trailer=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.5,6),tMat); trailer.position.set(0,1.25,-2); trailer.castShadow=true; truck.add(trailer);
  const wGeo=new THREE.CylinderGeometry(0.4,0.4,0.3,12); const wMat=new THREE.MeshStandardMaterial({color:0x1A1A1A}); [-1.2,1.2].forEach(px=>[1.5,-0.5,-3.5].forEach(pz=>{ const w=new THREE.Mesh(wGeo,wMat); w.position.set(px,0.4,pz); w.rotation.x=Math.PI/2; w.castShadow=true; truck.add(w); }));
  truck.position.set(x,y,z); scene.add(truck);
}
function createProps(){ for(let i=0;i<20;i++){ const a=(i/20)*Math.PI*2, r=50+Math.random()*20; createTree(Math.cos(a)*r,0,Math.sin(a)*r); } for(let x=-40;x<=40;x+=20){ createStreetLamp(x,0,-20); createStreetLamp(x,0,50); } }
function createTree(x,y,z){ const tMat=new THREE.MeshStandardMaterial({color:0x4A3728,roughness:0.9}); const lMat=new THREE.MeshStandardMaterial({color:0x2E7D32,roughness:0.8}); const tree=new THREE.Group(); const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.5,3,8),tMat); trunk.position.y=1.5; trunk.castShadow=true; tree.add(trunk); for(let i=0;i<3;i++){ const l=new THREE.Mesh(new THREE.SphereGeometry(2.5-i*0.5,8,6),lMat); l.position.y=3+i*1.5; l.castShadow=true; tree.add(l); } tree.position.set(x,y,z); scene.add(tree); }
function createStreetLamp(x,y,z){ const lMat=new THREE.MeshStandardMaterial({color:0x333333,roughness:0.5,metalness:0.5}); const gMat=new THREE.MeshStandardMaterial({color:0xFFF8E7,emissive:0xFFF8E7,emissiveIntensity:2,roughness:0.1}); const lamp=new THREE.Group(); const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,6,8),lMat); pole.position.y=3; pole.castShadow=true; lamp.add(pole); const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.5,8),lMat); arm.position.set(0.75,5.5,0); arm.rotation.z=-Math.PI/2; lamp.add(arm); const fix=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.3,0.3),lMat); fix.position.set(1.5,5.5,0); lamp.add(fix); const glass=new THREE.Mesh(new THREE.BoxGeometry(0.4,0.2,0.2),gMat); glass.position.set(1.5,5.4,0); lamp.add(glass); const pl=new THREE.PointLight(0xFFF8E7,30,20); pl.position.set(1.5,5.4,0); pl.castShadow=true; lamp.add(pl); lamp.position.set(x,y,z); scene.add(lamp); }

// ============ INPUT HANDLING ============
function setupEventListeners(){
  document.addEventListener('keydown',(e)=>{ const kb=GameState.keybinds; if(e.code===kb.forward)inputState.moveZ=-1; else if(e.code===kb.backward)inputState.moveZ=1; else if(e.code===kb.left)inputState.moveX=-1; else if(e.code===kb.right)inputState.moveX=1; else if(e.code===kb.sprint)inputState.sprint=true; else if(e.code===kb.crouch)inputState.crouch=true; else if(e.code===kb.jump)inputState.jump=true; else if(e.code===kb.interact)inputState.interact=true; else if(e.code===kb.inventory)toggleInventory(); else if(e.code===kb.pause)togglePause(); });
  document.addEventListener('keyup',(e)=>{ const kb=GameState.keybinds; if(e.code===kb.forward&&inputState.moveZ===-1)inputState.moveZ=0; else if(e.code===kb.backward&&inputState.moveZ===1)inputState.moveZ=0; else if(e.code===kb.left&&inputState.moveX===-1)inputState.moveX=0; else if(e.code===kb.right&&inputState.moveX===1)inputState.moveX=0; else if(e.code===kb.sprint)inputState.sprint=false; else if(e.code===kb.crouch)inputState.crouch=false; else if(e.code===kb.jump)inputState.jump=false; else if(e.code===kb.interact)inputState.interact=false; });
  document.addEventListener('mousemove',(e)=>{ if(!pointerLockEnabled) return; const s=GameState.settings.mouseSensitivity; const inv=GameState.settings.invertMouse?-1:1; GameState.camera.yaw-=e.movementX*s; GameState.camera.pitch-=e.movementY*s*inv; GameState.camera.pitch=THREE.MathUtils.clamp(GameState.camera.pitch,-Math.PI/2+0.01,Math.PI/2-0.01); camera.rotation.order='YXZ'; camera.rotation.y=GameState.camera.yaw; camera.rotation.x=GameState.camera.pitch; });
  document.addEventListener('click',()=>{ if(pointerLockEnabled&&GameState.currentScreen==='game'){ raycaster.setFromCamera(new THREE.Vector2(0,0),camera); const hits=raycaster.intersectObjects(scene.children,true); for(const h of hits){ if(h.object.userData.interactable){ handleInteraction(h.object); break; } } } });
  renderer.domElement.addEventListener('click',()=>{ if(GameState.currentScreen==='game'&&!pointerLockEnabled) renderer.domElement.requestPointerLock(); });
  document.addEventListener('pointerlockchange',()=>{ pointerLockEnabled=document.pointerLockElement===renderer.domElement; document.getElementById('crosshair').style.opacity=pointerLockEnabled?'1':'0.3'; });
  window.addEventListener('blur',()=>{ if(GameState.currentScreen==='game') pauseGame(); });
  setupMobileControls();
}
function handleInteraction(obj){ const d=obj.userData; if(d.type==='product'&&d.onShelf) pickUpProduct(d); else if(d.type==='checkout') openCheckout(d.registerId); else if(d.type==='backroom') showManagementMenu(); }
function pickUpProduct(d){ const sm=GameState.supermarket; const prod=ProductById[d.id]; if(!prod) return; const shelf=sm.shelves.find(s=>s.id===d.shelfId); if(!shelf||shelf.quantity<=0){ showNotification('❌ Ausverkauft!','error'); return; } if(sm.cart.length>=sm.maxCartItems){ showNotification('🛒 Warenkorb voll!','warning'); return; } if(sm.currentWeight+prod.weight>sm.maxInventoryWeight){ showNotification('⚖️ Zu schwer!','warning'); return; } shelf.quantity--; sm.cart.push({productId:prod.id,quantity:1,price:prod.sellPrice}); sm.currentWeight+=prod.weight; if(shelf.productMesh){ shelf.productMesh.scale.setScalar(0.7); setTimeout(()=>{if(shelf.productMesh)shelf.productMesh.scale.setScalar(1);},200); } showNotification(`🛒 ${prod.name} (${(prod.sellPrice/100).toFixed(2)}€)`,'success'); updateSupermarketHUD(); }
function openCheckout(reg){ const sm=GameState.supermarket; if(sm.cart.length===0){ showNotification('🛒 Warenkorb ist leer','info'); return; } let total=0; sm.cart.forEach(it=>total+=it.price*it.quantity); if(sm.money>=total){ sm.money-=total; sm.dailyRevenue+=total; sm.totalRevenue+=total; sm.dailyCustomers++; sm.reputation=Math.min(100,sm.reputation+1); showNotification(`✅ Bezahlt: €${(total/100).toFixed(2)}`,'success'); sm.cart=[]; sm.currentWeight=0; updateSupermarketHUD(); }else{ showNotification('💸 Nicht genug Geld!','error'); } }
function showManagementMenu(){ /* ... existing implementation ... */ }

// ============ MOVEMENT ============
function updateMovement(delta){
  if(!character||GameState.currentScreen!=='game') return; const p=GameState.player; const sp=inputState.sprint?8:5; const cs=2.5; const cspeed=inputState.crouch?cs:sp;
  const fwd=new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y=0; fwd.normalize(); const rgt=new THREE.Vector3(); rgt.crossVectors(fwd,new THREE.Vector3(0,1,0)); rgt.normalize();
  const tv=new THREE.Vector3(); tv.addScaledVector(fwd,-inputState.moveZ); tv.addScaledVector(rgt,inputState.moveX); if(tv.length()>0) tv.normalize().multiplyScalar(cspeed);
  const acc=inputState.crouch?15:25; p.velocity.lerp(tv,1-Math.exp(-acc*delta)); p.velocity.y-=30*delta;
  if(inputState.jump&&p.isGrounded&&!inputState.crouch){ p.velocity.y=10; p.isGrounded=false; }
  const md=p.velocity.clone().multiplyScalar(delta); const gy=character.options.height*0.5;
  if(character.group.position.y+md.y<=gy){ character.group.position.y=gy; p.velocity.y=0; p.isGrounded=true; }else{ character.group.position.y+=md.y; p.isGrounded=false; }
  character.group.position.x+=md.x; character.group.position.z+=md.z;
  if(tv.length()>0.1){ const ta=Math.atan2(tv.x,tv.z); character.group.rotation.y=THREE.MathUtils.lerp(character.group.rotation.y,ta,1-Math.exp(-15*delta)); }
  updateCameraPosition();
  character.update(delta,{moveX:inputState.moveX,moveZ:inputState.moveZ,sprint:inputState.sprint,crouch:inputState.crouch,lookYaw:GameState.camera.yaw,lookPitch:GameState.camera.pitch});
}

// ============ SUPERMARKET LOGIC ============
function updateSupermarket(delta){
  const sm=GameState.supermarket; sm.time+=delta*sm.timeSpeed*60; const hour=Math.floor(sm.time/60)%24; const wasOpen=sm.isOpen; sm.isOpen=hour>=sm.openHour&&hour<sm.closeHour;
  if(sm.isOpen&&!wasOpen){ showNotification('🏪 Supermarkt geöffnet!','info'); generateDailyCustomers(); } else if(!sm.isOpen&&wasOpen){ showNotification('🔒 Supermarkt geschlossen','warning'); payDailySalaries(); sm.dailyCustomers=0; sm.dailyRevenue=0; sm.day++; generateDailyCustomers(); }
  if(sm.pendingOrders) sm.pendingOrders.forEach(o=>{ if(!o.delivered&&o.arrivalTime<=sm.time){ const p=ProductById[o.productId]; showNotification(`🚚 Lieferung: ${o.quantity}x ${p.name}`,'info'); setTimeout(()=>{if(!o.delivered) unloadDeliveryAuto(o);},30000); } });
  sm.employees.forEach(e=>{ const h=Math.floor(sm.time/60)%24; const wh=h>=8&&h<22; if(wh&&sm.isOpen){ e.fatigue=Math.min(100,e.fatigue+delta*2); e.efficiency=Math.max(0.3,1-e.fatigue/150); }else{ e.fatigue=Math.max(0,e.fatigue-delta*5); e.efficiency=Math.min(1,e.efficiency+delta*0.5); } if(e.fatigue>80)e.mood=Math.max(0,e.mood-delta*5); else if(e.fatigue<30)e.mood=Math.min(100,e.mood+delta*2); if(e.role==='stocker'&&wh&&sm.isOpen&&Math.random()<delta*e.efficiency*0.1) autoRestock(e); if(e.role==='cleaner'&&wh&&sm.isOpen&&Math.random()<delta*0.05) sm.reputation=Math.min(100,sm.reputation+0.1); });
  if(sm.nextCustomerSpawn!==undefined){ sm.nextCustomerSpawn-=delta; if(sm.nextCustomerSpawn<=0&&sm.dailyCustomers<(sm.expectedCustomers||30)){ sm.nextCustomerSpawn=30+Math.random()*60; sm.dailyCustomers++; simulateCustomerPurchase(); } }
  if(Math.random()<delta*0.001) sm.shelves.forEach(s=>{ const p=ProductById[s.productId]; if(p&&p.perishable&&s.quantity>0&&Math.random()<0.01){ const sp=Math.ceil(s.quantity*0.1); s.quantity=Math.max(0,s.quantity-sp); sm.money-=p.buyPrice*sp; showNotification(`🗑️ ${sp}x ${p.name} verdorben!`,'warning'); } });
  updateSupermarketHUD();
}
function generateDailyCustomers(){ const sm=GameState.supermarket; sm.expectedCustomers=Math.floor(20+sm.reputation*0.5+Math.random()*10); if(sm.upgrades){ if(sm.upgrades.includes('local_ads'))sm.expectedCustomers+=5; if(sm.upgrades.includes('loyalty_card'))sm.expectedCustomers=Math.floor(sm.expectedCustomers*1.2); } }
function simulateCustomerPurchase(){ const sm=GameState.supermarket; const ss=sm.shelves.filter(s=>s.quantity>0); if(!ss.length) return; const n=1+Math.floor(Math.random()*5); let t=0; for(let i=0;i<n;i++){ const s=ss[Math.floor(Math.random()*ss.length)]; if(s.quantity<=0) continue; const p=ProductById[s.productId]; s.quantity--; t+=p.sellPrice; } if(t>0){ sm.money+=t; sm.dailyRevenue+=t; sm.totalRevenue+=t; sm.reputation=Math.min(100,sm.reputation+0.05); } }
function unloadDeliveryAuto(o){ const sm=GameState.supermarket; const p=ProductById[o.productId]; const sh=sm.shelves.filter(s=>s.productId===o.productId); let rem=o.quantity; sh.forEach(s=>{ const sp=s.maxQuantity-s.quantity; const a=Math.min(sp,rem); s.quantity+=a; rem-=a; }); if(rem>0){ if(!sm.backroomStorage)sm.backroomStorage=[]; const ex=sm.backroomStorage.find(s=>s.productId===o.productId); if(ex)ex.quantity+=rem; else sm.backroomStorage.push({productId:o.productId,quantity:rem}); } o.delivered=true; }
function payDailySalaries(){ const sm=GameState.supermarket; const ts=sm.employees.reduce((s,e)=>s+e.salary/30,0); if(sm.money>=ts){ sm.money-=ts; showNotification(`💸 Gehälter: €${(ts/100).toFixed(2)}`,'info'); }else{ sm.employees.forEach(e=>e.mood=Math.max(0,e.mood-20)); showNotification('⚠️ Gehälter nicht gezahlt!','error'); } sm.money-=2800/30; }
function autoRestock(e){ const sm=GameState.supermarket; const es=sm.shelves.filter(s=>s.quantity<s.maxQuantity*0.3); if(!es.length) return; const s=es[Math.floor(Math.random()*es.length)]; const p=ProductById[s.productId]; let fb=0; if(sm.backroomStorage){ const st=sm.backroomStorage.find(s=>s.productId===s.productId); if(st&&st.quantity>0){ fb=Math.min(st.quantity,s.maxQuantity-s.quantity); st.quantity-=fb; s.quantity+=fb; } } const fm=Math.min(s.maxQuantity-s.quantity,5); s.quantity+=fm; if(fb+fm>0) showNotification(`📦 ${e.name} füllte ${fb+fm}x ${p.name} auf`,'info'); }
function updateSupermarketHUD(){
  const sm=GameState.supermarket; const m=document.getElementById('hudMoney'); if(m)m.textContent=`€${(sm.money/100).toFixed(2)}`;
  const t=document.getElementById('hudTime'); if(t){ const h=Math.floor(sm.time/60)%24; const mi=Math.floor(sm.time%60); t.textContent=`${h.toString().padStart(2,'0')}:${mi.toString().padStart(2,'0')}`; t.style.color=sm.isOpen?'#2ecc71':'#e74c3c'; }
  const d=document.getElementById('hudDay'); if(d)d.textContent=sm.day;
  const r=document.getElementById('hudReputation'); if(r){ const st=Math.max(1,Math.ceil(sm.reputation/20)); r.textContent='★'.repeat(st)+'☆'.repeat(5-st); }
  const c=document.getElementById('hudCart'); if(c)c.textContent=`${sm.cart.length}/${sm.maxCartItems}`;
  const e=document.getElementById('hudEmployees'); if(e)e.textContent=`${sm.employees.length}/5`;
}

// ============ UI ============
function setupUI(){ setupUIButtons(); loadSettings(); updateKeybindDisplay(); }
function setupUIButtons(){
  document.getElementById('btnNewGame').onclick = startNewGame;
  document.getElementById('btnLoadGame').onclick = () => showScreen('loadMenu');
  document.getElementById('btnSettingsMain').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnQuit').onclick = () => window.close();
  document.getElementById('btnBackFromLoad').onclick = () => showScreen('mainMenu');
  document.getElementById('btnBackFromSettings').onclick = () => showScreen(GameState.currentScreen==='game'?'pauseMenu':'mainMenu');
  document.getElementById('renderScale').addEventListener('input',e=>{ document.getElementById('renderScaleValue').textContent=e.target.value+'%'; GameState.settings.renderScale=parseInt(e.target.value)/100; });
  document.getElementById('shadowQuality').addEventListener('change',e=>{ GameState.settings.shadowQuality=e.target.value; updateShadowQuality(); });
  document.getElementById('fov').addEventListener('input',e=>{ document.getElementById('fovValue').textContent=e.target.value+'°'; GameState.settings.fov=parseInt(e.target.value); camera.fov=GameState.settings.fov; camera.updateProjectionMatrix(); });
  document.getElementById('masterVol').addEventListener('input',e=>{ document.getElementById('masterVolValue').textContent=e.target.value+'%'; GameState.settings.masterVolume=parseInt(e.target.value)/100; });
  document.getElementById('sfxVol').addEventListener('input',e=>{ document.getElementById('sfxVolValue').textContent=e.target.value+'%'; GameState.settings.sfxVolume=parseInt(e.target.value)/100; });
  document.getElementById('musicVol').addEventListener('input',e=>{ document.getElementById('musicVolValue').textContent=e.target.value+'%'; GameState.settings.musicVolume=parseInt(e.target.value)/100; });
  document.getElementById('autoSave').addEventListener('change',e=>{ GameState.settings.autoSave=e.target.checked; });
  document.getElementById('showFPS').addEventListener('change',e=>{ GameState.settings.showFPS=e.target.checked; });
  document.getElementById('invertMouse').addEventListener('change',e=>{ GameState.settings.invertMouse=e.target.checked; });
  document.getElementById('btnResume').onclick = resumeGame;
  document.getElementById('btnSavePause').onclick = () => showScreen('saveMenu');
  document.getElementById('btnSettingsPause').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnMainMenu').onclick = returnToMainMenu;
  document.getElementById('btnBackFromSave').onclick = () => showScreen('pauseMenu');
}
function showScreen(id){ document.queryAll('.overlay,.pause-overlay').forEach(el=>el.classList.add('hidden')); document.getElementById(id).classList.remove('hidden'); GameState.currentScreen=id.replace('Menu','').replace('Menu',''); if(id==='loadMenu')refreshLoadSlots(); if(id==='saveMenu')refreshSaveSlots(); if(id==='settingsMenu')updateSettingsDisplay(); }
function togglePause(){ if(GameState.currentScreen==='game')pauseGame(); else if(GameState.currentScreen==='pauseMenu')resumeGame(); }
function pauseGame(){ GameState.isPaused=true; document.exitPointerLock(); showScreen('pauseMenu'); }
function resumeGame(){ GameState.isPaused=false; showScreen('game'); requestPointerLock(); }
function returnToMainMenu(){ GameState.isPaused=false; GameState.currentScreen='mainMenu'; showScreen('mainMenu'); if(character){ character.group.position.set(0,character.options.height*0.5,-20); GameState.camera.yaw=0; GameState.camera.pitch=0; } }
function hideAllMenus(){ document.querySelectorAll('.overlay,.pause-overlay').forEach(el=>el.classList.add('hidden')); }
function updateKeybindDisplay(){ const c=document.getElementById('keybindsList'); c.innerHTML=''; const entries=[{key:'forward',label:'Vorwärts'},{key:'backward',label:'Rückwärts'},{key:'left',label:'Links'},{key:'right',label:'Rechts'},{key:'jump',label:'Springen'},{key:'sprint',label:'Sprinten'},{key:'crouch',label:'Ducken'},{key:'interact',label:'Interagieren'},{key:'inventory',label:'Inventar'},{key:'pause',label:'Pause/Menü'}]; entries.forEach(({key,label})=>{ const r=document.createElement('div'); r.style.display='flex'; r.style.justifyContent='space-between'; r.style.alignItems='center'; r.style.padding='0.5rem 0'; r.style.borderBottom='1px solid #2a2a4a'; r.innerHTML=`<span style="color:#aaa;">${label}</span><button class="keybind-btn" data-action="${key}" id="keybind-${key}">${GameState.keybinds[key]}</button>`; c.appendChild(r); }); c.querySelectorAll('.keybind-btn').forEach(btn=>btn.addEventListener('click',()=>startKeybindListening(btn))); }
function startKeybindListening(btn){ const a=btn.dataset.action; btn.classList.add('listening'); btn.textContent='...'; function onKD(e){ e.preventDefault(); GameState.keybinds[a]=e.code; btn.textContent=e.code; btn.classList.remove('listening'); document.removeEventListener('keydown',onKD); saveSettings(); } document.addEventListener('keydown',onKD); }
function updateSettingsDisplay(){ document.getElementById('renderScale').value=GameState.settings.renderScale*100; document.getElementById('renderScaleValue').textContent=Math.round(GameState.settings.renderScale*100)+'%'; document.getElementById('shadowQuality').value=GameState.settings.shadowQuality; document.getElementById('fov').value=GameState.settings.fov; document.getElementById('fovValue').textContent=GameState.settings.fov+'°'; document.getElementById('masterVol').value=GameState.settings.masterVolume*100; document.getElementById('masterVolValue').textContent=Math.round(GameState.settings.masterVolume*100)+'%'; document.getElementById('sfxVol').value=GameState.settings.sfxVolume*100; document.getElementById('sfxVolValue').textContent=Math.round(GameState.settings.sfxVolume*100)+'%'; document.getElementById('musicVol').value=GameState.settings.musicVolume*100; document.getElementById('musicVolValue').textContent=Math.round(GameState.settings.musicVolume*100)+'%'; document.getElementById('autoSave').checked=GameState.settings.autoSave; document.getElementById('showFPS').checked=GameState.settings.showFPS; document.getElementById('invertMouse').checked=GameState.settings.invertMouse; }
function updateShadowQuality(){ const q=GameState.settings.shadowQuality; const sz={low:512,medium:1024,high:2048,ultra:4096}; const s=sz[q]||1024; scene.traverse(o=>{ if(o.isLight&&o.shadow)o.shadow.mapSize.set(s,s); }); }
function loadSettings(){ const s=localStorage.getItem('supermarket_settings'); if(s)Object.assign(GameState.settings,JSON.parse(s)); const sk=localStorage.getItem('supermarket_keybinds'); if(sk)Object.assign(GameState.keybinds,JSON.parse(sk)); }
function saveSettings(){ localStorage.setItem('supermarket_settings',JSON.stringify(GameState.settings)); localStorage.setItem('supermarket_keybinds',JSON.stringify(GameState.keybinds)); }
function refreshLoadSlots(){ const saves=getSaveSlots(); const c=document.getElementById('loadSlots'); if(saves.every(s=>!s)){ c.innerHTML='<p style="color:#888;text-align:center;padding:2rem;">Keine Spielstände</p>'; return; } c.innerHTML=saves.map((s,i)=>{ if(!s) return `<div class="save-slot empty"><div class="save-slot-info"><span class="save-slot-name">Slot ${i+1} (leer)</span><span class="save-slot-meta">Kein Spielstand</span></div></div>`; const dt=new Date(s.timestamp); const ds=dt.toLocaleDateString('de-DE')+' '+dt.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}); const sm=s.supermarket; const ms=sm?`€${(sm.money/100).toFixed(2)}`:'€0,00'; const ds2=sm?`Tag ${sm.day}`:'Tag 1'; return `<div class="save-slot"><div class="save-slot-info"><span class="save-slot-name">${s.name}</span><span class="save-slot-meta">${ds} | ${ds2} | ${ms} | Ruf: ${sm?.reputation||0}/100</span></div><div class="save-slot-actions"><button class="btn small" onclick="loadGame(${i})">📂 Laden</button><button class="btn small danger" onclick="deleteSave(${i})">🗑️</button></div></div>`; }).join(''); }
function refreshSaveSlots(){ const saves=getSaveSlots(); const c=document.getElementById('saveSlots'); c.innerHTML=saves.map((s,i)=>{ if(!s) return `<div class="save-slot empty"><div class="save-slot-info"><span class="save-slot-name">Slot ${i+1} (leer)</span><span class="save-slot-meta">Verfügbar</span></div><div class="save-slot-actions"><button class="btn small" onclick="saveToSlot(${i})">💾 Hier speichern</button></div></div>`; const dt=new Date(s.timestamp); const ds=dt.toLocaleDateString('de-DE')+' '+dt.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}); const sm=s.supermarket; const ms=sm?`€${(sm.money/100).toFixed(2)}`:'€0,00'; const ds2=sm?`Tag ${sm.day}`:'Tag 1'; return `<div class="save-slot"><div class="save-slot-info"><span class="save-slot-name">${s.name}</span><span class="save-slot-meta">${ds} | ${ds2} | ${ms} | Ruf: ${sm?.reputation||0}/100</span></div><div class="save-slot-actions"><button class="btn small" onclick="saveToSlot(${i})">💾 Überschreiben</button><button class="btn small danger" onclick="deleteSave(${i})">🗑️</button></div></div>`; }).join(''); }
function saveToSlot(i){ const n=prompt('Name:',`Spielstand ${i+1}`); if(n!==null){ saveGame(i,n); refreshSaveSlots(); refreshLoadSlots(); } }
function getSaveSlots(){ const s=localStorage.getItem('supermarket_saves'); return s?JSON.parse(s):[]; }
function saveGame(i,name){ const sm=GameState.supermarket; const sd=sm.shelves.map(sh=>({id:sh.id,productId:sh.productId,quantity:sh.quantity,maxQuantity:sh.maxQuantity,restockPrice:sh.restockPrice})); const ed=sm.employees.map(emp=>({name:emp.name,role:emp.role,skill:emp.skill,mood:emp.mood,salary:emp.salary,hours:emp.hours,efficiency:emp.efficiency,fatigue:emp.fatigue})); const data={version:1,timestamp:Date.now(),name:name||`Spielstand ${i+1}`,character:{...GameState.character},player:{position:{x:character.group.position.x,y:character.group.position.y,z:character.group.position.z},rotation:{x:character.group.rotation.x,y:character.group.rotation.y,z:character.group.rotation.z}},camera:{...GameState.camera},supermarket:{money:sm.money,day:sm.day,time:sm.time,timeSpeed:sm.timeSpeed,isOpen:sm.isOpen,openHour:sm.openHour,closeHour:sm.closeHour,inventory:sm.inventory,maxInventoryWeight:sm.maxInventoryWeight,currentWeight:sm.currentWeight,cart:sm.cart,maxCartItems:sm.maxCartItems,shelves:sd,products:sm.products,employees:ed,upgrades:sm.upgrades||[],reputation:sm.reputation,dailyCustomers:sm.dailyCustomers,dailyRevenue:sm.dailyRevenue,totalRevenue:sm.totalRevenue,pendingOrders:sm.pendingOrders||[],backroomStorage:sm.backroomStorage||[],researchPoints:sm.researchPoints||0,expectedCustomers:sm.expectedCustomers||0,nextCustomerSpawn:sm.nextCustomerSpawn||0},settings:{...GameState.settings},keybinds:{...GameState.keybinds}}; const saves=getSaveSlots(); saves[i]=data; localStorage.setItem('supermarket_saves',JSON.stringify(saves)); showNotification(`💾 Gespeichert: Slot ${i+1}`,'success'); }
function loadGame(i){ const saves=getSaveSlots(); const data=saves[i]; if(!data){ showNotification('❌ Kein Spielstand','error'); return false; } if(data.character){ Object.assign(GameState.character,data.character); if(character){ scene.remove(character.group); character=new RealisticCharacter(GameState.character); scene.add(character.group); } } if(data.player&&character){ character.group.position.set(data.player.position.x,data.player.position.y,data.player.position.z); character.group.rotation.set(data.player.rotation.x,data.player.rotation.y,data.player.rotation.z); } if(data.camera)Object.assign(GameState.camera,data.camera); if(data.supermarket){ const sm=GameState.supermarket; const sd=data.supermarket; sm.money=sd.money; sm.day=sd.day; sm.time=sd.time; sm.timeSpeed=sd.timeSpeed; sm.isOpen=sd.isOpen; sm.openHour=sd.openHour; sm.closeHour=sd.closeHour; sm.maxInventoryWeight=sd.maxInventoryWeight; sm.currentWeight=sd.currentWeight; sm.maxCartItems=sd.maxCartItems; sm.reputation=sd.reputation; sm.dailyCustomers=sd.dailyCustomers; sm.dailyRevenue=sd.dailyRevenue; sm.totalRevenue=sd.totalRevenue; sm.upgrades=sd.upgrades||[]; sm.researchPoints=sd.researchPoints||0; sm.expectedCustomers=sd.expectedCustomers||0; sm.nextCustomerSpawn=sd.nextCustomerSpawn||0; sm.cart=sd.cart||[]; sm.inventory=sd.inventory||[]; if(sd.shelves) sd.shelves.forEach(ss=>{ const sh=sm.shelves.find(s=>s.id===ss.id); if(sh){ sh.quantity=ss.quantity; sh.maxQuantity=ss.maxQuantity; sh.restockPrice=ss.restockPrice; if(sh.productMesh)sh.productMesh.scale.setScalar(sh.quantity>0?1:0.7); } }); sm.employees=[]; if(sd.employees) sd.employees.forEach(ed=>{ const r=EmployeeRoles.find(er=>er.id===ed.role); if(r) sm.employees.push({...ed}); }); sm.pendingOrders=sd.pendingOrders||[]; sm.backroomStorage=sd.backroomStorage||[]; } if(data.settings)Object.assign(GameState.settings,data.settings); if(data.keybinds)Object.assign(GameState.keybinds,data.keybinds); GameState.currentSaveId=i; GameState.currentScreen='game'; GameState.isPaused=false; updateCameraPosition(); updateSupermarketHUD(); updateSettingsDisplay(); updateKeybindDisplay(); showScreen('game'); requestPointerLock(); hideAllMenus(); showNotification(`📂 Geladen: ${data.name}`,'success'); return true; }
function deleteSave(i){ if(confirm('Löschen?')){ const saves=getSaveSlots(); saves[i]=null; localStorage.setItem('supermarket_saves',JSON.stringify(saves)); refreshLoadSlots(); refreshSaveSlots(); showNotification('🗑️ Gelöscht','info'); } }
window.loadGame=loadGame; window.deleteSave=deleteSave; window.saveToSlot=saveToSlot;

// Auto-save
let autoSaveTimer=0; function updateAutoSave(delta){ if(!GameState.settings.autoSave||GameState.currentScreen!=='game'||GameState.currentSaveId===null) return; autoSaveTimer+=delta; if(autoSaveTimer>=120){ autoSaveTimer=0; saveGame(GameState.currentSaveId,`Auto-Save Tag ${GameState.supermarket.day}`); showNotification('💾 Auto-Save','info'); } } const origUS=updateSupermarket; updateSupermarket=function(delta){ origUS(delta); updateAutoSave(delta); };

function toggleInventory(){ if(GameState.currentScreen==='game') showNotification('Inventar: Nicht implementiert','info'); }
function showNotification(msg,type='info'){ const a=document.getElementById('notificationArea'); const n=document.createElement('div'); n.className='notification '+type; n.textContent=msg; a.appendChild(n); setTimeout(()=>{n.style.animation='slideUp 0.3s ease-out reverse'; setTimeout(()=>n.remove(),300);},3000); }

// ============ CHEAT MENU ============
let cheatMenuOpen=false; function setupCheatMenu(){ const o=document.createElement('div'); o.id='cheatMenu'; o.style.cssText=`position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:linear-gradient(135deg,#1a1a2e,#0f0f1a);border:2px solid #e74c3c;border-radius:12px;padding:1.5rem;max-width:500px;width:90%;max-height:80vh;overflow-y:auto;color:#e0e0e0;z-index:200;display:none;box-shadow:0 0 40px rgba(231,76,60,0.3);font-family:monospace;`; o.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;border-bottom:1px solid #e74c3c;padding-bottom:0.5rem;"><h2 style="color:#e74c3c;margin:0;">🔧 CHEAT MENU (F1)</h2><span style="color:#888;font-size:.75rem;">Test only</span></div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem;margin-bottom:1rem;"><button class="cheat-btn" data-action="money10k">💰 +10k€</button><button class="cheat-btn" data-action="money100k">💰 +100k€</button><button class="cheat-btn" data-action="fillShelves">📦 Fill Shelves</button><button class="cheat-btn" data-action="maxRep">⭐ Max Rep</button><button class="cheat-btn" data-action="unlockAll">🔓 All Upgrades</button><button class="cheat-btn" data-action="hireAll">👥 All Staff</button><button class="cheat-btn" data-action="setTimeDay">☀️ 10:00</button><button class="cheat-btn" data-action="setTimeNight">🌙 21:00</button><button class="cheat-btn" data-action="skipDay">⏭️ Skip Day</button><button class="cheat-btn" data-action="freeShopping">🛒 Infinite €</button><button class="cheat-btn" data-action="maxSkills">📚 Max Skills</button><button class="cheat-btn" data-action="spawnCustomers">👥 Spawn Customers</button></div><div style="border-top:1px solid #2a2a4a;padding-top:1rem;"><h3 style="color:#f39c12;margin-bottom:.5rem;">Player</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem;"><button class="cheat-btn" data-action="godMode">🛡️ Godmode</button><button class="cheat-btn" data-action="speedBoost">⚡ Speed x3</button><button class="cheat-btn" data-action="noClip">👻 NoClip</button><button class="cheat-btn" data-action="resetPos">🔄 Reset Pos</button></div></div><div style="margin-top:1rem;padding:.75rem;background:rgba(231,76,60,.1);border:1px solid #e74c3c;border-radius:6px;font-size:.75rem;color:#aaa;">F1=Menu | F2=+1k€ | F3=Fill</div>`; document.body.appendChild(o); const st=document.createElement('style'); st.textContent=`.cheat-btn{background:linear-gradient(135deg,#2a2a4a,#1a1a2e);border:1px solid #3a3a5a;color:#e0e0e0;padding:.6rem .75rem;border-radius:6px;cursor:pointer;font-size:.75rem;transition:all .15s;text-align:center;}.cheat-btn:hover{border-color:#e74c3c;background:linear-gradient(135deg,#3a2a2a,#2a1a1a);transform:translateY(-1px);}.cheat-btn:active{transform:translateY(0);}`; document.head.appendChild(st); o.querySelectorAll('.cheat-btn').forEach(b=>b.addEventListener('click',()=>executeCheat(b.dataset.action))); document.addEventListener('keydown',e=>{ if(e.code==='F1'){e.preventDefault();toggleCheatMenu();} if(e.code==='F2'){e.preventDefault();executeCheat('money1k');} if(e.code==='F3'){e.preventDefault();executeCheat('fillShelves');} }); }
function toggleCheatMenu(){ cheatMenuOpen=!cheatMenuOpen; const o=document.getElementById('cheatMenu'); if(o){ o.style.display=cheatMenuOpen?'block':'none'; if(cheatMenuOpen)showNotification('🔧 Cheat Menu (F1)','warning'); } }
function executeCheat(a){ const sm=GameState.supermarket; switch(a){ case'money1k':sm.money+=100000;showNotification('💰 +1.000€','success');break; case'money10k':sm.money+=1000000;showNotification('💰 +10.000€','success');break; case'money100k':sm.money+=10000000;showNotification('💰 +100.000€','success');break; case'fillShelves':sm.shelves.forEach(s=>{s.quantity=s.maxQuantity; if(s.productMesh)s.productMesh.scale.setScalar(1);});showNotification('📦 Filled!','success');break; case'maxRep':sm.reputation=100;showNotification('⭐ Rep: 100','success');break; case'unlockAll':if(!sm.upgrades)sm.upgrades=[];Upgrades.forEach(u=>{if(!sm.upgrades.includes(u.id))sm.upgrades.push(u.id);});showNotification('🔓 All unlocked','success');break; case'hireAll':['cashier','stocker','cleaner','manager','security'].forEach((r,i)=>{if(sm.employees.length<5&&!sm.employees.some(e=>e.role===r)){const ro=EmployeeRoles.find(x=>x.id===r);sm.employees.push({name:['Test-Cashier','Test-Stocker','Test-Cleaner','Test-Manager','Test-Security'][i],role:r,skill:1,mood:100,salary:ro.baseSalary,hours:40,efficiency:1,fatigue:0});}});showNotification('👥 All hired','success');break; case'setTimeDay':sm.time=600;showNotification('☀️ 10:00','info');break; case'setTimeNight':sm.time=1260;showNotification('🌙 21:00','info');break; case'skipDay':sm.day++;sm.time=480;sm.dailyCustomers=0;sm.dailyRevenue=0;generateDailyCustomers();showNotification('⏭️ Day '+sm.day,'info');break; case'freeShopping':sm.money+=999999999;showNotification('🛒 Infinite €','success');break; case'maxSkills':sm.employees.forEach(e=>{e.skill=1;e.mood=100;e.efficiency=1;e.fatigue=0;});showNotification('📚 Max skills','success');break; case'spawnCustomers':for(let i=0;i<10;i++)simulateCustomerPurchase();showNotification('👥 10 customers','success');break; case'godMode':case'speedBoost':case'noClip':showNotification('Not implemented','info');break; case'resetPos':if(character){character.group.position.set(0,character.options.height*0.5,-20);GameState.camera.yaw=0;GameState.camera.pitch=0;}showNotification('🔄 Reset','info');break; } updateSupermarketHUD(); }
setupCheatMenu();

// ============ ANIMATION LOOP ============
let fpsCounter=0,fpsTime=0,currentFPS=0; function animate(){ requestAnimationFrame(animate); const delta=Math.min(clock.getDelta(),0.1); if(GameState.currentScreen==='game'&&!GameState.isPaused){ updateMovement(delta); updateSupermarket(delta); } if(character&&GameState.currentScreen!=='game') character.update(delta,{moveX:0,moveZ:0,sprint:false,crouch:false}); renderer.render(scene,camera); if(GameState.settings.showFPS){ fpsCounter++; fpsTime+=delta; if(fpsTime>=1){ currentFPS=fpsCounter; fpsCounter=0; fpsTime=0; } } }

// ============ START ============
initMenu();