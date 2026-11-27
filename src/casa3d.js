// =====================================================================
//  CASITA 3D del calendario (three.js).
//  La casa se modela con código y se "fotografía" con luz suave para generar
//  las imágenes de media/casa/ (fondo, cajones y adornos, de noche y de día).
//  La página NO carga este archivo: solo las imágenes.
//  Para volver a generarlas:  node src/renderizar-casa.mjs
//  Medidas: el mismo lienzo 1000×1680 de la página. x a la derecha,
//  y hacia abajo, z hacia quien mira (0 = frente de la casa).
// =====================================================================
import * as T from 'three';

// Los mismos rectángulos que CAJONES en index.html: [x, y, ancho, alto]
export const CAJONES = {
  1: [197, 420, 150, 115], 2: [365, 420, 150, 115], 3: [533, 420, 150, 115],
  4: [110, 596, 660, 92],
  5: [80, 715, 165, 125], 6: [265, 715, 165, 125], 7: [450, 715, 165, 125], 8: [635, 715, 165, 125],
  9: [80, 856, 165, 125], 10: [265, 856, 165, 125], 11: [450, 856, 165, 125], 12: [635, 856, 165, 125],
  13: [80, 997, 165, 125], 14: [265, 1138, 165, 266], 15: [450, 1138, 165, 266], 16: [635, 997, 165, 125],
  17: [80, 1138, 165, 125], 18: [635, 1138, 165, 125], 19: [80, 1279, 165, 125], 20: [635, 1279, 165, 125],
  21: [80, 1424, 230, 102], 22: [325, 1424, 230, 102], 23: [570, 1424, 230, 102],
  24: [600, 168, 130, 132]
};
export const VISTA = { x0: -260, x1: 1260, y0: 20, y1: 1730 };          // fondo y adornos
export const VISTA_CAJONES = { x0: 60, x1: 840, y0: 150, y1: 1545 };    // frentes de los cajones
const CAM = { x: 1900, y: -250, d: 3400 }; // punto de fuga (arriba a la derecha) y distancia
const zBase = (d) => (d === 24 ? -2 : d >= 21 ? 14 : 0);                 // el zócalo y la chimenea no están al mismo fondo

/* ---------- azar y ruido con semilla (siempre sale igual) ---------- */
let semilla = 7;
const rnd = () => { semilla = (semilla + 0x6d2b79f5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const entre = (a, b) => a + rnd() * (b - a);
const elegir = (l) => l[Math.floor(rnd() * l.length)];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function ruido(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
}
const fbm = (x, y) => ruido(x, y) * 0.62 + ruido(x * 2.3 + 11, y * 2.3 + 7) * 0.27 + ruido(x * 5.1 + 3, y * 5.1 + 19) * 0.11;
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- coordenadas ---------- */
const V = (x, y, z = 0) => new T.Vector3(x, -y, z);
// F: punto que en la imagen cae exactamente en (x, y) aunque sobresalga hacia quien mira
const F = (x, y, z = 0) => { const k = (CAM.d - Math.max(z, 0)) / CAM.d; return V(CAM.x + (x - CAM.x) * k, CAM.y + (y - CAM.y) * k, z); };
export const proyectar = (v) => { const k = CAM.d / (CAM.d - v.z); return [CAM.x + (v.x - CAM.x) * k, CAM.y + (-v.y - CAM.y) * k]; };
function compensar(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    if (z <= 0) continue;
    const k = (CAM.d - z) / CAM.d;
    p.setXYZ(i, CAM.x + (p.getX(i) - CAM.x) * k, -CAM.y + (p.getY(i) + CAM.y) * k, z);
  }
  return geo;
}
function camaraPara(vista) {
  const cam = new T.PerspectiveCamera(), cerca = 400, lejos = 9000, f = cerca / CAM.d;
  cam.position.set(CAM.x, -CAM.y, CAM.d);
  cam.projectionMatrix.makePerspective((vista.x0 - CAM.x) * f, (vista.x1 - CAM.x) * f, (CAM.y - vista.y0) * f, (CAM.y - vista.y1) * f, cerca, lejos);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.updateMatrixWorld();
  return cam;
}

/* ---------- texturas pintadas con código ---------- */
function lienzo(w, h, pintar, { color = true, repetir } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 16;
  if (repetir) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / repetir[0], 1 / repetir[1]); }
  return t;
}
const D_RELLENOS = ['M50 24C58 36 58 50 50 62C42 50 42 36 50 24Z', 'M50 62C41 56 31 59 27 69C37 67 44 67 50 62ZM50 62C59 56 69 59 73 69C63 67 56 67 50 62Z'];
const D_PUNTOS = [[50, 76, 3.2], [0, 0, 4.5], [100, 0, 4.5], [0, 130, 4.5], [100, 130, 4.5]];
const D_LINEAS = ['M50 48C36 46 30 35 36 28M50 48C64 46 70 35 64 28M50 62V92M44 86C40 94 46 102 50 102C54 102 60 94 56 86', 'M0 65C18 65 26 50 26 36M100 65C82 65 74 50 74 36M0 65C18 65 26 80 26 94M100 65C82 65 74 80 74 94'];
function damasco(fondo, motivo, color = true) {
  return lienzo(400, 520, (x) => {
    x.fillStyle = fondo; x.fillRect(0, 0, 400, 520); x.scale(4, 4);
    x.fillStyle = motivo; x.strokeStyle = motivo; x.lineWidth = 1.7; x.lineCap = 'round';
    D_RELLENOS.forEach((d) => x.fill(new Path2D(d)));
    for (const [a, b, r] of D_PUNTOS) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
    D_LINEAS.forEach((d) => x.stroke(new Path2D(d)));
  }, { color, repetir: [100, 130] });
}
const marmolTex = (base, veta) => lienzo(256, 1024, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h); x.strokeStyle = veta; x.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    x.filter = `blur(${(0.4 + rnd() * 3).toFixed(1)}px)`; x.globalAlpha = 0.14 + rnd() * 0.4; x.lineWidth = 0.6 + rnd() * 3.4;
    let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 7; k++) { px += (rnd() - 0.5) * 90; py += rnd() * 110; x.lineTo(px, py); }
    x.stroke();
  }
  x.filter = 'none'; x.globalAlpha = 1;
}, { repetir: [1, 1] });
const degradadoV = (paradas) => lienzo(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); paradas.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
const ruidoTex = (repetir, fuerza = 1) => lienzo(256, 256, (x, w, h) => {
  const img = x.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4, v = 128 + (fbm(i / 9, j / 9) - 0.5) * 200 * fuerza + (rnd() - 0.5) * 40 * fuerza; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0);
}, { color: false, repetir });

/* ---------- colores y materiales ---------- */
const TEMAS = {
  noche: {
    muro: '#8EA0DC', damasco: '#7383C8', moldura: '#E6ECFF', zocalo: '#56689F', teja: ['#28377F', '#324494', '#4157AC'], escama: ['#AEBCEC', '#96A6E0'],
    ladrillo: ['#8089C4', '#6F77B4', '#949DD4'], mortero: '#C8CFF0', lado: ['#8591D2', '#7A86C8'], nieve: '#D5E4FF', frente: '#EFD9AE', campo: '#FFEDC6', interior: '#241940',
    hierro: '#151A3C', marmol: '#EDEFFB', veta: '#6D72B0', calido: '#FFB45C', aguja: ['#0F2F2B', '#173F37', '#215045', '#2E6252'], escarcha: '#CFE0FF',
    cielo: ['#8AA2F8', 1.3], llave: ['#FFEBC8', 2.75], contra: ['#FF9AD8', 0.38], relleno: ['#6E8CFF', 0.7], ambiente: { arriba: '#14206a', medio: '#4259c4', abajo: '#93a4e4' },
    brillo: 1, interiorI: 1, ventanas: 1, exposicion: 1.08
  },
  dia: {
    muro: '#F1E5D4', damasco: '#E0C9A4', moldura: '#FFFAF1', zocalo: '#D6BE9C', teja: ['#874536', '#9A5241', '#AD604B'], escama: ['#F7EDE0', '#EBDAC2'],
    ladrillo: ['#C27F69', '#B36F5B', '#CF9179'], mortero: '#EEE3D3', lado: ['#D3BC9F', '#C9B093'], nieve: '#FFFFFF', frente: '#FFF7EC', campo: '#FFFAF3', interior: '#4B2C1D',
    hierro: '#2A2630', marmol: '#F6F2EA', veta: '#A8947C', calido: '#FFC174', aguja: ['#274A2C', '#355D38', '#477246', '#5F8957'], escarcha: '#EEF4EA',
    cielo: ['#BDD6FF', 1.5], llave: ['#FFF0D6', 2.15], contra: ['#FFD9AE', 0.6], relleno: ['#FFE6CC', 0.45], ambiente: { arriba: '#7fa6df', medio: '#e9eef6', abajo: '#cfc2b2' },
    brillo: 0.45, interiorI: 0.75, ventanas: 0.55, exposicion: 0.9
  }
};
function materiales(tema) {
  const C = TEMAS[tema];
  const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.62, envMapIntensity: 0.22, ...o });
  const laca = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.22, envMapIntensity: 0.32, ...o });
  const metal = (color, roughness = 0.3, o = {}) => new T.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.7, ...o });
  const brilla = (color, emisivo, intensidad, o = {}) => new T.MeshStandardMaterial({ color, emissive: emisivo, emissiveIntensity: intensidad, roughness: 0.5, ...o });
  const subir = degradadoV([[0, '#2a1204'], [0.45, '#7a4318'], [1, '#ffffff']]);   // brillo abajo
  const bajar = degradadoV([[0, '#ffffff'], [0.5, '#8a4d1d'], [1, '#200d03']]);    // brillo arriba (piso del hueco: al fondo)
  const bump = ruidoTex([140, 140]);
  const M = {
    C,
    muro: laca('#ffffff', { map: damasco(C.muro, C.damasco), roughness: 0.52, clearcoat: 0.35 }),
    moldura: laca(C.moldura, { roughness: 0.4 }),
    zocalo: laca(C.zocalo, { roughness: 0.55, clearcoat: 0.25 }),
    gablete: laca(C.escama[1]),
    escama: laca('#ffffff', { roughness: 0.5 }),
    teja: std('#ffffff', { roughness: 0.5, envMapIntensity: 0.5 }),
    ladrillo: std('#ffffff', { roughness: 0.78, bumpMap: bump, bumpScale: 3 }),
    mortero: std(C.mortero, { roughness: 0.9 }),
    lado: std('#ffffff', { roughness: 0.66 }),
    frente: laca(C.frente, { roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.14 }),
    campo: laca(C.campo, { roughness: 0.32, clearcoat: 0.75, clearcoatRoughness: 0.12 }),
    frenteDorado: laca('#F4E3BE', { roughness: 0.3, clearcoat: 0.8, metalness: 0.15 }),
    oro: metal('#DDA248', 0.28),
    oroClaro: metal('#F0C26C', 0.19),
    oroMate: metal('#B9833A', 0.42),
    marmol: laca('#ffffff', { map: marmolTex(C.marmol, C.veta), roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.08 }),
    nieve: std(C.nieve, { roughness: 0.86, bumpMap: ruidoTex([46, 46], 0.8), bumpScale: 2.2, emissive: '#1b2a6a', emissiveIntensity: tema === 'noche' ? 0.12 : 0.03 }),
    hielo: new T.MeshPhysicalMaterial({ color: '#DDEBFF', roughness: 0.08, metalness: 0.35, clearcoat: 1, envMapIntensity: 1.6, emissive: '#33508f', emissiveIntensity: 0.18 }),
    terciopelo: new T.MeshPhysicalMaterial({ color: '#93093F', roughness: 0.82, sheen: 1, sheenColor: new T.Color('#FF78B4'), sheenRoughness: 0.32, bumpMap: ruidoTex([22, 22], 0.5), bumpScale: 0.8, envMapIntensity: 0.25, side: T.DoubleSide }),
    terciopeloOsc: new T.MeshPhysicalMaterial({ color: '#4E0422', roughness: 0.9, sheen: 0.8, sheenColor: new T.Color('#C23D7A'), sheenRoughness: 0.4, envMapIntensity: 0.15 }),
    aguja: std('#ffffff', { roughness: 0.7, envMapIntensity: 0.25 }),
    follaje: std(C.aguja[0], { roughness: 0.95 }),
    baya: laca('#C4134F', { roughness: 0.2, clearcoat: 1 }),
    pina: std('#6B4530', { roughness: 0.85 }),
    esferas: [metal('#CF2D70', 0.22), metal('#E9C57B', 0.2), metal('#8FB6F5', 0.2), metal('#EDEBFF', 0.16)],
    interiorFondo: brilla(C.interior, C.calido, 1.35 * C.interiorI, { emissiveMap: subir, roughness: 1, envMapIntensity: 0.03 }),
    interiorPiso: brilla(C.interior, C.calido, 0.8 * C.interiorI, { emissiveMap: bajar, roughness: 1, envMapIntensity: 0.02 }),
    interiorLado: brilla(C.interior, C.calido, 0.36 * C.interiorI, { emissiveMap: subir, roughness: 1, envMapIntensity: 0.02 }),
    interiorTecho: std(C.interior, { roughness: 1, envMapIntensity: 0.02 }),
    luzMuesca: brilla('#120800', '#FFA63E', 1.55 * C.ventanas + 0.2),
    ventana: brilla('#140a02', '#ffffff', 1.3 * C.ventanas + 0.15, { emissiveMap: degradadoV([[0, '#a8480c'], [0.5, '#ff9c34'], [1, '#ffeec0']]) }),
    farol: brilla('#140a02', '#FFC878', 4.2 * C.ventanas + 0.3),
    silueta: std('#3A1D0C', { roughness: 1 }),
    cera: laca('#F8EEDB', { roughness: 0.55, emissive: '#8a5a20', emissiveIntensity: 0.18 }),
    hierro: metal(C.hierro, 0.42, { metalness: 0.65, envMapIntensity: 0.8 }),
    cable: std('#17302a', { roughness: 0.6 }),
    destello: brilla('#ffffff', '#EAF2FF', tema === 'noche' ? 2.6 : 0.8),
    focos: ['#FFE7A8', '#FFD36E', '#FF8FD0', '#8FD8FF', '#C4B8FF'].map((c) => new T.MeshPhysicalMaterial({ color: new T.Color(c).multiplyScalar(0.8), roughness: 0.12, clearcoat: 1, emissive: c, emissiveIntensity: 0.28, envMapIntensity: 1 }))
  };
  return M;
}

/* ---------- formas y mallas ---------- */
function rectPath(f, x, y, w, h, r = 0) {
  const x0 = x, x1 = x + w, y0 = -(y + h), y1 = -y; r = Math.min(r, w / 2, h / 2);
  f.moveTo(x0 + r, y0); f.lineTo(x1 - r, y0); f.quadraticCurveTo(x1, y0, x1, y0 + r); f.lineTo(x1, y1 - r); f.quadraticCurveTo(x1, y1, x1 - r, y1);
  f.lineTo(x0 + r, y1); f.quadraticCurveTo(x0, y1, x0, y1 - r); f.lineTo(x0, y0 + r); f.quadraticCurveTo(x0, y0, x0 + r, y0);
  return f;
}
const rect = (x, y, w, h, r = 0, huecos = []) => { const s = rectPath(new T.Shape(), x, y, w, h, r); huecos.forEach((q) => s.holes.push(rectPath(new T.Path(), ...q))); return s; };
const poli = (pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, -y)));
function extruir(forma, z0, z1, bisel = 0, { seg = 3, curvas = 18 } = {}) {
  const geo = new T.ExtrudeGeometry(forma, { depth: Math.max(0.01, z1 - z0 - bisel * 2), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: seg, curveSegments: curvas });
  return geo.translate(0, 0, z0 + bisel);
}
function poner(grupo, geo, mat, { comp = true, sombra = true } = {}) {
  if (comp) compensar(geo);
  const m = new T.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); return m;
}
const bloque = (g, x, y, w, h, z0, z1, mat, bisel = 2, r = 2) => poner(g, extruir(rect(x, y, w, h, r), z0, z1, bisel), mat);
function bola(g, p, r, mat, { sx = 1, sy = 1, sz = 1, seg = 24, sombra = true } = {}) {
  const geo = new T.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7))); geo.scale(sx, sy, sz); geo.translate(p.x, p.y, p.z);
  return poner(g, geo, mat, { comp: false, sombra });
}
function tubo(g, puntos, radio, mat, { seg, lados = 10, cerrado = false, comp = false, sombra = true } = {}) {
  const curva = new T.CatmullRomCurve3(puntos, cerrado, 'centripetal');
  poner(g, new T.TubeGeometry(curva, seg || Math.max(16, Math.round(curva.getLength() / 4)), radio, lados, cerrado), mat, { comp, sombra });
  return curva;
}
function cilindro(g, a, b, r0, r1, mat, lados = 16) { // de a hasta b
  const dir = new T.Vector3().subVectors(b, a), geo = new T.CylinderGeometry(r1, r0, dir.length(), lados);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
  geo.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  return poner(g, geo, mat, { comp: false });
}
function instancias(g, geo, mat, lista, { sombra = true } = {}) {
  if (!lista.length) return null;
  const m = new T.InstancedMesh(geo, mat, lista.length), mm = new T.Matrix4(), col = new T.Color(), uno = new T.Vector3(1, 1, 1), q0 = new T.Quaternion();
  lista.forEach((it, i) => { mm.compose(it.p, it.q || q0, it.s || uno); m.setMatrixAt(i, mm); if (it.c) m.setColorAt(i, col.set(it.c)); });
  m.castShadow = sombra; m.receiveShadow = true; g.add(m); return m;
}
const giro = (x = 0, y = 0, z = 0) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
const vec = (x, y, z) => new T.Vector3(x, y, z);

/* =====================================================================
   CASA (capa base)
   ===================================================================== */
function fachada(G, M) {
  const g = G.base, huecos = (dias) => dias.map((d) => { const [x, y, w, h] = CAJONES[d]; return [x + 0.5, y + 0.5, w - 1, h - 1, 3]; });
  poner(g, extruir(rect(60, 556, 760, 856, 0, huecos([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20])), -16, 0), M.muro);
  poner(g, extruir(rect(54, 1410, 772, 130, 0, huecos([21, 22, 23])), -16, 14, 3), M.zocalo);
  // zócalo: paneles hundidos a los lados de los cajones
  for (const [x, w] of [[58, 16], [806, 16]]) bloque(g, x, 1424, w, 102, 12, 17, M.moldura, 1.5, 3);
  bloque(g, 46, 1532, 788, 24, -400, 30, M.moldura, 4, 4); // plinto
  bloque(g, 50, 1541, 780, 4, 28, 33, M.oro, 1.2, 1.5);
  // cuerpo: pared del fondo y tapas (dan sombra y volumen)
  poner(g, extruir(rect(60, 556, 760, 984), -400, -386), M.zocalo, { comp: false });
  // repisa sobre el zócalo, con perlas
  bloque(g, 50, 1409, 780, 10, 0, 24, M.moldura, 2.5, 3);
  bloque(g, 52, 1416.5, 776, 2.6, 22, 27, M.oro, 0.8, 1);
  const perlas = []; for (let x = 58; x < 826; x += 9) perlas.push({ p: F(x, 1413.2, 25) });
  instancias(g, new T.SphereGeometry(2.7, 14, 10), M.oroClaro, perlas);
  // friso entre el cajón 4 y la fila del 5: listones dorados con cuentas
  bloque(g, 54, 695.5, 772, 3.2, 0, 9, M.oro, 1, 1);
  bloque(g, 54, 707, 772, 2.4, 0, 7, M.oro, 0.8, 1);
  const cuentas = []; for (let x = 64; x < 822; x += 12.5) cuentas.push({ p: F(x, 702.8, 3), s: vec(1, 1.22, 1) });
  instancias(g, new T.SphereGeometry(3.4, 14, 10), M.oroClaro, cuentas);
  bloque(g, 54, 584.5, 772, 4.2, 0, 11, M.oro, 1.2, 1.5);
}
function cavidades(G, M) { // el interior de cada cajón, con luz cálida
  for (let d = 1; d <= 24; d++) {
    const [x, y, w, h] = CAJONES[d], zf = zBase(d) - 1, prof = d === 24 ? 100 : 118, zb = zf - prof, cx = x + w / 2, cy = -(y + h / 2);
    const cara = (geo, mat) => poner(G.base, geo, mat, { sombra: false });
    cara(new T.PlaneGeometry(w, h).translate(cx, cy, zb), M.interiorFondo);
    cara(new T.PlaneGeometry(w, prof).rotateX(-Math.PI / 2).translate(cx, -(y + h - 1), zb + prof / 2), M.interiorPiso);
    cara(new T.PlaneGeometry(w, prof).rotateX(Math.PI / 2).translate(cx, -(y + 1), zb + prof / 2), M.interiorTecho);
    cara(new T.PlaneGeometry(prof, h).rotateY(Math.PI / 2).translate(x + 1, cy, zb + prof / 2), M.interiorLado);
    cara(new T.PlaneGeometry(prof, h).rotateY(-Math.PI / 2).translate(x + w - 1, cy, zb + prof / 2), M.interiorLado);
  }
}
function marcos(G, M) { // moldura dorada alrededor de cada hueco
  for (let d = 1; d <= 24; d++) {
    const [x, y, w, h] = CAJONES[d], z = zBase(d), g = G.base;
    poner(g, extruir(rect(x - 6.5, y - 6.5, w + 13, h + 13, 8, [[x - 0.5, y - 0.5, w + 1, h + 1, 3]]), z - 1, z + 6, 2.4), M.oro);
    poner(g, extruir(rect(x - 3, y - 3, w + 6, h + 6, 5, [[x - 1.4, y - 1.4, w + 2.8, h + 2.8, 3.5]]), z + 4.5, z + 7.6, 0.6, { seg: 2 }), M.oroClaro);
    for (const [px, py] of [[x - 3.4, y - 3.4], [x + w + 3.4, y - 3.4], [x - 3.4, y + h + 3.4], [x + w + 3.4, y + h + 3.4]]) bola(g, F(px, py, z + 6), 3.4, M.oroClaro, { seg: 14 });
  }
}
function gablete(G, M) { // frontón con escamas, para los cajones 1 a 3
  const g = G.base, h = [1, 2, 3].map((d) => { const [x, y, w, a] = CAJONES[d]; return [x + 0.5, y + 0.5, w - 1, a - 1, 3]; });
  const s = poli([[22, 560], [440, 162], [858, 560]]); h.forEach((q) => s.holes.push(rectPath(new T.Path(), ...q)));
  poner(g, extruir(s, -18, 0), M.gablete);
  const media = new T.Shape(); media.moveTo(-15, 0); media.absarc(0, 0, 15, Math.PI, 2 * Math.PI, false); media.lineTo(-15, 0);
  const geo = new T.ExtrudeGeometry(media, { depth: 1.2, bevelEnabled: true, bevelThickness: 1.8, bevelSize: 1.6, bevelOffset: -1.6, bevelSegments: 3, curveSegments: 18 });
  const lista = [];
  for (let fila = 0, y = 178; y < 556; y += 14.5, fila++) {
    for (let x = 22 + (fila % 2) * 15; x < 866; x += 30) {
      const borde = 560 - (Math.min(x - 22, 858 - x) * 398) / 418; // altura del techo en esa x
      if (y < borde + 22 || y > 548) continue;
      if ([1, 2, 3].some((d) => { const [cx, cy, w, a] = CAJONES[d]; return x > cx - 18 && x < cx + w + 18 && y > cy - 20 && y < cy + a + 6; })) continue;
      lista.push({ p: V(x, y, -0.6 + (fila % 3) * 0.05), c: M.C.escama[(fila + Math.round(x / 30)) % 7 === 0 ? 1 : 0] });
    }
  }
  instancias(g, geo, M.escama, lista);
}
function techo(G, M) {
  const g = G.base;
  // aguas del techo (hacia atrás)
  poner(g, extruir(poli([[440, 150], [878, 566], [858, 582], [440, 182]]), -404, -6), M.zocalo, { comp: false });
  poner(g, extruir(poli([[440, 150], [2, 566], [22, 582], [440, 182]]), -404, -6), M.zocalo, { comp: false });
  // tejas en el agua derecha (la que se ve)
  const a = vec(878, -566, 0), b = vec(440, -150, 0), subir = new T.Vector3().subVectors(b, a), largo = subir.length(); subir.normalize();
  const normal = vec(subir.y, -subir.x, 0), profundidad = vec(0, 0, -1);
  const base = new T.Matrix4().makeBasis(profundidad, subir, normal);
  const teja = new T.Shape(); teja.moveTo(-17, 16); teja.lineTo(17, 16); teja.lineTo(17, -8); teja.absarc(0, -8, 17, 0, -Math.PI, true); teja.lineTo(-17, 16);
  const geoTeja = new T.ExtrudeGeometry(teja, { depth: 1.6, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.4, bevelOffset: -1.4, bevelSegments: 2, curveSegments: 12 });
  const qBase = new T.Quaternion().setFromRotationMatrix(base), lista = [];
  for (let fila = 0, u = 12; u < largo; u += 25, fila++) {
    for (let z = -6 - (fila % 2) * 18; z > -410; z -= 36) {
      const p = a.clone().addScaledVector(subir, u).addScaledVector(normal, 4 + rnd() * 0.8); p.z = z;
      const q = qBase.clone().multiply(giro(-0.12, 0, (rnd() - 0.5) * 0.05));
      lista.push({ p, q, c: elegir(M.C.teja) });
    }
  }
  instancias(g, geoTeja, M.teja, lista);
  // nieve sobre el agua derecha: manto irregular arriba y filo al frente
  const nu = 120, nz = 90, geo = new T.PlaneGeometry(1, 1, nu, nz), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getX(i) + 0.5) * (largo + 4), z = (p.getY(i) + 0.5) * -412 + 4;
    const manto = suave(0.84, 0.93, u / largo + (fbm(u / 70, z / 80) - 0.5) * 0.3);
    const filo = suave(-30, -8, z + (fbm(u / 34, z / 20) - 0.5) * 30);
    const capa = Math.max(manto, filo * 0.95);
    const alto = capa > 0.02 ? 4 + capa * (9 + fbm(u / 22 + 5, z / 22) * 9) : -8;
    const q = a.clone().addScaledVector(subir, u).addScaledVector(normal, alto);
    p.setXYZ(i, q.x, q.y, z);
  }
  geo.computeVertexNormals();
  const idx = geo.index.array; // la orientación debe mirar hacia fuera
  if (geo.attributes.normal.getX(Math.floor(p.count / 2)) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; } geo.computeVertexNormals(); }
  poner(g, geo, M.nieve, { comp: false });
  // cornisas inclinadas del frente: moldura blanca, filete dorado y dentículos
  poner(g, extruir(poli([[4, 556], [440, 138], [876, 556], [852, 580], [440, 188], [28, 580]]), -10, 34, 5), M.moldura);
  poner(g, extruir(poli([[16, 565], [440, 157], [864, 565], [859, 570], [440, 166], [21, 570]]), 31, 38, 1.6), M.oro);
  const dientes = [];
  for (const lado of [-1, 1]) {
    const x0 = lado < 0 ? 34 : 846, y0 = 566, x1 = 440, y1 = 178, ang = Math.atan2(-(y1 - y0), x1 - x0), n = 34;
    for (let i = 1; i < n; i++) { const t = i / n; dientes.push({ p: F(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 3, 33), q: giro(0, 0, ang) }); }
  }
  instancias(g, new T.BoxGeometry(6, 8, 7), M.oro, dientes);
}
function nieveFrontal(G, M) { // nieve sobre las cornisas del frente y la repisa con goteras y carámbanos
  const g = G.deco;
  for (const lado of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(F(lado < 0 ? 6 + 434 * t : 874 - 434 * t, 553 - 416 * t - 2 + Math.sin(i * 2.1) * 1.5, 14)); }
    const curva = new T.CatmullRomCurve3(pts), geo = new T.TubeGeometry(curva, 150, 11, 16, false), p = geo.attributes.position, c = new T.Vector3();
    for (let i = 0; i <= 150; i++) {
      curva.getPointAt(i / 150, c);
      const k = 0.5 + fbm(i / 7, lado * 3) * 0.95;
      for (let j = 0; j <= 16; j++) { const v = i * 17 + j; p.setXYZ(v, c.x + (p.getX(v) - c.x) * k, c.y + (p.getY(v) - c.y) * k * 0.72 + 2, c.z + (p.getZ(v) - c.z) * k * 1.35); }
    }
    geo.computeVertexNormals();
    poner(g, geo, M.nieve, { comp: false });
  }
  const goteo = (x0, x1, yTop, yBase, largoMax, z0, z1, s0) => {
    const s = new T.Shape(); s.moveTo(x0, -yBase); s.quadraticCurveTo(x0, -yTop, x0 + 14, -yTop);
    for (let x = x0 + 14; x < x1 - 14; x += 24) s.quadraticCurveTo(x + 12, -(yTop - 2.5 - rnd() * 3), Math.min(x + 24, x1 - 14), -yTop);
    s.quadraticCurveTo(x1, -yTop, x1, -yBase);
    let x = x1, i = s0;
    while (x > x0 + 6) {
      let ancho = Math.min(x - x0, 26 + ((i * 37) % 30));
      if (x - x0 - ancho < 22) ancho = x - x0; // sin goteras demasiado delgadas
      const l = i % 3 === 0 ? 2 : 4 + ((i * 53) % largoMax), xn = x - ancho, m = (x + xn) / 2, w = ancho / 2;
      s.bezierCurveTo(x, -(yBase + l * 0.75), m + w * 0.42, -(yBase + l), m, -(yBase + l));
      s.bezierCurveTo(m - w * 0.42, -(yBase + l), xn, -(yBase + l * 0.75), xn, -yBase);
      x = xn; i++;
    }
    poner(g, extruir(s, z0, z1, 6, { seg: 5, curvas: 14 }), M.nieve);
  };
  goteo(30, 850, 549, 569, 17, 14, 44, 7);
  goteo(570, 762, 96, 118, 22, -14, 16, 3);
  const hielos = [];
  for (let x = 48; x < 836; x += entre(9, 26)) { const l = entre(8, 20); hielos.push({ p: F(x, 570 + l / 2, 30), q: giro(Math.PI, 0, 0), s: vec(entre(2.2, 3.4), l, entre(2.2, 3.4)) }); }
  instancias(g, new T.ConeGeometry(1, 1, 8), M.hielo, hielos);
}
function ladoDerecho(G, M) { // costado con tablas y dos ventanas encendidas
  const g = G.base, tabla = new T.BoxGeometry(9, 24, 384), lista = [];
  for (let y = 568, i = 0; y < 1534; y += 25.5, i++) lista.push({ p: vec(820.5, -y, -206), q: giro(0, 0, -0.07), c: M.C.lado[i % 2] });
  instancias(g, tabla, M.lado, lista);
  for (const y of [770, 1090]) {
    const cx = 827, z = -200, w = 168, h = 178;
    const arco = (ancho, alto) => { const s = new T.Shape(); s.moveTo(-ancho / 2, -alto / 2); s.lineTo(ancho / 2, -alto / 2); s.lineTo(ancho / 2, alto / 2 - ancho * 0.3); s.quadraticCurveTo(ancho / 2, alto / 2, 0, alto / 2); s.quadraticCurveTo(-ancho / 2, alto / 2, -ancho / 2, alto / 2 - ancho * 0.3); return s; };
    const marco = arco(w, h); marco.holes.push(arco(w - 24, h - 24));
    const alLado = (geo, dx) => poner(g, geo.rotateY(Math.PI / 2).translate(cx + dx, -(y + h / 2), z), M.moldura, { comp: false });
    alLado(new T.ExtrudeGeometry(marco, { depth: 6, bevelEnabled: true, bevelThickness: 2, bevelSize: 2, bevelSegments: 2 }), 0);
    const vidrio = new T.ShapeGeometry(arco(w - 22, h - 22), 18), uv = vidrio.attributes.uv, pos = vidrio.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, (pos.getY(i) + h / 2) / h);
    poner(g, vidrio.rotateY(Math.PI / 2).translate(cx + 3, -(y + h / 2), z), M.ventana, { comp: false, sombra: false });
    for (const dz of [-26, 26]) bloqueLado(g, cx + 6, y + h / 2, 4, h - 28, z + dz, M.moldura);
    bloqueLado(g, cx + 6, y + h * 0.55, w - 22, 5, z, M.moldura, true);
    poner(g, new T.BoxGeometry(20, 10, w + 18).translate(cx + 5, -(y + h + 5), z), M.moldura, { comp: false });
    bola(g, vec(cx + 8, -(y + h - 3), z), 9, M.nieve, { sy: 0.7, sz: 9.5 });
  }
}
function bloqueLado(g, x, y, ancho, alto, z, mat, horizontal = false) {
  poner(g, new T.BoxGeometry(4, alto, horizontal ? ancho : 5).translate(x, -y, z), mat, { comp: false });
}
function chimenea(G, M) {
  const g = G.base, [x, y, w, h] = CAJONES[24];
  poner(g, extruir(rect(585, 118, 160, 352, 0, [[x + 0.5, y + 0.5, w - 1, h - 1, 3]]), -18, -4), M.mortero);
  poner(g, new T.BoxGeometry(10, 352, 190).translate(740, -294, -112), M.mortero, { comp: false });
  poner(g, new T.BoxGeometry(160, 352, 10).translate(665, -294, -206), M.mortero, { comp: false });
  const ladrillo = new T.BoxGeometry(1, 1, 1, 1, 1, 1), frente = [], costado = [];
  for (let fila = 0, ly = 128; ly < 462; ly += 17, fila++) {
    for (let lx = 586 - (fila % 2) * 17; lx < 744; lx += 34) {
      const x0 = Math.max(586, lx), x1 = Math.min(744, lx + 31.5);
      if (x1 - x0 < 5) continue;
      if (x1 > x - 7 && x0 < x + w + 7 && ly + 14.5 > y - 7 && ly < y + h + 7) { // recorta alrededor del cajón 24
        for (const [r0, r1] of [[x0, Math.min(x1, x - 7)], [Math.max(x0, x + w + 7), x1]]) if (r1 - r0 > 4) frente.push({ p: V((r0 + r1) / 2, ly + 7, -3), s: vec(r1 - r0, 14.5, 7), c: elegir(M.C.ladrillo) });
        continue;
      }
      frente.push({ p: V((x0 + x1) / 2, ly + 7, -3 + rnd()), s: vec(x1 - x0, 14.5, 7), c: elegir(M.C.ladrillo) });
    }
    for (let z = -20 - (fila % 2) * 17; z > -208; z -= 34) costado.push({ p: vec(745.5, -(ly + 7), z - 15), s: vec(7, 14.5, 31.5), c: elegir(M.C.ladrillo) });
  }
  instancias(g, ladrillo, M.ladrillo, frente); instancias(g, ladrillo, M.ladrillo, costado);
  bloque(g, 573, 108, 184, 17, -214, 12, M.moldura, 4, 4);
  bloque(g, 579, 123, 172, 7, -208, 7, M.zocalo, 2, 2);
  bloque(g, 577, 125.5, 176, 2.6, 5, 11, M.oro, 0.8, 1);
  const geo = new T.SphereGeometry(1, 64, 40), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (fbm(p.getX(i) * 3 + 4, p.getZ(i) * 3 + p.getY(i) * 2) - 0.5) * 0.45; p.setXYZ(i, p.getX(i) * 96 * k + 665, p.getY(i) * 19 * k - 102, p.getZ(i) * 114 * k - 101); }
  geo.computeVertexNormals(); poner(G.deco, geo, M.nieve, { comp: false });
}
function columnas(G, M) {
  const g = G.base;
  for (const cx of [60, 820]) {
    const alto = 742, geo = new T.CylinderGeometry(13.6, 15.4, alto, 168, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)); if (r < 1) continue; const k = 1 - 0.14 * Math.pow(Math.max(0, Math.cos(a * 14)), 0.55); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    geo.computeVertexNormals();
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.5 + cx / 100, uv.getY(i));
    geo.translate(cx, -(636 + alto / 2), 12); poner(g, geo, M.marmol);
    // capitel dorado
    bloque(g, cx - 21, 597, 42, 7, -4, 32, M.oro, 2, 1.5);
    const campana = new T.CylinderGeometry(19.5, 14.6, 28, 40, 1).translate(cx, -619, 12); poner(g, campana, M.oro);
    for (const vx of [cx - 15, cx + 15]) { poner(g, new T.TorusGeometry(6.4, 2.4, 14, 32).translate(vx, -612, 29), M.oroClaro); bola(g, F(vx, 612, 30), 2.6, M.oroClaro, { seg: 12 }); }
    const hojas = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; hojas.push({ p: F(cx + Math.sin(a) * 16, 625, 12 + Math.cos(a) * 16), q: giro(Math.cos(a) * 0.24, 0, -Math.sin(a) * 0.24), s: vec(3.6, 11.5, 3) }); }
    instancias(g, new T.SphereGeometry(1, 12, 10), M.oroClaro, hojas);
    poner(g, new T.TorusGeometry(15.4, 2.6, 12, 40).rotateX(Math.PI / 2).translate(cx, -635, 12), M.oroClaro);
    // basa
    for (const [yy, r, t] of [[1377, 15.6, 3.6], [1389, 17.6, 4.8]]) poner(g, new T.TorusGeometry(r, t, 14, 44).rotateX(Math.PI / 2).translate(cx, -yy, 12), M.oro);
    bloque(g, cx - 22, 1395, 44, 15, -6, 33, M.oro, 3, 2);
  }
  for (const cx of [255, 625]) { // columnas delgadas junto a las puertas
    cilindro(g, F(cx, 1396, 11), F(cx, 1150, 11), 4.4, 3.9, M.oro, 24);
    const helice = []; for (let i = 0; i <= 160; i++) { const y = 1150 + (246 * i) / 160, a = i * 0.34; helice.push(F(cx + Math.sin(a) * 4.8, y, 11 + Math.cos(a) * 4.8)); }
    tubo(g, helice, 0.85, M.oroClaro, { seg: 480, lados: 6 });
    bloque(g, cx - 7.5, 1137, 15, 10, 2, 21, M.oro, 2, 1.5);
    bloque(g, cx - 7.5, 1394, 15, 12, 2, 21, M.oro, 2, 1.5);
    bola(g, F(cx, 1149, 11), 6, M.oroClaro, { sy: 0.6 });
  }
}
function abanico(G, M) { // ventana en arco sobre las puertas 14 y 15
  const g = G.base, cx = 440, cy = 1128;
  const media = (rx, ry, desde = 0, hasta = Math.PI, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const a = desde + ((hasta - desde) * i) / n; return [cx + Math.cos(a) * rx, cy - Math.sin(a) * ry]; });
  const borde = media(168, 100), vert = [cx, -cy, 1.4], uvs = [0.5, 0], tri = [];
  borde.forEach(([x, y], i) => { vert.push(x, -y, 1.4); uvs.push(0.5, 1); if (i) tri.push(0, i, i + 1); });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(vert, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); geo.setIndex(tri); geo.computeVertexNormals();
  poner(g, geo, M.ventana, { sombra: false });
  // adentro: silueta de un arbolito y una guirnalda
  for (const [alto, ancho, base] of [[34, 30, 1126], [30, 24, 1110], [28, 18, 1094]]) poner(g, extruir(poli([[368 - ancho, base], [368, base - alto], [368 + ancho, base]]), 1.8, 2.6), M.silueta);
  for (const [vx, va] of [[516, 30], [530, 42], [544, 26]]) { bloque(g, vx - 2.5, cy - va, 5, va, 1.8, 2.8, M.silueta, 0.2, 1); bola(g, F(vx, cy - va - 6, 2.6), 3.4, M.luzMuesca, { sy: 1.8, seg: 10, sombra: false }); }
  for (let a = 0; a <= 6; a++) { const t = (a / 6) * Math.PI; tubo(g, [F(cx, cy, 6), F(cx + Math.cos(t) * 84, cy - Math.sin(t) * 50, 6), F(cx + Math.cos(t) * 168, cy - Math.sin(t) * 100, 6)], 2.3, M.moldura, { lados: 8 }); }
  const arco = (rx, ry, r, z, mat) => tubo(g, media(rx, ry).map(([x, y]) => F(x, y, z)), r, mat, { seg: 140, lados: 14 });
  arco(44, 27, 3, 7, M.moldura); arco(108, 64, 2, 6, M.moldura);
  arco(170, 102, 7.5, 6, M.moldura); arco(180, 112, 2.8, 9, M.oro);
  poner(g, extruir(rect(cx - 8, cy - 8, 16, 16, 8), 4, 11, 2), M.oro);
  poner(g, extruir(poli([[cx - 15, cy - 120], [cx + 15, cy - 120], [cx + 9, cy - 94], [cx - 9, cy - 94]]), 6, 20, 3), M.oroClaro);
  bloque(g, 256, 1127, 368, 10, 0, 20, M.moldura, 3, 3);
  bloque(g, 260, 1134.5, 360, 2.6, 18, 23, M.oro, 0.8, 1);
}

/* =====================================================================
   CAJONES (capa de frentes)
   ===================================================================== */
function pomo(g, M, x, y, z, r) {
  poner(g, new T.TorusGeometry(r * 1.2, r * 0.3, 12, 36).translate(x, -y, z + 1), M.oro);
  bola(g, F(x, y, z + r * 0.75), r * 0.82, M.oroClaro, { seg: 28 });
}
function arqueado(f, x, y, w, h, arco) {
  const x1 = x + w, yb = -(y + h), yt = -(y + arco), cx = x + w / 2;
  f.moveTo(x, yb); f.lineTo(x1, yb); f.lineTo(x1, yt); f.quadraticCurveTo(x1, -y, cx, -y); f.quadraticCurveTo(x, -y, x, yt); f.lineTo(x, yb);
  return f;
}
function frentes(G, M) {
  const g = G.frentes;
  for (let d = 1; d <= 24; d++) {
    const [x, y, w, h] = CAJONES[d], z = zBase(d), puerta = d === 14 || d === 15, mat = d === 24 ? M.frenteDorado : M.frente;
    if (puerta) {
      poner(g, extruir(rect(x + 1.5, y + 1.5, w - 3, h - 3, 5), z, z + 9, 2.4), mat);
      // tablero superior en arco y tablero inferior
      const paneles = [[x + 17, y + 17, w - 34, h * 0.5 - 20, 34], [x + 17, y + h * 0.58, w - 34, h * 0.42 - 17, 0]];
      for (const [px, py, pw, ph, arco] of paneles) {
        const hacer = (dx) => (arco ? arqueado(new T.Shape(), px + dx, py + dx, pw - 2 * dx, ph - 2 * dx, arco - dx * 0.5) : rect(px + dx, py + dx, pw - 2 * dx, ph - 2 * dx, 4));
        const aro = hacer(0); aro.holes.push(hacer(4)); poner(g, extruir(aro, z + 8, z + 13, 1.6), M.oro);
        poner(g, extruir(hacer(9.5), z + 8, z + 12.4, 3), M.campo);
      }
      const ix = d === 14 ? x + w - 12 : x + 12, bx = d === 14 ? x + 4.5 : x + w - 4.5;
      pomo(g, M, ix, y + h * 0.535, z + 9, 7.4);
      for (const hy of [y + 40, y + h - 40]) { cilindro(g, F(bx, hy - 13, z + 11), F(bx, hy + 13, z + 11), 2.6, 2.6, M.oro, 14); bola(g, F(bx, hy - 14, z + 11), 3, M.oroClaro, { seg: 12 }); bola(g, F(bx, hy + 14, z + 11), 3, M.oroClaro, { seg: 12 }); }
      continue;
    }
    const rm = Math.min(w * 0.11, h * 0.16, 17), cx = x + w / 2;
    const s = new T.Shape(), x0 = x + 1.5, x1 = x + w - 1.5, yb = -(y + h - 1.5), yt = -(y + 1.5), r = 6;
    s.moveTo(x0 + r, yb); s.lineTo(x1 - r, yb); s.quadraticCurveTo(x1, yb, x1, yb + r); s.lineTo(x1, yt - r); s.quadraticCurveTo(x1, yt, x1 - r, yt);
    s.lineTo(cx + rm, yt); s.absarc(cx, yt, rm, 0, Math.PI, true); s.lineTo(x0 + r, yt); s.quadraticCurveTo(x0, yt, x0, yt - r); s.lineTo(x0, yb + r); s.quadraticCurveTo(x0, yb, x0 + r, yb);
    poner(g, extruir(s, z, z + 10.5, 2.6), mat);
    const luz = new T.Shape(); luz.moveTo(cx - rm - 3, yt - 0.4); luz.absarc(cx, yt - 0.4, rm + 3, Math.PI, 2 * Math.PI, false); luz.lineTo(cx - rm - 3, yt - 0.4);
    poner(g, new T.ShapeGeometry(luz, 24).translate(0, 0, z + 1), M.luzMuesca, { sombra: false });
    tubo(g, Array.from({ length: 25 }, (_, i) => { const a = (Math.PI * i) / 24; return F(cx + Math.cos(a) * (rm + 2), y + 2.6 + Math.sin(a) * (rm + 2), z + 9); }), 1.5, M.oroClaro, { lados: 8 });
    const ix = x + 9.5, iw = w - 19, iy = y + rm + 7, ih = h - rm - 17;
    poner(g, extruir(rect(ix, iy, iw, ih, 7, [[ix + 4, iy + 4, iw - 8, ih - 8, 4.4]]), z + 9.5, z + 15, 1.8), M.oro);
    poner(g, extruir(rect(ix + 9, iy + 9, iw - 18, ih - 18, 5), z + 9.5, z + 14.6, 3.6), d === 24 ? M.frenteDorado : M.campo);
    pomo(g, M, cx, iy + ih - 2, z + 13.5, d >= 21 || d === 4 ? 5.6 : 5.2);
    for (const [px, py] of [[ix + 2, iy + 2], [ix + iw - 2, iy + 2], [ix + 2, iy + ih - 2], [ix + iw - 2, iy + ih - 2]]) bola(g, F(px, py, z + 14.5), 3, M.oroClaro, { seg: 12 });
    if (w > 200) for (const sx of [-1, 1]) { // flores doradas a los lados en los cajones anchos
      const fx = cx + sx * (iw / 2 - 27), fy = iy + ih / 2;
      bola(g, F(fx, fy, z + 13), 3.6, M.oroClaro, { seg: 14 });
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; bola(g, F(fx + Math.cos(a) * 8, fy + Math.sin(a) * 8, z + 12), 3, M.oro, { seg: 10, sz: 0.6 }); }
    }
  }
}

/* =====================================================================
   ADORNOS (capa de encima): pino, moños, corona, estrella, velas, pinos,
   faroles, nieve del suelo y focos
   ===================================================================== */
function crearAgujas() { return { lista: [], nieve: [] }; }
function guirnalda(G, M, A, puntos, radio, densidad = 6.5, { nucleo = true, cerrado = false } = {}) {
  const curva = new T.CatmullRomCurve3(puntos, cerrado, 'centripetal'), L = curva.getLength(), P = new T.Vector3(), Tg = new T.Vector3(), eje = new T.Vector3(0, 1, 0);
  const n = Math.round(L * densidad);
  for (let i = 0; i < n; i++) {
    const u = (i + rnd()) / n; curva.getPointAt(u, P); curva.getTangentAt(u, Tg);
    const e1 = new T.Vector3().crossVectors(Tg, vec(0, 0, 1)).normalize(), e2 = new T.Vector3().crossVectors(Tg, e1).normalize(), a = rnd() * Math.PI * 2;
    const radial = e1.multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const grueso = 0.82 + fbm(u * L / 26, radio) * 0.42;
    const base = P.clone().addScaledVector(radial, Math.sqrt(rnd()) * radio * 0.5 * grueso);
    const dir = radial.clone().multiplyScalar(0.8).addScaledVector(Tg, (rnd() - 0.25) * 1.3).add(vec(0, -0.12, 0.25)).normalize();
    const largo = radio * (0.55 + rnd() * 0.5) * grueso, ancho = entre(0.75, 1.15);
    const escarcha = dir.y > 0.35 && rnd() < 0.3;
    A.lista.push({ p: base.addScaledVector(dir, largo / 2), q: new T.Quaternion().setFromUnitVectors(eje, dir), s: vec(ancho, largo, ancho), c: escarcha ? M.C.escarcha : elegir(M.C.aguja) });
  }
  for (let i = 0; i < L / 11; i++) { // copos de nieve posados arriba
    const u = rnd(); curva.getPointAt(u, P);
    A.nieve.push({ p: P.clone().add(vec(entre(-5, 5), radio * entre(0.45, 0.85), entre(-2, radio * 0.6))), q: giro(rnd(), rnd() * 6, rnd()), s: vec(entre(2.6, 6.2), entre(1.2, 2.6), entre(2.4, 5)) });
  }
  if (nucleo) tubo(G.deco, puntos, radio * 0.3, M.follaje, { cerrado });
  return curva;
}
function sembrarAgujas(G, M, A) {
  instancias(G.deco, new T.ConeGeometry(1, 1, 5, 1, true), M.aguja, A.lista);
  instancias(G.deco, new T.IcosahedronGeometry(1, 2), M.nieve, A.nieve);
}
function esferaColgante(G, M, x, y, largo, r, mat, z) {
  const g = G.deco, c = F(x, y + largo + r, z);
  cilindro(g, F(x, y, z - 3), F(x, y + largo - 1, z), 0.7, 0.7, M.oro, 6);
  cilindro(g, F(x, y + largo + 2.4, z), F(x, y + largo - 3, z), r * 0.34, r * 0.3, M.oroClaro, 14);
  bola(g, c, r, mat, { seg: 40 });
}
function lazo(G, M, x, y, e, z) {
  const g = G.deco;
  const pieza = (dibujar, z0, z1, bisel, mat, rotY = 0) => {
    const s = new T.Shape();
    const P = (px, py) => [x + px * e, -(y + py * e)];
    dibujar({ m: (a, b) => s.moveTo(...P(a, b)), l: (a, b) => s.lineTo(...P(a, b)), c: (a, b, c, d, f, h) => s.bezierCurveTo(...P(a, b), ...P(c, d), ...P(f, h)) });
    const geo = extruir(s, z0, z1, bisel, { seg: 6, curvas: 24 });
    if (rotY) geo.translate(-x, y, -(z0 + z1) / 2).rotateY(rotY).translate(x, -y, (z0 + z1) / 2);
    return poner(g, geo, mat);
  };
  for (const s of [-1, 1]) {
    pieza((p) => { p.m(s * 4, 5); p.c(s * 10, 18, s * 18, 26, s * 24, 42); p.l(s * 15, 38); p.l(s * 9, 47); p.c(s * 6, 30, s * 0, 18, -s * 3, 8); }, z - 4, z + 3 * e, 2 * e, M.terciopelo, -s * 0.25);
    const bucle = (p) => { p.m(0, -1); p.c(s * 16, -25, s * 47, -27, s * 45, -5); p.c(s * 43, 15, s * 15, 12, 0, 2); };
    pieza(bucle, z, z + 15 * e, 4.6 * e, M.terciopelo, s * 0.3);
    pieza((p) => { p.m(s * 9, -3); p.c(s * 18, -15, s * 34, -17, s * 35, -6); p.c(s * 33, 2, s * 19, 2, s * 9, -1); }, z + 12 * e, z + 16.2 * e, 1.6 * e, M.terciopeloOsc, s * 0.3);
    const borde = []; const curva = new T.CubicBezierCurve3(vec(0, 1, 0), vec(s * 16, 25, 0), vec(s * 47, 27, 0), vec(s * 45, 5, 0)), curva2 = new T.CubicBezierCurve3(vec(s * 45, 5, 0), vec(s * 43, -15, 0), vec(s * 15, -12, 0), vec(0, -2, 0));
    for (const c of [curva, curva2]) for (let i = 0; i <= 24; i++) { const q = c.getPoint(i / 24); const v = vec(q.x * e, q.y * e, 0).applyAxisAngle(vec(0, 1, 0), s * 0.3); borde.push(vec(x + v.x, -y + v.y, z + 7.5 * e + v.z + 0.5)); }
    const geoBorde = new T.TubeGeometry(new T.CatmullRomCurve3(borde), 120, 0.95 * e + 0.35, 8, false); poner(g, geoBorde, M.oro);
  }
  bola(g, F(x, y, z + 12 * e), 10 * e, M.terciopelo, { sx: 1, sy: 0.95, sz: 0.85, seg: 28 });
}
function adornosTecho(G, M, A, D) {
  const izq = [0, 0.25, 0.5, 0.75, 1].map((f) => [36 + 404 * f, 556 - 380 * f]);
  const nudos = [...izq, ...izq.slice(0, -1).reverse().map(([x, y]) => [880 - x, y])];
  const puntos = [];
  nudos.forEach(([x, y], i) => { if (i) { const [a, b] = nudos[i - 1]; puntos.push(F((a + x) / 2, (b + y) / 2 + 11, 52)); } puntos.push(F(x, y, 46)); });
  const curva = guirnalda(G, M, A, puntos, 17, 7.5);
  nudos.slice(0, -1).forEach(([ax, ay], i) => { if (i === 3 || i === 4) return; const [bx, by] = nudos[i + 1]; esferaColgante(G, M, (ax + bx) / 2, (ay + by) / 2 + 13, 8 + (i % 2) * 8, 10.5, M.esferas[[0, 1, 2, 0, 0, 2, 1, 0][i]], 56); });
  [1, 3, 5, 7].forEach((i) => { const [x, y] = nudos[i]; for (let k = 0; k < 3; k++) bola(G.deco, F(x + [-5, 5, 0][k], y + [1, 3, -6][k], 66), 5.2, M.baya, { seg: 18 }); bola(G.deco, F(x - 13, y + 8, 62), 6.5, M.pina, { sy: 1.5, seg: 10 }); });
  [2, 6].forEach((i) => lazo(G, M, nudos[i][0], nudos[i][1] + 3, 0.5, 60));
  lazo(G, M, 42, 560, 1.02, 54); lazo(G, M, 838, 560, 1.02, 54);
  miniLuces(G, M, D, curva, 15, 15);
}
function miniLuces(G, M, D, curva, paso, radio) {
  const L = curva.getLength(), P = new T.Vector3();
  for (let l = paso / 2; l < L; l += paso) {
    curva.getPointAt(l / L, P);
    const p = P.clone().add(vec(entre(-6, 6), entre(-8, 8), radio * entre(0.7, 1.05)));
    const [u, v] = proyectar(p);
    if (Math.abs(u - 440) < 32 && v < 206) continue;
    foco(G, M, D, p, rnd() < 0.68 ? 0 : 1, true);
  }
}
function foco(G, M, D, p, c, mini = false) {
  const centro = mini ? p : p.clone().add(vec(0, -7, 0));
  if (!mini) cilindro(G.deco, p.clone().add(vec(0, 3, 0)), p.clone().add(vec(0, -2.5, 0)), 3.1, 2.6, M.oroMate, 10);
  bola(G.deco, centro, mini ? 2.7 : 5.2, M.focos[c], { sy: mini ? 1.2 : 1.5, seg: 14, sombra: !mini });
  const [x, y] = proyectar(centro); D.luces.push([+x.toFixed(1), +y.toFixed(1), c, mini ? 1 : 0]);
}
const colorFoco = () => { const r = rnd(); return r < 0.36 ? 0 : r < 0.62 ? 1 : r < 0.76 ? 2 : r < 0.88 ? 3 : 4; };
function tiras(G, M, D) { // focos grandes: techo, columnas, arco de la puerta y base
  const colgar = (nudos, comba, z) => { const out = []; nudos.forEach(([x, y], i) => { if (i) { const [a, b] = nudos[i - 1]; out.push(F((a + x) / 2, (b + y) / 2 + comba, z + 2)); } out.push(F(x, y, z)); }); return out; };
  const recta = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
  const tira = (puntos, n, saltar) => {
    const curva = tubo(G.deco, puntos, 0.9, M.cable, { seg: 400, lados: 6, sombra: false }), P = new T.Vector3();
    for (let i = 0; i < n; i++) { curva.getPointAt((i + 0.5) / n, P); const [x, y] = proyectar(P); if (saltar && saltar(x, y)) continue; foco(G, M, D, P.clone(), colorFoco()); }
  };
  tira(colgar([...recta([26, 566], [440, 170], 8), ...recta([440, 170], [854, 566], 8).slice(1)], 17, 62), 40, (x) => Math.abs(x - 440) < 52);
  tira(colgar(Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (Math.PI * i) / 8; return [440 + Math.cos(a) * 194, 1126 - Math.sin(a) * 128]; }), 8, 38), 15, (x, y) => y > 1100);
  tira(colgar(recta([20, 1548], [900, 1548], 11), 15, 44), 30);
  for (const cx of [60, 820]) {
    const pts = []; for (let y = 648; y <= 1368; y += 6) { const a = (y - 648) / 30; pts.push(F(cx + Math.sin(a) * 18.5, y + 3, 12 + Math.cos(a) * 18.5)); }
    const curva = tubo(G.deco, pts, 0.85, M.cable, { seg: 600, lados: 6, sombra: false }), P = new T.Vector3();
    for (let i = 0; i < 26; i++) { curva.getPointAt((i + 0.5) / 26, P); if (P.z < 8) continue; foco(G, M, D, P.clone().add(vec(0, 3.5, 2)), colorFoco(), true); }
  }
}
function corona(G, M, A, D) {
  const g = G.deco, cx = 440, cy = 324;
  bloque(g, cx - 4, 168, 8, 90, 18, 22, M.terciopelo, 1.4, 1.5);
  const anillo = Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return F(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68, 25); });
  guirnalda(G, M, A, anillo, 24, 13, { cerrado: true });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.42;
    for (let k = 0; k < 3; k++) bola(g, F(cx + Math.cos(a) * 70 + (k - 1) * 6.4, cy + Math.sin(a) * 70 + (k === 1 ? -5 : 2), 42), 4.6, M.baya, { seg: 18 });
  }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 1.25; bola(g, F(cx + Math.cos(a) * 72, cy + Math.sin(a) * 72, 42), 7, M.esferas[i % 2 ? 1 : 3], { seg: 28 }); }
  // medallón de las iniciales (las letras las pone la página)
  const redondo = (r, z0, z1, mat, bisel) => { const s = new T.Shape(); s.absarc(cx, -cy, r, 0, Math.PI * 2, false); return poner(g, extruir(s, z0, z1, bisel, { curvas: 64 }), mat); };
  redondo(55, 30, 46, M.campo, 5);
  const aro = (r, t, z, mat) => tubo(g, Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * Math.PI * 2; return F(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z); }), t, mat, { cerrado: true, seg: 200, lados: 12 });
  aro(55, 3.4, 45, M.oro); aro(46.5, 1.1, 47, M.oroClaro);
  const cuentas = []; for (let i = 0; i < 56; i++) { const a = (i / 56) * Math.PI * 2; cuentas.push({ p: F(cx + Math.cos(a) * 50.8, cy + Math.sin(a) * 50.8, 46.4) }); }
  instancias(g, new T.SphereGeometry(1.5, 10, 8), M.oroClaro, cuentas);
  lazo(G, M, cx, 251, 0.92, 38);
  const c = F(cx, cy, 46), [mx, my] = proyectar(c);
  D.medallon = [+mx.toFixed(1), +my.toFixed(1), 46];
}
function estrella(G, M, D) {
  const g = G.deco, cx = 440, cy = 124;
  const punta = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; });
  poner(g, extruir(poli(punta(34, 14.5)), 24, 40, 5.5, { seg: 2 }), M.oroClaro);
  poner(g, extruir(poli(punta(21, 9)), 36, 47, 4.5, { seg: 1 }), M.oro);
  bola(g, F(cx, cy, 47), 4.6, M.destello, { seg: 16, sombra: false });
  cilindro(g, F(cx, 152, 26), F(cx, 168, 24), 5, 7, M.oro, 16);
  D.estrella = [cx, cy];
}
function adornosPuerta(G, M, A, D) {
  const g = G.deco, cx = 440, cy = 1128;
  const pts = []; for (let a = 146; a >= 34; a -= 8) { const t = (a * Math.PI) / 180; pts.push(F(cx + 188 * Math.cos(t), cy - 120 * Math.sin(t), 26)); }
  const curva = guirnalda(G, M, A, pts, 14, 7.5);
  const cristal = new T.OctahedronGeometry(1, 0);
  for (const a of [47, 63, 77, 103, 117, 133]) {
    const t = (a * Math.PI) / 180, x = cx + 188 * Math.cos(t), y = cy - 120 * Math.sin(t) + 8, l = 10 + (1 - Math.abs(90 - a) / 45) * 14;
    cilindro(g, F(x, y, 30), F(x, y + l, 32), 0.55, 0.55, M.oro, 6);
    const geo = cristal.clone(); geo.scale(6, 12.5, 6); const p = F(x, y + l + 11, 32); geo.translate(p.x, p.y, p.z); poner(g, geo, M.hielo, { comp: false });
    bola(g, F(x, y + l, 32), 2.4, M.oroClaro, { seg: 10 });
  }
  for (const a of [130, 50]) { const t = (a * Math.PI) / 180; esferaColgante(G, M, cx + 190 * Math.cos(t), cy - 120 * Math.sin(t) + 9, 7, 8.5, M.esferas[1], 40); }
  for (const a of [140, 112, 68, 40]) { const t = (a * Math.PI) / 180; for (let k = 0; k < 3; k++) bola(g, F(cx + 188 * Math.cos(t) + [-4, 4, 0][k], cy - 120 * Math.sin(t) + [1, 2, -5][k], 40), 4.2, M.baya, { seg: 14 }); }
  lazo(G, M, cx, 1006, 0.78, 36);
  miniLuces(G, M, D, curva, 13, 13);
  // candelabros dorados sobre las columnas delgadas
  for (const bx of [255, 625]) {
    const y = 1137, P = (dx, dy, dz = 0) => F(bx + dx * 1.2, y + dy * 1.22, 24 + dz);
    cilindro(g, P(0, 0), P(0, -9), 10, 3.4, M.oro, 24); cilindro(g, P(0, -8), P(0, -50), 2.6, 2.2, M.oro, 14);
    bola(g, P(0, -24), 5, M.oroClaro, { sy: 0.85 });
    for (const s of [-1, 1]) tubo(g, [P(0, -25), P(s * 9, -26), P(s * 17, -33), P(s * 18, -43)], 2, M.oro, { lados: 10 });
    for (const [dx, dy] of [[-18, -43], [0, -50], [18, -43]]) {
      cilindro(g, P(dx, dy + 1), P(dx, dy - 4), 3.4, 7, M.oro, 18);
      cilindro(g, P(dx, dy - 3.5), P(dx, dy - 21), 3.4, 3.4, M.cera, 16);
      const [fx, fy] = proyectar(P(dx, dy - 22)); D.llamas.push([+fx.toFixed(1), +fy.toFixed(1)]);
    }
  }
}
function pino(G, M, A, D, cx, base, alto, z) {
  const g = G.deco;
  const perfil = [[13, 0], [17, 3], [9, 8], [10, 13], [22, 30], [26, 36], [26, 40], [23, 43]].map(([r, h]) => new T.Vector2(r * 1.05, h));
  const urna = new T.LatheGeometry(perfil, 48), c = F(cx, base, z); urna.translate(c.x, c.y, c.z); poner(g, urna, M.oro, { comp: false });
  poner(g, new T.TorusGeometry(26.5, 2.2, 10, 48).rotateX(Math.PI / 2).translate(c.x, c.y + 37, c.z), M.oroClaro, { comp: false });
  const y0 = base - 41, eje = vec(0, 1, 0);
  const radio = (t) => (alto * 0.34 * (1 - t) + 3.5) * (0.74 + 0.38 * (1 - ((t * 5.2) % 1)));
  for (let i = 0; i < 3800; i++) {
    const t = Math.pow(rnd(), 1.15), a = rnd() * Math.PI * 2, R = radio(t) * (0.42 + rnd() * 0.5);
    const p = F(cx + Math.cos(a) * R, y0 - t * alto, z + Math.sin(a) * R);
    const dir = vec(Math.cos(a), entre(-0.65, 0.15), Math.sin(a)).normalize(), largo = entre(9, 17) * (1 - t * 0.45);
    A.lista.push({ p: p.addScaledVector(dir, largo / 2), q: new T.Quaternion().setFromUnitVectors(eje, dir), s: vec(1.1, largo, 1.1), c: rnd() < 0.17 ? M.C.escarcha : elegir(M.C.aguja) });
  }
  const cono = new T.ConeGeometry(alto * 0.2, alto * 0.94, 24); const m = F(cx, y0 - alto * 0.47, z); cono.translate(m.x, m.y, m.z); poner(g, cono, M.follaje, { comp: false });
  for (let i = 0; i < 40; i++) { // nieve en las ramas
    const t = rnd() * 0.9, a = entre(-0.3, Math.PI + 0.3), R = radio(t) * 0.88;
    A.nieve.push({ p: F(cx + Math.cos(a) * R, y0 - t * alto - 4, z + Math.sin(a) * R), q: giro(rnd(), rnd() * 6, rnd()), s: vec(entre(3, 7), entre(1.4, 2.8), entre(3, 6)) });
  }
  for (let i = 0; i < 13; i++) {
    const t = 0.06 + (i / 13) * 0.82, a = Math.PI * (0.08 + ((i * 0.37) % 0.84)), R = radio(t) * 1.02;
    const p = F(cx + Math.cos(a) * R, y0 - t * alto, z + Math.sin(a) * R + 3);
    if (i % 3 === 2) foco(G, M, D, p, 0, true); else bola(g, p, 5, M.esferas[i % 3 === 0 ? 0 : 1], { seg: 20 });
    foco(G, M, D, F(cx - Math.cos(a) * R * 0.7, y0 - (t + 0.05) * alto, z + radio(t + 0.05) * 0.92), i % 4 === 1 ? 2 : 0, true);
  }
  const s = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? 6 : 14; return [cx + Math.cos(a) * k, y0 - alto - 6 + Math.sin(a) * k]; });
  poner(g, extruir(poli(s), z - 3, z + 5, 2.4, { seg: 2 }), M.oroClaro);
}
function farol(G, M, D, x, base, z) {
  const g = G.deco, P = (dx, dy, dz = 0) => F(x + dx, base + dy, z + dz);
  cilindro(g, P(0, 6), P(0, -16), 17, 11, M.hierro, 20); cilindro(g, P(0, -16), P(0, -272), 5.6, 3.8, M.hierro, 20);
  for (const [dy, r] of [[-16, 11], [-62, 7.6], [-196, 6.2], [-262, 6]]) bola(g, P(0, dy), r, M.oro, { sy: 0.42 });
  cilindro(g, P(0, -272), P(0, -281), 7, 17, M.hierro, 4);
  const vidrio = new T.CylinderGeometry(18, 13, 30, 4, 1, false).rotateY(Math.PI / 4), c = P(0, -296); vidrio.translate(c.x, c.y, c.z); poner(g, vidrio, M.farol, { comp: false, sombra: false });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cilindro(g, P(dx * 9.4, -280.5, dz * 9.4), P(dx * 13, -311.5, dz * 13), 1.5, 1.5, M.hierro, 8);
  const techo = new T.ConeGeometry(28, 24, 4).rotateY(Math.PI / 4), t = P(0, -323); techo.translate(t.x, t.y, t.z); poner(g, techo, M.hierro, { comp: false });
  bola(g, P(0, -337), 5.5, M.oro);
  bola(g, P(0, -329), 17, M.nieve, { sy: 0.38, sz: 0.9 });
  const [fx, fy] = proyectar(P(0, -296)); D.faroles.push([+fx.toFixed(1), +fy.toFixed(1)]);
}
function sueloNevado(G, M) {
  const nx = 300, nz = 110, geo = new T.PlaneGeometry(1, 1, nx, nz), p = geo.attributes.position, colores = new Float32Array(p.count * 4);
  const altura = (x, z) => {
    const lados = Math.max(0, Math.abs(x - 440) - 430);
    const frente = z > 0 ? Math.pow(z / 230, 2) * 62 : 0;
    return 1550 + lados * 0.085 + frente - (fbm(x / 120, z / 90) - 0.5) * 17 - suave(60, 0, Math.abs(z - 46)) * suave(520, 380, Math.abs(x - 440)) * 5;
  };
  for (let i = 0; i < p.count; i++) {
    const x = -360 + (p.getX(i) + 0.5) * 1720, z = 230 - (p.getY(i) + 0.5) * 450;
    const y = altura(x, z), pos = V(x, y, z); p.setXYZ(i, pos.x, pos.y, pos.z);
    const [u, v] = proyectar(pos);
    const lejos = Math.hypot((u - 500) / 735, Math.max(0, v - 1552) / 150) + (fbm(u / 85, v / 34) - 0.5) * 0.34;
    const a = suave(1.04, 0.66, lejos) * suave(-212, -50, z) * suave(1728, 1690, v);
    colores.set([1, 1, 1, a], i * 4);
  }
  geo.setAttribute('color', new T.BufferAttribute(colores, 4));
  geo.computeVertexNormals();
  if (geo.attributes.normal.getY(Math.floor(p.count / 2)) < 0) { const idx = geo.index.array; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 2]; idx[i + 2] = t; } geo.computeVertexNormals(); }
  const mat = M.nieve.clone(); mat.vertexColors = true; mat.transparent = true;
  poner(G.deco, geo, mat, { comp: false });
  const destellos = [];
  for (let i = 0; i < 150; i++) { const x = entre(-100, 1100), z = entre(-20, 150), pos = V(x, altura(x, z) - 1.2, z); const [u, v] = proyectar(pos); if (v > 1655) continue; destellos.push({ p: pos, s: vec(1, 1, 1).multiplyScalar(entre(0.35, 1.15)), q: giro(rnd() * 3, rnd() * 3, 0) }); }
  instancias(G.deco, new T.OctahedronGeometry(1.1, 0), M.destello, destellos, { sombra: false });
  // montoncitos de nieve al pie de la casa y de los faroles
  for (const [x, z, rx, ry] of [[92, 40, 54, 13], [128, 52, 30, 10], [792, 40, 48, 12], [748, 48, 28, 8], [-150, 38, 40, 17], [1150, -48, 42, 18], [2, 72, 46, 13], [892, 22, 44, 13]]) monton(G, M, x, altura(x, z) + 3, z, rx, ry);
}

function monton(G, M, x, y, z, rx, ry) { // montoncito de nieve irregular
  const geo = new T.SphereGeometry(1, 48, 28), p = geo.attributes.position, c = F(x, y, z);
  for (let i = 0; i < p.count; i++) { const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), k = 1 + (fbm(px * 2.6 + x, pz * 2.6 + py * 2) - 0.5) * 0.62; p.setXYZ(i, c.x + px * rx * k, c.y + Math.max(-0.25, py) * ry * k * 1.25, c.z + pz * rx * 0.6 * k); }
  geo.computeVertexNormals(); poner(G.deco, geo, M.nieve, { comp: false });
}

/* =====================================================================
   Escena, luces y render por acumulación (sombras suaves y oclusión)
   ===================================================================== */
function construir(tema) {
  semilla = 7;
  const M = materiales(tema), G = { base: new T.Group(), frentes: new T.Group(), deco: new T.Group() };
  const D = { luces: [], llamas: [], faroles: [], medallon: null, estrella: null };
  const A = crearAgujas();
  fachada(G, M); cavidades(G, M); marcos(G, M); gablete(G, M); techo(G, M); ladoDerecho(G, M); chimenea(G, M); columnas(G, M); abanico(G, M);
  frentes(G, M);
  nieveFrontal(G, M); adornosTecho(G, M, A, D); corona(G, M, A, D); estrella(G, M, D); adornosPuerta(G, M, A, D); tiras(G, M, D);
  pino(G, M, A, D, 4, 1566, 186, 56); pino(G, M, A, D, 892, 1540, 172, 4);
  farol(G, M, D, -150, 1584, 26); farol(G, M, D, 1150, 1566, -60);
  sembrarAgujas(G, M, A); sueloNevado(G, M);
  // cada capa usa sus propios materiales, para poder ocultarla sin afectar a las demás
  for (const grupo of Object.values(G)) { const copias = new Map(); grupo.traverse((o) => { if (!o.isMesh) return; if (!copias.has(o.material)) copias.set(o.material, o.material.clone()); o.material = copias.get(o.material); }); }
  return { M, G, D };
}
function entorno(renderer, C) {
  const s = new T.Scene(), e = C.ambiente;
  s.add(new T.Mesh(new T.SphereGeometry(100, 64, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { a: { value: new T.Color(e.arriba) }, b: { value: new T.Color(e.medio) }, c: { value: new T.Color(e.abajo) } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a, b, c; varying vec3 p; void main(){ float h = normalize(p).y; vec3 col = h > 0.0 ? mix(b, a, pow(h, 0.55)) : mix(b, c, pow(-h, 0.45)); gl_FragColor = vec4(col, 1.0); }'
  })));
  const panel = (color, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#FFE0B0', 7, -52, 34, 50, 36, 44);
  panel('#FFFFFF', 5, 6, 70, 30, 44, 18);
  panel('#BFD2FF', 3.2, 66, 16, 40, 12, 64);
  panel('#FF86CC', 1.7, 74, 6, -24, 18, 42);
  panel('#FFC476', 3.5, -20, -12, 80, 60, 7);
  for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; panel(i % 3 ? '#FFC670' : '#FF9AD8', 6, Math.cos(a) * 90, -4 + Math.sin(i * 7.3) * 14, Math.sin(a) * 90, 3.2, 3.2); }
  const pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(s, 0.015).texture; pm.dispose(); return tex;
}
const CAJA = new T.Box3(new T.Vector3(-380, -1770, -480), new T.Vector3(1380, 40, 250)), CENTRO = new T.Vector3(500, -865, -115);
function orientar(luz, dir) {
  luz.position.copy(CENTRO).addScaledVector(dir, 3200); luz.target.position.copy(CENTRO); luz.target.updateMatrixWorld();
  const cam = luz.shadow.camera; cam.position.copy(luz.position); cam.lookAt(CENTRO); cam.updateMatrixWorld();
  const inv = new T.Matrix4().copy(cam.matrixWorld).invert(), min = new T.Vector3(Infinity, Infinity, Infinity), max = min.clone().negate(), p = new T.Vector3();
  for (let i = 0; i < 8; i++) { p.set(i & 1 ? CAJA.max.x : CAJA.min.x, i & 2 ? CAJA.max.y : CAJA.min.y, i & 4 ? CAJA.max.z : CAJA.min.z).applyMatrix4(inv); min.min(p); max.max(p); }
  Object.assign(cam, { left: min.x, right: max.x, bottom: min.y, top: max.y, near: Math.max(1, -max.z - 20), far: -min.z + 20 }); cam.updateProjectionMatrix();
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const sombreador = (fragmentShader, uniforms, extra = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: `varying vec2 vUv; ${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, ...extra });
const FINAL = `
uniform sampler2D acum, b0, b1, b2, b3; uniform float fuerza, exposicion;
vec3 neutro(vec3 c){ const float inicio = 0.76, desat = 0.15; float x = min(c.r, min(c.g, c.b)); float off = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= off; float pico = max(c.r, max(c.g, c.b)); if (pico < inicio) return c; float d = 1.0 - inicio; float np = 1.0 - d * d / (pico + d - inicio); c *= np / pico; float g = 1.0 - 1.0 / (desat * (pico - np) + 1.0); return mix(c, vec3(np), g); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main(){
  vec4 a = texture2D(acum, vUv);
  vec3 luz = fuerza * (texture2D(b0, vUv).rgb * 0.5 + texture2D(b1, vUv).rgb * 0.34 + texture2D(b2, vUv).rgb * 0.24 + texture2D(b3, vUv).rgb * 0.18);
  float al = a.a + (1.0 - a.a) * clamp(max(luz.r, max(luz.g, luz.b)) * 0.9, 0.0, 1.0);
  if (al < 0.002) { gl_FragColor = vec4(0.0); return; }
  vec3 c = srgb(clamp(neutro((a.rgb + luz) / al * exposicion), 0.0, 1.0));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * al, al);
}`;

let motor = null;
function obtenerMotor() {
  if (motor) return motor;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.toneMapping = T.NoToneMapping;
  motor = renderer; return motor;
}
export function informacion() {
  const gl = obtenerMotor().getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
  return { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), flotante: !!gl.getExtension('EXT_float_blend'), maxTextura: gl.getParameter(gl.MAX_TEXTURE_SIZE) };
}
export async function renderizar({ tema = 'noche', capa = 'fondo', muestras = 128, escala = 1.2, sombras = 3072 } = {}) {
  const renderer = obtenerMotor(), vista = capa === 'cajones' ? VISTA_CAJONES : VISTA;
  const W = Math.round((vista.x1 - vista.x0) * escala), H = Math.round((vista.y1 - vista.y0) * escala);
  renderer.setSize(W, H, false);
  const { M, G, D } = construir(tema), C = M.C;
  const escena = new T.Scene(), ambiente = entorno(renderer, C);
  Object.values(G).forEach((g) => escena.add(g));
  escena.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.envMap = ambiente; }); // así cada material usa su propia intensidad
  // qué se ve en cada capa: «tapa» oculta lo que queda detrás; «sombra» no se ve pero sí proyecta sombra
  const modos = { fondo: { base: 'ver', frentes: 'no', deco: 'sombra' }, cajones: { base: 'sombra', frentes: 'ver', deco: 'sombra' }, adornos: { base: 'tapa', frentes: 'tapa', deco: 'ver' } }[capa];
  for (const [nombre, grupo] of Object.entries(G)) {
    const modo = modos[nombre]; grupo.visible = modo !== 'no';
    grupo.traverse((o) => { if (!o.isMesh || modo === 'ver') return; o.material.colorWrite = false; o.material.depthWrite = modo === 'tapa'; if (modo === 'tapa') o.renderOrder = -10; });
  }
  const direccional = ([color, i], conSombra) => {
    const l = new T.DirectionalLight(color, i);
    if (conSombra) { l.castShadow = true; l.shadow.mapSize.set(sombras, sombras); l.shadow.bias = -0.00025; l.shadow.normalBias = 1.1; }
    escena.add(l, l.target); return l;
  };
  const cielo = direccional(C.cielo, true), llave = direccional(C.llave, true), contra = direccional(C.contra, false), relleno = direccional(C.relleno, false);
  orientar(contra, new T.Vector3(0.93, 0.34, -0.12).normalize()); orientar(relleno, new T.Vector3(-0.9, -0.05, 0.42).normalize());
  const punto = (color, i, x, y, z) => { const l = new T.PointLight(color, i * C.brillo, 0, 2); l.position.copy(F(x, y, z)); escena.add(l); };
  punto('#FFB864', 9000, 440, 1092, 62); punto('#FFAE58', 6000, 440, 1330, 110);
  punto('#FFC26E', 26000, -150, 1290, 62); punto('#FFC26E', 24000, 1150, 1272, -22);
  punto('#FFB45A', 3800, 255, 1068, 52); punto('#FFB45A', 3800, 625, 1068, 52);
  punto('#FFB45A', 15000, 905, 860, -190); punto('#FFB45A', 13000, 905, 1180, -190);
  punto('#FFD79A', 8000, 440, 250, 150); punto('#FFA04A', 12000, 440, 1520, 140);

  const camara = camaraPara(vista), proy = camara.projectionMatrix.clone();
  const flotante = renderer.getContext().getExtension('EXT_float_blend') ? T.FloatType : T.HalfFloatType;
  const rtMuestra = new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: true });
  const rtAcum = new T.WebGLRenderTarget(W, H, { type: flotante, depthBuffer: false });
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)), quadEscena = new T.Scene().add(quad);
  quad.frustumCulled = false;
  const pasar = (mat, destino, limpiar = true) => { quad.material = mat; renderer.setRenderTarget(destino); renderer.autoClear = limpiar; renderer.render(quadEscena, quadCam); renderer.autoClear = true; };
  const mezcla = sombreador('uniform sampler2D t; void main(){ vec4 c = texture2D(t, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = clamp(c, 0.0, 40.0); }', { t: { value: rtMuestra.texture } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.ConstantAlphaFactor, blendDst: T.OneMinusConstantAlphaFactor, blendAlpha: 1 });
  const eje = new T.Vector3(-0.08, 0.7, 0.71).normalize(), e1 = new T.Vector3(1, 0, 0).addScaledVector(eje, -eje.x).normalize(), e2 = new T.Vector3().crossVectors(eje, e1);
  const base = new T.Vector3(-0.56, 0.56, 0.61).normalize(), dir = new T.Vector3(), pixel = new (flotante === T.FloatType ? Float32Array : Uint16Array)(4);
  renderer.setClearColor(0x000000, 0);
  for (let i = 0; i < muestras; i++) {
    const n = i + 1;
    camara.projectionMatrix.copy(proy);
    camara.projectionMatrix.elements[8] += ((halton(n, 2) - 0.5) * 2) / W;
    camara.projectionMatrix.elements[9] += ((halton(n, 3) - 0.5) * 2) / H;
    const r = Math.sqrt(halton(n, 5)), f = 2 * Math.PI * halton(n, 7);
    dir.set(0, 0, 0).addScaledVector(e1, r * Math.cos(f)).addScaledVector(e2, r * Math.sin(f)).addScaledVector(eje, Math.sqrt(Math.max(0, 1 - r * r))).normalize();
    orientar(cielo, dir);
    const r2 = Math.sqrt(halton(n, 11)) * 0.13, f2 = 2 * Math.PI * halton(n, 13);
    dir.copy(base).add(new T.Vector3(r2 * Math.cos(f2), r2 * Math.sin(f2), r2 * Math.sin(f2) * 0.4)).normalize();
    orientar(llave, dir);
    renderer.setRenderTarget(rtMuestra); renderer.render(escena, camara);
    mezcla.blendAlpha = 1 / n; pasar(mezcla, rtAcum, false);
    if (n % 4 === 0) { renderer.readRenderTargetPixels(rtAcum, 0, 0, 1, 1, pixel); await new Promise((ok) => setTimeout(ok, 0)); }
  }
  // resplandor: solo lo que brilla de verdad
  const niveles = [];
  const brillante = sombreador('uniform sampler2D t; void main(){ vec3 c = texture2D(t, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(l - 1.55, 0.0) / max(l, 0.0001), 1.0); }', { t: { value: rtAcum.texture } });
  const desenfocar = sombreador('uniform sampler2D t; uniform vec2 d; void main(){ vec3 s = texture2D(t, vUv).rgb * 0.227; float w[4] = float[4](0.1946, 0.1216, 0.054, 0.0162); for (int i = 0; i < 4; i++) { vec2 o = d * float(i + 1); s += (texture2D(t, vUv + o).rgb + texture2D(t, vUv - o).rgb) * w[i]; } gl_FragColor = vec4(s, 1.0); }', { t: { value: null }, d: { value: new T.Vector2() } });
  let previo = rtAcum;
  for (let k = 0; k < 4; k++) {
    const w = Math.max(2, W >> (k + 1)), h = Math.max(2, H >> (k + 1));
    const a = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false }), b = a.clone();
    brillante.uniforms.t.value = previo.texture;
    if (k === 0) pasar(brillante, a);
    else { desenfocar.uniforms.t.value = previo.texture; desenfocar.uniforms.d.value.set(0, 0); pasar(desenfocar, a); }
    desenfocar.uniforms.t.value = a.texture; desenfocar.uniforms.d.value.set(1.3 / w, 0); pasar(desenfocar, b);
    desenfocar.uniforms.t.value = b.texture; desenfocar.uniforms.d.value.set(0, 1.3 / h); pasar(desenfocar, a);
    niveles.push(a); previo = a; b.dispose();
  }
  const final = sombreador(FINAL, { acum: { value: rtAcum.texture }, b0: { value: niveles[0].texture }, b1: { value: niveles[1].texture }, b2: { value: niveles[2].texture }, b3: { value: niveles[3].texture }, fuerza: { value: capa === 'cajones' ? 0.12 : tema === 'noche' ? 0.75 : 0.25 }, exposicion: { value: C.exposicion } }, { blending: T.NoBlending });
  pasar(final, null);
  const png = renderer.domElement.toDataURL('image/png');
  [rtMuestra, rtAcum, ...niveles].forEach((r) => r.dispose());
  ambiente.dispose();
  escena.traverse((o) => { o.geometry?.dispose(); if (o.material) o.material.dispose(); if (o.isLight) o.dispose?.(); });
  return { png, datos: D, ancho: W, alto: H };
}
