// Supermarkt Simulator - Step 1: Realistic Character System
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ============ GAME STATE ============
const GameState = {
  currentScreen: 'mainMenu',
  isPaused: false,
  character: {
    // Body proportions (realistic human ratios)
    height: 1.75,
    headSize: 0.24,
    torsoHeight: 0.65,
    legLength: 0.85,
    armLength: 0.65,
    shoulderWidth: 0.45,
    hipWidth: 0.35,
    // Customization
    skinTone: 0,
    hairStyle: 0,
    hairColor: 0,
    eyeColor: 0,
    shirtStyle: 0,
    shirtColor: 0,
    pantsStyle: 0,
    pantsColor: 0,
    shoesStyle: 0,
    shoesColor: 0,
  },
  player: {
    position: new THREE.Vector3(0, 0, 0),
    rotation: new THREE.Euler(0, 0, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    isGrounded: true,
    isSprinting: false,
    isCrouching: false,
  },
  camera: {
    yaw: 0,
    pitch: 0,
    sensitivity: 0.002,
    fov: 75,
  },
  settings: {
    masterVolume: 0.8,
    sfxVolume: 0.7,
    musicVolume: 0.5,
    mouseSensitivity: 0.002,
    invertMouse: false,
    fov: 75,
    renderScale: 1.0,
    shadowQuality: 'medium',
    autoSave: true,
    showFPS: true,
  },
  keybinds: {
    forward: 'KeyW',
    backward: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    jump: 'Space',
    sprint: 'ShiftLeft',
    crouch: 'ControlLeft',
    interact: 'KeyE',
    inventory: 'KeyI',
    pause: 'Escape',
  },
  saves: [],
  currentSaveId: null,
};

// ============ THREE.JS SETUP ============
let scene, camera, renderer, character, characterMixer, clock;
let animations = { idle: null, walk: null, run: null, crouch: null };
let raycaster, pointerLockEnabled = false;

// ============ CHARACTER SYSTEM - STEP 1 ============
class RealisticCharacter {
  constructor(options = {}) {
    this.options = {
      height: options.height || 1.75,
      skinTone: options.skinTone || 0,
      hairStyle: options.hairStyle || 0,
      hairColor: options.hairColor || 0,
      eyeColor: options.eyeColor || 0,
      shirtStyle: options.shirtStyle || 0,
      shirtColor: options.shirtColor || 0,
      pantsStyle: options.pantsStyle || 0,
      pantsColor: options.pantsColor || 0,
      shoesStyle: options.shoesStyle || 0,
      shoesColor: options.shoesColor || 0,
    };
    
    this.group = new THREE.Group();
    this.group.name = 'playerCharacter';
    
    // Body parts references for animation
    this.bones = {
      hips: null,
      spine: null,
      spine1: null,
      spine2: null,
      neck: null,
      head: null,
      leftShoulder: null,
      leftArm: null,
      leftForearm: null,
      leftHand: null,
      rightShoulder: null,
      rightArm: null,
      rightForearm: null,
      rightHand: null,
      leftThigh: null,
      leftShin: null,
      leftFoot: null,
      leftToes: null,
      rightThigh: null,
      rightShin: null,
      rightFoot: null,
      rightToes: null,
    };
    
    this.meshes = {};
    this.materials = {};
    
    this.createMaterials();
    this.createSkeleton();
    this.createBodyMeshes();
    this.bindMeshesToBones();
    this.setupAnimationMixer();
    
    // Position character so feet are at y=0
    this.group.position.y = this.options.height * 0.5;
  }
  
  createMaterials() {
    // Skin tones
    const skinTones = [
      { color: 0xFDF2E9, name: 'Light' },      // Light
      { color: 0xE8C4A0, name: 'Light-Medium' }, // Light-Medium
      { color: 0xD4A574, name: 'Medium' },      // Medium
      { color: 0xC68642, name: 'Medium-Dark' }, // Medium-Dark
      { color: 0x8D5524, name: 'Dark' },        // Dark
      { color: 0x5D4037, name: 'Deep' },        // Deep
    ];
    
    const hairColors = [
      0x1A1A1A, 0x2C1B1B, 0x3D2B1F, 0x5D4E37, 0x8B6914,  // Black to dark blonde
      0xC9B037, 0xE8D4A0, 0xF0E68C, 0xFFF8DC,           // Blonde
      0x8B0000, 0xA52A2A, 0xCD5C5C, 0xFF6347,           // Red
      0x4B0082, 0x8A2BE2, 0x9932CC, 0xDA70D6,           // Fantasy
    ];
    
    const eyeColors = [
      0x8B4513, 0xA0522D, 0xD2691E, 0xCD853F,  // Brown
      0x4682B4, 0x5F9EA0, 0x87CEEB, 0x00BFFF,  // Blue
      0x2E8B57, 0x32CD32, 0x98FB98, 0xADFF2F,  // Green
      0xDAA520, 0xF4A460, 0xFFD700, 0xFFA500,  // Hazel/Amber
    ];
    
    const shirtColors = [
      0xFFFFFF, 0xF5F5F5, 0xE0E0E0, 0xD3D3D3,  // White/Gray
      0x4682B4, 0x5F9EA0, 0x87CEEB, 0x00BFFF,  // Blue
      0x2E8B57, 0x32CD32, 0x98FB98,            // Green
      0xDC143C, 0xFF6347, 0xFF7F7F,            // Red
      0xFFD700, 0xFFA500, 0xFF8C00,            // Yellow/Orange
      0x9370DB, 0x8A2BE2, 0xDA70D6,            // Purple
      0x2F4F4F, 0x696969, 0x808080,            // Dark
    ];
    
    const pantsColors = [
      0x1A1A2E, 0x2C2C44, 0x3D3D5C,  // Dark Blue/Black
      0x4A4A4A, 0x5A5A5A, 0x696969,  // Gray
      0x3D2B1F, 0x5D4E37, 0x8B6914,  // Brown
      0x2F4F4F, 0x3A5F5F, 0x4A7A7A,  // Teal
      0x4B0082, 0x5D3FD3, 0x6A5ACD,  // Purple
    ];
    
    const shoeColors = [
      0x1A1A1A, 0x2F2F2F, 0x3D3D3D,  // Black/Dark
      0x3D2B1F, 0x5D4E37, 0x8B6914,  // Brown
      0xFFFFFF, 0xF5F5F5, 0xE0E0E0,  // White
      0x4682B4, 0xDC143C, 0x2E8B57,  // Colored
    ];
    
    const skin = skinTones[this.options.skinTone] || skinTones[0];
    const hair = hairColors[this.options.hairColor] || hairColors[0];
    const eyes = eyeColors[this.options.eyeColor] || eyeColors[0];
    const shirt = shirtColors[this.options.shirtColor] || shirtColors[0];
    const pants = pantsColors[this.options.pantsColor] || pantsColors[0];
    const shoes = shoeColors[this.options.shoesColor] || shoeColors[0];
    
    // Create materials with proper properties
    this.materials = {
      skin: new THREE.MeshStandardMaterial({
        color: skin.color,
        roughness: 0.7,
        metalness: 0.05,
        subsurfaceColor: skin.color,
      }),
      hair: new THREE.MeshStandardMaterial({
        color: hair,
        roughness: 0.9,
        metalness: 0.0,
      }),
      eyes: new THREE.MeshStandardMaterial({
        color: eyes,
        roughness: 0.3,
        metalness: 0.0,
      }),
      eyeWhite: new THREE.MeshStandardMaterial({
        color: 0xFFFFFF,
        roughness: 0.5,
        metalness: 0.0,
      }),
      pupil: new THREE.MeshStandardMaterial({
        color: 0x000000,
        roughness: 0.1,
        metalness: 0.0,
      }),
      shirt: new THREE.MeshStandardMaterial({
        color: shirt,
        roughness: 0.8,
        metalness: 0.0,
      }),
      pants: new THREE.MeshStandardMaterial({
        color: pants,
        roughness: 0.85,
        metalness: 0.0,
      }),
      shoes: new THREE.MeshStandardMaterial({
        color: shoes,
        roughness: 0.6,
        metalness: 0.1,
      }),
    };
  }
  
  createSkeleton() {
    const h = this.options.height;
    const proportions = {
      head: h * 0.137,      // ~24cm for 1.75m
      neck: h * 0.045,      // ~8cm
      torso: h * 0.37,      // ~65cm
      pelvis: h * 0.11,     // ~19cm
      upperLeg: h * 0.26,   // ~45cm
      lowerLeg: h * 0.26,   // ~45cm
      foot: h * 0.045,      // ~8cm
      upperArm: h * 0.19,   // ~33cm
      lowerArm: h * 0.17,   // ~30cm
      hand: h * 0.065,      // ~11cm
      shoulderWidth: h * 0.25, // ~44cm
      hipWidth: h * 0.20,   // ~35cm
    };
    
    // Create bone hierarchy using Groups (simplified skeleton)
    // Root: Hips
    this.bones.hips = new THREE.Group();
    this.bones.hips.name = 'hips';
    this.bones.hips.position.y = proportions.pelvis + proportions.upperLeg + proportions.lowerLeg + proportions.foot;
    this.group.add(this.bones.hips);
    
    // Spine chain
    this.bones.spine = new THREE.Group();
    this.bones.spine.name = 'spine';
    this.bones.spine.position.y = proportions.pelvis * 0.3;
    this.bones.hips.add(this.bones.spine);
    
    this.bones.spine1 = new THREE.Group();
    this.bones.spine1.name = 'spine1';
    this.bones.spine1.position.y = proportions.torso * 0.33;
    this.bones.spine.add(this.bones.spine1);
    
    this.bones.spine2 = new THREE.Group();
    this.bones.spine2.name = 'spine2';
    this.bones.spine2.position.y = proportions.torso * 0.33;
    this.bones.spine1.add(this.bones.spine2);
    
    // Neck
    this.bones.neck = new THREE.Group();
    this.bones.neck.name = 'neck';
    this.bones.neck.position.y = proportions.torso * 0.34;
    this.bones.spine2.add(this.bones.neck);
    
    // Head
    this.bones.head = new THREE.Group();
    this.bones.head.name = 'head';
    this.bones.head.position.y = proportions.neck + proportions.head * 0.5;
    this.bones.neck.add(this.bones.head);
    
    // Shoulders
    this.bones.leftShoulder = new THREE.Group();
    this.bones.leftShoulder.name = 'leftShoulder';
    this.bones.leftShoulder.position.set(-proportions.shoulderWidth * 0.5, proportions.torso * 0.9, 0);
    this.bones.spine2.add(this.bones.leftShoulder);
    
    this.bones.rightShoulder = new THREE.Group();
    this.bones.rightShoulder.name = 'rightShoulder';
    this.bones.rightShoulder.position.set(proportions.shoulderWidth * 0.5, proportions.torso * 0.9, 0);
    this.bones.spine2.add(this.bones.rightShoulder);
    
    // Left Arm
    this.bones.leftArm = new THREE.Group();
    this.bones.leftArm.name = 'leftArm';
    this.bones.leftArm.position.y = -proportions.upperArm * 0.5;
    this.bones.leftShoulder.add(this.bones.leftArm);
    
    this.bones.leftForearm = new THREE.Group();
    this.bones.leftForearm.name = 'leftForearm';
    this.bones.leftForearm.position.y = -proportions.upperArm * 0.5;
    this.bones.leftArm.add(this.bones.leftForearm);
    
    this.bones.leftHand = new THREE.Group();
    this.bones.leftHand.name = 'leftHand';
    this.bones.leftHand.position.y = -proportions.lowerArm * 0.5;
    this.bones.leftForearm.add(this.bones.leftHand);
    
    // Right Arm
    this.bones.rightArm = new THREE.Group();
    this.bones.rightArm.name = 'rightArm';
    this.bones.rightArm.position.y = -proportions.upperArm * 0.5;
    this.bones.rightShoulder.add(this.bones.rightArm);
    
    this.bones.rightForearm = new THREE.Group();
    this.bones.rightForearm.name = 'rightForearm';
    this.bones.rightForearm.position.y = -proportions.upperArm * 0.5;
    this.bones.rightArm.add(this.bones.rightForearm);
    
    this.bones.rightHand = new THREE.Group();
    this.bones.rightHand.name = 'rightHand';
    this.bones.rightHand.position.y = -proportions.lowerArm * 0.5;
    this.bones.rightForearm.add(this.bones.rightHand);
    
    // Left Leg
    this.bones.leftThigh = new THREE.Group();
    this.bones.leftThigh.name = 'leftThigh';
    this.bones.leftThigh.position.set(-proportions.hipWidth * 0.5, -proportions.pelvis * 0.5, 0);
    this.bones.hips.add(this.bones.leftThigh);
    
    this.bones.leftShin = new THREE.Group();
    this.bones.leftShin.name = 'leftShin';
    this.bones.leftShin.position.y = -proportions.upperLeg;
    this.bones.leftThigh.add(this.bones.leftShin);
    
    this.bones.leftFoot = new THREE.Group();
    this.bones.leftFoot.name = 'leftFoot';
    this.bones.leftFoot.position.y = -proportions.lowerLeg;
    this.bones.leftShin.add(this.bones.leftFoot);
    
    this.bones.leftToes = new THREE.Group();
    this.bones.leftToes.name = 'leftToes';
    this.bones.leftToes.position.set(0, -proportions.foot * 0.5, proportions.foot * 0.4);
    this.bones.leftFoot.add(this.bones.leftToes);
    
    // Right Leg
    this.bones.rightThigh = new THREE.Group();
    this.bones.rightThigh.name = 'rightThigh';
    this.bones.rightThigh.position.set(proportions.hipWidth * 0.5, -proportions.pelvis * 0.5, 0);
    this.bones.hips.add(this.bones.rightThigh);
    
    this.bones.rightShin = new THREE.Group();
    this.bones.rightShin.name = 'rightShin';
    this.bones.rightShin.position.y = -proportions.upperLeg;
    this.bones.rightThigh.add(this.bones.rightShin);
    
    this.bones.rightFoot = new THREE.Group();
    this.bones.rightFoot.name = 'rightFoot';
    this.bones.rightFoot.position.y = -proportions.lowerLeg;
    this.bones.rightShin.add(this.bones.rightFoot);
    
    this.bones.rightToes = new THREE.Group();
    this.bones.rightToes.name = 'rightToes';
    this.bones.rightToes.position.set(0, -proportions.foot * 0.5, proportions.foot * 0.4);
    this.bones.rightFoot.add(this.bones.rightToes);
    
    // Store proportions for mesh creation
    this.proportions = proportions;
  }
  
  createBodyMeshes() {
    const p = this.proportions;
    const mat = this.materials;
    
    // Helper to create capsule geometry
    const capsule = (radiusTop, radiusBottom, height, radialSegments = 8) => {
      return new THREE.CapsuleGeometry(radiusTop, height, radialSegments, 16);
    };
    
    // Helper to create tapered cylinder
    const tapered = (radiusTop, radiusBottom, height, radialSegments = 8) => {
      return new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments);
    };
    
    // ===== HIPS / PELVIS =====
    const hipsGeo = tapered(p.hipWidth * 0.6, p.hipWidth * 0.5, p.pelvis);
    this.meshes.hips = new THREE.Mesh(hipsGeo, mat.pants);
    this.meshes.hips.position.y = p.pelvis * 0.5;
    this.meshes.hips.castShadow = true;
    this.bones.hips.add(this.meshes.hips);
    
    // ===== SPINE / TORSO =====
    // Lower torso (abs/lower back)
    const lowerTorsoGeo = tapered(p.shoulderWidth * 0.35, p.hipWidth * 0.5, p.torso * 0.4);
    this.meshes.lowerTorso = new THREE.Mesh(lowerTorsoGeo, mat.shirt);
    this.meshes.lowerTorso.position.y = p.pelvis + p.torso * 0.2;
    this.meshes.lowerTorso.castShadow = true;
    this.bones.spine.add(this.meshes.lowerTorso);
    
    // Mid torso
    const midTorsoGeo = tapered(p.shoulderWidth * 0.4, p.shoulderWidth * 0.35, p.torso * 0.3);
    this.meshes.midTorso = new THREE.Mesh(midTorsoGeo, mat.shirt);
    this.meshes.midTorso.position.y = p.pelvis + p.torso * 0.55;
    this.meshes.midTorso.castShadow = true;
    this.bones.spine1.add(this.meshes.midTorso);
    
    // Upper torso (chest)
    const upperTorsoGeo = tapered(p.shoulderWidth * 0.45, p.shoulderWidth * 0.4, p.torso * 0.3);
    this.meshes.upperTorso = new THREE.Mesh(upperTorsoGeo, mat.shirt);
    this.meshes.upperTorso.position.y = p.pelvis + p.torso * 0.85;
    this.meshes.upperTorso.castShadow = true;
    this.bones.spine2.add(this.meshes.upperTorso);
    
    // ===== NECK =====
    const neckGeo = tapered(p.headSize * 0.4, p.headSize * 0.35, p.neck);
    this.meshes.neck = new THREE.Mesh(neckGeo, mat.skin);
    this.meshes.neck.position.y = p.neck * 0.5;
    this.meshes.neck.castShadow = true;
    this.bones.neck.add(this.meshes.neck);
    
    // ===== HEAD =====
    const headGeo = new THREE.SphereGeometry(p.headSize * 0.5, 32, 32);
    headGeo.scale(1, 1.1, 0.9); // Slightly oval
    this.meshes.head = new THREE.Mesh(headGeo, mat.skin);
    this.meshes.head.position.y = p.headSize * 0.55;
    this.meshes.head.scale.y = 1.1;
    this.meshes.head.castShadow = true;
    this.meshes.head.receiveShadow = true;
    this.bones.head.add(this.meshes.head);
    
    // Face details
    this.createFace(p, mat);
    
    // Hair
    this.createHair(p, mat);
    
    // ===== SHOULDERS =====
    const shoulderGeo = new THREE.SphereGeometry(p.headSize * 0.25, 16, 16);
    this.meshes.leftShoulder = new THREE.Mesh(shoulderGeo, mat.shirt);
    this.meshes.leftShoulder.position.set(-p.shoulderWidth * 0.5, 0, 0);
    this.meshes.leftShoulder.castShadow = true;
    this.bones.leftShoulder.add(this.meshes.leftShoulder);
    
    this.meshes.rightShoulder = new THREE.Mesh(shoulderGeo, mat.shirt);
    this.meshes.rightShoulder.position.set(p.shoulderWidth * 0.5, 0, 0);
    this.meshes.rightShoulder.castShadow = true;
    this.bones.rightShoulder.add(this.meshes.rightShoulder);
    
    // ===== ARMS =====
    this.createArm('left', p, mat);
    this.createArm('right', p, mat);
    
    // ===== LEGS =====
    this.createLeg('left', p, mat);
    this.createLeg('right', p, mat);
  }
  
  createFace(p, mat) {
    // Eye whites
    const eyeWhiteGeo = new THREE.SphereGeometry(p.headSize * 0.065, 16, 16);
    eyeWhiteGeo.scale(1.3, 1, 0.6);
    
    this.meshes.leftEyeWhite = new THREE.Mesh(eyeWhiteGeo, mat.eyeWhite);
    this.meshes.leftEyeWhite.position.set(-p.headSize * 0.18, p.headSize * 0.1, p.headSize * 0.45);
    this.meshes.leftEyeWhite.rotation.y = 0.15;
    this.bones.head.add(this.meshes.leftEyeWhite);
    
    this.meshes.rightEyeWhite = new THREE.Mesh(eyeWhiteGeo, mat.eyeWhite);
    this.meshes.rightEyeWhite.position.set(p.headSize * 0.18, p.headSize * 0.1, p.headSize * 0.45);
    this.meshes.rightEyeWhite.rotation.y = -0.15;
    this.bones.head.add(this.meshes.rightEyeWhite);
    
    // Pupils
    const pupilGeo = new THREE.SphereGeometry(p.headSize * 0.035, 12, 12);
    pupilGeo.scale(1, 1, 0.5);
    
    this.meshes.leftPupil = new THREE.Mesh(pupilGeo, mat.pupil);
    this.meshes.leftPupil.position.set(-p.headSize * 0.18, p.headSize * 0.1, p.headSize * 0.48);
    this.bones.head.add(this.meshes.leftPupil);
    
    this.meshes.rightPupil = new THREE.Mesh(pupilGeo, mat.pupil);
    this.meshes.rightPupil.position.set(p.headSize * 0.18, p.headSize * 0.1, p.headSize * 0.48);
    this.bones.head.add(this.meshes.rightPupil);
    
    // Eyebrows
    const browGeo = new THREE.BoxGeometry(p.headSize * 0.22, p.headSize * 0.02, p.headSize * 0.02);
    const browMat = new THREE.MeshStandardMaterial({ 
      color: this.materials.hair.color,
      roughness: 0.9 
    });
    
    this.meshes.leftBrow = new THREE.Mesh(browGeo, browMat);
    this.meshes.leftBrow.position.set(-p.headSize * 0.18, p.headSize * 0.22, p.headSize * 0.44);
    this.bones.head.add(this.meshes.leftBrow);
    
    this.meshes.rightBrow = new THREE.Mesh(browGeo, browMat);
    this.meshes.rightBrow.position.set(p.headSize * 0.18, p.headSize * 0.22, p.headSize * 0.44);
    this.bones.head.add(this.meshes.rightBrow);
    
    // Nose
    const noseGeo = new THREE.ConeGeometry(p.headSize * 0.035, p.headSize * 0.12, 8);
    this.meshes.nose = new THREE.Mesh(noseGeo, mat.skin);
    this.meshes.nose.position.set(0, p.headSize * 0.0, p.headSize * 0.48);
    this.meshes.nose.rotation.x = -Math.PI / 2;
    this.bones.head.add(this.meshes.nose);
    
    // Mouth
    const mouthGeo = new THREE.BoxGeometry(p.headSize * 0.1, p.headSize * 0.015, p.headSize * 0.02);
    const mouthMat = new THREE.MeshStandardMaterial({ 
      color: 0x8B4513, 
      roughness: 0.8 
    });
    this.meshes.mouth = new THREE.Mesh(mouthGeo, mouthMat);
    this.meshes.mouth.position.set(0, -p.headSize * 0.15, p.headSize * 0.45);
    this.bones.head.add(this.meshes.mouth);
    
    // Ears
    const earGeo = new THREE.SphereGeometry(p.headSize * 0.05, 12, 12);
    earGeo.scale(0.6, 1, 0.3);
    
    this.meshes.leftEar = new THREE.Mesh(earGeo, mat.skin);
    this.meshes.leftEar.position.set(-p.headSize * 0.48, p.headSize * 0.05, 0);
    this.meshes.leftEar.rotation.y = Math.PI / 2;
    this.bones.head.add(this.meshes.leftEar);
    
    this.meshes.rightEar = new THREE.Mesh(earGeo, mat.skin);
    this.meshes.rightEar.position.set(p.headSize * 0.48, p.headSize * 0.05, 0);
    this.meshes.rightEar.rotation.y = -Math.PI / 2;
    this.bones.head.add(this.meshes.rightEar);
  }
  
  createHair(p, mat) {
    const hairStyles = [
      // Short hair
      { name: 'Short', create: () => this.createShortHair(p, mat) },
      // Medium hair
      { name: 'Medium', create: () => this.createMediumHair(p, mat) },
      // Long hair
      { name: 'Long', create: () => this.createLongHair(p, mat) },
      // Buzz cut
      { name: 'Buzz', create: () => this.createBuzzHair(p, mat) },
      // Curly
      { name: 'Curly', create: () => this.createCurlyHair(p, mat) },
      // Ponytail
      { name: 'Ponytail', create: () => this.createPonytailHair(p, mat) },
    ];
    
    const style = hairStyles[this.options.hairStyle] || hairStyles[0];
    this.hairGroup = new THREE.Group();
    this.hairGroup.name = 'hair';
    style.create();
    this.bones.head.add(this.hairGroup);
  }
  
  createShortHair(p, mat) {
    // Top hair
    const topGeo = new THREE.SphereGeometry(p.headSize * 0.55, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const top = new THREE.Mesh(topGeo, mat.hair);
    top.position.y = p.headSize * 0.15;
    top.scale.set(1.05, 0.7, 1.05);
    this.hairGroup.add(top);
    
    // Side hair
    const sideGeo = new THREE.SphereGeometry(p.headSize * 0.52, 16, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7);
    const sides = new THREE.Mesh(sideGeo, mat.hair);
    sides.position.y = p.headSize * 0.05;
    sides.scale.set(1.02, 0.8, 1.02);
    this.hairGroup.add(sides);
    
    // Back hair
    const backGeo = new THREE.SphereGeometry(p.headSize * 0.5, 16, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
    const back = new THREE.Mesh(backGeo, mat.hair);
    back.position.y = p.headSize * 0.0;
    back.scale.set(1.02, 0.6, 1.1);
    this.hairGroup.add(back);
  }
  
  createMediumHair(p, mat) {
    // Base layer
    const baseGeo = new THREE.SphereGeometry(p.headSize * 0.58, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const base = new THREE.Mesh(baseGeo, mat.hair);
    base.position.y = p.headSize * 0.1;
    base.scale.set(1.08, 0.8, 1.1);
    this.hairGroup.add(base);
    
    // Bangs
    const bangsGeo = new THREE.BoxGeometry(p.headSize * 0.6, p.headSize * 0.3, p.headSize * 0.2);
    const bangs = new THREE.Mesh(bangsGeo, mat.hair);
    bangs.position.set(0, p.headSize * 0.25, p.headSize * 0.45);
    bangs.rotation.x = -0.2;
    this.hairGroup.add(bangs);
    
    // Back longer
    const backGeo = new THREE.SphereGeometry(p.headSize * 0.55, 16, 12, 0, Math.PI * 2, Math.PI * 0.4, Math.PI * 0.6);
    const back = new THREE.Mesh(backGeo, mat.hair);
    back.position.y = -p.headSize * 0.05;
    back.scale.set(1.05, 1.2, 1.15);
    this.hairGroup.add(back);
  }
  
  createLongHair(p, mat) {
    // Full head coverage
    const fullGeo = new THREE.SphereGeometry(p.headSize * 0.62, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.75);
    const full = new THREE.Mesh(fullGeo, mat.hair);
    full.position.y = p.headSize * 0.05;
    full.scale.set(1.1, 1.0, 1.15);
    this.hairGroup.add(full);
    
    // Long back strands
    for (let i = 0; i < 8; i++) {
      const strandGeo = new THREE.CapsuleGeometry(p.headSize * 0.04, p.headSize * 0.6, 4, 8);
      const strand = new THREE.Mesh(strandGeo, mat.hair);
      const angle = (i / 8) * Math.PI * 0.8 - Math.PI * 0.4;
      strand.position.set(
        Math.sin(angle) * p.headSize * 0.55,
        -p.headSize * 0.2,
        Math.cos(angle) * p.headSize * 0.55
      );
      strand.rotation.x = 0.1;
      this.hairGroup.add(strand);
    }
    
    // Bangs
    const bangsGeo = new THREE.BoxGeometry(p.headSize * 0.7, p.headSize * 0.35, p.headSize * 0.15);
    const bangs = new THREE.Mesh(bangsGeo, mat.hair);
    bangs.position.set(0, p.headSize * 0.2, p.headSize * 0.5);
    bangs.rotation.x = -0.15;
    this.hairGroup.add(bangs);
  }
  
  createBuzzHair(p, mat) {
    const buzzGeo = new THREE.SphereGeometry(p.headSize * 0.51, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const buzz = new THREE.Mesh(buzzGeo, mat.hair);
    buzz.position.y = p.headSize * 0.05;
    buzz.scale.set(1.01, 0.3, 1.01);
    this.hairGroup.add(buzz);
  }
  
  createCurlyHair(p, mat) {
    // Base volume
    const baseGeo = new THREE.SphereGeometry(p.headSize * 0.6, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const base = new THREE.Mesh(baseGeo, mat.hair);
    base.position.y = p.headSize * 0.1;
    base.scale.set(1.15, 0.9, 1.15);
    this.hairGroup.add(base);
    
    // Curl particles
    for (let i = 0; i < 30; i++) {
      const curlGeo = new THREE.TorusGeometry(
        p.headSize * (0.03 + Math.random() * 0.04),
        p.headSize * 0.015,
        6, 12
      );
      const curl = new THREE.Mesh(curlGeo, mat.hair);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.6;
      const r = p.headSize * (0.55 + Math.random() * 0.1);
      curl.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        p.headSize * 0.1 + r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      curl.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      this.hairGroup.add(curl);
    }
  }
  
  createPonytailHair(p, mat) {
    // Short base
    const baseGeo = new THREE.SphereGeometry(p.headSize * 0.53, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const base = new THREE.Mesh(baseGeo, mat.hair);
    base.position.y = p.headSize * 0.1;
    base.scale.set(1.03, 0.5, 1.03);
    this.hairGroup.add(base);
    
    // Ponytail
    const tailGeo = new THREE.CapsuleGeometry(p.headSize * 0.12, p.headSize * 0.4, 6, 12);
    const tail = new THREE.Mesh(tailGeo, mat.hair);
    tail.position.set(0, -p.headSize * 0.1, p.headSize * 0.1);
    tail.rotation.x = 0.2;
    this.hairGroup.add(tail);
    
    // Hair tie
    const tieGeo = new THREE.TorusGeometry(p.headSize * 0.13, p.headSize * 0.02, 8, 16);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x8B0000, roughness: 0.5 });
    const tie = new THREE.Mesh(tieGeo, tieMat);
    tie.position.set(0, p.headSize * 0.05, p.headSize * 0.15);
    this.hairGroup.add(tie);
  }
  
  createArm(side, p, mat) {
    const isLeft = side === 'left';
    const sign = isLeft ? 1 : -1;
    const shoulder = isLeft ? this.bones.leftShoulder : this.bones.rightShoulder;
    const armBone = isLeft ? this.bones.leftArm : this.bones.rightArm;
    const forearmBone = isLeft ? this.bones.leftForearm : this.bones.rightForearm;
    const handBone = isLeft ? this.bones.leftHand : this.bones.rightHand;
    
    const prefix = isLeft ? 'left' : 'right';
    
    // Upper arm
    const upperArmGeo = tapered(p.headSize * 0.16, p.headSize * 0.13, p.upperArm);
    this.meshes[`${prefix}UpperArm`] = new THREE.Mesh(upperArmGeo, mat.shirt);
    this.meshes[`${prefix}UpperArm`].position.y = -p.upperArm * 0.5;
    this.meshes[`${prefix}UpperArm`].castShadow = true;
    armBone.add(this.meshes[`${prefix}UpperArm`]);
    
    // Forearm
    const forearmGeo = tapered(p.headSize * 0.13, p.headSize * 0.1, p.lowerArm);
    this.meshes[`${prefix}Forearm`] = new THREE.Mesh(forearmGeo, mat.skin);
    this.meshes[`${prefix}Forearm`].position.y = -p.lowerArm * 0.5;
    this.meshes[`${prefix}Forearm`].castShadow = true;
    forearmBone.add(this.meshes[`${prefix}Forearm`]);
    
    // Hand
    const handGeo = new THREE.BoxGeometry(
      p.headSize * 0.18,
      p.hand * 0.5,
      p.headSize * 0.09
    );
    this.meshes[`${prefix}Hand`] = new THREE.Mesh(handGeo, mat.skin);
    this.meshes[`${prefix}Hand`].position.y = -p.hand * 0.25;
    this.meshes[`${prefix}Hand`].castShadow = true;
    handBone.add(this.meshes[`${prefix}Hand`]);
    
    // Fingers (simplified)
    for (let i = 0; i < 4; i++) {
      const fingerGeo = tapered(p.headSize * 0.02, p.headSize * 0.015, p.hand * 0.7);
      const finger = new THREE.Mesh(fingerGeo, mat.skin);
      finger.position.set(
        (i - 1.5) * p.headSize * 0.045,
        -p.hand * 0.6,
        0
      );
      finger.rotation.x = 0.1;
      handBone.add(finger);
    }
    
    // Thumb
    const thumbGeo = tapered(p.headSize * 0.025, p.headSize * 0.015, p.hand * 0.5);
    const thumb = new THREE.Mesh(thumbGeo, mat.skin);
    thumb.position.set(
      sign * p.headSize * 0.09,
      -p.hand * 0.4,
      p.headSize * 0.02
    );
    thumb.rotation.z = sign * -0.5;
    thumb.rotation.x = 0.2;
    handBone.add(thumb);
  }
  
  createLeg(side, p, mat) {
    const isLeft = side === 'left';
    const sign = isLeft ? 1 : -1;
    const thighBone = isLeft ? this.bones.leftThigh : this.bones.rightThigh;
    const shinBone = isLeft ? this.bones.leftShin : this.bones.rightShin;
    const footBone = isLeft ? this.bones.leftFoot : this.bones.rightFoot;
    const toesBone = isLeft ? this.bones.leftToes : this.bones.rightToes;
    
    const prefix = isLeft ? 'left' : 'right';
    
    // Thigh
    const thighGeo = tapered(p.headSize * 0.22, p.headSize * 0.18, p.upperLeg);
    this.meshes[`${prefix}Thigh`] = new THREE.Mesh(thighGeo, mat.pants);
    this.meshes[`${prefix}Thigh`].position.y = -p.upperLeg * 0.5;
    this.meshes[`${prefix}Thigh`].castShadow = true;
    thighBone.add(this.meshes[`${prefix}Thigh`]);
    
    // Shin
    const shinGeo = tapered(p.headSize * 0.16, p.headSize * 0.12, p.lowerLeg);
    this.meshes[`${prefix}Shin`] = new THREE.Mesh(shinGeo, mat.pants);
    this.meshes[`${prefix}Shin`].position.y = -p.lowerLeg * 0.5;
    this.meshes[`${prefix}Shin`].castShadow = true;
    shinBone.add(this.meshes[`${prefix}Shin`]);
    
    // Foot
    const footGeo = new THREE.BoxGeometry(
      p.headSize * 0.18,
      p.foot * 0.5,
      p.headSize * 0.3
    );
    this.meshes[`${prefix}Foot`] = new THREE.Mesh(footGeo, mat.shoes);
    this.meshes[`${prefix}Foot`].position.set(0, -p.foot * 0.25, p.foot * 0.15);
    this.meshes[`${prefix}Foot`].castShadow = true;
    footBone.add(this.meshes[`${prefix}Foot`]);
    
    // Toes
    const toesGeo = new THREE.BoxGeometry(
      p.headSize * 0.16,
      p.foot * 0.3,
      p.foot * 0.5
    );
    this.meshes[`${prefix}Toes`] = new THREE.Mesh(toesGeo, mat.shoes);
    this.meshes[`${prefix}Toes`].position.set(0, -p.foot * 0.15, p.foot * 0.5);
    this.meshes[`${prefix}Toes`].castShadow = true;
    toesBone.add(this.meshes[`${prefix}Toes`]);
  }
  
  bindMeshesToBones() {
    // Meshes are already parented to bones in createBodyMeshes
    // This method can be used for skinning if we switch to SkinnedMesh later
  }
  
  setupAnimationMixer() {
    this.mixer = new THREE.AnimationMixer(this.group);
    this.createProceduralAnimations();
  }
  
  createProceduralAnimations() {
    // We'll use procedural animation instead of keyframe animations
    // This allows smooth blending and parameter control
    this.animationTime = 0;
    this.currentAnimation = 'idle';
    this.animationSpeed = 1.0;
    this.animationBlend = 0;
    this.targetAnimation = 'idle';
  }
  
  update(delta, input) {
    this.animationTime += delta * this.animationSpeed;
    
    // Determine target animation based on input
    const moveSpeed = new THREE.Vector2(input.moveX, input.moveZ).length();
    const isMoving = moveSpeed > 0.1;
    const isSprinting = input.sprint && isMoving;
    const isCrouching = input.crouch;
    
    if (isCrouching) {
      this.targetAnimation = 'crouch';
      this.animationSpeed = 0.5;
    } else if (isSprinting) {
      this.targetAnimation = 'run';
      this.animationSpeed = 1.8;
    } else if (isMoving) {
      this.targetAnimation = 'walk';
      this.animationSpeed = 1.0;
    } else {
      this.targetAnimation = 'idle';
      this.animationSpeed = 1.0;
    }
    
    // Blend animations
    this.animationBlend = THREE.MathUtils.lerp(this.animationBlend, 
      this.currentAnimation === this.targetAnimation ? 1 : 0, 
      delta * 8);
    
    if (this.animationBlend > 0.99 && this.currentAnimation !== this.targetAnimation) {
      this.currentAnimation = this.targetAnimation;
    }
    
    // Apply procedural animation
    this.applyProceduralAnimation(input, moveSpeed);
    
    // Update mixer (for any keyframe animations)
    this.mixer.update(delta);
  }
  
  applyProceduralAnimation(input, moveSpeed) {
    const t = this.animationTime;
    const p = this.proportions;
    const isLeft = (bone) => bone.name.startsWith('left');
    
    // Breathing (subtle)
    const breath = Math.sin(t * 2) * 0.02;
    
    // Spine breathing
    if (this.bones.spine) this.bones.spine.rotation.x = breath * 0.5;
    if (this.bones.spine1) this.bones.spine1.rotation.x = breath * 0.3;
    if (this.bones.spine2) this.bones.spine2.rotation.x = breath * 0.2;
    
    // Head slight movement
    if (this.bones.head) {
      this.bones.head.rotation.y = Math.sin(t * 0.7) * 0.02;
      this.bones.head.rotation.x = Math.sin(t * 1.1) * 0.01;
    }
    
    if (this.currentAnimation === 'idle') {
      // Subtle weight shifting
      const shift = Math.sin(t * 0.5) * 0.03;
      this.bones.hips.rotation.z = shift;
      this.bones.hips.rotation.x = Math.sin(t * 0.7) * 0.02;
      
      // Arm sway
      const armSway = Math.sin(t * 0.8) * 0.1;
      if (this.bones.leftArm) this.bones.leftArm.rotation.x = armSway * 0.5;
      if (this.bones.rightArm) this.bones.rightArm.rotation.x = -armSway * 0.5;
      if (this.bones.leftForearm) this.bones.leftForearm.rotation.x = -armSway * 0.2;
      if (this.bones.rightForearm) this.bones.rightForearm.rotation.x = armSway * 0.2;
      
    } else if (this.currentAnimation === 'walk' || this.currentAnimation === 'run') {
      const speed = this.currentAnimation === 'run' ? 1.5 : 1.0;
      const stride = this.currentAnimation === 'run' ? 1.2 : 0.8;
      
      // Legs
      const legPhase = t * 8 * speed;
      const leftLegRot = Math.sin(legPhase) * stride;
      const rightLegRot = Math.sin(legPhase + Math.PI) * stride;
      
      if (this.bones.leftThigh) this.bones.leftThigh.rotation.x = leftLegRot;
      if (this.bones.rightThigh) this.bones.rightThigh.rotation.x = rightLegRot;
      
      // Knees bend
      if (this.bones.leftShin) this.bones.leftShin.rotation.x = Math.max(0, -leftLegRot * 0.8) + Math.sin(legPhase * 2) * 0.1;
      if (this.bones.rightShin) this.bones.rightShin.rotation.x = Math.max(0, -rightLegRot * 0.8) + Math.sin(legPhase * 2 + Math.PI) * 0.1;
      
      // Feet
      if (this.bones.leftFoot) this.bones.leftFoot.rotation.x = -Math.max(0, leftLegRot * 0.5);
      if (this.bones.rightFoot) this.bones.rightFoot.rotation.x = -Math.max(0, rightLegRot * 0.5);
      if (this.bones.leftToes) this.bones.leftToes.rotation.x = Math.sin(legPhase) * 0.3;
      if (this.bones.rightToes) this.bones.rightToes.rotation.x = Math.sin(legPhase + Math.PI) * 0.3;
      
      // Arms (counter-swing)
      const armPhase = legPhase + Math.PI;
      const armStride = stride * 0.7;
      if (this.bones.leftArm) this.bones.leftArm.rotation.x = Math.sin(armPhase) * armStride;
      if (this.bones.rightArm) this.bones.rightArm.rotation.x = Math.sin(armPhase + Math.PI) * armStride;
      if (this.bones.leftForearm) this.bones.leftForearm.rotation.x = Math.sin(armPhase) * armStride * 0.3;
      if (this.bones.rightForearm) this.bones.rightForearm.rotation.x = Math.sin(armPhase + Math.PI) * armStride * 0.3;
      
      // Hip sway
      this.bones.hips.rotation.z = Math.sin(legPhase * 2) * 0.04 * moveSpeed;
      this.bones.hips.rotation.x = Math.cos(legPhase) * 0.05 * moveSpeed;
      this.bones.hips.position.y = Math.abs(Math.sin(legPhase)) * 0.02 * moveSpeed;
      
      // Spine counter-rotation
      this.bones.spine.rotation.z = -Math.sin(legPhase * 2) * 0.03 * moveSpeed;
      this.bones.spine1.rotation.z = -Math.sin(legPhase * 2) * 0.02 * moveSpeed;
      
    } else if (this.currentAnimation === 'crouch') {
      // Crouch pose
      this.bones.hips.position.y = -0.4;
      this.bones.hips.rotation.x = 0.3;
      
      if (this.bones.leftThigh) this.bones.leftThigh.rotation.x = 0.8;
      if (this.bones.rightThigh) this.bones.rightThigh.rotation.x = 0.8;
      if (this.bones.leftShin) this.bones.leftShin.rotation.x = -0.6;
      if (this.bones.rightShin) this.bones.rightShin.rotation.x = -0.6;
      if (this.bones.leftFoot) this.bones.leftFoot.rotation.x = 0.2;
      if (this.bones.rightFoot) this.bones.rightFoot.rotation.x = 0.2;
      
      // Arms forward for balance
      if (this.bones.leftArm) this.bones.leftArm.rotation.x = -0.5;
      if (this.bones.rightArm) this.bones.rightArm.rotation.x = -0.5;
      if (this.bones.leftForearm) this.bones.leftForearm.rotation.x = 0.3;
      if (this.bones.rightForearm) this.bones.rightForearm.rotation.x = 0.3;
      
      if (isMoving) {
        // Crouch walk
        const walkPhase = t * 6;
        const walkStride = 0.4;
        if (this.bones.leftThigh) this.bones.leftThigh.rotation.x = 0.8 + Math.sin(walkPhase) * walkStride;
        if (this.bones.rightThigh) this.bones.rightThigh.rotation.x = 0.8 + Math.sin(walkPhase + Math.PI) * walkStride;
      }
    }
    
    // Look direction (head follows camera slightly)
    if (input.lookYaw !== undefined && input.lookPitch !== undefined) {
      const headYaw = THREE.MathUtils.clamp(input.lookYaw * 0.3, -0.8, 0.8);
      const headPitch = THREE.MathUtils.clamp(-input.lookPitch * 0.4, -0.6, 0.6);
      if (this.bones.neck) {
        this.bones.neck.rotation.y = headYaw;
        this.bones.neck.rotation.x = headPitch;
      }
    }
  }
  
  getHeight() {
    return this.options.height;
  }
  
  getEyePosition() {
    // Return world position of eyes
    const eyePos = new THREE.Vector3(0, this.proportions.headSize * 0.6, this.proportions.headSize * 0.45);
    this.bones.head.getWorldPosition(eyePos);
    return eyePos;
  }
  
  getHandPosition(side) {
    const handBone = side === 'left' ? this.bones.leftHand : this.bones.rightHand;
    const pos = new THREE.Vector3();
    handBone.getWorldPosition(pos);
    return pos;
  }
  
  getFeetPositions() {
    const left = new THREE.Vector3();
    const right = new THREE.Vector3();
    this.bones.leftFoot.getWorldPosition(left);
    this.bones.rightFoot.getWorldPosition(right);
    return { left, right };
  }
  
  setCustomization(options) {
    Object.assign(this.options, options);
    // Recreate character with new options
    this.group.clear();
    this.createSkeleton();
    this.createMaterials();
    this.createBodyMeshes();
    this.bindMeshesToBones();
    this.setupAnimationMixer();
    this.group.position.y = this.options.height * 0.5;
  }
}

// ============ INIT ============
async function init() {
  setupThreeJS();
  createCharacter();
  createEnvironment();
  setupEventListeners();
  setupUI();
  hideLoading();
  animate();
}

function hideLoading() {
  const loading = document.getElementById('loading');
  const progress = document.getElementById('loadProgress');
  const tip = document.getElementById('loadTip');
  const tips = [
    'Tipp: Drücke ESC für Menü',
    'Tipp: WASD zum Bewegen, Maus zum Schauen',
    'Tipp: Shift zum Sprinten, Strg zum Ducken',
    'Tipp: E zum Interagieren',
    'Tipp: I für Inventar',
  ];
  let width = 0;
  let tipIndex = 0;
  const interval = setInterval(() => {
    width += Math.random() * 15 + 5;
    if (width >= 100) { width = 100; clearInterval(interval); }
    progress.style.width = width + '%';
    if (width % 25 < 5) {
      tip.textContent = tips[tipIndex % tips.length];
      tipIndex++;
    }
  }, 100);
  setTimeout(() => {
    loading.classList.add('hidden');
    setTimeout(() => loading.remove(), 500);
  }, 2000);
}

// ============ THREE.JS SETUP ============
function setupThreeJS() {
  const container = document.getElementById('app');
  
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87CEEB); // Sky blue
  scene.fog = new THREE.FogExp2(0x87CEEB, 0.008);
  
  camera = new THREE.PerspectiveCamera(
    GameState.camera.fov,
    window.innerWidth / window.innerHeight,
    0.05, 500
  );
  
  renderer = new THREE.WebGLRenderer({ 
    antialias: true, 
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio * GameState.settings.renderScale, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.physicallyCorrectLights = true;
  container.appendChild(renderer.domElement);
  
  // Lighting
  const ambient = new THREE.AmbientLight(0xFFFFFF, 0.5);
  scene.add(ambient);
  
  const sun = new THREE.DirectionalLight(0xFFF8E7, 2.5);
  sun.position.set(50, 100, 50);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 200;
  sun.shadow.camera.left = -50;
  sun.shadow.camera.right = 50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.bottom = -50;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  
  // Hemisphere light for natural outdoor lighting
  const hemi = new THREE.HemisphereLight(0x87CEEB, 0x8FBC8F, 0.8);
  scene.add(hemi);
  
  clock = new THREE.Clock();
  raycaster = new THREE.Raycaster();
  
  window.addEventListener('resize', onResize);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

// ============ CHARACTER CREATION ============
function createCharacter() {
  character = new RealisticCharacter(GameState.character);
  scene.add(character.group);
  
  // Position camera at eye level
  updateCameraPosition();
}

function updateCameraPosition() {
  if (!character) return;
  const eyePos = character.getEyePosition();
  camera.position.copy(eyePos);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = GameState.camera.yaw;
  camera.rotation.x = GameState.camera.pitch;
}

// ============ ENVIRONMENT ============
function createEnvironment() {
  // Ground
  const groundGeo = new THREE.PlaneGeometry(500, 500);
  const groundMat = new THREE.MeshStandardMaterial({ 
    color: 0x8FBC8F,
    roughness: 0.9,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  
  // Ground grid helper for scale reference
  const gridHelper = new THREE.GridHelper(100, 100, 0x4a7c59, 0x3a5c49);
  gridHelper.position.y = 0.01;
  scene.add(gridHelper);
  
  // Simple supermarket building
  createSupermarketBuilding();
  
  // Parking lot
  createParkingLot();
  
  // Props
  createProps();
}

function createSupermarketBuilding() {
  const buildingMat = new THREE.MeshStandardMaterial({ 
    color: 0xE8E8E8,
    roughness: 0.8,
    metalness: 0.1,
  });
  
  const roofMat = new THREE.MeshStandardMaterial({ 
    color: 0x8B0000,
    roughness: 0.7,
    metalness: 0.2,
  });
  
  const glassMat = new THREE.MeshStandardMaterial({ 
    color: 0x88CCFF,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
  });
  
  // Main building
  const buildingGeo = new THREE.BoxGeometry(60, 12, 40);
  const building = new THREE.Mesh(buildingGeo, buildingMat);
  building.position.set(0, 6, 30);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
  
  // Roof
  const roofGeo = new THREE.BoxGeometry(64, 1, 44);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 12.5, 30);
  roof.castShadow = true;
  scene.add(roof);
  
  // Entrance glass
  const entranceGeo = new THREE.BoxGeometry(12, 8, 0.5);
  const entrance = new THREE.Mesh(entranceGeo, glassMat);
  entrance.position.set(0, 4, 10);
  scene.add(entrance);
  
  // Side windows
  for (let x = -22; x <= 22; x += 11) {
    const windowGeo = new THREE.BoxGeometry(8, 4, 0.3);
    const window = new THREE.Mesh(windowGeo, glassMat);
    window.position.set(x, 6, 50);
    scene.add(window);
    
    const window2 = window.clone();
    window2.position.set(x, 6, 10);
    scene.add(window2);
  }
  
  // Sign
  const signGeo = new THREE.BoxGeometry(20, 3, 0.3);
  const signMat = new THREE.MeshStandardMaterial({ 
    color: 0xFF6B35,
    emissive: 0xFF6B35,
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 16, 30.2);
  scene.add(sign);
  
  // Automatic doors (visual)
  const doorMat = new THREE.MeshStandardMaterial({ 
    color: 0x88CCFF,
    roughness: 0.1,
    metalness: 0.9,
    transparent: true,
    opacity: 0.4,
  });
  const doorGeo = new THREE.BoxGeometry(3, 7, 0.1);
  const leftDoor = new THREE.Mesh(doorGeo, doorMat);
  leftDoor.position.set(-3, 3.5, 10.25);
  scene.add(leftDoor);
  
  const rightDoor = new THREE.Mesh(doorGeo, doorMat);
  rightDoor.position.set(3, 3.5, 10.25);
  scene.add(rightDoor);
}

function createParkingLot() {
  const asphaltMat = new THREE.MeshStandardMaterial({ 
    color: 0x3A3A3A,
    roughness: 0.95,
    metalness: 0.05,
  });
  
  const lotGeo = new THREE.PlaneGeometry(80, 50);
  const lot = new THREE.Mesh(lotGeo, asphaltMat);
  lot.rotation.x = -Math.PI / 2;
  lot.position.set(0, 0.02, -15);
  lot.receiveShadow = true;
  scene.add(lot);
  
  // Parking lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
  const lineGeo = new THREE.PlaneGeometry(0.15, 5);
  
  for (let x = -35; x <= 35; x += 5) {
    const line = new THREE.Mesh(lineGeo, lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.03, -15);
    scene.add(line);
  }
  
  // Shopping carts
  for (let i = 0; i < 5; i++) {
    createShoppingCart(-25 + i * 10, 0, -12);
  }
}

function createShoppingCart(x, y, z) {
  const cartMat = new THREE.MeshStandardMaterial({ 
    color: 0xCCCCCC,
    metalness: 0.7,
    roughness: 0.3,
  });
  
  const cart = new THREE.Group();
  
  // Basket
  const basketGeo = new THREE.BoxGeometry(0.7, 0.5, 0.5);
  const basket = new THREE.Mesh(basketGeo, cartMat);
  basket.position.y = 0.4;
  basket.castShadow = true;
  cart.add(basket);
  
  // Handle
  const handleGeo = new THREE.TorusGeometry(0.18, 0.015, 8, 16, Math.PI);
  const handle = new THREE.Mesh(handleGeo, cartMat);
  handle.position.y = 0.95;
  handle.rotation.x = Math.PI / 2;
  cart.add(handle);
  
  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 8);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [-0.25, 0.25].forEach(wx => {
    [-0.2, 0.2].forEach(wz => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.07, wz);
      wheel.rotation.x = Math.PI / 2;
      wheel.castShadow = true;
      cart.add(wheel);
    });
  });
  
  cart.position.set(x, y, z);
  scene.add(cart);
}

function createProps() {
  // Trees around the area
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const r = 50 + Math.random() * 20;
    createTree(Math.cos(angle) * r, 0, Math.sin(angle) * r);
  }
  
  // Street lamps
  for (let x = -40; x <= 40; x += 20) {
    createStreetLamp(x, 0, -20);
    createStreetLamp(x, 0, 50);
  }
}

function createTree(x, y, z) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4A3728, roughness: 0.9 });
  const leavesMat = new THREE.MeshStandardMaterial({ color: 0x2E7D32, roughness: 0.8 });
  
  const tree = new THREE.Group();
  
  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3, 8);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.5;
  trunk.castShadow = true;
  tree.add(trunk);
  
  // Leaves (multiple layers)
  for (let i = 0; i < 3; i++) {
    const leavesGeo = new THREE.SphereGeometry(2.5 - i * 0.5, 8, 6);
    const leaves = new THREE.Mesh(leavesGeo, leavesMat);
    leaves.position.y = 3 + i * 1.5;
    leaves.castShadow = true;
    tree.add(leaves);
  }
  
  tree.position.set(x, y, z);
  scene.add(tree);
}

function createStreetLamp(x, y, z) {
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5, metalness: 0.5 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xFFF8E7, emissive: 0xFFF8E7, emissiveIntensity: 2, roughness: 0.1 });
  
  const lamp = new THREE.Group();
  
  // Pole
  const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6, 8);
  const pole = new THREE.Mesh(poleGeo, lampMat);
  pole.position.y = 3;
  pole.castShadow = true;
  lamp.add(pole);
  
  // Arm
  const armGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8);
  const arm = new THREE.Mesh(armGeo, lampMat);
  arm.position.set(0.75, 5.5, 0);
  arm.rotation.z = -Math.PI / 2;
  lamp.add(arm);
  
  // Light fixture
  const fixtureGeo = new THREE.BoxGeometry(0.5, 0.3, 0.3);
  const fixture = new THREE.Mesh(fixtureGeo, lampMat);
  fixture.position.set(1.5, 5.5, 0);
  lamp.add(fixture);
  
  // Glass
  const glassGeo = new THREE.BoxGeometry(0.4, 0.2, 0.2);
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(1.5, 5.4, 0);
  lamp.add(glass);
  
  // Point light
  const light = new THREE.PointLight(0xFFF8E7, 30, 20);
  light.position.set(1.5, 5.4, 0);
  light.castShadow = true;
  lamp.add(light);
  
  lamp.position.set(x, y, z);
  scene.add(lamp);
}

// ============ INPUT HANDLING ============
const inputState = {
  moveX: 0,
  moveZ: 0,
  sprint: false,
  crouch: false,
  jump: false,
  interact: false,
  inventory: false,
  pause: false,
};

const keysPressed = {};

function setupEventListeners() {
  // Keyboard
  document.addEventListener('keydown', (e) => {
    keysPressed[e.code] = true;
    handleKeyDown(e.code);
  });
  
  document.addEventListener('keyup', (e) => {
    keysPressed[e.code] = false;
    handleKeyUp(e.code);
  });
  
  // Mouse
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('click', onClick);
  
  // Pointer lock
  renderer.domElement.addEventListener('click', requestPointerLock);
  
  document.addEventListener('pointerlockchange', onPointerLockChange);
  
  // Window blur/focus
  window.addEventListener('blur', () => {
    if (GameState.currentScreen === 'game') {
      pauseGame();
    }
  });
  
  // UI Buttons
  setupUIButtons();
}

function handleKeyDown(code) {
  const kb = GameState.keybinds;
  
  if (code === kb.forward) inputState.moveZ = -1;
  else if (code === kb.backward) inputState.moveZ = 1;
  else if (code === kb.left) inputState.moveX = -1;
  else if (code === kb.right) inputState.moveX = 1;
  else if (code === kb.sprint) inputState.sprint = true;
  else if (code === kb.crouch) inputState.crouch = true;
  else if (code === kb.jump) inputState.jump = true;
  else if (code === kb.interact) inputState.interact = true;
  else if (code === kb.inventory) toggleInventory();
  else if (code === kb.pause) togglePause();
}

function handleKeyUp(code) {
  const kb = GameState.keybinds;
  
  if (code === kb.forward && inputState.moveZ === -1) inputState.moveZ = 0;
  else if (code === kb.backward && inputState.moveZ === 1) inputState.moveZ = 0;
  else if (code === kb.left && inputState.moveX === -1) inputState.moveX = 0;
  else if (code === kb.right && inputState.moveX === 1) inputState.moveX = 0;
  else if (code === kb.sprint) inputState.sprint = false;
  else if (code === kb.crouch) inputState.crouch = false;
  else if (code === kb.jump) inputState.jump = false;
  else if (code === kb.interact) inputState.interact = false;
}

function onMouseMove(e) {
  if (!pointerLockEnabled) return;
  
  const sensitivity = GameState.settings.mouseSensitivity;
  const invert = GameState.settings.invertMouse ? -1 : 1;
  
  GameState.camera.yaw -= e.movementX * sensitivity;
  GameState.camera.pitch -= e.movementY * sensitivity * invert;
  GameState.camera.pitch = THREE.MathUtils.clamp(GameState.camera.pitch, -Math.PI / 2 + 0.01, Math.PI / 2 - 0.01);
  
  // Update camera rotation immediately for responsiveness
  camera.rotation.order = 'YXZ';
  camera.rotation.y = GameState.camera.yaw;
  camera.rotation.x = GameState.camera.pitch;
}

function onClick() {
  if (pointerLockEnabled && GameState.currentScreen === 'game') {
    // Raycast for interaction
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    
    for (const hit of intersects) {
      if (hit.object.userData.interactable) {
        handleInteraction(hit.object);
        break;
      }
    }
  }
}

function requestPointerLock() {
  if (GameState.currentScreen === 'game' && !pointerLockEnabled) {
    renderer.domElement.requestPointerLock();
  }
}

function onPointerLockChange() {
  pointerLockEnabled = document.pointerLockElement === renderer.domElement;
  document.getElementById('crosshair').style.opacity = pointerLockEnabled ? '1' : '0.3';
}

function handleInteraction(object) {
  const data = object.userData;
  if (data.type === 'door') {
    showNotification('Tür - Drücke E zum Betreten', 'info');
  } else if (data.type === 'cart') {
    showNotification('Einkaufswagen - Drücke E zum Nehmen', 'info');
  } else if (data.type === 'shelf') {
    showNotification('Regal - Drücke E zum Öffnen', 'info');
  }
}

// ============ MOVEMENT SYSTEM ============
function updateMovement(delta) {
  if (!character || GameState.currentScreen !== 'game') return;
  
  const player = GameState.player;
  const speed = inputState.sprint ? 8 : 5;
  const crouchSpeed = 2.5;
  const currentSpeed = inputState.crouch ? crouchSpeed : speed;
  
  // Calculate movement direction relative to camera
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);
  forward.y = 0;
  forward.normalize();
  
  const right = new THREE.Vector3();
  right.crossVectors(forward, new THREE.Vector3(0, 1, 0));
  right.normalize();
  
  // Calculate target velocity
  const targetVelocity = new THREE.Vector3();
  targetVelocity.addScaledVector(forward, -inputState.moveZ);
  targetVelocity.addScaledVector(right, inputState.moveX);
  
  if (targetVelocity.length() > 0) {
    targetVelocity.normalize().multiplyScalar(currentSpeed);
  }
  
  // Smooth acceleration
  const accel = inputState.crouch ? 15 : 25;
  player.velocity.lerp(targetVelocity, 1 - Math.exp(-accel * delta));
  
  // Apply gravity
  player.velocity.y -= 30 * delta;
  
  // Jump
  if (inputState.jump && player.isGrounded && !inputState.crouch) {
    player.velocity.y = 10;
    player.isGrounded = false;
  }
  
  // Move character
  const moveDelta = player.velocity.clone().multiplyScalar(delta);
  
  // Simple collision with ground
  const newY = character.group.position.y + moveDelta.y;
  const groundY = character.options.height * 0.5;
  
  if (newY <= groundY) {
    character.group.position.y = groundY;
    player.velocity.y = 0;
    player.isGrounded = true;
  } else {
    character.group.position.y = newY;
    player.isGrounded = false;
  }
  
  // Horizontal movement
  character.group.position.x += moveDelta.x;
  character.group.position.z += moveDelta.z;
  
  // Rotate character to face movement direction
  if (targetVelocity.length() > 0.1) {
    const targetAngle = Math.atan2(targetVelocity.x, targetVelocity.z);
    character.group.rotation.y = THREE.MathUtils.lerp(
      character.group.rotation.y,
      targetAngle,
      1 - Math.exp(-15 * delta)
    );
  }
  
  // Update camera position
  updateCameraPosition();
  
  // Update character animation
  character.update(delta, {
    moveX: inputState.moveX,
    moveZ: inputState.moveZ,
    sprint: inputState.sprint,
    crouch: inputState.crouch,
    lookYaw: GameState.camera.yaw,
    lookPitch: GameState.camera.pitch,
  });
}

// ============ UI ============
function setupUI() {
  setupUIButtons();
  loadSettings();
  updateKeybindDisplay();
}

function setupUIButtons() {
  // Main Menu
  document.getElementById('btnNewGame').onclick = startNewGame;
  document.getElementById('btnLoadGame').onclick = () => showScreen('loadMenu');
  document.getElementById('btnSettingsMain').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnQuit').onclick = () => window.close();
  
  // Load Menu
  document.getElementById('btnBackFromLoad').onclick = () => showScreen('mainMenu');
  
  // Settings
  document.getElementById('btnBackFromSettings').onclick = () => showScreen(
    GameState.currentScreen === 'game' ? 'pauseMenu' : 'mainMenu'
  );
  
  // Settings inputs
  document.getElementById('renderScale').addEventListener('input', (e) => {
    document.getElementById('renderScaleValue').textContent = e.target.value + '%';
    GameState.settings.renderScale = parseInt(e.target.value) / 100;
  });
  document.getElementById('shadowQuality').addEventListener('change', (e) => {
    GameState.settings.shadowQuality = e.target.value;
    updateShadowQuality();
  });
  document.getElementById('fov').addEventListener('input', (e) => {
    document.getElementById('fovValue').textContent = e.target.value + '°';
    GameState.settings.fov = parseInt(e.target.value);
    camera.fov = GameState.settings.fov;
    camera.updateProjectionMatrix();
  });
  document.getElementById('masterVol').addEventListener('input', (e) => {
    document.getElementById('masterVolValue').textContent = e.target.value + '%';
    GameState.settings.masterVolume = parseInt(e.target.value) / 100;
  });
  document.getElementById('sfxVol').addEventListener('input', (e) => {
    document.getElementById('sfxVolValue').textContent = e.target.value + '%';
    GameState.settings.sfxVolume = parseInt(e.target.value) / 100;
  });
  document.getElementById('musicVol').addEventListener('input', (e) => {
    document.getElementById('musicVolValue').textContent = e.target.value + '%';
    GameState.settings.musicVolume = parseInt(e.target.value) / 100;
  });
  document.getElementById('autoSave').addEventListener('change', (e) => {
    GameState.settings.autoSave = e.target.checked;
  });
  document.getElementById('showFPS').addEventListener('change', (e) => {
    GameState.settings.showFPS = e.target.checked;
  });
  document.getElementById('invertMouse').addEventListener('change', (e) => {
    GameState.settings.invertMouse = e.target.checked;
  });
  
  // Pause Menu
  document.getElementById('btnResume').onclick = resumeGame;
  document.getElementById('btnSavePause').onclick = () => showScreen('saveMenu');
  document.getElementById('btnSettingsPause').onclick = () => showScreen('settingsMenu');
  document.getElementById('btnMainMenu').onclick = returnToMainMenu;
  
  // Save Menu
  document.getElementById('btnBackFromSave').onclick = () => showScreen('pauseMenu');
  
  // Mobile controls
  setupMobileControls();
}

function setupMobileControls() {
  const joystickBase = document.getElementById('joystickBase');
  const joystickStick = document.getElementById('joystickStick');
  let joystickActive = false;
  let joystickStart = { x: 0, y: 0 };
  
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
  
  // Action buttons
  document.getElementById('mobileInteract').addEventListener('touchstart', (e) => {
    e.preventDefault();
    inputState.interact = true;
  });
  document.getElementById('mobileInteract').addEventListener('touchend', (e) => {
    e.preventDefault();
    inputState.interact = false;
  });
  document.getElementById('mobileJump').addEventListener('touchstart', (e) => {
    e.preventDefault();
    inputState.jump = true;
  });
  document.getElementById('mobileJump').addEventListener('touchend', (e) => {
    e.preventDefault();
    inputState.jump = false;
  });
}

function showScreen(screenId) {
  document.querySelectorAll('.overlay, .pause-overlay').forEach(el => el.classList.add('hidden'));
  document.getElementById(screenId).classList.remove('hidden');
  GameState.currentScreen = screenId.replace('Menu', '').replace('Menu', '');
  
  if (screenId === 'loadMenu') refreshLoadSlots();
  if (screenId === 'saveMenu') refreshSaveSlots();
  if (screenId === 'settingsMenu') updateSettingsDisplay();
}

function togglePause() {
  if (GameState.currentScreen === 'game') {
    pauseGame();
  } else if (GameState.currentScreen === 'pauseMenu') {
    resumeGame();
  }
}

function pauseGame() {
  GameState.isPaused = true;
  document.exitPointerLock();
  showScreen('pauseMenu');
}

function resumeGame() {
  GameState.isPaused = false;
  showScreen('game');
  requestPointerLock();
}

function returnToMainMenu() {
  GameState.isPaused = false;
  GameState.currentScreen = 'mainMenu';
  showScreen('mainMenu');
  // Reset character position
  if (character) {
    character.group.position.set(0, character.options.height * 0.5, -20);
    GameState.camera.yaw = 0;
    GameState.camera.pitch = 0;
  }
}

function startNewGame() {
  GameState.currentScreen = 'game';
  GameState.isPaused = false;
  GameState.currentSaveId = null;
  
  // Reset player state
  GameState.player.position.set(0, 0, 0);
  GameState.player.velocity.set(0, 0, 0);
  GameState.camera.yaw = 0;
  GameState.camera.pitch = 0;
  
  // Position character at spawn
  if (character) {
    character.group.position.set(0, character.options.height * 0.5, -20);
  }
  
  showScreen('game');
  requestPointerLock();
  hideAllMenus();
}

function hideAllMenus() {
  document.querySelectorAll('.overlay, .pause-overlay').forEach(el => el.classList.add('hidden'));
}

function updateKeybindDisplay() {
  const container = document.getElementById('keybindsList');
  container.innerHTML = '';
  
  const keybindEntries = [
    { key: 'forward', label: 'Vorwärts' },
    { key: 'backward', label: 'Rückwärts' },
    { key: 'left', label: 'Links' },
    { key: 'right', label: 'Rechts' },
    { key: 'jump', label: 'Springen' },
    { key: 'sprint', label: 'Sprinten' },
    { key: 'crouch', label: 'Ducken' },
    { key: 'interact', label: 'Interagieren' },
    { key: 'inventory', label: 'Inventar' },
    { key: 'pause', label: 'Pause/Menü' },
  ];
  
  keybindEntries.forEach(({ key, label }) => {
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.justifyContent = 'space-between';
    row.style.alignItems = 'center';
    row.style.padding = '0.5rem 0';
    row.style.borderBottom = '1px solid #2a2a4a';
    
    row.innerHTML = `
      <span style="color: #aaa;">${label}</span>
      <button class="keybind-btn" data-action="${key}" id="keybind-${key}">${GameState.keybinds[key]}</button>
    `;
    
    container.appendChild(row);
  });
  
  // Add click listeners
  document.querySelectorAll('.keybind-btn').forEach(btn => {
    btn.addEventListener('click', () => startKeybindListening(btn));
  });
}

function startKeybindListening(btn) {
  const action = btn.dataset.action;
  btn.classList.add('listening');
  btn.textContent = '...';
  
  function onKeyDown(e) {
    e.preventDefault();
    GameState.keybinds[action] = e.code;
    btn.textContent = e.code;
    btn.classList.remove('listening');
    document.removeEventListener('keydown', onKeyDown);
    saveSettings();
  }
  
  document.addEventListener('keydown', onKeyDown);
}

function updateSettingsDisplay() {
  document.getElementById('renderScale').value = GameState.settings.renderScale * 100;
  document.getElementById('renderScaleValue').textContent = Math.round(GameState.settings.renderScale * 100) + '%';
  document.getElementById('shadowQuality').value = GameState.settings.shadowQuality;
  document.getElementById('fov').value = GameState.settings.fov;
  document.getElementById('fovValue').textContent = GameState.settings.fov + '°';
  document.getElementById('masterVol').value = GameState.settings.masterVolume * 100;
  document.getElementById('masterVolValue').textContent = Math.round(GameState.settings.masterVolume * 100) + '%';
  document.getElementById('sfxVol').value = GameState.settings.sfxVolume * 100;
  document.getElementById('sfxVolValue').textContent = Math.round(GameState.settings.sfxVolume * 100) + '%';
  document.getElementById('musicVol').value = GameState.settings.musicVolume * 100;
  document.getElementById('musicVolValue').textContent = Math.round(GameState.settings.musicVolume * 100) + '%';
  document.getElementById('autoSave').checked = GameState.settings.autoSave;
  document.getElementById('showFPS').checked = GameState.settings.showFPS;
  document.getElementById('invertMouse').checked = GameState.settings.invertMouse;
}

function updateShadowQuality() {
  const quality = GameState.settings.shadowQuality;
  const sizes = { low: 512, medium: 1024, high: 2048, ultra: 4096 };
  const size = sizes[quality] || 1024;
  
  scene.traverse(obj => {
    if (obj.isLight && obj.shadow) {
      obj.shadow.mapSize.set(size, size);
    }
  });
}

function loadSettings() {
  const saved = localStorage.getItem('supermarket_settings');
  if (saved) {
    Object.assign(GameState.settings, JSON.parse(saved));
  }
  const savedKeys = localStorage.getItem('supermarket_keybinds');
  if (savedKeys) {
    Object.assign(GameState.keybinds, JSON.parse(savedKeys));
  }
}

function saveSettings() {
  localStorage.setItem('supermarket_settings', JSON.stringify(GameState.settings));
  localStorage.setItem('supermarket_keybinds', JSON.stringify(GameState.keybinds));
}

function refreshLoadSlots() {
  // TODO: Implement save loading
  document.getElementById('loadSlots').innerHTML = '<p style="color: #888; text-align: center; padding: 2rem;">Noch keine Spielstände vorhanden</p>';
}

function refreshSaveSlots() {
  // TODO: Implement save saving
  document.getElementById('saveSlots').innerHTML = '<p style="color: #888; text-align: center; padding: 2rem;">Speicherslots werden angezeigt...</p>';
}

function toggleInventory() {
  if (GameState.currentScreen === 'game') {
    // TODO: Toggle inventory
    showNotification('Inventar - Noch nicht implementiert', 'info');
  }
}

function showNotification(message, type = 'info') {
  const area = document.getElementById('notificationArea');
  const notif = document.createElement('div');
  notif.className = 'notification ' + type;
  notif.textContent = message;
  area.appendChild(notif);
  setTimeout(() => {
    notif.style.animation = 'slideUp 0.3s ease-out reverse';
    setTimeout(() => notif.remove(), 300);
  }, 3000);
}

// ============ ANIMATION LOOP ============
let lastTime = 0;
let fpsCounter = 0;
let fpsTime = 0;
let currentFPS = 0;

function animate(time) {
  requestAnimationFrame(animate);
  
  const delta = Math.min(clock.getDelta(), 0.1);
  
  if (GameState.currentScreen === 'game' && !GameState.isPaused) {
    updateMovement(delta);
  }
  
  // Update character animation even in menus for preview
  if (character && GameState.currentScreen !== 'game') {
    character.update(delta, { moveX: 0, moveZ: 0, sprint: false, crouch: false });
  }
  
  renderer.render(scene, camera);
  
  // FPS counter
  if (GameState.settings.showFPS) {
    fpsCounter++;
    fpsTime += delta;
    if (fpsTime >= 1) {
      currentFPS = fpsCounter;
      fpsCounter = 0;
      fpsTime = 0;
    }
  }
}

// ============ START ============
init();