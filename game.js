// Supermarkt Simulator - v1.0.0
import * as THREE from 'three';

// ============ GAME STATE ============
const GameState = {
  currentScreen: 'mainMenu',
  isPaused: false,
  isSpectator: false,
  character: { height: 1.75, headSize: 0.24, torsoHeight: 0.65, legLength: 0.85, armLength: 0.65, shoulderWidth: 0.45, hipWidth: 0.35, skinTone: 0, hairStyle: 0, hairColor: 0, eyeColor: 0, shirtStyle: 0, shirtColor: 0, pantsStyle: 0, pantsColor: 0, shoesStyle: 0, shoesColor: 0 },
  player: { position: new THREE.Vector3(0,0,0), rotation: new THREE.Euler(0,0,0), velocity: new THREE.Vector3(0,0,0), isGrounded: true, isSprinting: false, isCrouching: false },
  camera: { yaw: 0, pitch: 0, sensitivity: 0.002, fov: 75, distance: 5 },
  settings: { masterVolume: 0.8, sfxVolume: 0.7, musicVolume: 0.5, mouseSensitivity: 0.002, invertMouse: false, fov: 75, renderScale: 1.0, shadowQuality: 'medium', autoSave: true, showFPS: true },
  keybinds: { forward: 'KeyW', backward: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space', sprint: 'ShiftLeft', crouch: 'ControlLeft', interact: 'KeyE', inventory: 'KeyI', pause: 'Escape', spectator: 'KeyF' },
  saves: [], currentSaveId: null,
  supermarket: { money: 5000, day: 1, time: 8*60, timeSpeed: 1, isOpen: false, openHour: 8, closeHour: 22, inventory: [], maxInventoryWeight: 20, currentWeight: 0, cart: [], maxCartItems: 20, shelves: [], products: [], employees: [], upgrades: [], reputation: 50, dailyCustomers: 0, dailyRevenue: 0, totalRevenue: 0, pendingOrders: [], backroomStorage: [], researchPoints: 0, expectedCustomers: 0, nextCustomerSpawn: 0 }
};

let scene, camera, renderer, character, clock;
let raycaster, pointerLockEnabled = false;
const inputState = { moveX: 0, moveZ: 0, sprint: false, crouch: false, jump: false, interact: false, flyUp: false, flyDown: false };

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
  { id: 'chicken', name: 'Hähnchenbrust 500g', category: 'meat', buyPrice: 350, sellPrice: 599, weight: 0.5, icon: '🍗', perishable: true, shelfLife: 4 },
  { id: 'beef', name: 'Rinderhack 500g', category: 'meat', buyPrice: 400, sellPrice: 699, weight: 0.5, icon: '🥩', perishable: true, shelfLife: 3 },
  { id: 'salami', name: 'Salami 150g', category: 'meat', buyPrice: 150, sellPrice: 269, weight: 0.15, icon: '🥩', perishable: true, shelfLife: 14 },
  { id: 'water', name: 'Wasser 1.5L', category: 'drinks', buyPrice: 30, sellPrice: 69, weight: 1.5, icon: '💧', perishable: false, shelfLife: 365 },
  { id: 'cola', name: 'Cola 1L', category: 'drinks', buyPrice: 70, sellPrice: 149, weight: 1.0, icon: '🥤', perishable: false, shelfLife: 180 },
  { id: 'juice', name: 'Orangensaft 1L', category: 'drinks', buyPrice: 100, sellPrice: 189, weight: 1.0, icon: '🧃', perishable: true, shelfLife: 30 },
  { id: 'pasta', name: 'Nudeln 500g', category: 'pantry', buyPrice: 70, sellPrice: 139, weight: 0.5, icon: '🍝', perishable: false, shelfLife: 365 },
  { id: 'rice', name: 'Reis 1kg', category: 'pantry', buyPrice: 120, sellPrice: 219, weight: 1.0, icon: '🍚', perishable: false, shelfLife: 365 },
  { id: 'chips', name: 'Kartoffelchips 200g', category: 'snacks', buyPrice: 100, sellPrice: 199, weight: 0.2, icon: '🍟', perishable: false, shelfLife: 90 },
  { id: 'chocolate', name: 'Schokolade 100g', category: 'snacks', buyPrice: 80, sellPrice: 159, weight: 0.1, icon: '🍫', perishable: false, shelfLife: 180 },
  { id: 'soap', name: 'Flüssigseife 500ml', category: 'household', buyPrice: 150, sellPrice: 279, weight: 0.5, icon: '🧴', perishable: false, shelfLife: 365 },
  { id: 'pizza', name: 'Pizza Salami', category: 'frozen', buyPrice: 250, sellPrice: 449, weight: 0.4, icon: '🍕', perishable: true, shelfLife: 60 },
  { id: 'fries', name: 'Pommes frites 1kg', category: 'frozen', buyPrice: 150, sellPrice: 279, weight: 1.0, icon: '🍟', perishable: true, shelfLife: 90 },
];
const ProductById = {}; ProductCatalog.forEach(p => ProductById[p.id] = p);

const EmployeeRoles = [ { id: 'cashier', name: 'Kassierer', baseSalary: 1200, icon: '💳' }, { id: 'stocker', name: 'Regalauffüller', baseSalary: 1100, icon: '📦' }, { id: 'cleaner', name: 'Reinigungskraft', baseSalary: 1000, icon: '🧹' }, { id: 'manager', name: 'Filialleiter', baseSalary: 2000, icon: '👔' }, { id: 'security', name: 'Sicherheit', baseSalary: 1300, icon: '🛡️' } ];

const Upgrades = [
  { id: 'bigger_store', name: 'Größere Filiale', desc: 'Mehr Regalplatz (+50% Kapazität)', cost: 50000, category: 'store', req: { reputation: 20 }, effect: () => { GameState.supermarket.shelves.forEach(s => s.maxQuantity = Math.round(s.maxQuantity * 1.5)); }},
  { id: 'better_lightning', name: 'Bessere Beleuchtung', desc: 'Kunden bleiben länger (+10% Umsatz)', cost: 15000, category: 'store', req: { reputation: 10 }, effect: () => { GameState.supermarket.reputation += 5; }},
  { id: 'ac_system', name: 'Klimaanlage', desc: 'Mitarbeiter effizienter (+15% Speed)', cost: 25000, category: 'store', req: { reputation: 30 }, effect: () => { GameState.supermarket.employees.forEach(e => e.efficiency *= 1.15); }},
  { id: 'self_checkout', name: 'SB-Kassen', desc: '2 Selbstbedienungskassen', cost: 30000, category: 'equipment', req: { reputation: 25 }, effect: () => {} },
  { id: 'cooling_system', name: 'Profikühlung', desc: 'Verderb um 50% reduziert', cost: 40000, category: 'equipment', req: { reputation: 35 }, effect: () => {} },
  { id: 'local_ads', name: 'Lokale Werbung', desc: 'Täglich +5 Kunden', cost: 5000, category: 'marketing', req: { reputation: 5 }, effect: () => {} },
  { id: 'loyalty_card', name: 'Treuekarte', desc: 'Kunden kommen öfter (+20% Wiederkehr)', cost: 20000, category: 'marketing', req: { reputation: 40 }, effect: () => {} },
  { id: 'training_room', name: 'Schulungsraum', desc: 'Mitarbeiter lernen 2x schneller', cost: 15000, category: 'staff', req: { reputation: 20 }, effect: () => {} },
  { id: 'break_room', name: 'Pausenraum', desc: 'Mitarbeiter-Laune +20%', cost: 10000, category: 'staff', req: { reputation: 15 }, effect: () => {} },
  { id: 'hire_manager', name: 'Filialleiter einstellen', desc: 'Auto-Management, Marketing +10%', cost: 80000, category: 'staff', req: { reputation: 60 }, effect: () => {} },
];

// ============ SIMPLE CHARACTER ============
class SimpleCharacter {
  constructor(options = {}) {
    this.options = { height: options.height || 1.75 };
    this.group = new THREE.Group();
    this.group.name = 'playerCharacter';
    this.createMeshes();
    this.group.position.y = this.options.height * 0.5;
  }
  createMeshes() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xFDF2E9, roughness: 0.7, metalness: 0.05 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x4ecdc4, roughness: 0.8 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2C3E50, roughness: 0.85 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1A1A1A, roughness: 0.6 });
    
    // Body
    this.body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.0, 8, 16), skinMat);
    this.body.position.y = 1.0; this.body.castShadow = true; this.group.add(this.body);
    
    // Head
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
    this.head.position.y = 1.85; this.head.castShadow = true; this.group.add(this.head);
    
    // Torso
    this.torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.65, 8, 16), shirtMat);
    this.torso.position.y = 1.2; this.torso.castShadow = true; this.group.add(this.torso);
    
    // Legs
    this.leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.85, 8), pantsMat);
    this.leftLeg.position.set(-0.15, 0.42, 0); this.leftLeg.castShadow = true; this.group.add(this.leftLeg);
    this.rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.85, 8), pantsMat);
    this.rightLeg.position.set(0.15, 0.42, 0); this.rightLeg.castShadow = true; this.group.add(this.rightLeg);
    
    // Arms
    this.leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.65, 8), skinMat);
    this.leftArm.position.set(-0.45, 1.3, 0); this.leftArm.rotation.z = 0.3; this.leftArm.castShadow = true; this.group.add(this.leftArm);
    this.rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.65, 8), skinMat);
    this.rightArm.position.set(0.45, 1.3, 0); this.rightArm.rotation.z = -0.3; this.rightArm.castShadow = true; this.group.add(this.rightArm);
  }
  getEyePosition() { const ep = new THREE.Vector3(0, 1.9, 0.2); this.head.getWorldPosition(ep); return ep; }
  update(delta, input) {
    if (input.moveX !== 0 || input.moveZ !== 0) {
      const t = Date.now() * 0.01;
      this.leftArm.rotation.x = Math.sin(t) * 0.5; this.rightArm.rotation.x = Math.sin(t + Math.PI) * 0.5;
      this.leftLeg.rotation.x = Math.sin(t + Math.PI) * 0.4; this.rightLeg.rotation.x = Math.sin(t) * 0.4;
    }
  }
}

// ============ INIT ============
function initMenu() {
  setupUI();
  showScreen('mainMenu');
  const loading = document.getElementById('loading');
  if (loading) { loading.classList.add('hidden'); loading.style.display = 'none'; }
}

async function startNewGame() {
  GameState.currentScreen = 'game'; GameState.isPaused = false; GameState.isSpectator = false; GameState.currentSaveId = null;
  GameState.player.position.set(0,0,0); GameState.player.velocity.set(0,0,0);
  GameState.camera.yaw = 0; GameState.camera.pitch = 0; GameState.camera.distance = 5;
  hideAllMenus();
  await initGameWithLoading();
}

async function initGameWithLoading() {
  const loading = document.getElementById('loading');
  const progress = document.getElementById('loadProgress');
  const percentText = document.getElementById('loadPercent');
  const stageText = document.getElementById('loadStage');
  const detailText = document.getElementById('loadDetail');
  const spinner = document.getElementById('loadSpinner');
  
  if (loading) { loading.classList.remove('hidden'); loading.style.display = 'flex'; }
  if (progress) progress.style.width = '0%';
  if (percentText) percentText.textContent = '0%';
  if (stageText) stageText.textContent = 'Starte...';
  if (detailText) detailText.textContent = 'Initialisiere Three.js...';
  if (spinner) spinner.style.display = 'block';
  
  await new Promise(r => setTimeout(r, 50));
  
  try {
    setLoading('Three.js Scene', 'new THREE.Scene()', 5); await step();
    scene = new THREE.Scene(); 
    scene.background = new THREE.Color(0x87CEEB); 
    scene.fog = new THREE.FogExp2(0x87CEEB, 0.008);
    
    setLoading('Kamera', 'PerspectiveCamera 75°', 10); await step();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.05, 500);
    
    setLoading('Renderer', 'WebGLRenderer + Shadows', 15); await step();
    renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight); 
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.2; 
    renderer.physicallyCorrectLights = true;
    document.getElementById('app').appendChild(renderer.domElement);
    
    setLoading('Beleuchtung', 'Ambient + Sun + Hemisphere', 20); await step();
    scene.add(new THREE.AmbientLight(0xFFFFFF, 0.6));
    const sun = new THREE.DirectionalLight(0xFFF8E7, 2.0); sun.position.set(50, 100, 50); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.near=1; sun.shadow.camera.far=200; sun.shadow.camera.left=-50; sun.shadow.camera.right=50; sun.shadow.camera.top=50; sun.shadow.camera.bottom=-50; sun.shadow.bias=-0.0005; sun.shadow.normalBias=0.02; scene.add(sun);
    scene.add(new THREE.HemisphereLight(0x87CEEB, 0x8FBC8F, 0.5));
    
    setLoading('Boden', 'PlaneGeometry 500x500', 25); await step();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), new THREE.MeshStandardMaterial({color:0x8FBC8F,roughness:0.9})); ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
    
    clock = new THREE.Clock(); raycaster = new THREE.Raycaster();
    window.addEventListener('resize', onResize);
    
    setLoading('Charakter', 'SimpleCharacter (Body, Head, Torso, Arms, Legs)', 35); await step();
    character = new SimpleCharacter({height:1.75}); scene.add(character.group);
    character.group.position.set(0, 0.875, -20);
    
    setLoading('Gebäude', 'BoxGeometry 60x12x40 + Dach', 45); await step();
    createSupermarketBuilding();
    
    setLoading('Parkplatz', 'PlaneGeometry 80x50 + Linien', 50); await step();
    createParkingLot();
    
    setLoading('Innenboden', 'PlaneGeometry 55x35', 55); await step();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(55,35), new THREE.MeshStandardMaterial({color:0xE8E8E8,roughness:0.3,metalness:0.1})); floor.rotation.x=-Math.PI/2; floor.position.set(0,0.02,30); floor.receiveShadow=true; scene.add(floor);
    
    setLoading('Regale', '9 Regalreihen × 4 Ebenen', 65); await step();
    initializeStoreShelves();
    
    setLoading('Kassen', '3 Kassen mit Scanner + Band', 72); await step();
    createCheckoutCounters();
    
    setLoading('Eingang & Lager', 'Eingangstür + Lagertür + LKW', 78); await step();
    createEntranceArea(); createBackroom();
    
    setLoading('Dekoration', '20 Bäume + 8 Laternen + Wagen', 85); await step();
    createProps();
    
    setLoading('Steuerung', 'Tasten, Maus, PointerLock, Touch', 92); await step();
    setupEventListeners();
    
    setLoading('Kamera', 'Position auf Augenhöhe', 98); await step();
    updateCameraPosition();
    
    setLoading('Fertig!', 'Spiel startet...', 100); await step();
    
    if (progress) progress.style.width = '100%';
    if (percentText) percentText.textContent = '100%';
    if (stageText) stageText.textContent = 'Fertig!';
    if (detailText) detailText.textContent = 'Alles geladen!';
    
    await new Promise(r => setTimeout(r, 300));
    
    const loadingEl = document.getElementById('loading');
    if (loadingEl) { loadingEl.classList.add('hidden'); loadingEl.style.display = 'none'; }
    const spinner = document.getElementById('loadSpinner');
    if (spinner) spinner.style.display = 'none';
    
    animate();
    
  } catch (e) {
    console.error('LOADING ERROR:', e);
    const loadingEl = document.getElementById('loading');
    if (loadingEl) { loadingEl.classList.add('hidden'); loadingEl.style.display = 'none'; }
    showNotification('FEHLER: ' + e.message, 'error');
    const stageText = document.getElementById('loadStage');
    const detailText = document.getElementById('loadDetail');
    if (stageText) stageText.textContent = 'FEHLER!';
    if (detailText) detailText.textContent = e.message;
    const spinner = document.getElementById('loadSpinner');
    if (spinner) spinner.style.display = 'none';
  }
}

function setLoading(stage, detail, percent) {
  const progress = document.getElementById('loadProgress');
  const percentText = document.getElementById('loadPercent');
  const stageText = document.getElementById('loadStage');
  const detailText = document.getElementById('loadDetail');
  if (stageText) stageText.textContent = stage;
  if (detailText) detailText.textContent = detail;
  if (percentText) percentText.textContent = percent + '%';
  if (progress) progress.style.width = percent + '%';
  console.log('[LOADING]', percent + '%', stage, '-', detail);
}

function step() { return new Promise(r => setTimeout(r, 50)); }
function onResize(){ camera.aspect = window.innerWidth/window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); }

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

function getProductColor(id){ const c={apple:0xE74C3C,banana:0xF1C40F,orange:0xE67E22,tomato:0xC0392B,lettuce:0x27AE60,carrot:0xE67E22,onion:0xF5E6C8,potato:0xD4A574,milk:0xFFFFFF,cheese:0xF39C12,butter:0xFDEBD0,yogurt:0xFFFFFF,eggs:0xFFF8DC,bread:0xD4A574,bun:0xE8C58E,chicken:0xF5E6C8,beef:0x8B0000,salami:0xC0392B,water:0x87CEEB,cola:0x2C3E50,juice:0xF39C12,pasta:0xF5DEB3,rice:0xFFFFFF,chips:0xE67E22,chocolate:0x4A2C2A,soap:0x87CEEB,pizza:0xE67E22,fries:0xF5DEB3}; return c[id]||0xBDC3C7; }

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

function setupMobileControls(){
  const joystickBase = document.getElementById('joystickBase');
  const joystickStick = document.getElementById('joystickStick');
  let joystickActive = false;
  let joystickStart = { x: 0, y: 0 };
  
  if (joystickBase) {
    joystickBase.addEventListener('touchstart', (e) => {
      e.preventDefault();
      joystickActive = true;
      const rect = joystickBase.getBoundingClientRect();
      joystickStart.x = rect.left + rect.width / 2;
      joystickStart.y = rect.top + rect.height / 2;
      moveJoystick(e.touches[0].clientX, e.touches[0].clientY);
    });
    
    joystickBase.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (joystickActive) moveJoystick(e.touches[0].clientX, e.touches[0].clientY);
    });
    
    joystickBase.addEventListener('touchend', () => {
      joystickActive = false;
      inputState.moveX = 0;
      inputState.moveZ = 0;
      joystickStick.style.transform = 'translate(-50%, -50%)';
    });
  }
  
  function moveJoystick(clientX, clientY) {
    const dx = clientX - joystickStart.x;
    const dy = clientY - joystickStart.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const maxDist = 50;
    
    if (dist > maxDist) {
      const angle = Math.atan2(dy, dx);
      joystickStick.style.transform = `translate(${Math.cos(angle) * maxDist - 50}px, ${Math.sin(angle) * maxDist - 50}px)`;
      inputState.moveX = Math.cos(angle);
      inputState.moveZ = Math.sin(angle);
    } else {
      joystickStick.style.transform = `translate(${dx - 50}px, ${dy - 50}px)`;
      inputState.moveX = dx / maxDist;
      inputState.moveZ = dy / maxDist;
    }
  }
  
  const interactBtn = document.getElementById('mobileInteract');
  const jumpBtn = document.getElementById('mobileJump');
  
  if (interactBtn) {
    interactBtn.addEventListener('touchstart', (e) => { e.preventDefault(); inputState.interact = true; });
    interactBtn.addEventListener('touchend', (e) => { e.preventDefault(); inputState.interact = false; });
  }
  if (jumpBtn) {
    jumpBtn.addEventListener('touchstart', (e) => { e.preventDefault(); inputState.jump = true; });
    jumpBtn.addEventListener('touchend', (e) => { e.preventDefault(); inputState.jump = false; });
  }
}

function setupEventListeners(){
  document.addEventListener('contextmenu', (e) => { if (GameState.currentScreen === 'game') e.preventDefault(); });
  document.addEventListener('keydown', (e) => { const kb = GameState.keybinds; if (e.code === kb.forward) inputState.moveZ = -1; else if (e.code === kb.backward) inputState.moveZ = 1; else if (e.code === kb.left) inputState.moveX = -1; else if (e.code === kb.right) inputState.moveX = 1; else if (e.code === kb.sprint) inputState.sprint = true; else if (e.code === kb.crouch) inputState.crouch = true; else if (e.code === kb.jump) inputState.jump = true; else if (e.code === kb.interact) inputState.interact = true; else if (e.code === kb.inventory) toggleInventory(); else if (e.code === kb.pause) togglePause(); else if (e.code === kb.spectator) toggleSpectator(); else if (e.code === 'KeyR') respawn(); else if (e.code === 'Space' && GameState.isSpectator) inputState.flyUp = true; else if (e.code === 'ShiftLeft' && GameState.isSpectator) inputState.flyDown = true; });
  document.addEventListener('keyup', (e) => { const kb = GameState.keybinds; if (e.code === kb.forward && inputState.moveZ === -1) inputState.moveZ = 0; else if (e.code === kb.backward && inputState.moveZ === 1) inputState.moveZ = 0; else if (e.code === kb.left && inputState.moveX === -1) inputState.moveX = 0; else if (e.code === kb.right && inputState.moveX === 1) inputState.moveX = 0; else if (e.code === kb.sprint) inputState.sprint = false; else if (e.code === kb.crouch) inputState.crouch = false; else if (e.code === kb.jump) inputState.jump = false; else if (e.code === kb.interact) inputState.interact = false; else if (e.code === 'Space' && GameState.isSpectator) inputState.flyUp = false; else if (e.code === 'ShiftLeft' && GameState.isSpectator) inputState.flyDown = false; });
  document.addEventListener('mousemove', (e) => { if (!pointerLockEnabled) return; const s = GameState.settings.mouseSensitivity; const inv = GameState.settings.invertMouse ? -1 : 1; GameState.camera.yaw -= e.movementX * s; GameState.camera.pitch -= e.movementY * s * inv; GameState.camera.pitch = THREE.MathUtils.clamp(GameState.camera.pitch, -Math.PI/2 + 0.01, Math.PI/2 - 0.01); if (!GameState.isSpectator) { camera.rotation.order = 'YXZ'; camera.rotation.y = GameState.camera.yaw; camera.rotation.x = GameState.camera.pitch; } });
  renderer.domElement.addEventListener('mousedown', (e) => { if (e.button === 2 && GameState.currentScreen === 'game' && !pointerLockEnabled) renderer.domElement.requestPointerLock(); });
  document.addEventListener('click', () => { if (pointerLockEnabled && GameState.currentScreen === 'game') { raycaster.setFromCamera(new THREE.Vector2(0, 0), camera); const hits = raycaster.intersectObjects(scene.children, true); for (const h of hits) { if (h.object.userData.interactable) { handleInteraction(h.object); break; } } } });
  document.addEventListener('pointerlockchange', () => { pointerLockEnabled = document.pointerLockElement === renderer.domElement; document.getElementById('crosshair').style.opacity = pointerLockEnabled ? '1' : '0.3'; });
  window.addEventListener('blur', () => { if (GameState.currentScreen === 'game') pauseGame(); });
  setupMobileControls();
}

function handleInteraction(obj) { const d = obj.userData; if (d.type === 'product' && d.onShelf) pickUpProduct(d); else if (d.type === 'checkout') openCheckout(d.registerId); else if (d.type === 'backroom') showManagementMenu(); }

function updateMovement(delta) {
  if (!character || GameState.currentScreen !== 'game') return;
  if (GameState.isSpectator) { updateSpectatorMovement(delta); return; }
  const p = GameState.player; const sp = inputState.sprint ? 8 : 5; const cs = 2.5; const cspeed = inputState.crouch ? cs : sp;
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const rgt = new THREE.Vector3(); rgt.crossVectors(fwd, new THREE.Vector3(0, 1, 0)); rgt.normalize();
  const tv = new THREE.Vector3(); tv.addScaledVector(fwd, -inputState.moveZ); tv.addScaledVector(rgt, inputState.moveX); if (tv.length() > 0) tv.normalize().multiplyScalar(cspeed);
  const acc = inputState.crouch ? 15 : 25; p.velocity.lerp(tv, 1 - Math.exp(-acc * delta)); p.velocity.y -= 30 * delta;
  if (inputState.jump && p.isGrounded && !inputState.crouch) { p.velocity.y = 10; p.isGrounded = false; }
  const md = p.velocity.clone().multiplyScalar(delta); const gy = character.options.height * 0.5;
  if (character.group.position.y + md.y <= gy) { character.group.position.y = gy; p.velocity.y = 0; p.isGrounded = true; } else { character.group.position.y += md.y; p.isGrounded = false; }
  character.group.position.x += md.x; character.group.position.z += md.z;
  if (tv.length() > 0.1) { const ta = Math.atan2(tv.x, tv.z); character.group.rotation.y = THREE.MathUtils.lerp(character.group.rotation.y, ta, 1 - Math.exp(-15 * delta)); }
  updateCameraPosition();
  character.update(delta, { moveX: inputState.moveX, moveZ: inputState.moveZ, sprint: inputState.sprint, crouch: inputState.crouch, lookYaw: GameState.camera.yaw, lookPitch: GameState.camera.pitch });
}

function updateSpectatorMovement(delta) {
  const speed = inputState.sprint ? 50 : 15;
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
  const right = new THREE.Vector3(); right.crossVectors(dir, new THREE.Vector3(0, 1, 0));
  const move = new THREE.Vector3();
  if (inputState.moveZ !== 0) move.addScaledVector(dir, -inputState.moveZ);
  if (inputState.moveX !== 0) move.addScaledVector(right, inputState.moveX);
  if (inputState.flyUp) move.y += 1;
  if (inputState.flyDown) move.y -= 1;
  if (move.length() > 0) { move.normalize().multiplyScalar(speed * delta); camera.position.add(move); }
  const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); GameState.camera.yaw = euler.y; GameState.camera.pitch = euler.x;
}

function toggleSpectator() {
  if (GameState.currentScreen !== 'game') return;
  GameState.isSpectator = !GameState.isSpectator;
  if (GameState.isSpectator) { const ep = character.getEyePosition(); camera.position.copy(ep); camera.rotation.order = 'YXZ'; camera.rotation.y = GameState.camera.yaw; camera.rotation.x = GameState.camera.pitch; document.exitPointerLock(); showNotification('👻 Spectator Mode (F=Exit, Space=Up, Shift=Down)', 'info'); }
  else { character.group.position.set(camera.position.x, character.options.height * 0.5, camera.position.z); character.group.rotation.y = camera.rotation.y; showNotification('🎮 Normaler Modus', 'info'); requestPointerLock(); }
}
window.toggleSpectator = toggleSpectator;

function respawn() { if (GameState.currentScreen !== 'game') return; if (GameState.isSpectator) toggleSpectator(); character.group.position.set(0, character.options.height * 0.5, -20); character.group.rotation.set(0, 0, 0); GameState.player.velocity.set(0, 0, 0); GameState.player.isGrounded = true; GameState.camera.yaw = 0; GameState.camera.pitch = 0; updateCameraPosition(); showNotification('🔄 Respawned!', 'info'); }

function updateCameraPosition() { if(!character) return; if (GameState.isSpectator) return; const ep = character.getEyePosition(); camera.position.copy(ep); camera.rotation.order = 'YXZ'; if (!pointerLockEnabled) { GameState.camera.yaw = character.group.rotation.y; GameState.camera.pitch = 0; } camera.rotation.y = GameState.camera.yaw; camera.rotation.x = GameState.camera.pitch; }

function updateSupermarket(delta) {
  const sm = GameState.supermarket; sm.time += delta * sm.timeSpeed * 60; const hour = Math.floor(sm.time / 60) % 24; const wasOpen = sm.isOpen; sm.isOpen = hour >= sm.openHour && hour < sm.closeHour;
  if (sm.isOpen && !wasOpen) { showNotification('🏪 Supermarkt geöffnet!', 'info'); generateDailyCustomers(); } else if (!sm.isOpen && wasOpen) { showNotification('🔒 Supermarkt geschlossen', 'warning'); payDailySalaries(); sm.dailyCustomers = 0; sm.dailyRevenue = 0; sm.day++; generateDailyCustomers(); }
  if (sm.pendingOrders) sm.pendingOrders.forEach(o => { if (!o.delivered && o.arrivalTime <= sm.time) { const p = ProductById[o.productId]; showNotification(`🚚 Lieferung: ${o.quantity}x ${p.name}`, 'info'); setTimeout(() => { if (!o.delivered) unloadDeliveryAuto(o); }, 30000); } });
  sm.employees.forEach(e => { const h = Math.floor(sm.time / 60) % 24; const wh = h >= 8 && h < 22; if (wh && sm.isOpen) { e.fatigue = Math.min(100, e.fatigue + delta * 2); e.efficiency = Math.max(0.3, 1 - e.fatigue / 150); } else { e.fatigue = Math.max(0, e.fatigue - delta * 5); e.efficiency = Math.min(1, e.efficiency + delta * 0.5); } if (e.fatigue > 80) e.mood = Math.max(0, e.mood - delta * 5); else if (e.fatigue < 30) e.mood = Math.min(100, e.mood + delta * 2); if (e.role === 'stocker' && wh && sm.isOpen && Math.random() < delta * e.efficiency * 0.1) autoRestock(e); if (e.role === 'cleaner' && wh && sm.isOpen && Math.random() < delta * 0.05) sm.reputation = Math.min(100, sm.reputation + 0.1); });
  if (sm.nextCustomerSpawn !== undefined) { sm.nextCustomerSpawn -= delta; if (sm.nextCustomerSpawn <= 0 && sm.dailyCustomers < (sm.expectedCustomers || 30)) { sm.nextCustomerSpawn = 30 + Math.random() * 60; sm.dailyCustomers++; simulateCustomerPurchase(); } }
  if (Math.random() < delta * 0.001) sm.shelves.forEach(s => { const p = ProductById[s.productId]; if (p && p.perishable && s.quantity > 0 && Math.random() < 0.01) { const sp = Math.ceil(s.quantity * 0.1); s.quantity = Math.max(0, s.quantity - sp); sm.money -= p.buyPrice * sp; showNotification(`🗑️ ${sp}x ${p.name} verdorben!`, 'warning'); } });
  updateSupermarketHUD();
}

function generateDailyCustomers() { const sm = GameState.supermarket; sm.expectedCustomers = Math.floor(20 + sm.reputation * 0.5 + Math.random() * 10); if (sm.upgrades) { if (sm.upgrades.includes('local_ads')) sm.expectedCustomers += 5; if (sm.upgrades.includes('loyalty_card')) sm.expectedCustomers = Math.floor(sm.expectedCustomers * 1.2); } }
function simulateCustomerPurchase() { const sm = GameState.supermarket; const ss = sm.shelves.filter(s => s.quantity > 0); if (!ss.length) return; const n = 1 + Math.floor(Math.random() * 5); let t = 0; for (let i = 0; i < n; i++) { const s = ss[Math.floor(Math.random() * ss.length)]; if (s.quantity <= 0) continue; const p = ProductById[s.productId]; s.quantity--; t += p.sellPrice; } if (t > 0) { sm.money += t; sm.dailyRevenue += t; sm.totalRevenue += t; sm.reputation = Math.min(100, sm.reputation + 0.05); } }
function unloadDeliveryAuto(o) { const sm = GameState.supermarket; const p = ProductById[o.productId]; const sh = sm.shelves.filter(s => s.productId === o.productId); let rem = o.quantity; sh.forEach(s => { const sp = s.maxQuantity - s.quantity; const a = Math.min(sp, rem); s.quantity += a; rem -= a; }); if (rem > 0) { if (!sm.backroomStorage) sm.backroomStorage = []; const ex = sm.backroomStorage.find(s => s.productId === o.productId); if (ex) ex.quantity += rem; else sm.backroomStorage.push({ productId: o.productId, quantity: rem }); } o.delivered = true; }
function payDailySalaries() { const sm = GameState.supermarket; const ts = sm.employees.reduce((s, e) => s + e.salary / 30, 0); if (sm.money >= ts) { sm.money -= ts; showNotification(`💸 Gehälter: €${(ts/100).toFixed(2)}`, 'info'); } else { sm.employees.forEach(e => e.mood = Math.max(0, e.mood - 20)); showNotification('⚠️ Gehälter nicht gezahlt!', 'error'); } sm.money -= 2800 / 30; }
function autoRestock(e) { const sm = GameState.supermarket; const es = sm.shelves.filter(s => s.quantity < s.maxQuantity * 0.3); if (!es.length) return; const s = es[Math.floor(Math.random() * es.length)]; const p = ProductById[s.productId]; let fb = 0; if (sm.backroomStorage) { const st = sm.backroomStorage.find(s => s.productId === s.productId); if (st && st.quantity > 0) { fb = Math.min(st.quantity, s.maxQuantity - s.quantity); st.quantity -= fb; s.quantity += fb; } } const fm = Math.min(s.maxQuantity - s.quantity, 5); s.quantity += fm; if (fb + fm > 0) showNotification(`📦 ${e.name} füllte ${fb + fm}x ${p.name} auf`, 'info'); }
function updateSupermarketHUD() { const sm = GameState.supermarket; const m = document.getElementById('hudMoney'); if (m) m.textContent = `€${(sm.money/100).toFixed(2)}`; const t = document.getElementById('hudTime'); if (t) { const h = Math.floor(sm.time/60)%24; const mi = Math.floor(sm.time%60); t.textContent = `${h.toString().padStart(2,'0')}:${mi.toString().padStart(2,'0')}`; t.style.color = sm.isOpen ? '#2ecc71' : '#e74c3c'; } const d = document.getElementById('hudDay'); if (d) d.textContent = sm.day; const r = document.getElementById('hudReputation'); if (r) { const st = Math.max(1, Math.ceil(sm.reputation/20)); r.textContent = '★'.repeat(st) + '☆'.repeat(5-st); } const c = document.getElementById('hudCart'); if (c) c.textContent = `${sm.cart.length}/${sm.maxCartItems}`; const e = document.getElementById('hudEmployees'); if (e) e.textContent = `${sm.employees.length}/5`; const spec = document.getElementById('hudSpectator'); if (spec) spec.textContent = GameState.isSpectator ? '👻 FLY' : ''; }

// ============ UI ============
function setupUI() { setupUIButtons(); loadSettings(); updateKeybindDisplay(); createVersionBadge(); createRespawnButton(); }
function setupUIButtons() {
  document.getElementById('btnNewGame').onclick = startNewGame;
  document.getElementById('btnLoadGame').onclick = () => showScreen('loadMenu');
  document.getElementById('btnSettingsMain').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnQuit').onclick = () => window.close();
  document.getElementById('btnBackFromLoad').onclick = () => showScreen('mainMenu');
  document.getElementById('btnBackFromSettings').onclick = () => showScreen(GameState.currentScreen === 'game' ? 'pauseMenu' : 'mainMenu');
  document.getElementById('renderScale').addEventListener('input', e => { document.getElementById('renderScaleValue').textContent = e.target.value + '%'; GameState.settings.renderScale = parseInt(e.target.value) / 100; });
  document.getElementById('shadowQuality').addEventListener('change', e => { GameState.settings.shadowQuality = e.target.value; updateShadowQuality(); });
  document.getElementById('fov').addEventListener('input', e => { document.getElementById('fovValue').textContent = e.target.value + '°'; GameState.settings.fov = parseInt(e.target.value); if (camera) { camera.fov = GameState.settings.fov; camera.updateProjectionMatrix(); } });
  document.getElementById('masterVol').addEventListener('input', e => { document.getElementById('masterVolValue').textContent = e.target.value + '%'; GameState.settings.masterVolume = parseInt(e.target.value) / 100; });
  document.getElementById('sfxVol').addEventListener('input', e => { document.getElementById('sfxVolValue').textContent = e.target.value + '%'; GameState.settings.sfxVolume = parseInt(e.target.value) / 100; });
  document.getElementById('musicVol').addEventListener('input', e => { document.getElementById('musicVolValue').textContent = e.target.value + '%'; GameState.settings.musicVolume = parseInt(e.target.value) / 100; });
  document.getElementById('autoSave').addEventListener('change', e => { GameState.settings.autoSave = e.target.checked; });
  document.getElementById('showFPS').addEventListener('change', e => { GameState.settings.showFPS = e.target.checked; });
  document.getElementById('invertMouse').addEventListener('change', e => { GameState.settings.invertMouse = e.target.checked; });
  document.getElementById('btnResume').onclick = resumeGame;
  document.getElementById('btnSavePause').onclick = () => showScreen('saveMenu');
  document.getElementById('btnSettingsPause').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnMainMenu').onclick = returnToMainMenu;
  document.getElementById('btnBackFromSave').onclick = () => showScreen('pauseMenu');
}
function showScreen(id) { document.querySelectorAll('.overlay, .pause-overlay').forEach(el => el.classList.add('hidden')); document.getElementById(id).classList.remove('hidden'); GameState.currentScreen = id.replace('Menu', '').replace('Menu', ''); if (id === 'loadMenu') refreshLoadSlots(); if (id === 'saveMenu') refreshSaveSlots(); if (id === 'settingsMenu') updateSettingsDisplay(); }
function togglePause() { if (GameState.currentScreen === 'game') pauseGame(); else if (GameState.currentScreen === 'pauseMenu') resumeGame(); }
window.togglePause = togglePause;
function pauseGame() { GameState.isPaused = true; document.exitPointerLock(); showScreen('pauseMenu'); }
function resumeGame() { GameState.isPaused = false; hideAllMenus(); if (renderer && renderer.domElement) renderer.domElement.requestPointerLock(); }
window.resumeGame = resumeGame;
function returnToMainMenu() { GameState.isPaused = false; GameState.isSpectator = false; GameState.currentScreen = 'mainMenu'; showScreen('mainMenu'); if (character) { character.group.position.set(0, character.options.height * 0.5, -20); GameState.camera.yaw = 0; GameState.camera.pitch = 0; } }
function hideAllMenus() { document.querySelectorAll('.overlay, .pause-overlay').forEach(el => el.classList.add('hidden')); }
function createVersionBadge() { const badge = document.createElement('div'); badge.id = 'versionBadge'; badge.style.cssText = `position:fixed;top:10px;right:10px;background:rgba(0,0,0,0.7);color:#4ecdc4;padding:4px 8px;border-radius:4px;font-family:monospace;font-size:12px;z-index:1000;pointer-events:none;`; badge.textContent = 'v1.0.0'; document.body.appendChild(badge); }
function createRespawnButton() { const btn = document.createElement('button'); btn.id = 'respawnBtn'; btn.textContent = '🔄 Respawn (R)'; btn.style.cssText = `position:fixed;bottom:20px;right:20px;background:linear-gradient(135deg,#e74c3c,#c0392b);color:white;border:none;padding:10px 16px;border-radius:8px;cursor:pointer;font-weight:600;z-index:100;display:none;box-shadow:0 4px 15px rgba(231,76,60,0.4);`; btn.onclick = respawn; document.body.appendChild(btn); const originalShowScreen = showScreen; showScreen = function(id) { originalShowScreen(id); const btn = document.getElementById('respawnBtn'); if (btn) btn.style.display = (id === 'game' || id === 'pauseMenu') ? 'block' : 'none'; }; }
function updateKeybindDisplay() { const c = document.getElementById('keybindsList'); c.innerHTML = ''; const entries = [ { key: 'forward', label: 'Vorwärts' }, { key: 'backward', label: 'Rückwärts' }, { key: 'left', label: 'Links' }, { key: 'right', label: 'Rechts' }, { key: 'jump', label: 'Springen' }, { key: 'sprint', label: 'Sprinten' }, { key: 'crouch', label: 'Ducken' }, { key: 'interact', label: 'Interagieren' }, { key: 'inventory', label: 'Inventar' }, { key: 'pause', label: 'Pause/Menü' }, { key: 'spectator', label: 'Spectator (F)' } ]; entries.forEach(({ key, label }) => { const r = document.createElement('div'); r.style.display = 'flex'; r.style.justifyContent = 'space-between'; r.style.alignItems = 'center'; r.style.padding = '0.5rem 0'; r.style.borderBottom = '1px solid #2a2a4a'; r.innerHTML = `<span style="color:#aaa;">${label}</span><button class="keybind-btn" data-action="${key}" id="keybind-${key}">${GameState.keybinds[key]}</button>`; c.appendChild(r); }); c.querySelectorAll('.keybind-btn').forEach(btn => btn.addEventListener('click', () => startKeybindListening(btn))); }
function startKeybindListening(btn) { const a = btn.dataset.action; btn.classList.add('listening'); btn.textContent = '...'; function onKD(e) { e.preventDefault(); GameState.keybinds[a] = e.code; btn.textContent = e.code; btn.classList.remove('listening'); document.removeEventListener('keydown', onKD); saveSettings(); } document.addEventListener('keydown', onKD); }
function updateSettingsDisplay() { document.getElementById('renderScale').value = GameState.settings.renderScale * 100; document.getElementById('renderScaleValue').textContent = Math.round(GameState.settings.renderScale * 100) + '%'; document.getElementById('shadowQuality').value = GameState.settings.shadowQuality; document.getElementById('fov').value = GameState.settings.fov; document.getElementById('fovValue').textContent = GameState.settings.fov + '°'; document.getElementById('masterVol').value = GameState.settings.masterVolume * 100; document.getElementById('masterVolValue').textContent = Math.round(GameState.settings.masterVolume * 100) + '%'; document.getElementById('sfxVol').value = GameState.settings.sfxVolume * 100; document.getElementById('sfxVolValue').textContent = Math.round(GameState.settings.sfxVolume * 100) + '%'; document.getElementById('musicVol').value = GameState.settings.musicVolume * 100; document.getElementById('musicVolValue').textContent = Math.round(GameState.settings.musicVolume * 100) + '%'; document.getElementById('autoSave').checked = GameState.settings.autoSave; document.getElementById('showFPS').checked = GameState.settings.showFPS; document.getElementById('invertMouse').checked = GameState.settings.invertMouse; }
function updateShadowQuality() { const q = GameState.settings.shadowQuality; const sz = { low: 512, medium: 1024, high: 2048, ultra: 4096 }; const s = sz[q] || 1024; scene?.traverse(o => { if (o.isLight && o.shadow) o.shadow.mapSize.set(s, s); }); }
function loadSettings() { const s = localStorage.getItem('supermarket_settings'); if (s) Object.assign(GameState.settings, JSON.parse(s)); const sk = localStorage.getItem('supermarket_keybinds'); if (sk) Object.assign(GameState.keybinds, JSON.parse(sk)); }
function saveSettings() { localStorage.setItem('supermarket_settings', JSON.stringify(GameState.settings)); localStorage.setItem('supermarket_keybinds', JSON.stringify(GameState.keybinds)); }
function refreshLoadSlots() { const saves = getSaveSlots(); const c = document.getElementById('loadSlots'); if (saves.every(s => !s)) { c.innerHTML = '<p style="color:#888;text-align:center;padding:2rem;">Keine Spielstände</p>'; return; } c.innerHTML = saves.map((s, i) => { if (!s) return `<div class="save-slot empty"><div class="save-slot-info"><span class="save-slot-name">Slot ${i+1} (leer)</span><span class="save-slot-meta">Kein Spielstand</span></div></div>`; const dt = new Date(s.timestamp); const ds = dt.toLocaleDateString('de-DE') + ' ' + dt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); const sm = s.supermarket; const ms = sm ? `€${(sm.money/100).toFixed(2)}` : '€0,00'; const ds2 = sm ? `Tag ${sm.day}` : 'Tag 1'; return `<div class="save-slot"><div class="save-slot-info"><span class="save-slot-name">${s.name}</span><span class="save-slot-meta">${ds} | ${ds2} | ${ms} | Ruf: ${sm?.reputation||0}/100</span></div><div class="save-slot-actions"><button class="btn small" onclick="loadGame(${i})">📂 Laden</button><button class="btn small danger" onclick="deleteSave(${i})">🗑️</button></div></div>`; }).join(''); }
function refreshSaveSlots() { const saves = getSaveSlots(); const c = document.getElementById('saveSlots'); c.innerHTML = saves.map((s, i) => { if (!s) return `<div class="save-slot empty"><div class="save-slot-info"><span class="save-slot-name">Slot ${i+1} (leer)</span><span class="save-slot-meta">Verfügbar</span></div><div class="save-slot-actions"><button class="btn small" onclick="saveToSlot(${i})">💾 Hier speichern</button></div></div>`; const dt = new Date(s.timestamp); const ds = dt.toLocaleDateString('de-DE') + ' ' + dt.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); const sm = s.supermarket; const ms = sm ? `€${(sm.money/100).toFixed(2)}` : '€0,00'; const ds2 = sm ? `Tag ${sm.day}` : 'Tag 1'; return `<div class="save-slot"><div class="save-slot-info"><span class="save-slot-name">${s.name}</span><span class="save-slot-meta">${ds} | ${ds2} | ${ms} | Ruf: ${sm?.reputation||0}/100</span></div><div class="save-slot-actions"><button class="btn small" onclick="saveToSlot(${i})">💾 Überschreiben</button><button class="btn small danger" onclick="deleteSave(${i})">🗑️</button></div></div>`; }).join(''); }
function saveToSlot(i) { const n = prompt('Name:', `Spielstand ${i+1}`); if (n !== null) { saveGame(i, n); refreshSaveSlots(); refreshLoadSlots(); } }
function getSaveSlots() { const s = localStorage.getItem('supermarket_saves'); return s ? JSON.parse(s) : []; }
function saveGame(i, name) { const sm = GameState.supermarket; const sd = sm.shelves.map(sh => ({ id: sh.id, productId: sh.productId, quantity: sh.quantity, maxQuantity: sh.maxQuantity, restockPrice: sh.restockPrice })); const ed = sm.employees.map(emp => ({ name: emp.name, role: emp.role, skill: emp.skill, mood: emp.mood, salary: emp.salary, hours: emp.hours, efficiency: emp.efficiency, fatigue: emp.fatigue })); const data = { version: 1, timestamp: Date.now(), name: name || `Spielstand ${i+1}`, character: { ...GameState.character }, player: { position: { x: character.group.position.x, y: character.group.position.y, z: character.group.position.z }, rotation: { x: character.group.rotation.x, y: character.group.rotation.y, z: character.group.rotation.z } }, camera: { ...GameState.camera }, supermarket: { money: sm.money, day: sm.day, time: sm.time, timeSpeed: sm.timeSpeed, isOpen: sm.isOpen, openHour: sm.openHour, closeHour: sm.closeHour, inventory: sm.inventory, maxInventoryWeight: sm.maxInventoryWeight, currentWeight: sm.currentWeight, cart: sm.cart, maxCartItems: sm.maxCartItems, shelves: sd, products: sm.products, employees: ed, upgrades: sm.upgrades || [], reputation: sm.reputation, dailyCustomers: sm.dailyCustomers, dailyRevenue: sm.dailyRevenue, totalRevenue: sm.totalRevenue, pendingOrders: sm.pendingOrders || [], backroomStorage: sm.backroomStorage || [], researchPoints: sm.researchPoints || 0, expectedCustomers: sm.expectedCustomers || 0, nextCustomerSpawn: sm.nextCustomerSpawn || 0 }, settings: { ...GameState.settings }, keybinds: { ...GameState.keybinds } }; const saves = getSaveSlots(); saves[i] = data; localStorage.setItem('supermarket_saves', JSON.stringify(saves)); showNotification(`💾 Gespeichert: Slot ${i+1}`, 'success'); }
function loadGame(i) { const saves = getSaveSlots(); const data = saves[i]; if (!data) { showNotification('❌ Kein Spielstand', 'error'); return false; } if (data.character) { Object.assign(GameState.character, data.character); if (character) { scene.remove(character.group); character = new SimpleCharacter({height:1.75}); scene.add(character.group); } } if (data.player && character) { character.group.position.set(data.player.position.x, data.player.position.y, data.player.position.z); character.group.rotation.set(data.player.rotation.x, data.player.rotation.y, data.player.rotation.z); } if (data.camera) Object.assign(GameState.camera, data.camera); if (data.supermarket) { const sm = GameState.supermarket; const sd = data.supermarket; sm.money = sd.money; sm.day = sd.day; sm.time = sd.time; sm.timeSpeed = sd.timeSpeed; sm.isOpen = sd.isOpen; sm.openHour = sd.openHour; sm.closeHour = sd.closeHour; sm.maxInventoryWeight = sd.maxInventoryWeight; sm.currentWeight = sd.currentWeight; sm.maxCartItems = sd.maxCartItems; sm.reputation = sd.reputation; sm.dailyCustomers = sd.dailyCustomers; sm.dailyRevenue = sd.dailyRevenue; sm.totalRevenue = sd.totalRevenue; sm.upgrades = sd.upgrades || []; sm.researchPoints = sd.researchPoints || 0; sm.expectedCustomers = sd.expectedCustomers || 0; sm.nextCustomerSpawn = sd.nextCustomerSpawn || 0; sm.cart = sd.cart || []; sm.inventory = sd.inventory || []; if (sd.shelves) sd.shelves.forEach(ss => { const sh = sm.shelves.find(s => s.id === ss.id); if (sh) { sh.quantity = ss.quantity; sh.maxQuantity = ss.maxQuantity; sh.restockPrice = ss.restockPrice; if (sh.productMesh) sh.productMesh.scale.setScalar(sh.quantity > 0 ? 1 : 0.7); } }); sm.employees = []; if (sd.employees) sd.employees.forEach(ed => { const r = EmployeeRoles.find(er => er.id === ed.role); if (r) sm.employees.push({ ...ed }); }); sm.pendingOrders = sd.pendingOrders || []; sm.backroomStorage = sd.backroomStorage || []; } if (data.settings) Object.assign(GameState.settings, data.settings); if (data.keybinds) Object.assign(GameState.keybinds, data.keybinds); GameState.currentSaveId = i; GameState.currentScreen = 'game'; GameState.isPaused = false; updateCameraPosition(); updateSupermarketHUD(); updateSettingsDisplay(); updateKeybindDisplay(); showScreen('game'); requestPointerLock(); hideAllMenus(); showNotification(`📂 Geladen: ${data.name}`, 'success'); return true; }
function deleteSave(i) { if (confirm('Löschen?')) { const saves = getSaveSlots(); saves[i] = null; localStorage.setItem('supermarket_saves', JSON.stringify(saves)); refreshLoadSlots(); refreshSaveSlots(); showNotification('🗑️ Gelöscht', 'info'); } }
window.loadGame = loadGame; window.deleteSave = deleteSave; window.saveToSlot = saveToSlot;
let autoSaveTimer = 0; function updateAutoSave(delta) { if (!GameState.settings.autoSave || GameState.currentScreen !== 'game' || GameState.currentSaveId === null) return; autoSaveTimer += delta; if (autoSaveTimer >= 120) { autoSaveTimer = 0; saveGame(GameState.currentSaveId, `Auto-Save Tag ${GameState.supermarket.day}`); showNotification('💾 Auto-Save', 'info'); } } const origUS = updateSupermarket; updateSupermarket = function(delta) { origUS(delta); updateAutoSave(delta); };
function toggleInventory() { if (GameState.currentScreen === 'game') showNotification('Inventar: Nicht implementiert', 'info'); }
function showNotification(msg, type = 'info') { const a = document.getElementById('notificationArea'); const n = document.createElement('div'); n.className = 'notification ' + type; n.textContent = msg; a.appendChild(n); setTimeout(() => { n.style.animation = 'slideUp 0.3s ease-out reverse'; setTimeout(() => n.remove(), 300); }, 3000); }

// ============ CHEAT MENU ============
let cheatMenuOpen = false;
function setupCheatMenu() { const o = document.createElement('div'); o.id = 'cheatMenu'; o.style.cssText = `position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:linear-gradient(135deg,#1a1a2e,#0f0f1a);border:2px solid #e74c3c;border-radius:12px;padding:1.5rem;max-width:500px;width:90%;max-height:80vh;overflow-y:auto;color:#e0e0e0;z-index:200;display:none;box-shadow:0 0 40px rgba(231,76,60,0.3);font-family:monospace;`; o.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem;border-bottom:1px solid #e74c3c;padding-bottom:0.5rem;"><h2 style="color:#e74c3c;margin:0;">🔧 CHEAT MENU (F1)</h2><span style="color:#888;font-size:.75rem;">Test only</span></div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem;margin-bottom:1rem;"><button class="cheat-btn" data-action="money10k">💰 +10k€</button><button class="cheat-btn" data-action="money100k">💰 +100k€</button><button class="cheat-btn" data-action="fillShelves">📦 Fill Shelves</button><button class="cheat-btn" data-action="maxRep">⭐ Max Rep</button><button class="cheat-btn" data-action="unlockAll">🔓 All Upgrades</button><button class="cheat-btn" data-action="hireAll">👥 All Staff</button><button class="cheat-btn" data-action="setTimeDay">☀️ 10:00</button><button class="cheat-btn" data-action="setTimeNight">🌙 21:00</button><button class="cheat-btn" data-action="skipDay">⏭️ Skip Day</button><button class="cheat-btn" data-action="freeShopping">🛒 Infinite €</button><button class="cheat-btn" data-action="maxSkills">📚 Max Skills</button><button class="cheat-btn" data-action="spawnCustomers">👥 Spawn Customers</button></div><div style="border-top:1px solid #2a2a4a;padding-top:1rem;"><h3 style="color:#f39c12;margin-bottom:.5rem;">Player</h3><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem;"><button class="cheat-btn" data-action="godMode">🛡️ Godmode</button><button class="cheat-btn" data-action="speedBoost">⚡ Speed x3</button><button class="cheat-btn" data-action="noClip">👻 NoClip</button><button class="cheat-btn" data-action="resetPos">🔄 Reset Pos</button></div></div><div style="margin-top:1rem;padding:.75rem;background:rgba(231,76,60,.1);border:1px solid #e74c3c;border-radius:6px;font-size:.75rem;color:#aaa;">F1=Menu | F2=+1k€ | F3=Fill</div>`; document.body.appendChild(o); const st=document.createElement('style'); st.textContent=`.cheat-btn{background:linear-gradient(135deg,#2a2a4a,#1a1a2e);border:1px solid #3a3a5a;color:#e0e0e0;padding:.6rem .75rem;border-radius:6px;cursor:pointer;font-size:.75rem;transition:all .15s;text-align:center;}.cheat-btn:hover{border-color:#e74c3c;background:linear-gradient(135deg,#3a2a2a,#2a1a1a);transform:translateY(-1px);}.cheat-btn:active{transform:translateY(0);}`; document.head.appendChild(st); o.querySelectorAll('.cheat-btn').forEach(b=>b.addEventListener('click',()=>executeCheat(b.dataset.action))); document.addEventListener('keydown',e=>{ if(e.code==='F1'){e.preventDefault();toggleCheatMenu();} if(e.code==='F2'){e.preventDefault();executeCheat('money1k');} if(e.code==='F3'){e.preventDefault();executeCheat('fillShelves');} }); }
function toggleCheatMenu(){ cheatMenuOpen=!cheatMenuOpen; const o=document.getElementById('cheatMenu'); if(o){ o.style.display=cheatMenuOpen?'block':'none'; if(cheatMenuOpen)showNotification('🔧 Cheat Menu (F1)','warning'); } }
function executeCheat(a){ const sm=GameState.supermarket; switch(a){ case'money1k':sm.money+=100000;showNotification('💰 +1.000€','success');break; case'money10k':sm.money+=1000000;showNotification('💰 +10.000€','success');break; case'money100k':sm.money+=10000000;showNotification('💰 +100.000€','success');break; case'fillShelves':sm.shelves.forEach(s=>{s.quantity=s.maxQuantity; if(s.productMesh)s.productMesh.scale.setScalar(1);});showNotification('📦 Filled!','success');break; case'maxRep':sm.reputation=100;showNotification('⭐ Rep: 100','success');break; case'unlockAll':if(!sm.upgrades)sm.upgrades=[];Upgrades.forEach(u=>{if(!sm.upgrades.includes(u.id))sm.upgrades.push(u.id);});showNotification('🔓 All unlocked','success');break; case'hireAll':['cashier','stocker','cleaner','manager','security'].forEach((r,i)=>{if(sm.employees.length<5&&!sm.employees.some(e=>e.role===r)){const ro=EmployeeRoles.find(x=>x.id===r);sm.employees.push({name:['Test-Cashier','Test-Stocker','Test-Cleaner','Test-Manager','Test-Security'][i],role:r,skill:1,mood:100,salary:ro.baseSalary,hours:40,efficiency:1,fatigue:0});}});showNotification('👥 All hired','success');break; case'setTimeDay':sm.time=600;showNotification('☀️ 10:00','info');break; case'setTimeNight':sm.time=1260;showNotification('🌙 21:00','info');break; case'skipDay':sm.day++;sm.time=480;sm.dailyCustomers=0;sm.dailyRevenue=0;generateDailyCustomers();showNotification('⏭️ Day '+sm.day,'info');break; case'freeShopping':sm.money+=999999999;showNotification('🛒 Infinite €','success');break; case'maxSkills':sm.employees.forEach(e=>{e.skill=1;e.mood=100;e.efficiency=1;e.fatigue=0;});showNotification('📚 Max skills','success');break; case'spawnCustomers':for(let i=0;i<10;i++)simulateCustomerPurchase();showNotification('👥 10 customers','success');break; case'godMode':case'speedBoost':case'noClip':showNotification('Not implemented','info');break; case'resetPos':if(character){character.group.position.set(0,character.options.height*0.5,-20);GameState.camera.yaw=0;GameState.camera.pitch=0;}showNotification('🔄 Reset','info');break; } updateSupermarketHUD(); }
setupCheatMenu();

// ============ ANIMATION LOOP ============
let fpsCounter = 0, fpsTime = 0, currentFPS = 0;
function animate() { requestAnimationFrame(animate); const delta = Math.min(clock.getDelta(), 0.1); if (GameState.currentScreen === 'game' && !GameState.isPaused) { updateMovement(delta); updateSupermarket(delta); } if (character && GameState.currentScreen !== 'game') character.update(delta, { moveX: 0, moveZ: 0, sprint: false, crouch: false }); renderer.render(scene, camera); if (GameState.settings.showFPS) { fpsCounter++; fpsTime += delta; if (fpsTime >= 1) { currentFPS = fpsCounter; fpsCounter = 0; fpsTime = 0; } } }

// ============ START ============
initMenu();