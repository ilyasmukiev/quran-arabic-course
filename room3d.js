/* Комната-библиотека на Three.js: шкаф, книги-уроки, лампа, часы, окно.
   Все текстуры рисуются тут же на canvas — ничего чужого не используем. */
import * as THREE from "three";

const LESSON_SPINE = {
  1: "прошедшее",
  2: "настоящее",
  3: "отрицания",
  4: "приказ",
  5: "вопросы",
  6: "идафа",
  7: "разбор",
};

const SPINE_COLORS = [
  "#C97B5A", "#D9C07A", "#A8B59A", "#C98D98",
  "#9FB4C7", "#C2A36B", "#8C9B78",
];

const state = {
  inited: false,
  scene: null,
  camera: null,
  renderer: null,
  raycaster: new THREE.Raycaster(),
  pointerNdc: new THREE.Vector2(),
  clickable: [],
  standGroup: null,
  stackGroup: null,
  decoPassedY: 0,
  lessons: [],
  passed: [],
  lampOn: true,
  lampSpot: null,
  lampPoint: null,
  lampBulbMat: null,
  lampGlow: null,
  lampGroup: null,
  clock: null,
  clockHands: null,
  sky: null,
  skyCanvas: null,
  lastSkyHour: -1,
  onBook: null,
  onLampChange: null,
  hover: null,
  activeBook: null,
  anims: [],
  reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  t: 0,
  pointer: { x: 0, y: 0 },
  dragging: false,
};

/* ---------------- текстуры ---------------- */

function canvasTexture(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function woodTexture(base, streak, light) {
  const rnd = mulberry(42);
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 240; i++) {
      const y = rnd() * 512;
      const len = 120 + rnd() * 392;
      g.strokeStyle = rnd() > 0.5 ? streak : light;
      g.globalAlpha = 0.04 + rnd() * 0.07;
      g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + (rnd() - 0.5) * 12, 340, y + (rnd() - 0.5) * 12, 512, y + (rnd() - 0.5) * 4);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

function mulberry(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spineTexture(n, title, color) {
  return canvasTexture(160, 520, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 160, 520);
    const grad = g.createLinearGradient(0, 0, 160, 0);
    grad.addColorStop(0, "rgba(0,0,0,.16)");
    grad.addColorStop(0.22, "rgba(255,255,255,.12)");
    grad.addColorStop(0.6, "rgba(255,255,255,.02)");
    grad.addColorStop(1, "rgba(0,0,0,.18)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 160, 520);
    // тонкая рамка сверху и снизу
    g.fillStyle = "rgba(0,0,0,.16)";
    g.fillRect(12, 92, 136, 2);
    g.fillRect(12, 470, 136, 2);
    // номер
    g.fillStyle = "rgba(46,32,20,.85)";
    g.font = "700 54px Georgia, 'Times New Roman', serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(n), 80, 52);
    // название — снизу вверх
    g.save();
    g.translate(80, 452);
    g.rotate(-Math.PI / 2);
    g.textAlign = "left";
    g.fillStyle = "rgba(46,32,20,.82)";
    g.font = "600 33px Georgia, 'Times New Roman', serif";
    g.fillText(title, 0, 0);
    g.restore();
  });
}

function flatSpineTexture(n, title, color) {
  return canvasTexture(560, 64, (g) => {
    g.fillStyle = color;
    g.fillRect(0, 0, 560, 64);
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "rgba(255,255,255,.14)");
    grad.addColorStop(1, "rgba(0,0,0,.16)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 560, 64);
    g.fillStyle = "rgba(46,32,20,.85)";
    g.font = "700 26px Georgia, 'Times New Roman', serif";
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillText("Урок " + n + " · " + title, 22, 34);
    g.fillStyle = "rgba(46,32,20,.5)";
    g.fillRect(22, 50, 516, 1.5);
  });
}

function wallTexture() {
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = "#B3A088";
    g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16) {
      g.fillStyle = x % 32 === 0 ? "rgba(255,255,255,.028)" : "rgba(0,0,0,.022)";
      g.fillRect(x, 0, 16, 512);
    }
  });
}

function floorTexture() {
  const rnd = mulberry(7);
  return canvasTexture(512, 512, (g) => {
    g.fillStyle = "#6A4B32";
    g.fillRect(0, 0, 512, 512);
    const plankH = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      g.fillStyle = row % 2 ? "rgba(0,0,0,.10)" : "rgba(255,255,255,.03)";
      g.fillRect(0, y, 512, plankH);
      g.fillStyle = "rgba(20,10,4,.5)";
      g.fillRect(0, y, 512, 2);
      const seam = rnd() * 512;
      g.fillRect(seam, y, 2, plankH);
      for (let i = 0; i < 34; i++) {
        g.strokeStyle = "rgba(30,16,8,.14)";
        g.lineWidth = 0.7 + rnd();
        const yy = y + 6 + rnd() * (plankH - 12);
        g.beginPath();
        g.moveTo(rnd() * 512, yy);
        g.lineTo(rnd() * 512, yy + (rnd() - 0.5) * 5);
        g.stroke();
      }
    }
  });
}

function glowTexture() {
  return canvasTexture(256, 256, (g) => {
    const grad = g.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,214,150,.9)");
    grad.addColorStop(0.35, "rgba(255,196,120,.35)");
    grad.addColorStop(1, "rgba(255,180,90,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
  });
}

function clockFaceTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = "#EFE2C6";
    g.beginPath();
    g.arc(128, 128, 126, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#D9C9A6";
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#F2E7CE";
    g.beginPath();
    g.arc(128, 128, 110, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      g.strokeStyle = big ? "rgba(42,33,24,.85)" : "rgba(42,33,24,.35)";
      g.lineWidth = big ? 3.4 : 1.2;
      const r1 = big ? 92 : 99;
      g.beginPath();
      g.moveTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1);
      g.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106);
      g.stroke();
    }
  });
}

function frameTexture() {
  return canvasTexture(256, 320, (g) => {
    g.fillStyle = "#101A2E";
    g.fillRect(0, 0, 256, 320);
    const sky = g.createLinearGradient(0, 40, 0, 260);
    sky.addColorStop(0, "#26406E");
    sky.addColorStop(1, "#141E36");
    g.fillStyle = sky;
    g.fillRect(16, 16, 224, 288);
    g.fillStyle = "#D8DDF0";
    g.beginPath();
    g.arc(128, 130, 34, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(216,221,240,.14)";
    g.fillRect(16, 210, 224, 26);
  });
}

/* ---------------- материалы ---------------- */

let mats = null;

function makeMaterials() {
  const wood = woodTexture("#4E3928", "rgba(20,10,4,1)", "rgba(255,220,170,1)");
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const woodCol = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72, metalness: 0.04 });
  const woodEdge = new THREE.MeshStandardMaterial({ color: 0x3D2B1C, roughness: 0.8 });
  const floorTex = floorTexture();
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(3, 3);
  const floor = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.5, metalness: 0.06 });
  const wallTex = wallTexture();
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(4, 1);
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
  const wallLow = new THREE.MeshStandardMaterial({ color: 0x2C2C30, roughness: 0.85 });
  const black = new THREE.MeshStandardMaterial({ color: 0x181410, roughness: 0.55, metalness: 0.25 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xB99558, roughness: 0.35, metalness: 0.75 });
  const frame = new THREE.MeshStandardMaterial({ map: frameTexture(), roughness: 0.6 });
  return { wood: woodCol, woodEdge, floor, wall, wallLow, black, brass, frame };
}

/* ---------------- сцена ---------------- */

function box(w, h, d, mat) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
}

function addBox(group, w, h, d, mat, x, y, z) {
  const m = box(w, h, d, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

function buildRoom(scene) {
  // пол
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.2);
  floor.receiveShadow = true;
  scene.add(floor);

  // стена
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), mats.wall);
  wall.position.set(0, 1.7, -0.45);
  wall.receiveShadow = true;
  scene.add(wall);

  // низ стены — тёмный пояс с филёнками
  const low = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.92), mats.wallLow);
  low.position.set(0, 0.46, -0.44);
  low.receiveShadow = true;
  scene.add(low);
  for (let i = -3; i <= 3; i++) {
    const panel = box(1.05, 0.5, 0.012, mats.wallLow);
    panel.position.set(i * 1.62, 0.46, -0.432);
    scene.add(panel);
    const rim = box(1.13, 0.56, 0.008, mats.woodEdge);
    rim.position.set(i * 1.62, 0.46, -0.438);
    scene.add(rim);
  }
  addBox(scene, 12, 0.05, 0.03, mats.woodEdge, 0, 0.93, -0.43);

  // плинтус
  addBox(scene, 12, 0.12, 0.04, mats.woodEdge, 0, 0.06, -0.42);

  // шкаф
  const shelf = new THREE.Group();
  shelf.position.set(0, 0, -0.2);
  scene.add(shelf);

  const W = 2.44, D = 0.44, T = 0.06;
  // нижняя тумба
  addBox(shelf, W, 0.12, D, mats.wood, 0, 0.06, 0);
  // боковины
  addBox(shelf, T, 2.02, D, mats.wood, -W / 2 + T / 2, 1.01, 0);
  addBox(shelf, T, 2.02, D, mats.wood, W / 2 - T / 2, 1.01, 0);
  // верх
  addBox(shelf, W + 0.08, 0.07, D + 0.04, mats.wood, 0, 2.025, 0);
  // полка-перегородка
  addBox(shelf, W - T * 2, 0.05, D - 0.02, mats.wood, 0, 1.045, 0);
  // задняя стенка
  const back = box(W - T * 2, 1.9, 0.02, mats.woodEdge);
  back.position.set(0, 1.02, -D / 2 + 0.011);
  back.receiveShadow = true;
  shelf.add(back);

  // стоп-планка спереди нижней полки — книги не вывалятся
  addBox(shelf, W - T * 2, 0.035, 0.02, mats.woodEdge, 0, 0.125, D / 2 - 0.02);

  return shelf;
}

function makeStandingBook(n, title, color, height, x) {
  const w = 0.105, d = 0.19;
  const geo = new THREE.BoxGeometry(w, height, d);
  const spineMat = new THREE.MeshStandardMaterial({ map: spineTexture(n, title, color), roughness: 0.6 });
  const sideMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.82), roughness: 0.65 });
  const pageMat = new THREE.MeshStandardMaterial({ color: 0xE9DFC8, roughness: 0.9 });
  const matsArr = [sideMat, sideMat, pageMat, sideMat, spineMat, sideMat];
  const mesh = new THREE.Mesh(geo, matsArr);
  mesh.position.set(x, 1.045 + 0.025 + height / 2, 0.02);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  g.userData = { kind: "book", lesson: n };
  mesh.userData = { kind: "book", lesson: n, group: g, baseY: mesh.position.y, baseZ: mesh.position.z };
  return g;
}

function makeDecoBook(color, height, width, x, lean) {
  const d = 0.17;
  const geo = new THREE.BoxGeometry(width, height, d);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const pages = new THREE.MeshStandardMaterial({ color: 0xDCD2B8, roughness: 0.95 });
  const mesh = new THREE.Mesh(geo, [mat, mat, pages, mat, mat, mat]);
  mesh.position.set(x, 1.045 + 0.025 + height / 2, 0.01);
  if (lean) mesh.rotation.z = lean;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeFlatBook(n, title, color) {
  const w = 0.74, h = 0.052, d = 0.26;
  const geo = new THREE.BoxGeometry(w, h, d);
  const coverMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.9), roughness: 0.7 });
  const pages = new THREE.MeshStandardMaterial({ color: 0xE9DFC8, roughness: 0.95 });
  const spineMat = new THREE.MeshStandardMaterial({ map: flatSpineTexture(n, title, color), roughness: 0.6 });
  const mesh = new THREE.Mesh(geo, [pages, pages, coverMat, coverMat, spineMat, pages]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  g.userData = { kind: "book", lesson: n };
  mesh.userData = { kind: "book", lesson: n, group: g };
  return g;
}

/* ---------------- лампа ---------------- */

function buildLamp(scene) {
  const g = new THREE.Group();
  g.position.set(0, 2.68, 0.12);
  scene.add(g);

  // шнур
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.34, 6),
    mats.black
  );
  cord.position.y = -0.17;
  g.add(cord);

  // абажур (перевёрнутый конус)
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.245, 0.19, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x141009, roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide })
  );
  shade.position.y = -0.42;
  g.add(shade);

  // тёплый внутренний обод
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.245, 0.006, 8, 40),
    mats.brass
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.515;
  g.add(rim);

  // лампочка
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xFFE2B0,
    emissive: 0xFFC97D,
    emissiveIntensity: 2.2,
    roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 16), bulbMat);
  bulb.position.y = -0.5;
  g.add(bulb);

  // шнурок с шариком — его дёргают
  const pull = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0025, 0.0025, 0.3, 5),
    mats.black
  );
  pull.position.set(0.05, -0.66, 0);
  g.add(pull);
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), mats.brass);
  bead.position.set(0.05, -0.81, 0);
  g.add(bead);

  // цель для клика (невидимая, побольше)
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.set(0.05, -0.8, 0);
  hit.userData = { kind: "lamp" };
  g.add(hit);
  const shadeHit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.24, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  shadeHit.position.y = -0.42;
  shadeHit.userData = { kind: "lamp" };
  g.add(shadeHit);

  // свет лампы
  const spot = new THREE.SpotLight(0xFFC57A, 90, 7, 0.95, 0.55, 1.8);
  spot.position.set(0, 2.2, 0.18);
  spot.target.position.set(0, 0.8, -0.1);
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  spot.shadow.camera.near = 0.4;
  spot.shadow.camera.far = 6;
  scene.add(spot);
  scene.add(spot.target);

  const point = new THREE.PointLight(0xFFC577, 2.2, 1.1, 2);
  point.position.set(0, 2.2, 0.15);
  scene.add(point);

  // мягкое свечение вокруг лампочки (спрайт)
  const glowMat = new THREE.SpriteMaterial({
    map: glowTexture(),
    color: 0xFFD9A0,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Sprite(glowMat);
  glow.scale.set(0.75, 0.75, 1);
  glow.position.set(0, 2.2, 0.2);
  scene.add(glow);

  state.lampSpot = spot;
  state.lampPoint = point;
  state.lampBulbMat = bulbMat;
  state.lampGlow = glow;
  state.lampGroup = g;
  return g;
}

/* ---------------- часы ---------------- */

function buildClock(scene) {
  const g = new THREE.Group();
  g.position.set(0.98, 2.36, -0.42);
  scene.add(g);

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.105, 0.105, 0.035, 36),
    mats.brass
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 36),
    new THREE.MeshStandardMaterial({ map: clockFaceTexture(), roughness: 0.9 })
  );
  face.position.z = 0.019;
  g.add(face);

  function hand(len, width, color, z) {
    const geo = new THREE.BoxGeometry(width, len, 0.004);
    geo.translate(0, len / 2 - 0.008, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    m.position.z = z;
    g.add(m);
    return m;
  }
  const hour = hand(0.05, 0.006, 0x2A2118, 0.024);
  const min = hand(0.075, 0.0045, 0x2A2118, 0.026);
  const sec = hand(0.082, 0.002, 0xA8412F, 0.028);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), mats.black);
  cap.position.z = 0.03;
  g.add(cap);

  state.clock = g;
  state.clockHands = { hour, min, sec };
  return g;
}

/* ---------------- окно ---------------- */

function skyTextureForHour(h) {
  const t = (h % 24 + 24) % 24;
  let top, bottom, hasSun, hasMoon;
  if (t >= 6 && t < 9) { top = "#8FA7BE"; bottom = "#E8C9A0"; hasSun = true; }
  else if (t >= 9 && t < 17) { top = "#7FA3B8"; bottom = "#CBD8C6"; hasSun = true; }
  else if (t >= 17 && t < 20) { top = "#5B4B72"; bottom = "#D88A4E"; hasSun = true; }
  else { top = "#0C1426"; bottom = "#1D2840"; hasMoon = true; }
  return canvasTexture(256, 384, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 384);
    if (hasSun) {
      g.fillStyle = t < 20 ? "#F6D77A" : "#E8E4D2";
      g.beginPath();
      g.arc(t < 12 ? 176 : 84, 110, 26, 0, Math.PI * 2);
      g.fill();
    }
    if (hasMoon) {
      g.fillStyle = "#E8E4D2";
      g.beginPath();
      g.arc(176, 96, 18, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#1D2840";
      g.beginPath();
      g.arc(186, 88, 15, 0, Math.PI * 2);
      g.fill();
    }
    // горы
    g.fillStyle = "rgba(20,26,40,.55)";
    g.beginPath();
    g.moveTo(0, 320);
    g.lineTo(80, 250);
    g.lineTo(150, 300);
    g.lineTo(210, 260);
    g.lineTo(256, 290);
    g.lineTo(256, 384);
    g.lineTo(0, 384);
    g.fill();
  });
}

function buildWindow(scene) {
  const g = new THREE.Group();
  g.position.set(-1.85, 1.55, -0.42);
  scene.add(g);

  const skyCanvas = skyTextureForHour(new Date().getHours());
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.95),
    new THREE.MeshStandardMaterial({ map: skyCanvas, emissive: 0xffffff, emissiveMap: skyCanvas, emissiveIntensity: 0.55, roughness: 0.6 })
  );
  g.add(glass);

  const frameMat = mats.woodEdge;
  addBox(g, 0.7, 0.04, 0.05, frameMat, 0, 0.495, 0.01);
  addBox(g, 0.7, 0.04, 0.05, frameMat, 0, -0.495, 0.01);
  addBox(g, 0.04, 1.03, 0.05, frameMat, -0.34, 0, 0.01);
  addBox(g, 0.04, 1.03, 0.05, frameMat, 0.34, 0, 0.01);
  addBox(g, 0.03, 0.95, 0.03, frameMat, 0, 0, 0.015);
  addBox(g, 0.62, 0.03, 0.03, frameMat, 0, 0, 0.015);
  addBox(g, 0.8, 0.045, 0.09, mats.wood, 0, -0.525, 0.03);

  state.sky = glass;
  state.skyCanvas = skyCanvas;
  state.lastSkyHour = new Date().getHours();
  return g;
}

/* ---------------- декор ---------------- */

function buildDeco(scene, shelf) {
  // рамка с картинкой на верхней полке
  const frame = new THREE.Group();
  const picGeo = new THREE.PlaneGeometry(0.3, 0.38);
  const pic = new THREE.Mesh(picGeo, mats.frame);
  pic.position.z = 0.012;
  frame.add(pic);
  const b = 0.022;
  addBox(frame, 0.3 + b * 2, b, 0.024, mats.brass, 0, 0.19 + b / 2, 0.012);
  addBox(frame, 0.3 + b * 2, b, 0.024, mats.brass, 0, -0.19 - b / 2, 0.012);
  addBox(frame, b, 0.38, 0.024, mats.brass, -0.15 - b / 2, 0, 0.012);
  addBox(frame, b, 0.38, 0.024, mats.brass, 0.15 + b / 2, 0, 0.012);
  frame.position.set(0.86, 1.045 + 0.025 + 0.19, 0.03);
  frame.rotation.x = -0.1;
  shelf.add(frame);

  // стопка старых книг на нижней полке справа
  const stack = new THREE.Group();
  const deco = new THREE.MeshStandardMaterial({ color: 0x4A4038, roughness: 0.8 });
  const deco2 = new THREE.MeshStandardMaterial({ color: 0x5C4A38, roughness: 0.8 });
  let y = 0.1;
  const sizes = [[0.34, 0.05, 0.24, deco], [0.31, 0.045, 0.22, deco2], [0.36, 0.055, 0.26, deco]];
  for (const [w, h, d, m] of sizes) {
    const mb = box(w, h, d, m);
    mb.position.set(0.62, y + h / 2, 0.02);
    mb.rotation.y = (Math.random() - 0.5) * 0.12;
    mb.castShadow = true;
    mb.receiveShadow = true;
    stack.add(mb);
    y += h;
  }
  // деревянная коробка
  addBox(stack, 0.3, 0.22, 0.26, mats.wood, 0.98, 0.1 + 0.11, 0.01);
  shelf.add(stack);

  // ваза на шкафу
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.075, 0.2, 18),
    new THREE.MeshStandardMaterial({ color: 0x4C6458, roughness: 0.35 })
  );
  vase.position.set(-0.62, 2.025 + 0.035 + 0.1, 0);
  vase.castShadow = true;
  scene.add(vase);
  for (let i = 0; i < 5; i++) {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, 0.42, 4),
      new THREE.MeshStandardMaterial({ color: 0x8A6A3C, roughness: 0.9 })
    );
    stick.position.set(-0.62 + (Math.random() - 0.5) * 0.08, 2.025 + 0.035 + 0.3, (Math.random() - 0.5) * 0.06);
    stick.rotation.z = (Math.random() - 0.5) * 0.35;
    stick.rotation.x = (Math.random() - 0.5) * 0.25;
    scene.add(stick);
  }
}

/* ---------------- сборка книг ---------------- */

const STAND_X = [-0.78, -0.66, -0.54, -0.42, -0.30, -0.18, -0.06];
const BOOK_H = [0.335, 0.30, 0.355, 0.315, 0.29, 0.345, 0.31];

function buildBooks(scene, shelf) {
  state.standGroup = new THREE.Group();
  state.stackGroup = new THREE.Group();
  shelf.add(state.standGroup);
  shelf.add(state.stackGroup);

  // декоративные книги справа и слева от уроков
  const decoSpecs = [
    [0.08, 0.33, 0.11, 0x3E3026],
    [0.20, 0.29, 0.09, 0x5A4632],
    [0.30, 0.36, 0.1, 0x2E2A26],
  ];
  for (const [x, h, w, c] of decoSpecs) {
    shelf.add(makeDecoBook(c, h, w, x, 0));
  }
  // одна наклонённая, как в оригинале
  const lean = makeDecoBook(0x4E4550, 0.34, 0.095, 0.42, 0.12);
  shelf.add(lean);
  // пара книг слева
  shelf.add(makeDecoBook(0x3A3F35, 0.31, 0.09, -0.92, 0));
  shelf.add(makeDecoBook(0x585045, 0.34, 0.1, -1.03, -0.06));

  rebuildStanding();
  rebuildStack(false);
}

function rebuildStanding() {
  const g = state.standGroup;
  while (g.children.length) g.remove(g.children[0]);
  state.clickable = state.clickable.filter(o => o.userData.kind !== "book" || o.userData.flat);

  state.lessons.forEach((L, i) => {
    if (state.passed.includes(L.n)) return;
    const color = SPINE_COLORS[(L.n - 1) % SPINE_COLORS.length];
    const book = makeStandingBook(L.n, LESSON_SPINE[L.n] || "урок", color, BOOK_H[i] || 0.33, STAND_X[i] ?? (-0.78 + i * 0.12));
    g.add(book);
    state.clickable.push(book.children[0]);
  });
}

function rebuildStack(animateNew) {
  const g = state.stackGroup;
  while (g.children.length) g.remove(g.children[0]);
  state.clickable = state.clickable.filter(o => o.userData.kind !== "book" || !o.userData.flat);

  const passed = state.lessons.filter(L => state.passed.includes(L.n)).sort((a, b) => a.n - b.n);
  passed.forEach((L, i) => {
    const color = SPINE_COLORS[(L.n - 1) % SPINE_COLORS.length];
    const book = makeFlatBook(L.n, LESSON_SPINE[L.n] || "урок", color);
    const targetY = 0.125 + 0.026 + i * 0.055;
    book.position.set(-0.56, targetY, 0.02);
    book.rotation.y = ((L.n * 13) % 7 - 3) * 0.012;
    g.add(book);
    book.children[0].userData.flat = true;
    state.clickable.push(book.children[0]);

    if (animateNew && L.n === animateNew) {
      book.position.y = 0.9;
      state.anims.push({
        obj: book.position,
        from: book.position.y,
        to: targetY,
        t: 0,
        dur: 620,
        ease: easeOutBounce,
      });
    }
  });
}

function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

/* ---------------- камера ---------------- */

function fitCamera() {
  const aspect = window.innerWidth / window.innerHeight;
  const vfov = (state.camera.fov * Math.PI) / 180;
  const halfW = 1.38;
  const dW = halfW / (Math.tan(vfov / 2) * aspect);
  const d = Math.max(dW, aspect > 1 ? 3.4 : 5.6);
  state.camera.position.set(0, 1.32, d);
  state.camera.lookAt(0, 1.18, 0);
  state.camera.updateProjectionMatrix();
}

/* ---------------- публичное ---------------- */

export const Room3D = {
  init(opts) {
    const canvas = document.getElementById("room");
    if (!canvas || !window.WebGLRenderingContext) {
      throw new Error("WebGL недоступен");
    }
    state.lessons = opts.lessons || [];
    state.passed = (opts.passed || []).slice();
    state.onBook = opts.onBook || (() => {});
    state.onLampChange = opts.onLampChange || (() => {});
    state.lampOn = opts.lampOn !== false;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x14100B);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 60);

    state.renderer = renderer;
    state.scene = scene;
    state.camera = camera;
    mats = makeMaterials();

    // свет
    scene.add(new THREE.AmbientLight(0xFFE2C4, 0.38));
    scene.add(new THREE.HemisphereLight(0x8A7A66, 0x2A1D12, 0.5));
    const fill = new THREE.DirectionalLight(0x9FB8D8, 0.35);
    fill.position.set(-2.5, 2.6, 2);
    scene.add(fill);

    const shelf = buildRoom(scene);
    state.shelf = shelf;

    buildLamp(scene);
    buildClock(scene);
    buildWindow(scene);
    buildDeco(scene, state.shelf);
    buildBooks(scene, state.shelf);

    applyLamp(state.lampOn, true);
    fitCamera();

    window.addEventListener("resize", () => {
      state.camera.aspect = window.innerWidth / window.innerHeight;
      renderer.setSize(window.innerWidth, window.innerHeight);
      fitCamera();
    });

    // управление
    const canvasEl = renderer.domElement;
    let down = null;
    canvasEl.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
      state.dragging = true;
    });
    canvasEl.addEventListener("pointermove", (e) => {
      state.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      state.pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      state.pointerNdc.set(state.pointer.x, state.pointer.y);
    });
    canvasEl.addEventListener("pointerup", (e) => {
      state.dragging = false;
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 14) return;
      handleTap(e.clientX, e.clientY);
    });
    canvasEl.addEventListener("pointerleave", () => {
      state.dragging = false;
      state.hover = null;
    });

    state.inited = true;
    animate();
  },

  setPassed(list, justPassed) {
    state.passed = (list || []).slice();
    rebuildStanding();
    rebuildStack(justPassed || false);
  },

  setLamp(on) {
    applyLamp(on, false);
  },

  releaseBook() {
    if (!state.activeBook) return;
    const b = state.activeBook;
    state.activeBook = null;
    state.anims.push({
      obj: b.position,
      axis: "z",
      from: b.position.z,
      to: b.userData.baseZ || 0,
      t: 0,
      dur: 260,
      ease: (x) => x * x,
    });
  },

  hasWebGL() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  },
};

function applyLamp(on, instant) {
  state.lampOn = on;
  const spotTarget = on ? 90 : 0;
  const pointTarget = on ? 2.2 : 0;
  if (instant) {
    state.lampSpot.intensity = spotTarget;
    state.lampPoint.intensity = pointTarget;
    state.lampBulbMat.emissiveIntensity = on ? 2.2 : 0.05;
    state.lampGlow.material.opacity = on ? 0.55 : 0;
    return;
  }
  state.anims.push({ lamp: true, from: on ? 0 : 1, to: on ? 1 : 0, t: 0, dur: 300, ease: (x) => x });
}

function handleTap(clientX, clientY) {
  const ndc = new THREE.Vector2(
    (clientX / window.innerWidth) * 2 - 1,
    -(clientY / window.innerHeight) * 2 + 1
  );
  state.raycaster.setFromCamera(ndc, state.camera);
  const objs = [];
  state.scene.traverse((o) => {
    if (!o.userData || !o.userData.kind) return;
    if (o.userData.kind === "book" && state.activeBook) return;
    objs.push(o);
  });
  const hits = state.raycaster.intersectObjects(objs, false);
  if (!hits.length) return;
  const hit = hits[0].object;
  if (hit.userData.kind === "lamp") {
    applyLamp(!state.lampOn, false);
    state.onLampChange(!state.lampOn);
  } else if (hit.userData.kind === "book") {
    const grp = hit.userData.group;
    state.activeBook = grp;
    if (grp.userData.baseZ == null) grp.userData.baseZ = grp.position.z;
    // выдвигаем книгу к камере, потом открываем
    state.anims.push({
      obj: grp.position,
      axis: "z",
      from: grp.position.z,
      to: grp.userData.baseZ + 0.16,
      t: 0,
      dur: 240,
      ease: (x) => 1 - Math.pow(1 - x, 3),
    });
    const n = hit.userData.lesson;
    setTimeout(() => state.onBook(n), 220);
  }
}

function updateClock() {
  const d = new Date();
  const s = d.getSeconds() + d.getMilliseconds() / 1000;
  const m = d.getMinutes() + s / 60;
  const h = (d.getHours() % 12) + m / 60;
  state.clockHands.hour.rotation.z = -(h / 12) * Math.PI * 2;
  state.clockHands.min.rotation.z = -(m / 60) * Math.PI * 2;
  state.clockHands.sec.rotation.z = -(s / 60) * Math.PI * 2;
}

function updateSky() {
  const h = new Date().getHours();
  if (h === state.lastSkyHour) return;
  state.lastSkyHour = h;
  const old = state.sky.material.map;
  const tex = skyTextureForHour(h);
  state.sky.material.map = tex;
  state.sky.material.emissiveMap = tex;
  state.sky.material.needsUpdate = true;
  if (old) old.dispose();
}

let last = performance.now();
function animate(now) {
  if (!state.inited) return;
  requestAnimationFrame(animate);
  now = now || performance.now();
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  state.t += dt;

  updateClock();
  updateSky();

  // покачивание лампы
  if (!state.reduced) {
    state.lampGroup.rotation.z = Math.sin(state.t * 0.7) * 0.012;
    state.lampGroup.rotation.x = Math.cos(state.t * 0.53) * 0.008;
  }

  // параллакс камеры
  if (!state.reduced) {
    const tx = state.pointer.x * 0.055;
    const ty = state.pointer.y * 0.03;
    state.camera.position.x += (tx - state.camera.position.x) * Math.min(1, dt * 3);
    state.camera.position.y += (1.32 + ty - state.camera.position.y) * Math.min(1, dt * 3);
    state.camera.lookAt(0, 1.18 + ty * 0.4, 0);
  }

  // анимации
  for (let i = state.anims.length - 1; i >= 0; i--) {
    const a = state.anims[i];
    a.t += dt * 1000;
    const k = Math.min(1, a.t / a.dur);
    const e = a.ease ? a.ease(k) : k;
    if (a.lamp) {
      const v = a.from + (a.to - a.from) * e;
      state.lampSpot.intensity = 90 * v;
      state.lampPoint.intensity = 2.2 * v;
      state.lampBulbMat.emissiveIntensity = 0.05 + 2.15 * v;
      state.lampGlow.material.opacity = 0.55 * v;
    } else if (a.obj) {
      const val = a.from + (a.to - a.from) * e;
      if (a.axis === "z") a.obj.z = val;
      else if (a.axis === "x") a.obj.x = val;
      else a.obj.y = val;
    }
    if (k >= 1) state.anims.splice(i, 1);
  }

  state.renderer.render(state.scene, state.camera);
}
