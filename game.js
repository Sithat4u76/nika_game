(() => {
  'use strict';

  // ---------- Sound FX Engine (Web Audio API, zero external assets) ----------
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.14, delay = 0 }) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.012);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoise(duration = 0.25, gain = 0.18) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;

      const bufferSize = Math.floor(this.ctx.sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.5);
      }
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(180, this.ctx.currentTime + duration);

      const vol = this.ctx.createGain();
      vol.gain.setValueAtTime(gain, this.ctx.currentTime);
      vol.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

      source.connect(filter);
      filter.connect(vol);
      vol.connect(this.ctx.destination);
      source.start();
    }

    jump() {
      this.playTone({ freq: 240, endFreq: 560, duration: 0.15, type: 'triangle', gain: 0.12 });
    }

    land() {
      this.playTone({ freq: 130, endFreq: 55, duration: 0.08, type: 'sine', gain: 0.1 });
    }

    crystal(combo = 1) {
      const base = 520 + Math.min(combo, 8) * 75;
      this.playTone({ freq: base, endFreq: base * 1.25, duration: 0.11, type: 'triangle', gain: 0.13 });
      this.playTone({ freq: base * 1.5, endFreq: base * 1.65, duration: 0.14, type: 'sine', gain: 0.1, delay: 0.045 });
    }

    shieldPickup() {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, duration: 0.18, type: 'sine', gain: 0.11, delay: i * 0.05 });
      });
    }

    shieldBreak() {
      this.playNoise(0.26, 0.22);
      this.playTone({ freq: 620, endFreq: 140, duration: 0.24, type: 'sawtooth', gain: 0.12 });
    }

    crash() {
      this.playNoise(0.45, 0.28);
      this.playTone({ freq: 170, endFreq: 38, duration: 0.42, type: 'sawtooth', gain: 0.2 });
      this.playTone({ freq: 95, endFreq: 30, duration: 0.48, type: 'square', gain: 0.12 });
    }

    start() {
      this.playTone({ freq: 330, endFreq: 440, duration: 0.1, type: 'triangle', gain: 0.11 });
      this.playTone({ freq: 440, endFreq: 660, duration: 0.14, type: 'triangle', gain: 0.12, delay: 0.08 });
    }

    bossWarning() {
      for (let i = 0; i < 3; i++) {
        this.playTone({ freq: 220, endFreq: 440, duration: 0.24, type: 'sawtooth', gain: 0.11, delay: i * 0.34 });
        this.playTone({ freq: 440, endFreq: 210, duration: 0.16, type: 'square', gain: 0.08, delay: i * 0.34 + 0.18 });
      }
    }

    laserShot() {
      this.playTone({ freq: 860, endFreq: 310, duration: 0.075, type: 'triangle', gain: 0.055 });
    }

    bossHit() {
      this.playTone({ freq: 240, endFreq: 110, duration: 0.07, type: 'square', gain: 0.07 });
    }

    bossAttack() {
      this.playTone({ freq: 190, endFreq: 75, duration: 0.22, type: 'sawtooth', gain: 0.11 });
    }

    bossDefeat() {
      this.playNoise(0.65, 0.26);
      const fanfare = [392, 523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((f, i) => {
        this.playTone({ freq: f, duration: 0.26, type: 'triangle', gain: 0.14, delay: i * 0.09 });
      });
    }

    buySuccess() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        this.playTone({ freq: f, duration: 0.16, type: 'triangle', gain: 0.13, delay: i * 0.055 });
      });
    }

    buyFail() {
      this.playTone({ freq: 180, endFreq: 110, duration: 0.18, type: 'sawtooth', gain: 0.11 });
    }
  }

  // ---------- Procedural Canvas Textures ----------
  function createGridTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#09061a';
    ctx.fillRect(0, 0, size, size);

    // Subtle track lane tint
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.18)');
    grad.addColorStop(0.08, 'rgba(20, 12, 54, 0.25)');
    grad.addColorStop(0.5, 'rgba(32, 16, 76, 0.35)');
    grad.addColorStop(0.92, 'rgba(20, 12, 54, 0.25)');
    grad.addColorStop(1, 'rgba(0, 240, 255, 0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Horizontal neon grid lines
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.34)';
    ctx.lineWidth = 3;
    const rows = 4;
    for (let i = 0; i <= rows; i++) {
      const y = (i / rows) * size;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Vertical lane dividers
    ctx.strokeStyle = 'rgba(255, 42, 133, 0.28)';
    ctx.lineWidth = 2;
    const cols = 6;
    for (let i = 1; i < cols; i++) {
      const x = (i / cols) * size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }

    // Bright edge lines
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(4, size);
    ctx.moveTo(size - 4, 0);
    ctx.lineTo(size - 4, size);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 22);
    tex.anisotropy = 8;
    return tex;
  }

  function createSunTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#fff275');
    grad.addColorStop(0.45, '#ff7b29');
    grad.addColorStop(0.8, '#ff2a85');
    grad.addColorStop(1, '#7a126f');

    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Retro synthwave horizontal scan-cutouts in lower half
    ctx.globalCompositeOperation = 'destination-out';
    const stripes = [
      { y: 0.56, h: 0.018 },
      { y: 0.63, h: 0.024 },
      { y: 0.71, h: 0.032 },
      { y: 0.80, h: 0.042 },
      { y: 0.90, h: 0.055 },
    ];
    for (const s of stripes) {
      ctx.fillRect(0, size * s.y, size, size * s.h);
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  // ---------- Main Game Constants ----------
  const TRACK_WIDTH = 10.8;
  const TRACK_HALF = TRACK_WIDTH / 2;
  const PLAYER_LIMIT_X = 4.35;
  const BASE_Y = 0.58;
  const JUMP_VELOCITY = 14.0;
  const GRAVITY = 38.5;
  const BASE_SPEED = 29;
  const MAX_SPEED = 66;
  const SPAWN_Z = -135;
  const DESPAWN_Z = 16;
  const BOSS_FIRST_DIST = 800;
  const BOSS_REPEAT_STEP = 1200;
  const BOSS_Z = -24;
  const STORAGE_KEY = 'neon_drift_3d_best_v1';
  const WALLET_KEY = 'neon_drift_3d_wallet_v1';
  const OWNED_KEY = 'neon_drift_3d_owned_v1';
  const EQUIPPED_KEY = 'neon_drift_3d_equipped_v1';

  const CHARACTERS = [
    {
      id: 'vanguard',
      name: 'VANGUARD',
      price: 0,
      accentHex: 0x00f0ff,
      accentCss: '#00f0ff',
      perk: 'Balanced handling & twin plasma cannons',
      steerMult: 1.0,
      jumpMult: 1.0,
      magnetRadius: 1.38,
      startShield: false,
      tripleCannon: false,
      crystalBonus: 0,
    },
    {
      id: 'viper',
      name: 'CRIMSON VIPER',
      price: 20,
      accentHex: 0xff2a55,
      accentCss: '#ff2a55',
      perk: '+15% faster steering for razor-sharp dodges',
      steerMult: 1.15,
      jumpMult: 1.0,
      magnetRadius: 1.38,
      startShield: false,
      tripleCannon: false,
      crystalBonus: 0,
    },
    {
      id: 'phantom',
      name: 'SOLAR PHANTOM',
      price: 45,
      accentHex: 0xffcc33,
      accentCss: '#ffcc33',
      perk: 'Magnetic pull attracts nearby energy crystals',
      steerMult: 1.04,
      jumpMult: 1.0,
      magnetRadius: 2.85,
      startShield: false,
      tripleCannon: false,
      crystalBonus: 0,
    },
    {
      id: 'mech',
      name: 'CYBER MECH',
      price: 75,
      accentHex: 0x39ff14,
      accentCss: '#39ff14',
      perk: '+12% super jump boost over barriers & shockwaves',
      steerMult: 1.02,
      jumpMult: 1.12,
      magnetRadius: 1.45,
      startShield: false,
      tripleCannon: false,
      crystalBonus: 0,
    },
    {
      id: 'emperor',
      name: 'VOID EMPEROR',
      price: 120,
      accentHex: 0xd946ef,
      accentCss: '#d946ef',
      perk: 'Starts every run with an active Energy Shield',
      steerMult: 1.06,
      jumpMult: 1.04,
      magnetRadius: 1.6,
      startShield: true,
      tripleCannon: false,
      crystalBonus: 0,
    },
    {
      id: 'nova',
      name: 'HYPER NOVA',
      price: 180,
      accentHex: 0x00f5d4,
      accentCss: '#00f5d4',
      perk: 'Triple Plasma Cannon vs Boss & bonus crystals!',
      steerMult: 1.1,
      jumpMult: 1.08,
      magnetRadius: 2.1,
      startShield: false,
      tripleCannon: true,
      crystalBonus: 1,
    },
  ];

  // ---------- DOM Elements ----------
  const canvas = document.getElementById('game-canvas');
  const hud = document.getElementById('hud');
  const scoreValueEl = document.getElementById('score-value');
  const bestValueEl = document.getElementById('best-value');
  const distValueEl = document.getElementById('dist-value');
  const bossDistHintEl = document.getElementById('boss-dist-hint');
  const hudCrystalsValueEl = document.getElementById('hud-crystals-value');
  const speedValueEl = document.getElementById('speed-value');
  const bossHudEl = document.getElementById('boss-hud');
  const bossNameEl = document.getElementById('boss-name');
  const bossHpTextEl = document.getElementById('boss-hp-text');
  const bossBarFillEl = document.getElementById('boss-bar-fill');
  const bossWarningEl = document.getElementById('boss-warning');
  const comboBadgeEl = document.getElementById('combo-badge');
  const comboTextEl = document.getElementById('combo-text');
  const comboBarFillEl = document.getElementById('combo-bar-fill');
  const shieldBadgeEl = document.getElementById('shield-badge');
  const toastEl = document.getElementById('toast');

  const startScreen = document.getElementById('start-screen');
  const startBestValueEl = document.getElementById('start-best-value');
  const startWalletValueEl = document.getElementById('start-wallet-value');
  const startBtn = document.getElementById('start-btn');
  const openShopBtn = document.getElementById('open-shop-btn');

  const pauseScreen = document.getElementById('pause-screen');
  const resumeBtn = document.getElementById('resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseBtn = document.getElementById('pause-btn');
  const muteBtn = document.getElementById('mute-btn');

  const gameoverScreen = document.getElementById('gameover-screen');
  const newBestTag = document.getElementById('new-best-tag');
  const finalScoreEl = document.getElementById('final-score');
  const finalBestEl = document.getElementById('final-best');
  const finalCrystalsEl = document.getElementById('final-crystals');
  const finalDistanceEl = document.getElementById('final-distance');
  const gameoverWalletValueEl = document.getElementById('gameover-wallet-value');
  const restartBtn = document.getElementById('restart-btn');
  const gameoverShopBtn = document.getElementById('gameover-shop-btn');

  const shopScreen = document.getElementById('shop-screen');
  const shopWalletValueEl = document.getElementById('shop-wallet-value');
  const closeShopBtn = document.getElementById('close-shop-btn');
  const shopPreviewNameEl = document.getElementById('shop-preview-name');
  const shopPreviewPerkEl = document.getElementById('shop-preview-perk');
  const shopGridEl = document.getElementById('shop-grid');

  // ---------- Renderer, Scene, Camera ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070415);
  scene.fog = new THREE.FogExp2(0x0a0520, 0.0115);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.1, 300);
  camera.position.set(0, 4.2, 8.6);
  camera.lookAt(0, 1.2, -16);

  // ---------- Lighting ----------
  const ambientLight = new THREE.AmbientLight(0x8877cc, 0.7);
  scene.add(ambientLight);

  const hemiLight = new THREE.HemisphereLight(0x55d6ff, 0x260942, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffb5e8, 1.1);
  dirLight.position.set(12, 24, 14);
  scene.add(dirLight);

  const playerLight = new THREE.PointLight(0x00f0ff, 2.2, 14);
  playerLight.position.set(0, 1.6, 1);
  scene.add(playerLight);

  // ---------- World Environment ----------
  const gridTexture = createGridTexture();
  const trackGeo = new THREE.PlaneGeometry(TRACK_WIDTH, 220);
  const trackMat = new THREE.MeshStandardMaterial({
    map: gridTexture,
    roughness: 0.35,
    metalness: 0.45,
    emissive: 0x09162e,
    emissiveIntensity: 0.55,
  });
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.set(0, 0, -90);
  scene.add(trackMesh);

  // Glowing side rails
  const railGeo = new THREE.BoxGeometry(0.18, 0.24, 220);
  const railMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
  const leftRail = new THREE.Mesh(railGeo, railMat);
  leftRail.position.set(-TRACK_HALF, 0.12, -90);
  scene.add(leftRail);

  const rightRail = new THREE.Mesh(railGeo, railMat);
  rightRail.position.set(TRACK_HALF, 0.12, -90);
  scene.add(rightRail);

  // Synthwave Horizon Sun
  const sunGeo = new THREE.PlaneGeometry(58, 58);
  const sunMat = new THREE.MeshBasicMaterial({
    map: createSunTexture(),
    transparent: true,
    fog: false,
    depthWrite: false,
  });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunMesh.position.set(0, 21, -175);
  sunMesh.renderOrder = 1;
  scene.add(sunMesh);

  // Starfield (placed behind the horizon sun so stars never overlap the sun disc)
  const starCount = 520;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPositions[i * 3] = (Math.random() - 0.5) * 300;
    starPositions[i * 3 + 1] = 10 + Math.random() * 115;
    starPositions[i * 3 + 2] = -185 - Math.random() * 65;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xd9ecff,
    size: 0.65,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = 0;
  scene.add(stars);

  // Flanking Scenery Peaks (recycled continuously for depth & speed feel)
  const sceneryGroup = new THREE.Group();
  scene.add(sceneryGroup);
  const peakGeo = new THREE.ConeGeometry(1, 1, 4);
  const peakEdgeGeo = new THREE.EdgesGeometry(peakGeo);
  const peakMat = new THREE.MeshStandardMaterial({
    color: 0x150a34,
    roughness: 0.7,
    metalness: 0.25,
    flatShading: true,
  });
  const peakEdgeMat = new THREE.LineBasicMaterial({
    color: 0xff2a85,
    transparent: true,
    opacity: 0.45,
  });

  const sceneryItems = [];
  function createSceneryPeak(zPos, side) {
    const holder = new THREE.Group();
    const radius = 3.2 + Math.random() * 5.2;
    const height = 6 + Math.random() * 16;

    const cone = new THREE.Mesh(peakGeo, peakMat);
    const wire = new THREE.LineSegments(peakEdgeGeo, peakEdgeMat);
    cone.add(wire);
    cone.scale.set(radius, height, radius);
    cone.rotation.y = Math.random() * Math.PI;
    holder.add(cone);

    const xOffset = TRACK_HALF + 3.5 + radius * 0.75 + Math.random() * 18;
    holder.position.set(side * xOffset, height * 0.45 - 0.5, zPos);
    sceneryGroup.add(holder);
    sceneryItems.push({ mesh: holder, side });
  }

  for (let i = 0; i < 36; i++) {
    const z = -i * 5.6 + 10;
    createSceneryPeak(z, -1);
    createSceneryPeak(z - 2.5, 1);
  }

  // ---------- Playable 3D Characters Builder ----------
  const playerGroup = new THREE.Group();
  scene.add(playerGroup);

  const playerModelHolder = new THREE.Group();
  playerGroup.add(playerModelHolder);

  let activeFlames = [];
  let activeSpinners = [];

  const flameGeo = new THREE.ConeGeometry(0.15, 0.72, 6);
  flameGeo.rotateX(Math.PI / 2);

  function addFlame(parent, x, y, z, colorHex, scale = 1) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const flame = new THREE.Mesh(flameGeo, mat);
    flame.position.set(x, y, z);
    flame.scale.setScalar(scale);
    parent.add(flame);
    activeFlames.push(flame);
  }

  function applyCharacterModel(charDef) {
    // Clear previous model
    while (playerModelHolder.children.length > 0) {
      playerModelHolder.remove(playerModelHolder.children[0]);
    }
    activeFlames = [];
    activeSpinners = [];

    const accent = charDef.accentHex;
    const trimMat = new THREE.MeshStandardMaterial({
      color: accent,
      emissive: accent,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.35,
    });

    if (charDef.id === 'vanguard') {
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8f8ff, emissive: 0x0b3b52, roughness: 0.22, metalness: 0.75 });
      const canopyMat = new THREE.MeshStandardMaterial({ color: 0x11152c, emissive: 0xff2a85, emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.9 });

      const hullGeo = new THREE.ConeGeometry(0.55, 2.05, 4);
      hullGeo.rotateX(-Math.PI / 2);
      hullGeo.rotateZ(Math.PI / 4);
      const hull = new THREE.Mesh(hullGeo, bodyMat);
      hull.scale.set(1.0, 0.52, 1.0);
      playerModelHolder.add(hull);

      const wings = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.92), bodyMat);
      wings.position.set(0, -0.04, 0.28);
      playerModelHolder.add(wings);

      const tipGeo = new THREE.BoxGeometry(0.14, 0.14, 0.98);
      const lTip = new THREE.Mesh(tipGeo, trimMat);
      lTip.position.set(-0.88, -0.02, 0.28);
      const rTip = new THREE.Mesh(tipGeo, trimMat);
      rTip.position.set(0.88, -0.02, 0.28);
      playerModelHolder.add(lTip, rTip);

      const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), canopyMat);
      canopy.scale.set(0.85, 0.55, 1.65);
      canopy.position.set(0, 0.18, -0.05);
      playerModelHolder.add(canopy);

      addFlame(playerModelHolder, -0.28, -0.04, 1.08, accent);
      addFlame(playerModelHolder, 0.28, -0.04, 1.08, accent);
    } else if (charDef.id === 'viper') {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1424, emissive: 0x3b0616, roughness: 0.25, metalness: 0.85 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcc33, emissive: 0xff8800, emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.9 });

      const noseGeo = new THREE.ConeGeometry(0.42, 2.35, 3);
      noseGeo.rotateX(-Math.PI / 2);
      const nose = new THREE.Mesh(noseGeo, darkMat);
      nose.scale.set(1.15, 0.55, 1.0);
      playerModelHolder.add(nose);

      // Forward-swept razor blades
      const bladeGeo = new THREE.BoxGeometry(0.22, 0.08, 1.65);
      const lBlade = new THREE.Mesh(bladeGeo, trimMat);
      lBlade.position.set(-0.74, -0.02, -0.05);
      lBlade.rotation.y = 0.28;
      const rBlade = new THREE.Mesh(bladeGeo, trimMat);
      rBlade.position.set(0.74, -0.02, -0.05);
      rBlade.rotation.y = -0.28;
      playerModelHolder.add(lBlade, rBlade);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.45), darkMat);
      bridge.position.set(0, -0.04, 0.45);
      playerModelHolder.add(bridge);

      const visor = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
      visor.scale.set(0.75, 0.48, 1.9);
      visor.position.set(0, 0.17, -0.1);
      playerModelHolder.add(visor);

      addFlame(playerModelHolder, -0.34, -0.02, 1.12, 0xff2a55, 1.05);
      addFlame(playerModelHolder, 0.34, -0.02, 1.12, 0xff2a55, 1.05);
      addFlame(playerModelHolder, 0, -0.02, 1.22, 0xffaa00, 0.85);
    } else if (charDef.id === 'phantom') {
      const goldBody = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0x5c3600, roughness: 0.2, metalness: 0.85 });
      const coreMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffaa00, emissiveIntensity: 0.95, roughness: 0.1 });

      // Twin golden hulls
      const podGeo = new THREE.CylinderGeometry(0.18, 0.26, 2.0, 6);
      podGeo.rotateX(Math.PI / 2);
      const lPod = new THREE.Mesh(podGeo, goldBody);
      lPod.position.set(-0.68, 0, 0.05);
      const rPod = new THREE.Mesh(podGeo, goldBody);
      rPod.position.set(0.68, 0, 0.05);
      playerModelHolder.add(lPod, rPod);

      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 0.55), goldBody);
      bar.position.set(0, 0, 0.25);
      playerModelHolder.add(bar);

      // Floating glowing solar sphere + spinning ring in the center
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), coreMat);
      core.position.set(0, 0.12, -0.15);
      playerModelHolder.add(core);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.05, 8, 24), trimMat);
      ring.position.set(0, 0.12, -0.15);
      playerModelHolder.add(ring);
      activeSpinners.push({ mesh: ring, rx: 1.6, ry: 2.8, rz: 0.9 });

      addFlame(playerModelHolder, -0.68, 0, 1.18, 0xffcc33, 1.05);
      addFlame(playerModelHolder, 0.68, 0, 1.18, 0xffcc33, 1.05);
    } else if (charDef.id === 'mech') {
      const armorMat = new THREE.MeshStandardMaterial({ color: 0x202838, emissive: 0x092412, roughness: 0.3, metalness: 0.8 });
      const plateMat = new THREE.MeshStandardMaterial({ color: 0xd9f5e6, emissive: 0x0f3b1e, roughness: 0.25, metalness: 0.7 });

      // Cyber-Mech torso & angular armor
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.82, 0.56), armorMat);
      torso.position.set(0, 0.34, 0);
      torso.rotation.x = -0.22; // leaning forward in flight!
      playerModelHolder.add(torso);

      // Glowing chest reactor
      const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), trimMat);
      chest.position.set(0, 0.38, -0.32);
      playerModelHolder.add(chest);

      // Head + glowing lime visor
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.44), plateMat);
      head.position.set(0, 0.92, -0.12);
      playerModelHolder.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.24), trimMat);
      visor.position.set(0, 0.94, -0.26);
      playerModelHolder.add(visor);

      // Armored shoulders
      const shGeo = new THREE.BoxGeometry(0.36, 0.34, 0.48);
      const lSh = new THREE.Mesh(shGeo, plateMat);
      lSh.position.set(-0.56, 0.62, -0.04);
      lSh.rotation.z = 0.22;
      const rSh = new THREE.Mesh(shGeo, plateMat);
      rSh.position.set(0.56, 0.62, -0.04);
      rSh.rotation.z = -0.22;
      playerModelHolder.add(lSh, rSh);

      // Hover-board / cyber thrusters at feet
      const board = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.1, 1.35), armorMat);
      board.position.set(0, -0.18, 0.05);
      const boardRim = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 1.4), trimMat);
      boardRim.position.set(0, -0.2, 0.05);
      playerModelHolder.add(board, boardRim);

      addFlame(playerModelHolder, -0.24, 0.34, 0.58, 0x39ff14, 0.95);
      addFlame(playerModelHolder, 0.24, 0.34, 0.58, 0x39ff14, 0.95);
      addFlame(playerModelHolder, 0, -0.18, 0.92, 0x39ff14, 0.8);
    } else if (charDef.id === 'emperor') {
      const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1a0826, emissive: 0x3b0764, roughness: 0.15, metalness: 0.9 });
      const goldRingMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.85 });

      // Floating geometric alien core
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), obsidianMat);
      core.scale.set(1.0, 0.75, 1.2);
      core.position.set(0, 0.24, 0);
      const coreWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.64, 0)), new THREE.LineBasicMaterial({ color: 0xf0abfc }));
      core.add(coreWire);
      playerModelHolder.add(core);
      activeSpinners.push({ mesh: core, rx: 0, ry: 1.4, rz: 0 });

      // Tilted glowing halo rings
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 32), trimMat);
      outerRing.rotation.x = Math.PI / 2.2;
      outerRing.position.set(0, 0.2, 0);
      playerModelHolder.add(outerRing);
      activeSpinners.push({ mesh: outerRing, rx: 0, ry: 0, rz: 2.2 });

      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 8, 28), goldRingMat);
      innerRing.rotation.x = -Math.PI / 3;
      innerRing.position.set(0, 0.22, 0);
      playerModelHolder.add(innerRing);
      activeSpinners.push({ mesh: innerRing, rx: 1.2, ry: 1.8, rz: 0 });

      addFlame(playerModelHolder, -0.45, 0.1, 0.92, 0xd946ef, 0.95);
      addFlame(playerModelHolder, 0.45, 0.1, 0.92, 0xd946ef, 0.95);
    } else {
      // HYPER NOVA — Triple-wing prism starfighter
      const pearlMat = new THREE.MeshStandardMaterial({ color: 0xf5ffff, emissive: 0x0c4a5e, roughness: 0.15, metalness: 0.85 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd75e, emissive: 0xff9900, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.9 });

      const fuselageGeo = new THREE.ConeGeometry(0.5, 2.35, 6);
      fuselageGeo.rotateX(-Math.PI / 2);
      const fuselage = new THREE.Mesh(fuselageGeo, pearlMat);
      fuselage.scale.set(1.0, 0.56, 1.0);
      playerModelHolder.add(fuselage);

      // Swept lower wings + angled upper stabilizers
      const mainWing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.09, 0.85), pearlMat);
      mainWing.position.set(0, -0.05, 0.25);
      playerModelHolder.add(mainWing);

      const trimStripL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.05), trimMat);
      trimStripL.position.set(-1.08, -0.04, 0.25);
      const trimStripR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 1.05), trimMat);
      trimStripR.position.set(1.08, -0.04, 0.25);
      playerModelHolder.add(trimStripL, trimStripR);

      // Dorsal crystal fin
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.58, 0.95), goldMat);
      fin.position.set(0, 0.34, 0.42);
      playerModelHolder.add(fin);

      const canopy = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), trimMat);
      canopy.scale.set(0.8, 0.55, 1.85);
      canopy.position.set(0, 0.19, -0.15);
      playerModelHolder.add(canopy);

      addFlame(playerModelHolder, -0.52, -0.04, 1.15, 0x00f5d4, 1.05);
      addFlame(playerModelHolder, 0.52, -0.04, 1.15, 0x00f5d4, 1.05);
      addFlame(playerModelHolder, 0, 0.04, 1.25, 0xffcc33, 1.15);
    }

    // Match hover ring, player light, and laser bolts to the active character
    shadowMat.color.setHex(accent);
    playerLight.color.setHex(accent);
    if (typeof boltMat !== 'undefined') boltMat.color.setHex(accent);
  }

  // Ground hover shadow/glow ring
  const shadowGeo = new THREE.RingGeometry(0.32, 0.78, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  const hoverShadow = new THREE.Mesh(shadowGeo, shadowMat);
  hoverShadow.position.set(0, 0.03, 0);
  scene.add(hoverShadow);

  // Energy Shield bubble around player
  const shieldGeo = new THREE.IcosahedronGeometry(1.18, 1);
  const shieldMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  });
  const shieldInnerMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.14,
  });
  const shieldMesh = new THREE.Mesh(shieldGeo, shieldInnerMat);
  shieldMesh.add(new THREE.Mesh(shieldGeo, shieldMat));
  shieldMesh.visible = false;
  playerGroup.add(shieldMesh);

  // ---------- Shared Geometries & Materials for Entities ----------
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x260822,
    emissive: 0xff1e62,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.5,
  });
  const pillarEdgeMat = new THREE.LineBasicMaterial({ color: 0xff6ea8 });

  const hurdleBarMat = new THREE.MeshStandardMaterial({
    color: 0xff6a00,
    emissive: 0xff3d00,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const hurdlePostMat = new THREE.MeshStandardMaterial({
    color: 0x252040,
    metalness: 0.7,
    roughness: 0.3,
  });

  const sweeperMat = new THREE.MeshStandardMaterial({
    color: 0x2b083b,
    emissive: 0xd926ff,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.6,
  });
  const sweeperEdgeMat = new THREE.LineBasicMaterial({ color: 0xff99ff });

  const crystalGeo = new THREE.OctahedronGeometry(0.46, 0);
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xffe066,
    emissive: 0xffaa00,
    emissiveIntensity: 0.75,
    roughness: 0.15,
    metalness: 0.85,
  });
  const crystalRingGeo = new THREE.RingGeometry(0.54, 0.64, 16);
  const crystalRingMat = new THREE.MeshBasicMaterial({
    color: 0xffcc33,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
  });

  const shieldOrbGeo = new THREE.IcosahedronGeometry(0.5, 0);
  const shieldOrbMat = new THREE.MeshStandardMaterial({
    color: 0x80f8ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 0.95,
    roughness: 0.15,
    metalness: 0.6,
  });

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const unitBoxEdgeGeo = new THREE.EdgesGeometry(unitBoxGeo);
  const particleGeo = new THREE.OctahedronGeometry(0.16, 0);

  // ---------- 800m Boss 3D Assembly & Combat Projectiles ----------
  const bossGroup = new THREE.Group();
  bossGroup.visible = false;
  scene.add(bossGroup);

  const bossTexture = new THREE.TextureLoader().load('boss.png');
  bossTexture.anisotropy = 8;

  // Aspect ratio of boss.png (308x973 -> ~0.3165)
  const bossSpriteGeo = new THREE.PlaneGeometry(3.55, 11.2);
  const bossSpriteMat = new THREE.MeshBasicMaterial({
    map: bossTexture,
    transparent: true,
    side: THREE.DoubleSide,
    fog: false,
  });
  const bossSpriteMesh = new THREE.Mesh(bossSpriteGeo, bossSpriteMat);
  bossSpriteMesh.position.set(0, 5.75, 0);
  bossSpriteMesh.renderOrder = 3;
  bossGroup.add(bossSpriteMesh);

  // Glowing neon pedestal ring beneath Boss
  const bossBaseGeo = new THREE.RingGeometry(1.5, 2.35, 32);
  bossBaseGeo.rotateX(-Math.PI / 2);
  const bossBaseMat = new THREE.MeshBasicMaterial({
    color: 0xff2a85,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const bossBaseRing = new THREE.Mesh(bossBaseGeo, bossBaseMat);
  bossBaseRing.position.set(0, 0.2, 0);
  bossGroup.add(bossBaseRing);

  // Counter-rotating energy halos behind the Boss
  const haloInnerGeo = new THREE.TorusGeometry(2.6, 0.08, 10, 48);
  const haloInnerMat = new THREE.MeshBasicMaterial({ color: 0xff2a85, transparent: true, opacity: 0.85, fog: false });
  const bossHaloInner = new THREE.Mesh(haloInnerGeo, haloInnerMat);
  bossHaloInner.position.set(0, 6.2, -0.55);
  bossGroup.add(bossHaloInner);

  const haloOuterGeo = new THREE.TorusGeometry(3.45, 0.06, 10, 48);
  const haloOuterMat = new THREE.MeshBasicMaterial({ color: 0xffcc33, transparent: true, opacity: 0.65, fog: false });
  const bossHaloOuter = new THREE.Mesh(haloOuterGeo, haloOuterMat);
  bossHaloOuter.position.set(0, 6.2, -0.65);
  bossGroup.add(bossHaloOuter);

  // Twin floating energy drones flanking the Boss
  const droneGeo = new THREE.OctahedronGeometry(0.65, 0);
  const droneMat = new THREE.MeshStandardMaterial({
    color: 0xff4488,
    emissive: 0xff1e62,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.6,
  });
  const bossDroneL = new THREE.Mesh(droneGeo, droneMat);
  bossDroneL.position.set(-2.9, 5.2, 0.35);
  bossGroup.add(bossDroneL);

  const bossDroneR = new THREE.Mesh(droneGeo, droneMat);
  bossDroneR.position.set(2.9, 5.2, 0.35);
  bossGroup.add(bossDroneR);

  const bossLight = new THREE.PointLight(0xff2a85, 2.8, 22);
  bossLight.position.set(0, 5.5, 2.5);
  bossGroup.add(bossLight);

  // Projectiles
  const boltGeo = new THREE.BoxGeometry(0.14, 0.14, 1.55);
  const boltMat = new THREE.MeshBasicMaterial({ color: 0x00f6ff });

  const bossOrbGeo = new THREE.SphereGeometry(0.55, 14, 14);
  const bossOrbMat = new THREE.MeshStandardMaterial({
    color: 0xff4d79,
    emissive: 0xff004c,
    emissiveIntensity: 1.0,
    roughness: 0.15,
  });
  const bossOrbWireGeo = new THREE.IcosahedronGeometry(0.72, 0);
  const bossOrbWireMat = new THREE.MeshBasicMaterial({
    color: 0xffcc33,
    wireframe: true,
    transparent: true,
    opacity: 0.75,
  });

  const shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xff3b00,
    transparent: true,
    opacity: 0.92,
  });
  const shockwaveCoreMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
  });

  // ---------- Game State ----------
  const sfx = new SoundFX();
  const keys = { left: false, right: false, down: false };
  let pointerActive = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let pointerStartTime = 0;
  let playerStartX = 0;

  let bestScore = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10) || 0;
  let crystalWallet = parseInt(localStorage.getItem(WALLET_KEY) || '0', 10) || 0;
  let ownedCharacters = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(OWNED_KEY) || '["vanguard"]');
      return Array.isArray(parsed) && parsed.length ? parsed : ['vanguard'];
    } catch {
      return ['vanguard'];
    }
  })();
  let equippedCharId = localStorage.getItem(EQUIPPED_KEY) || 'vanguard';
  if (!ownedCharacters.includes(equippedCharId)) equippedCharId = 'vanguard';

  let shopReturnState = 'menu';
  let previewCharId = equippedCharId;

  function getCharById(id) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  function getActiveChar() {
    return getCharById(equippedCharId);
  }

  function saveShopData() {
    localStorage.setItem(WALLET_KEY, String(crystalWallet));
    localStorage.setItem(OWNED_KEY, JSON.stringify(ownedCharacters));
    localStorage.setItem(EQUIPPED_KEY, equippedCharId);
  }

  function syncWalletUI() {
    const formatted = crystalWallet.toLocaleString();
    startWalletValueEl.textContent = formatted;
    gameoverWalletValueEl.textContent = formatted;
    shopWalletValueEl.textContent = formatted;
  }

  bestValueEl.textContent = bestScore.toLocaleString();
  startBestValueEl.textContent = bestScore.toLocaleString();
  syncWalletUI();
  applyCharacterModel(getActiveChar());

  let state = 'menu'; // 'menu' | 'shop' | 'playing' | 'paused' | 'dying' | 'gameover'
  let elapsed = 0;
  let speed = BASE_SPEED;
  let distance = 0;
  let score = 0;
  let crystalsCollected = 0;
  let combo = 1;
  let comboTimer = 0;
  const COMBO_DURATION = 4.2;

  let playerX = 0;
  let playerY = BASE_Y;
  let playerVelX = 0;
  let playerVelY = 0;
  let isGrounded = true;
  let jumpBufferTimer = 0;
  let hasShield = false;
  let invulnTimer = 0;
  let shakeTime = 0;
  let shakeIntensity = 0;
  let dyingTimer = 0;
  let nextSpawnDist = 26;
  let trailAccum = 0;
  let toastTimeout = null;

  // Boss fight state
  let bossState = 'none'; // 'none' | 'entering' | 'fighting' | 'defeated'
  let bossLevel = 1;
  let nextBossDist = BOSS_FIRST_DIST;
  let bossHp = 28;
  let bossMaxHp = 28;
  let bossX = 0;
  let bossZ = BOSS_Z;
  let bossPhaseTime = 0;
  let bossEntryTimer = 0;
  let bossAttackTimer = 0;
  let bossAttackPattern = 0;
  let bossDropTimer = 0;
  let bossHitFlash = 0;
  let bossDefeatTimer = 0;
  let fireCooldown = 0;

  const obstacles = [];
  const collectibles = [];
  const particles = [];
  const playerBolts = [];
  const bossProjectiles = [];

  // ---------- UI Helpers ----------
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 1500);
  }

  function updateHUD() {
    scoreValueEl.textContent = Math.floor(score).toLocaleString();
    bestValueEl.textContent = Math.max(bestScore, Math.floor(score)).toLocaleString();
    distValueEl.textContent = `${Math.floor(distance)}m`;
    hudCrystalsValueEl.textContent = crystalWallet.toLocaleString();
    speedValueEl.textContent = (speed / BASE_SPEED).toFixed(1) + 'x';

    // Boss distance countdown / active boss bar
    if (bossState === 'none') {
      bossHudEl.classList.add('hidden');
      const remaining = Math.max(0, Math.ceil(nextBossDist - distance));
      bossDistHintEl.classList.remove('hidden');
      bossDistHintEl.textContent = remaining <= 160 ? `BOSS IN ${remaining}m!` : `BOSS ${Math.floor(nextBossDist)}m`;
      bossDistHintEl.classList.toggle('approaching', remaining <= 160);
    } else if (bossState === 'entering') {
      bossDistHintEl.classList.add('hidden');
      bossHudEl.classList.add('hidden');
    } else if (bossState === 'fighting') {
      bossDistHintEl.classList.add('hidden');
      bossHudEl.classList.remove('hidden');
      const pct = Math.max(0, Math.ceil((bossHp / bossMaxHp) * 100));
      bossNameEl.textContent = bossLevel > 1 ? `THE BOSS MK.${bossLevel}` : 'THE BOSS';
      bossHpTextEl.textContent = `${pct}%`;
      bossBarFillEl.style.width = `${pct}%`;
    } else {
      bossDistHintEl.classList.add('hidden');
      bossHudEl.classList.add('hidden');
    }

    if (combo > 1 && comboTimer > 0 && bossState === 'none') {
      comboBadgeEl.classList.remove('hidden');
      comboTextEl.textContent = `x${combo} COMBO`;
      comboBarFillEl.style.width = `${Math.max(0, (comboTimer / COMBO_DURATION) * 100)}%`;
    } else {
      comboBadgeEl.classList.add('hidden');
    }

    shieldBadgeEl.classList.toggle('hidden', !hasShield);
  }

  // ---------- Particles ----------
  function spawnBurst(pos, colorHex, count = 18, speedScale = 1) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(particleGeo, mat.clone());
      mesh.position.copy(pos);
      const scale = 0.55 + Math.random() * 1.1;
      mesh.scale.setScalar(scale);
      scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const up = (Math.random() * 0.9 + 0.25) * 7.5 * speedScale;
      const radial = (Math.random() * 6.5 + 1.5) * speedScale;
      particles.push({
        mesh,
        vx: Math.cos(angle) * radial,
        vy: up,
        vz: Math.sin(angle) * radial + (Math.random() * 6),
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        gravity: 16,
      });
    }
  }

  function spawnTrailParticle() {
    const offsets = [-0.28, 0.28];
    const side = offsets[Math.random() < 0.5 ? 0 : 1];
    const charAccent = getActiveChar().accentHex;
    const mat = new THREE.MeshBasicMaterial({
      color: hasShield ? 0x66ffff : (Math.random() < 0.72 ? charAccent : 0xff2a85),
      transparent: true,
      opacity: 0.75,
    });
    const mesh = new THREE.Mesh(particleGeo, mat);
    mesh.position.set(playerX + side + (Math.random() - 0.5) * 0.08, playerY - 0.05, 1.15);
    mesh.scale.setScalar(0.45 + Math.random() * 0.35);
    scene.add(mesh);

    particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.4,
      vz: speed * 0.45,
      life: 0.26,
      maxLife: 0.26,
      gravity: 0,
    });
  }

  // ---------- Spawning Obstacles & Collectibles ----------
  function addPillar(x, width, height, depth, z) {
    const group = new THREE.Group();
    const box = new THREE.Mesh(unitBoxGeo, pillarMat);
    const edges = new THREE.LineSegments(unitBoxEdgeGeo, pillarEdgeMat);
    box.add(edges);
    box.scale.set(width, height, depth);
    group.add(box);
    group.position.set(x, height / 2, z);
    scene.add(group);

    obstacles.push({
      type: 'pillar',
      mesh: group,
      x,
      y: height / 2,
      z,
      halfW: width * 0.47,
      halfH: height * 0.49,
      halfD: depth * 0.47,
    });
  }

  function addLaserHurdle(x, width, z) {
    const height = 1.02;
    const group = new THREE.Group();

    const bar = new THREE.Mesh(unitBoxGeo, hurdleBarMat);
    bar.scale.set(width, 0.32, 0.32);
    bar.position.y = height - 0.16;
    group.add(bar);

    const postL = new THREE.Mesh(unitBoxGeo, hurdlePostMat);
    postL.scale.set(0.32, height + 0.1, 0.45);
    postL.position.set(-width / 2, height / 2, 0);
    group.add(postL);

    const postR = new THREE.Mesh(unitBoxGeo, hurdlePostMat);
    postR.scale.set(0.32, height + 0.1, 0.45);
    postR.position.set(width / 2, height / 2, 0);
    group.add(postR);

    group.position.set(x, 0, z);
    scene.add(group);

    obstacles.push({
      type: 'hurdle',
      mesh: group,
      x,
      y: height / 2,
      z,
      halfW: width * 0.48,
      halfH: height * 0.47,
      halfD: 0.32,
    });
  }

  function addSweeper(z) {
    const w = 1.85;
    const h = 1.15;
    const d = 1.25;
    const group = new THREE.Group();
    const box = new THREE.Mesh(unitBoxGeo, sweeperMat);
    const edges = new THREE.LineSegments(unitBoxEdgeGeo, sweeperEdgeMat);
    box.add(edges);
    box.scale.set(w, h, d);
    group.add(box);

    const phase = Math.random() * Math.PI * 2;
    const amp = 3.55;
    const freq = 1.65 + Math.random() * 0.9;
    const startX = Math.sin(phase) * amp;
    group.position.set(startX, h / 2 + 0.15, z);
    scene.add(group);

    obstacles.push({
      type: 'sweeper',
      mesh: group,
      x: startX,
      y: h / 2 + 0.15,
      z,
      halfW: w * 0.45,
      halfH: h * 0.45,
      halfD: d * 0.45,
      amp,
      freq,
      phase,
    });
  }

  function addCrystal(x, y, z) {
    const group = new THREE.Group();
    const gem = new THREE.Mesh(crystalGeo, crystalMat);
    const ring = new THREE.Mesh(crystalRingGeo, crystalRingMat);
    group.add(gem);
    group.add(ring);
    group.position.set(x, y, z);
    scene.add(group);

    collectibles.push({
      type: 'crystal',
      mesh: group,
      gem,
      ring,
      x,
      baseY: y,
      z,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function addShieldOrb(x, y, z) {
    const group = new THREE.Group();
    const orb = new THREE.Mesh(shieldOrbGeo, shieldOrbMat);
    const wire = new THREE.Mesh(shieldOrbGeo, shieldMat);
    wire.scale.setScalar(1.38);
    group.add(orb);
    group.add(wire);
    group.position.set(x, y, z);
    scene.add(group);

    collectibles.push({
      type: 'shield',
      mesh: group,
      gem: orb,
      ring: wire,
      x,
      baseY: y,
      z,
      phase: Math.random() * Math.PI * 2,
    });
  }

  function spawnWave() {
    const difficulty = Math.min(1, distance / 1400);
    const roll = Math.random();

    if (roll < 0.28) {
      // Single or staggered monolith pillars + crystal line
      const lanes = [-3.3, 0, 3.3];
      const blockedIdx = Math.floor(Math.random() * lanes.length);
      const w = 1.7 + Math.random() * 0.7;
      const h = 3.4 + Math.random() * 1.6;
      addPillar(lanes[blockedIdx] + (Math.random() - 0.5) * 0.6, w, h, 1.8, SPAWN_Z);

      // Optional second pillar on harder runs (still always leaves 1+ wide open lane)
      if (difficulty > 0.25 && Math.random() < 0.55) {
        const secondIdx = (blockedIdx + (Math.random() < 0.5 ? 1 : 2)) % 3;
        addPillar(lanes[secondIdx], 1.6, 3.8, 1.8, SPAWN_Z - 2.2);
        const safeIdx = 3 - blockedIdx - secondIdx;
        for (let i = 0; i < 3; i++) {
          addCrystal(lanes[safeIdx], 0.95, SPAWN_Z + 4 - i * 3.2);
        }
      } else {
        const safeIdx = (blockedIdx + (Math.random() < 0.5 ? 1 : 2)) % 3;
        for (let i = 0; i < 3; i++) {
          addCrystal(lanes[safeIdx], 0.95, SPAWN_Z + 3 - i * 3.0);
        }
      }
    } else if (roll < 0.54) {
      // Full-track or wide low laser hurdle with an inviting jump arc of crystals!
      const isFull = Math.random() < 0.65;
      const width = isFull ? TRACK_WIDTH - 0.9 : 5.4;
      const x = isFull ? 0 : (Math.random() < 0.5 ? -2.2 : 2.2);
      addLaserHurdle(x, width, SPAWN_Z);

      // Arc of 3 crystals above the hurdle
      const arcX = isFull ? (Math.random() - 0.5) * 5.2 : x;
      addCrystal(arcX, 1.5, SPAWN_Z + 3.8);
      addCrystal(arcX, 2.55, SPAWN_Z);
      addCrystal(arcX, 1.5, SPAWN_Z - 3.8);
    } else if (roll < 0.76) {
      // Twin Gate: two pillars flanking a guaranteed 3.7-unit gap
      const gapCenter = (Math.random() - 0.5) * 4.4;
      const gapHalf = 1.95;
      const leftEdge = -TRACK_HALF + 0.3;
      const rightEdge = TRACK_HALF - 0.3;

      const leftSpan = (gapCenter - gapHalf) - leftEdge;
      if (leftSpan > 1.0) {
        addPillar(leftEdge + leftSpan / 2, leftSpan, 3.8, 1.8, SPAWN_Z);
      }
      const rightSpan = rightEdge - (gapCenter + gapHalf);
      if (rightSpan > 1.0) {
        addPillar(gapCenter + gapHalf + rightSpan / 2, rightSpan, 3.8, 1.8, SPAWN_Z);
      }

      addCrystal(gapCenter, 0.95, SPAWN_Z);
      addCrystal(gapCenter, 0.95, SPAWN_Z - 3.4);
    } else if (distance > 180) {
      // Sweeper drone gliding horizontally across the track
      addSweeper(SPAWN_Z);
      if (Math.random() < 0.7) {
        addCrystal((Math.random() - 0.5) * 5.5, 2.35, SPAWN_Z);
      }
    } else {
      // Friendly early-game slalom + crystal trail
      const x = (Math.random() - 0.5) * 5.5;
      addPillar(x, 1.65, 3.2, 1.65, SPAWN_Z);
      const safeX = x > 0 ? -2.8 : 2.8;
      for (let i = 0; i < 3; i++) {
        addCrystal(safeX, 0.95, SPAWN_Z + 2 - i * 3.0);
      }
    }

    // Rare Shield Orb spawn when player does not currently hold a shield
    if (!hasShield && distance > 160 && Math.random() < 0.1) {
      addShieldOrb((Math.random() - 0.5) * 6.2, 1.15, SPAWN_Z - 7.5);
    }

    // Spacing scales gently with speed so reaction time stays fair & rhythmic
    const minSpacing = 20 + speed * 0.24 - difficulty * 4.5;
    nextSpawnDist = distance + minSpacing + Math.random() * 8;
  }

  // ---------- Boss Fight Logic (Triggers at 800m!) ----------
  function enterBossFight() {
    bossState = 'entering';
    bossMaxHp = 28 + (bossLevel - 1) * 14;
    bossHp = bossMaxHp;
    bossX = 0;
    bossZ = -95;
    bossPhaseTime = 0;
    bossEntryTimer = 2.4;
    bossAttackTimer = 1.1;
    bossAttackPattern = 0;
    bossDropTimer = 4.0;
    bossHitFlash = 0;
    fireCooldown = 0;

    // Clear distant obstacles so the boss arena opens cleanly
    for (let i = obstacles.length - 1; i >= 0; i--) {
      if (obstacles[i].z < -12) {
        spawnBurst(new THREE.Vector3(obstacles[i].x, obstacles[i].y, obstacles[i].z), 0xff2a85, 8, 0.8);
        scene.remove(obstacles[i].mesh);
        obstacles.splice(i, 1);
      }
    }

    bossGroup.visible = true;
    bossGroup.position.set(0, 16, bossZ);
    bossGroup.rotation.set(0, 0, 0);
    bossSpriteMat.color.setHex(0xffffff);

    const warnTitle = bossWarningEl.querySelector('.boss-warning-title');
    if (warnTitle) {
      warnTitle.textContent = bossLevel === 1 ? 'BOSS FIGHT — 800m' : `BOSS REMATCH MK.${bossLevel}`;
    }
    bossWarningEl.classList.remove('hidden');
    sfx.bossWarning();
  }

  function firePlayerBolts() {
    const offsets = getActiveChar().tripleCannon ? [-0.7, 0, 0.7] : [-0.62, 0.62];
    for (const dx of offsets) {
      const mesh = new THREE.Mesh(boltGeo, boltMat);
      mesh.position.set(playerX + dx, playerY + 0.08, -1.1);
      scene.add(mesh);
      playerBolts.push({
        mesh,
        x: playerX + dx,
        y: playerY + 0.08,
        z: -1.1,
      });
    }
    sfx.laserShot();
  }

  function spawnBossOrb(startX, startY, startZ, targetX, orbSpeed) {
    const group = new THREE.Group();
    const core = new THREE.Mesh(bossOrbGeo, bossOrbMat);
    const wire = new THREE.Mesh(bossOrbWireGeo, bossOrbWireMat);
    group.add(core);
    group.add(wire);
    group.position.set(startX, startY, startZ);
    scene.add(group);

    const travelZ = Math.max(1, 0 - startZ);
    const travelTime = travelZ / orbSpeed;
    const vx = (targetX - startX) / travelTime;
    const vy = (BASE_Y + 0.35 - startY) / travelTime;

    bossProjectiles.push({
      type: 'orb',
      mesh: group,
      wire,
      x: startX,
      y: startY,
      z: startZ,
      vx,
      vy,
      vz: orbSpeed,
      halfW: 0.56,
      halfH: 0.56,
      halfD: 0.56,
    });
  }

  function spawnBossShockwave(startZ, waveSpeed) {
    const width = TRACK_WIDTH - 0.6;
    const group = new THREE.Group();

    const outer = new THREE.Mesh(unitBoxGeo, shockwaveMat);
    outer.scale.set(width, 0.55, 0.72);
    outer.position.y = 0.52;
    group.add(outer);

    const core = new THREE.Mesh(unitBoxGeo, shockwaveCoreMat);
    core.scale.set(width, 0.22, 0.82);
    core.position.y = 0.52;
    group.add(core);

    group.position.set(0, 0, startZ);
    scene.add(group);

    bossProjectiles.push({
      type: 'shockwave',
      mesh: group,
      x: 0,
      y: 0.52,
      z: startZ,
      vx: 0,
      vy: 0,
      vz: waveSpeed,
      halfW: width * 0.48,
      halfH: 0.44,
      halfD: 0.42,
    });
  }

  function defeatBoss() {
    bossState = 'defeated';
    bossDefeatTimer = 1.5;
    score += 2500;
    const bossCrystalReward = 25;
    crystalsCollected += bossCrystalReward;
    crystalWallet += bossCrystalReward;
    saveShopData();
    syncWalletUI();
    hasShield = true;
    shakeTime = 0.55;
    shakeIntensity = 0.6;

    // Clear all active boss projectiles
    for (const bp of bossProjectiles) scene.remove(bp.mesh);
    bossProjectiles.length = 0;

    sfx.bossDefeat();
    showToast(`BOSS DEFEATED! +2,500 & +${bossCrystalReward} 💎`);
    bossHudEl.classList.add('hidden');

    const center = new THREE.Vector3(bossX, 5.2, bossZ);
    spawnBurst(center, 0xffcc33, 32, 1.8);
    spawnBurst(center, 0xff2a85, 28, 1.6);
    spawnBurst(center, 0x00f0ff, 26, 1.5);
  }

  function updateBossAndCombat(dt) {
    // Animate boss visual elements whenever visible
    if (bossGroup.visible) {
      const enraged = bossState === 'fighting' && bossHp <= bossMaxHp * 0.5;
      bossHaloInner.rotation.z += dt * (enraged ? 2.6 : 1.2);
      bossHaloOuter.rotation.z -= dt * (enraged ? 2.1 : 0.9);
      bossDroneL.rotation.y += dt * 3.2;
      bossDroneR.rotation.y -= dt * 3.2;
      bossDroneL.position.y = 5.2 + Math.sin(elapsed * 4.2) * 0.45;
      bossDroneR.position.y = 5.2 + Math.cos(elapsed * 4.2) * 0.45;
      haloInnerMat.color.setHex(enraged ? 0xff4500 : 0xff2a85);
      bossLight.color.setHex(enraged ? 0xff6600 : 0xff2a85);

      if (bossHitFlash > 0) {
        bossHitFlash -= dt;
        bossSpriteMat.color.setHex(bossHitFlash > 0 ? 0xffb3c6 : 0xffffff);
      }
    }

    if (bossState === 'entering') {
      bossEntryTimer -= dt;
      const t = 1 - Math.max(0, bossEntryTimer / 2.4);
      const ease = 1 - Math.pow(1 - t, 3);
      bossZ = THREE.MathUtils.lerp(-95, BOSS_Z, ease);
      const yPos = THREE.MathUtils.lerp(16, 0.25, ease);
      bossGroup.position.set(0, yPos, bossZ);

      if (bossEntryTimer <= 0) {
        bossState = 'fighting';
        bossWarningEl.classList.add('hidden');
        showToast('WEAPONS HOT — DEFEAT THE BOSS!');
      }
      return;
    }

    if (bossState === 'defeated') {
      bossDefeatTimer -= dt;
      bossGroup.position.y -= dt * 2.5;
      bossGroup.rotation.z += dt * 1.4;
      if (Math.random() < 0.35) {
        spawnBurst(
          new THREE.Vector3(bossX + (Math.random() - 0.5) * 3, 2 + Math.random() * 6, bossZ),
          Math.random() < 0.5 ? 0xffcc33 : 0xff2a85,
          10,
          1.2
        );
      }
      if (bossDefeatTimer <= 0) {
        bossGroup.visible = false;
        bossState = 'none';
        bossLevel++;
        nextBossDist = distance + BOSS_REPEAT_STEP;
        nextSpawnDist = distance + 28;
      }
      return;
    }

    if (bossState !== 'fighting') return;

    // Boss movement across track
    const enraged = bossHp <= bossMaxHp * 0.5;
    bossPhaseTime += dt * (enraged ? 1.45 : 1.0);
    bossX = Math.sin(bossPhaseTime * 1.05) * 3.35 + Math.sin(bossPhaseTime * 2.15) * 0.55;
    bossX = THREE.MathUtils.clamp(bossX, -3.7, 3.7);
    const hoverY = 0.28 + Math.sin(elapsed * 3.2) * 0.22;
    const recoilZ = bossHitFlash > 0 ? -0.45 : 0;
    bossGroup.position.set(bossX, hoverY, bossZ + recoilZ);
    bossGroup.rotation.z = THREE.MathUtils.lerp(bossGroup.rotation.z, -Math.cos(bossPhaseTime * 1.05) * 0.06, Math.min(1, dt * 6));

    // Player auto-fire twin plasma cannons during boss battle
    fireCooldown -= dt;
    if (fireCooldown <= 0) {
      fireCooldown = 0.22;
      firePlayerBolts();
    }

    // Boss attack scheduler
    bossAttackTimer -= dt;
    if (bossAttackTimer <= 0) {
      const pattern = bossAttackPattern % 3;
      bossAttackPattern++;
      const orbSpeed = enraged ? 33 : 27;

      if (pattern === 0) {
        // Aimed 3-orb volley from boss drones & center
        spawnBossOrb(bossX - 2.6, 5.2, bossZ + 1.0, THREE.MathUtils.clamp(playerX - 2.4, -4.1, 4.1), orbSpeed);
        spawnBossOrb(bossX, 5.5, bossZ + 1.2, THREE.MathUtils.clamp(playerX, -4.0, 4.0), orbSpeed + 2);
        spawnBossOrb(bossX + 2.6, 5.2, bossZ + 1.0, THREE.MathUtils.clamp(playerX + 2.4, -4.1, 4.1), orbSpeed);
        sfx.bossAttack();
      } else if (pattern === 1) {
        // Full-track shockwave laser — player must JUMP!
        spawnBossShockwave(bossZ + 1.5, enraged ? 32 : 26);
        sfx.bossAttack();
      } else {
        // Asymmetric barrage leaving a clear safe lane
        const safeLane = (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 1.8);
        const lanes = [-3.8, -1.9, 0, 1.9, 3.8];
        for (const lx of lanes) {
          if (Math.abs(lx - safeLane) > 1.35) {
            spawnBossOrb(bossX, 5.4, bossZ + 1.0, lx, orbSpeed - 1);
          }
        }
        sfx.bossAttack();
      }

      bossAttackTimer = enraged ? 1.25 : 1.65;
    }

    // Periodic bonus drop (Shield or Crystal) during boss battle
    bossDropTimer -= dt;
    if (bossDropTimer <= 0) {
      bossDropTimer = 5.5;
      const dropX = (Math.random() - 0.5) * 6.8;
      if (!hasShield && Math.random() < 0.55) {
        addShieldOrb(dropX, 1.15, bossZ + 2.0);
      } else {
        addCrystal(dropX, 1.0, bossZ + 2.0);
      }
    }

    // Update player plasma bolts & check hit on Boss
    for (let i = playerBolts.length - 1; i >= 0; i--) {
      const b = playerBolts[i];
      b.z -= 92 * dt;
      b.mesh.position.z = b.z;

      if (b.z < bossZ - 6) {
        scene.remove(b.mesh);
        playerBolts.splice(i, 1);
        continue;
      }

      if (
        bossState === 'fighting' &&
        Math.abs(b.x - bossX) < 2.2 &&
        b.z <= bossZ + 1.4 &&
        b.z >= bossZ - 2.4
      ) {
        bossHp = Math.max(0, bossHp - 1);
        bossHitFlash = 0.08;
        score += 25;
        sfx.bossHit();
        spawnBurst(new THREE.Vector3(b.x, 2.2 + Math.random() * 4.5, bossZ + 0.6), 0x00f0ff, 6, 0.7);
        scene.remove(b.mesh);
        playerBolts.splice(i, 1);

        if (bossHp <= 0) {
          defeatBoss();
          return;
        }
      }
    }

    // Update boss projectiles & check collision with Player
    const pHalfW = 0.48;
    const pHalfH = 0.34;
    const pHalfD = 0.72;

    for (let i = bossProjectiles.length - 1; i >= 0; i--) {
      const bp = bossProjectiles[i];
      bp.x += bp.vx * dt;
      bp.y = Math.max(bp.type === 'orb' ? 0.65 : bp.y, bp.y + bp.vy * dt);
      bp.z += bp.vz * dt;
      bp.mesh.position.set(bp.x, bp.type === 'shockwave' ? 0 : bp.y, bp.z);
      if (bp.wire) {
        bp.wire.rotation.x += dt * 4;
        bp.wire.rotation.y += dt * 3;
      }

      if (bp.z > DESPAWN_Z) {
        scene.remove(bp.mesh);
        bossProjectiles.splice(i, 1);
        continue;
      }

      if (
        invulnTimer <= 0 &&
        Math.abs(playerX - bp.x) < pHalfW + bp.halfW &&
        Math.abs(playerY - bp.y) < pHalfH + bp.halfH &&
        Math.abs(0 - bp.z) < pHalfD + bp.halfD
      ) {
        if (hasShield) {
          hasShield = false;
          invulnTimer = 0.65;
          shakeTime = 0.3;
          shakeIntensity = 0.42;
          sfx.shieldBreak();
          showToast('SHIELD ABSORBED BOSS ATTACK!');
          spawnBurst(new THREE.Vector3(playerX, playerY, 0), 0x00f0ff, 20, 1.25);
          scene.remove(bp.mesh);
          bossProjectiles.splice(i, 1);
          continue;
        } else {
          triggerCrash();
          return;
        }
      }
    }
  }

  // ---------- Cleanup & Reset ----------
  function clearEntities() {
    for (const o of obstacles) scene.remove(o.mesh);
    obstacles.length = 0;

    for (const c of collectibles) scene.remove(c.mesh);
    collectibles.length = 0;

    for (const b of playerBolts) scene.remove(b.mesh);
    playerBolts.length = 0;

    for (const bp of bossProjectiles) scene.remove(bp.mesh);
    bossProjectiles.length = 0;

    for (const p of particles) {
      scene.remove(p.mesh);
      if (p.mesh.material) p.mesh.material.dispose();
    }
    particles.length = 0;

    bossGroup.visible = false;
    bossWarningEl.classList.add('hidden');
    bossHudEl.classList.add('hidden');
  }

  function startRun() {
    sfx.init();
    sfx.start();
    clearEntities();

    state = 'playing';
    speed = BASE_SPEED;
    const quickBoss = new URLSearchParams(window.location.search).get('boss') === '1';
    distance = quickBoss ? BOSS_FIRST_DIST - 30 : 0;
    score = 0;
    crystalsCollected = 0;
    combo = 1;
    comboTimer = 0;

    bossState = 'none';
    bossLevel = 1;
    nextBossDist = BOSS_FIRST_DIST;

    const activeChar = getActiveChar();
    applyCharacterModel(activeChar);

    playerX = 0;
    playerY = BASE_Y;
    playerVelX = 0;
    playerVelY = 0;
    isGrounded = true;
    jumpBufferTimer = 0;
    hasShield = activeChar.startShield;
    invulnTimer = 0;
    shakeTime = 0;
    nextSpawnDist = 24;

    playerGroup.visible = true;
    playerGroup.position.set(0, BASE_Y, 0);
    playerGroup.rotation.set(0, 0, 0);
    shieldMesh.visible = hasShield;
    hoverShadow.visible = true;

    startScreen.classList.add('hidden');
    shopScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    hud.classList.remove('hidden');
    updateHUD();
  }

  // ---------- Character Shop UI & Live 3D Showcase ----------
  function previewCharacter(charId) {
    previewCharId = charId;
    const ch = getCharById(charId);
    applyCharacterModel(ch);
    shopPreviewNameEl.textContent = ch.name;
    shopPreviewPerkEl.textContent = ch.perk;
    renderShop();
  }

  function buyOrEquipCharacter(charId) {
    sfx.init();
    const ch = getCharById(charId);
    const isOwned = ownedCharacters.includes(charId);

    if (isOwned) {
      equippedCharId = charId;
      previewCharId = charId;
      saveShopData();
      applyCharacterModel(ch);
      sfx.start();
      spawnBurst(new THREE.Vector3(0, 1.35, 0), ch.accentHex, 16, 0.85);
      renderShop();
      return;
    }

    if (crystalWallet >= ch.price) {
      crystalWallet -= ch.price;
      ownedCharacters.push(charId);
      equippedCharId = charId;
      previewCharId = charId;
      saveShopData();
      syncWalletUI();
      applyCharacterModel(ch);
      sfx.buySuccess();
      spawnBurst(new THREE.Vector3(0, 1.4, 0), ch.accentHex, 26, 1.15);
      spawnBurst(new THREE.Vector3(0, 1.4, 0), 0xffcc33, 18, 1.0);
      renderShop();
    } else {
      sfx.buyFail();
      shopPreviewPerkEl.textContent = `Need ${ch.price - crystalWallet} more 💎 to unlock ${ch.name}!`;
    }
  }

  function renderShop() {
    syncWalletUI();
    shopGridEl.innerHTML = '';

    for (const ch of CHARACTERS) {
      const isOwned = ownedCharacters.includes(ch.id);
      const isEquipped = equippedCharId === ch.id;
      const isSelected = previewCharId === ch.id;
      const canAfford = crystalWallet >= ch.price;

      const card = document.createElement('div');
      card.className = `char-card${isSelected ? ' selected' : ''}${isEquipped ? ' equipped' : ''}`;
      card.addEventListener('click', () => previewCharacter(ch.id));

      const statusHtml = isEquipped
        ? '<span class="char-status equipped">EQUIPPED</span>'
        : isOwned
          ? '<span class="char-status owned">OWNED</span>'
          : '';

      let btnClass = 'buy';
      let btnLabel = `BUY 💎 ${ch.price}`;
      if (isEquipped) {
        btnClass = 'equipped';
        btnLabel = 'EQUIPPED';
      } else if (isOwned) {
        btnClass = 'equip';
        btnLabel = 'EQUIP';
      } else if (!canAfford) {
        btnClass = 'buy locked';
      }

      card.innerHTML = `
        <div>
          <div class="char-top">
            <span class="char-swatch" style="background:${ch.accentCss};color:${ch.accentCss}"></span>
            <span class="char-name">${ch.name}</span>
            ${statusHtml}
          </div>
          <p class="char-perk">${ch.perk}</p>
        </div>
        <button class="char-action-btn ${btnClass}" type="button">${btnLabel}</button>
      `;

      const actionBtn = card.querySelector('.char-action-btn');
      actionBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!isEquipped) {
          buyOrEquipCharacter(ch.id);
        }
      });

      shopGridEl.appendChild(card);
    }
  }

  function openShop(returnTo) {
    sfx.init();
    shopReturnState = returnTo;
    state = 'shop';
    previewCharId = equippedCharId;
    clearEntities();

    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    hud.classList.add('hidden');
    shopScreen.classList.remove('hidden');

    playerGroup.visible = true;
    hoverShadow.visible = true;
    shieldMesh.visible = false;
    previewCharacter(equippedCharId);
  }

  function closeShop() {
    shopScreen.classList.add('hidden');
    applyCharacterModel(getActiveChar());
    playerGroup.rotation.set(0, 0, 0);
    state = shopReturnState;
    if (shopReturnState === 'gameover') {
      gameoverScreen.classList.remove('hidden');
    } else {
      startScreen.classList.remove('hidden');
    }
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      pauseScreen.classList.remove('hidden');
    } else if (state === 'paused') {
      state = 'playing';
      pauseScreen.classList.add('hidden');
      lastTime = performance.now();
    }
  }

  function triggerJump() {
    if (state !== 'playing') return;
    jumpBufferTimer = 0.13;
  }

  function triggerCrash() {
    sfx.crash();
    state = 'dying';
    dyingTimer = 0.55;
    shakeTime = 0.45;
    shakeIntensity = 0.65;

    bossWarningEl.classList.add('hidden');
    playerGroup.visible = false;
    hoverShadow.visible = false;
    spawnBurst(new THREE.Vector3(playerX, playerY, 0), 0x00f0ff, 22, 1.35);
    spawnBurst(new THREE.Vector3(playerX, playerY, 0), 0xff2a85, 22, 1.5);
  }

  function finishGameOver() {
    state = 'gameover';
    const finalScore = Math.floor(score);
    const isNewBest = finalScore > bestScore;
    if (isNewBest) {
      bestScore = finalScore;
      localStorage.setItem(STORAGE_KEY, String(bestScore));
      startBestValueEl.textContent = bestScore.toLocaleString();
    }

    newBestTag.classList.toggle('hidden', !isNewBest);
    finalScoreEl.textContent = finalScore.toLocaleString();
    finalBestEl.textContent = bestScore.toLocaleString();
    finalCrystalsEl.textContent = `+${crystalsCollected}`;
    finalDistanceEl.textContent = `${Math.floor(distance)}m`;
    syncWalletUI();

    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
  }

  // ---------- Input Listeners ----------
  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = true;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (state === 'menu' || state === 'gameover') {
        startRun();
      } else if (state === 'playing') {
        triggerJump();
      }
    }

    if (code === 'Enter' && (state === 'menu' || state === 'gameover')) {
      startRun();
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'shop') {
        closeShop();
      } else if (state === 'playing' || state === 'paused') {
        togglePause();
      }
    }

    if (code === 'KeyM') {
      const muted = sfx.toggleMute();
      muteBtn.textContent = muted ? '🔇' : '🔊';
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'ArrowDown' || code === 'KeyS') keys.down = false;
  });

  // Pointer / Touch Controls (drag left/right to steer, tap or swipe up to jump)
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'playing') return;
    pointerActive = true;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    pointerStartTime = performance.now();
    playerStartX = playerX;
  });

  window.addEventListener('pointermove', (e) => {
    if (!pointerActive || state !== 'playing') return;
    const dx = e.clientX - pointerStartX;
    const dy = e.clientY - pointerStartY;
    const sensitivity = (TRACK_WIDTH / Math.min(window.innerWidth, 680)) * 1.15;
    playerX = THREE.MathUtils.clamp(playerStartX + dx * sensitivity, -PLAYER_LIMIT_X, PLAYER_LIMIT_X);

    if (dy < -42) {
      triggerJump();
      pointerStartY = e.clientY;
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!pointerActive) return;
    const dt = performance.now() - pointerStartTime;
    const moved = Math.hypot(e.clientX - pointerStartX, e.clientY - pointerStartY);
    if (dt < 210 && moved < 16 && state === 'playing') {
      triggerJump();
    }
    pointerActive = false;
  });

  // Button bindings
  startBtn.addEventListener('click', startRun);
  restartBtn.addEventListener('click', startRun);
  openShopBtn.addEventListener('click', () => openShop('menu'));
  gameoverShopBtn.addEventListener('click', () => openShop('gameover'));
  closeShopBtn.addEventListener('click', closeShop);
  resumeBtn.addEventListener('click', togglePause);
  pauseRestartBtn.addEventListener('click', startRun);
  pauseBtn.addEventListener('click', togglePause);
  muteBtn.addEventListener('click', () => {
    const muted = sfx.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- Main Update Loop ----------
  let lastTime = performance.now();

  function updateScenery(dt, moveSpeed) {
    // Scroll grid texture seamlessly
    gridTexture.offset.y -= (moveSpeed * dt) / 10;

    // Move flanking wireframe mountains
    for (const item of sceneryItems) {
      item.mesh.position.z += moveSpeed * dt;
      if (item.mesh.position.z > 22) {
        item.mesh.position.z -= 202;
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        if (p.mesh.material) p.mesh.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 4 * dt;

      const t = p.life / p.maxLife;
      p.mesh.material.opacity = Math.max(0, t);
      p.mesh.scale.setScalar(Math.max(0.05, t * 0.9));
    }
  }

  function updatePlaying(dt) {
    // Trigger 800m Boss Fight (and rematches every +1200m after victory)
    if (bossState === 'none' && distance >= nextBossDist) {
      enterBossFight();
    }

    // Speed smoothly accelerates over time (holds tactical combat pace during boss battle)
    const targetSpeed = bossState === 'none'
      ? Math.min(MAX_SPEED, BASE_SPEED + distance * 0.017)
      : 32;
    speed = THREE.MathUtils.lerp(speed, targetSpeed, Math.min(1, dt * 3.5));
    const stepDist = speed * dt;
    if (bossState === 'none') {
      distance += stepDist;
      score += stepDist * (0.65 + combo * 0.15);
    } else {
      score += stepDist * 0.25;
    }

    // Combo decay
    if (combo > 1) {
      comboTimer -= dt;
      if (comboTimer <= 0) {
        combo = 1;
        comboTimer = 0;
      }
    }

    const activeChar = getActiveChar();

    // Horizontal steering (responsive with crisp inertia + Viper perk)
    const steerInput = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const maxLatSpeed = 16.5 * activeChar.steerMult;
    if (!pointerActive) {
      const targetVelX = steerInput * maxLatSpeed;
      playerVelX = THREE.MathUtils.lerp(playerVelX, targetVelX, Math.min(1, dt * 16));
      playerX = THREE.MathUtils.clamp(playerX + playerVelX * dt, -PLAYER_LIMIT_X, PLAYER_LIMIT_X);
      if (Math.abs(playerX) >= PLAYER_LIMIT_X && Math.sign(playerX) === Math.sign(playerVelX)) {
        playerVelX = 0;
      }
    } else {
      playerVelX = THREE.MathUtils.lerp(playerVelX, 0, Math.min(1, dt * 12));
    }

    // Jump buffer & vertical physics (+ Cyber Mech super jump perk)
    if (jumpBufferTimer > 0) {
      jumpBufferTimer -= dt;
      if (isGrounded) {
        playerVelY = JUMP_VELOCITY * activeChar.jumpMult;
        isGrounded = false;
        jumpBufferTimer = 0;
        sfx.jump();
        spawnBurst(new THREE.Vector3(playerX, 0.15, 0.3), activeChar.accentHex, 8, 0.55);
      }
    }

    if (!isGrounded) {
      const gravMult = keys.down ? 2.45 : 1.0;
      playerVelY -= GRAVITY * gravMult * dt;
      playerY += playerVelY * dt;
      if (playerY <= BASE_Y) {
        playerY = BASE_Y;
        playerVelY = 0;
        isGrounded = true;
        sfx.land();
      }
    }

    // Hover bob & banking tilt
    const hoverBob = isGrounded ? Math.sin(elapsed * 7.5) * 0.065 : 0;
    playerGroup.position.set(playerX, playerY + hoverBob, 0);

    const targetRoll = THREE.MathUtils.clamp(-playerVelX * 0.032, -0.45, 0.45);
    const targetPitch = isGrounded ? 0 : THREE.MathUtils.clamp(playerVelY * 0.025, -0.32, 0.34);
    playerGroup.rotation.z = THREE.MathUtils.lerp(playerGroup.rotation.z, targetRoll, Math.min(1, dt * 14));
    playerGroup.rotation.x = THREE.MathUtils.lerp(playerGroup.rotation.x, targetPitch, Math.min(1, dt * 12));
    playerGroup.rotation.y = 0;

    // Flickering engine flames & spinning character parts
    const flicker = 0.85 + Math.sin(elapsed * 55) * 0.22 + (speed / MAX_SPEED) * 0.45;
    for (const fl of activeFlames) {
      fl.scale.z = flicker;
    }
    for (const sp of activeSpinners) {
      sp.mesh.rotation.x += sp.rx * dt;
      sp.mesh.rotation.y += sp.ry * dt;
      sp.mesh.rotation.z += sp.rz * dt;
    }

    // Ground hover ring tracks X and shrinks slightly while airborne
    hoverShadow.position.x = playerX;
    const heightScale = Math.max(0.45, 1 - (playerY - BASE_Y) * 0.2);
    hoverShadow.scale.setScalar(heightScale);
    shadowMat.opacity = 0.45 * heightScale;

    // Invulnerability flash after shield break
    if (invulnTimer > 0) {
      invulnTimer -= dt;
      playerGroup.visible = Math.floor(invulnTimer * 18) % 2 === 0;
      if (invulnTimer <= 0) playerGroup.visible = true;
    }

    // Shield bubble animation
    shieldMesh.visible = hasShield;
    if (hasShield) {
      shieldMesh.rotation.y += dt * 1.4;
      shieldMesh.rotation.x += dt * 0.8;
    }

    // Engine trail
    trailAccum += dt;
    if (trailAccum >= 0.026) {
      trailAccum = 0;
      spawnTrailParticle();
    }

    // Spawn new obstacle waves (paused during Boss Battle)
    if (bossState === 'none' && distance >= nextSpawnDist) {
      spawnWave();
    }

    // Update Boss & Combat Projectiles
    if (bossState !== 'none') {
      updateBossAndCombat(dt);
      if (state !== 'playing') return;
    }

    // Update obstacles & check collisions
    const pHalfW = 0.48;
    const pHalfH = 0.32;
    const pHalfD = 0.72;

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i];
      o.z += stepDist;

      if (o.type === 'sweeper') {
        o.x = Math.sin(elapsed * o.freq + o.phase) * o.amp;
        o.mesh.position.x = o.x;
        o.mesh.rotation.y += dt * 1.8;
      }
      o.mesh.position.z = o.z;

      if (o.z > DESPAWN_Z) {
        scene.remove(o.mesh);
        obstacles.splice(i, 1);
        continue;
      }

      // Collision check (AABB)
      if (
        invulnTimer <= 0 &&
        Math.abs(playerX - o.x) < pHalfW + o.halfW &&
        Math.abs(playerY - o.y) < pHalfH + o.halfH &&
        Math.abs(0 - o.z) < pHalfD + o.halfD
      ) {
        if (hasShield) {
          hasShield = false;
          invulnTimer = 0.65;
          shakeTime = 0.3;
          shakeIntensity = 0.42;
          sfx.shieldBreak();
          showToast('SHIELD ABSORBED IMPACT!');
          spawnBurst(new THREE.Vector3(o.x, o.y, o.z), 0x00f0ff, 22, 1.3);
          spawnBurst(new THREE.Vector3(o.x, o.y, o.z), 0xff2a85, 14, 1.1);
          scene.remove(o.mesh);
          obstacles.splice(i, 1);
          continue;
        } else {
          triggerCrash();
          return;
        }
      }
    }

    // Update collectibles & pickups (+ Solar Phantom magnetic pull & Hyper Nova crystal bonus)
    const pickupRadius = activeChar.magnetRadius;
    for (let i = collectibles.length - 1; i >= 0; i--) {
      const c = collectibles[i];
      c.z += stepDist;
      const bobY = c.baseY + Math.sin(elapsed * 4.5 + c.phase) * 0.16;

      // Gentle magnetic attraction for Solar Phantom & upgraded ships
      if (c.type === 'crystal' && pickupRadius > 1.5 && c.z > -12 && c.z < 2) {
        const mdx = playerX - c.x;
        const mdz = 0 - c.z;
        if (mdx * mdx + mdz * mdz < (pickupRadius * 1.9) * (pickupRadius * 1.9)) {
          c.x = THREE.MathUtils.lerp(c.x, playerX, Math.min(1, dt * 8));
        }
      }

      c.mesh.position.set(c.x, bobY, c.z);
      c.gem.rotation.y += dt * 2.8;
      c.gem.rotation.x += dt * 1.2;
      c.ring.rotation.z -= dt * 2.2;

      if (c.z > DESPAWN_Z) {
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
        continue;
      }

      const dx = playerX - c.x;
      const dy = playerY - bobY;
      const dz = 0 - c.z;
      if (dx * dx + dy * dy + dz * dz < pickupRadius * pickupRadius) {
        if (c.type === 'crystal') {
          const gained = 1 + activeChar.crystalBonus;
          crystalsCollected += gained;
          crystalWallet += gained;
          saveShopData();
          combo = Math.min(5, combo + 1);
          comboTimer = COMBO_DURATION;
          score += 50 * combo;
          sfx.crystal(combo);
          spawnBurst(new THREE.Vector3(c.x, bobY, c.z), 0xffcc33, 14, 0.9);
        } else if (c.type === 'shield') {
          hasShield = true;
          score += 100;
          sfx.shieldPickup();
          showToast('ENERGY SHIELD ONLINE');
          spawnBurst(new THREE.Vector3(c.x, bobY, c.z), 0x00f0ff, 18, 1.0);
        }
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
      }
    }

    // Dynamic camera follow + subtle speed FOV warp
    const speedRatio = (speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED);
    const targetFov = 64 + speedRatio * 12;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 4));
      camera.updateProjectionMatrix();
    }

    let camX = playerX * 0.56;
    let camY = (bossState === 'none' ? 4.05 : 4.55) + (playerY - BASE_Y) * 0.35;
    let camZ = bossState === 'none' ? 8.4 : 9.4;

    if (shakeTime > 0) {
      shakeTime -= dt;
      const mag = shakeIntensity * (shakeTime / 0.45);
      camX += (Math.random() - 0.5) * mag;
      camY += (Math.random() - 0.5) * mag;
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, camX, Math.min(1, dt * 9));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, camY, Math.min(1, dt * 8));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, camZ, Math.min(1, dt * 5));
    const lookY = (bossState === 'none' ? 1.2 : 3.2) + (playerY - BASE_Y) * 0.18;
    camera.lookAt(playerX * 0.35, lookY, -16);

    playerLight.position.set(playerX, playerY + 1.1, 0.8);
    updateScenery(dt, speed);
    updateParticles(dt);
    updateHUD();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state === 'paused') {
      renderer.render(scene, camera);
      return;
    }

    elapsed += dt;

    if (state === 'menu') {
      // Live scenic autopilot cruise behind the ship on the start screen
      const cruiseSpeed = 20;
      const swayX = Math.sin(elapsed * 0.7) * 2.1;
      playerGroup.visible = true;
      hoverShadow.visible = true;
      playerGroup.position.set(swayX, BASE_Y + Math.sin(elapsed * 5) * 0.08, 0);
      playerGroup.rotation.z = -Math.cos(elapsed * 0.7) * 0.18;
      playerGroup.rotation.x = 0;
      playerGroup.rotation.y = 0;
      hoverShadow.position.x = swayX;
      playerLight.position.set(swayX, 1.7, 0.8);

      const flicker = 0.85 + Math.sin(elapsed * 45) * 0.2;
      for (const fl of activeFlames) fl.scale.z = flicker;
      for (const sp of activeSpinners) {
        sp.mesh.rotation.x += sp.rx * dt;
        sp.mesh.rotation.y += sp.ry * dt;
        sp.mesh.rotation.z += sp.rz * dt;
      }

      camera.position.set(Math.sin(elapsed * 0.35) * 1.4 + swayX * 0.3, 4.2, 8.6);
      camera.lookAt(swayX * 0.3, 1.3, -18);

      updateScenery(dt, cruiseSpeed);
      updateParticles(dt);
    } else if (state === 'shop') {
      // Live 3D rotating showcase turntable in the upper half of the viewport!
      playerGroup.visible = true;
      hoverShadow.visible = true;
      playerGroup.position.set(0, 1.45 + Math.sin(elapsed * 3.5) * 0.12, 0);
      playerGroup.rotation.set(0.08, elapsed * 0.95, 0);
      hoverShadow.position.set(0, 0.03, 0);
      hoverShadow.scale.setScalar(1.35);
      shadowMat.opacity = 0.55;
      playerLight.position.set(0, 2.8, 2.2);

      const flicker = 0.9 + Math.sin(elapsed * 48) * 0.22;
      for (const fl of activeFlames) fl.scale.z = flicker;
      for (const sp of activeSpinners) {
        sp.mesh.rotation.x += sp.rx * dt;
        sp.mesh.rotation.y += sp.ry * dt;
        sp.mesh.rotation.z += sp.rz * dt;
      }

      camera.fov = THREE.MathUtils.lerp(camera.fov, 54, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
      camera.position.lerp(new THREE.Vector3(0, 2.25, 5.2), Math.min(1, dt * 7));
      camera.lookAt(0, 0.35, 0);

      updateScenery(dt, 10);
      updateParticles(dt);
    } else if (state === 'playing') {
      updatePlaying(dt);
    } else if (state === 'dying') {
      dyingTimer -= dt;
      if (shakeTime > 0) {
        shakeTime -= dt;
        camera.position.x += (Math.random() - 0.5) * shakeIntensity * 0.4;
        camera.position.y += (Math.random() - 0.5) * shakeIntensity * 0.4;
      }
      updateScenery(dt, speed * 0.25);
      updateParticles(dt);
      if (dyingTimer <= 0) {
        finishGameOver();
      }
    } else if (state === 'gameover') {
      updateScenery(dt, 8);
      updateParticles(dt);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
