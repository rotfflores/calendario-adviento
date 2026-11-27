// =====================================================================
//  REGALOS 3D del calendario (three.js) — modelos hechos con código.
//  Se compila a vendor/regalos3d.js con:
//    npx esbuild src/regalos3d.js --bundle --minify --format=iife --target=es2020 --outfile=vendor/regalos3d.js
//  Uso desde la página: Regalos3D.montar(contenedor, 'oso', { envuelto: true, para, de, anio })
//  Modelos: oso, ramo, globo, esferaNieve, taza, arbol, avion, esfera, corazon, vela, pinata, casaJengibre, dulces, estrella
// =====================================================================
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const P = { crema: '#F4ECE1', arena: '#E8DCCB', latte: '#CDB49A', cacao: '#5A4636', oro: '#D2AE6D', rosa: '#E2B9B1', rosaViejo: '#C98B8B', salvia: '#9AAA8C', blanco: '#FFFDF8', rojo: '#B8323F' };

/* ---------- materiales y utilidades ---------- */
const estandar = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const fisico = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.5, ...o });
const oro = () => estandar(P.oro, { metalness: 1, roughness: 0.26 });
const sombra = (m) => { m.castShadow = true; m.receiveShadow = true; return m; };
const azar = (a, b) => a + Math.random() * (b - a);

function lienzo(w, h, pintar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  pintar(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function texturaRuido(repetir = 6) {
  const t = lienzo(256, 256, (x, w, h) => {
    const img = x.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) { const v = 120 + Math.random() * 135; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
  });
  t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repetir, repetir);
  return t;
}
let TEX_BRILLO = null, TEX_HUMO = null;
const brillo = () => TEX_BRILLO || (TEX_BRILLO = lienzo(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,238,200,.85)'); g.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
const humo = () => TEX_HUMO || (TEX_HUMO = lienzo(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
const felpa = (color, brilloColor = '#FFF1DE') => fisico(color, { roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: new T.Color(brilloColor), bumpMap: texturaRuido(7), bumpScale: 2.2 });
function texturaRayas(colores) {
  const t = lienzo(256, 256, (x, w, h) => { const paso = 32; for (let i = -h; i < w + h; i += paso) { x.fillStyle = colores[(i / paso + 100) % colores.length | 0]; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + paso, 0); x.lineTo(i + paso - h, h); x.lineTo(i - h, h); x.fill(); } });
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); return t;
}
function texturaFlecos(colores) {
  const t = lienzo(512, 512, (x, w, h) => {
    const banda = 46;
    for (let y = 0, i = 0; y < h + banda; y += banda, i++) {
      x.fillStyle = colores[i % colores.length]; x.fillRect(0, y, w, banda);
      x.fillStyle = 'rgba(255,255,255,.2)'; for (let k = 0; k < w; k += 6) x.fillRect(k, y, 2, banda * 0.82);
      x.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 3; k < w; k += 6) x.fillRect(k, y + banda * 0.5, 1.5, banda * 0.5);
      x.fillStyle = 'rgba(0,0,0,.2)'; for (let k = 0; k < w; k += 12) { x.beginPath(); x.moveTo(k, y + banda); x.lineTo(k + 6, y + banda - 10); x.lineTo(k + 12, y + banda); x.fill(); }
    }
  });
  t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
function lluviaDulces(escena, origen, n = 70) { // dulces que caen y rebotan en el podio
  const colores = ['#E4007C', '#F5A300', '#00A5A8', '#8A4FD8', '#F05A28', '#2BB673', '#FFD23F', '#FFFFFF'];
  const malla = new T.InstancedMesh(new T.CapsuleGeometry(0.045, 0.07, 4, 8), new T.MeshStandardMaterial({ roughness: 0.35 }), n);
  const p = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), uno = new T.Vector3(1, 1, 1), c = new T.Color();
  for (let i = 0; i < n; i++) { p.push({ pos: origen.clone(), vel: new T.Vector3(azar(-2.2, 2.2), azar(0.5, 3), azar(-1.6, 1.6)), rot: new T.Vector3(azar(0, 6), azar(0, 6), azar(0, 6)), giro: azar(-8, 8) }); malla.setColorAt(i, c.set(colores[i % colores.length])); }
  malla.castShadow = true; escena.add(malla);
  let vida = 6;
  return (dt) => {
    vida -= dt;
    for (let i = 0; i < n; i++) {
      const d = p[i];
      if (d.pos.y > 0.06 || d.vel.y > 0) { d.vel.y -= 9 * dt; d.pos.addScaledVector(d.vel, dt); d.rot.x += d.giro * dt; d.rot.z += d.giro * dt * 0.7; }
      if (d.pos.y < 0.06) { d.pos.y = 0.06; d.vel.y = Math.abs(d.vel.y) > 1 ? -d.vel.y * 0.35 : 0; d.vel.x *= 0.6; d.vel.z *= 0.6; }
      if (Math.hypot(d.pos.x, d.pos.z) > 1.55 && d.pos.y <= 0.07) d.pos.y -= dt * 2;
      m4.compose(d.pos, q.setFromEuler(e.set(d.rot.x, d.rot.y, d.rot.z)), uno); malla.setMatrixAt(i, m4);
    }
    malla.instanceMatrix.needsUpdate = true;
    if (vida > 0) return true;
    escena.remove(malla); malla.geometry.dispose(); malla.material.dispose(); return false;
  };
}
function formaCorazon(s = 1) {
  const f = new T.Shape();
  f.moveTo(0, -0.9 * s);
  f.bezierCurveTo(-0.15 * s, -0.75 * s, -1.0 * s, -0.25 * s, -1.0 * s, 0.25 * s);
  f.bezierCurveTo(-1.0 * s, 0.75 * s, -0.4 * s, 0.97 * s, 0, 0.55 * s);
  f.bezierCurveTo(0.4 * s, 0.97 * s, 1.0 * s, 0.75 * s, 1.0 * s, 0.25 * s);
  f.bezierCurveTo(1.0 * s, -0.25 * s, 0.15 * s, -0.75 * s, 0, -0.9 * s);
  return f;
}
function geoCorazon(s, prof, bisel) {
  const g = new T.ExtrudeGeometry(formaCorazon(s), { depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel * 0.9, bevelSegments: 12, curveSegments: 48 });
  g.center(); return g;
}
function geoEstrella(puntas, rExt, rInt, prof) {
  const f = new T.Shape();
  for (let i = 0; i <= puntas * 2; i++) { const r = i % 2 ? rInt : rExt, a = (i / (puntas * 2)) * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? f.lineTo(x, y) : f.moveTo(x, y); }
  const g = new T.ExtrudeGeometry(f, { depth: prof, bevelEnabled: true, bevelThickness: prof * 0.6, bevelSize: rInt * 0.12, bevelSegments: 4 });
  g.center(); return g;
}
function moño(color, escala = 1) {
  const g = new T.Group(), m = fisico(color, { roughness: 0.32, sheen: 0.8, sheenColor: new T.Color('#ffffff') });
  for (const s of [-1, 1]) {
    const lazo = sombra(new T.Mesh(new T.TorusGeometry(0.17, 0.055, 14, 40), m));
    lazo.scale.set(1.15, 0.62, 0.62); lazo.position.x = s * 0.17; lazo.rotation.y = s * 0.35; g.add(lazo);
    const cola = sombra(new T.Mesh(new T.BoxGeometry(0.07, 0.3, 0.02), m));
    cola.position.set(s * 0.09, -0.16, 0.02); cola.rotation.z = s * 0.45; g.add(cola);
  }
  g.add(sombra(new T.Mesh(new T.SphereGeometry(0.075, 20, 16), m)));
  g.scale.setScalar(escala); return g;
}
function chispas(escena, origen, color = '#F2D399', n = 90, fuerza = 2.4) { // estallido de destellos
  const pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos.set([origen.x, origen.y, origen.z], i * 3); vel.push(new T.Vector3(azar(-1, 1), azar(0.3, 1.3), azar(-1, 1)).normalize().multiplyScalar(azar(0.8, 1) * fuerza)); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  const mat = new T.PointsMaterial({ size: 0.16, map: brillo(), color, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const puntos = new T.Points(geo, mat); escena.add(puntos);
  let vida = 1;
  return (dt) => {
    vida -= dt * 0.65;
    for (let i = 0; i < n; i++) { const v = vel[i]; v.y -= 2.4 * dt; v.multiplyScalar(0.985); pos[i * 3] += v.x * dt; pos[i * 3 + 1] += v.y * dt; pos[i * 3 + 2] += v.z * dt; }
    geo.attributes.position.needsUpdate = true; mat.opacity = Math.max(0, vida);
    if (vida > 0) return true;
    escena.remove(puntos); geo.dispose(); mat.dispose(); return false;
  };
}
const animarHacia = (obj, props, dur = 0.6, ease = 'power2.out') => { const G = window.gsap; if (G) return G.to(obj, { ...props, duration: dur, ease }); Object.assign(obj, props); return null; };
function rebotar(grupo) { const G = window.gsap; if (G) G.fromTo(grupo.scale, { x: 1.08, y: 0.9, z: 1.08 }, { x: 1, y: 1, z: 1, duration: 0.9, ease: 'elastic.out(1, .35)' }); }

/* ---------- caja de regalo (para desenvolver) ---------- */
function cajaRegalo() {
  const g = new T.Group(), papel = fisico('#DDBFB3', { roughness: 0.55, sheen: 0.5, sheenColor: new T.Color('#FFF3EE') });
  const cinta = fisico(P.oro, { roughness: 0.3, metalness: 0.45, sheen: 0.6, sheenColor: new T.Color('#fff') });
  const L = 1.5, H = 1.15, e = 0.06, bisagras = [];
  g.add(sombra(new T.Mesh(new RoundedBoxGeometry(L, e, L, 2, 0.02), papel)));
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, piv = new T.Group();
    piv.position.set(Math.sin(a) * L / 2, 0, Math.cos(a) * L / 2); piv.rotation.y = a; g.add(piv);
    const pared = sombra(new T.Mesh(new RoundedBoxGeometry(L, H, e, 2, 0.02), papel)); pared.position.set(0, H / 2, -e / 2); piv.add(pared);
    const franja = sombra(new T.Mesh(new T.BoxGeometry(0.24, H, 0.012), cinta)); franja.position.set(0, H / 2, 0.004); piv.add(franja);
    bisagras.push(piv);
  }
  const tapa = new T.Group(); tapa.position.y = H; g.add(tapa);
  tapa.add(sombra(new T.Mesh(new RoundedBoxGeometry(L + 0.12, 0.26, L + 0.12, 3, 0.05), papel)));
  tapa.add(sombra(new T.Mesh(new T.BoxGeometry(L + 0.14, 0.27, 0.24), cinta)), sombra(new T.Mesh(new T.BoxGeometry(0.24, 0.27, L + 0.14), cinta)));
  const lazo = moño(P.oro, 1.35); lazo.position.y = 0.26; lazo.rotation.x = -0.35; tapa.add(lazo);
  return {
    grupo: g, abriendo: false,
    animar(t) { if (!this.abriendo) { g.rotation.y = Math.sin(t * 0.8) * 0.12; tapa.position.y = H + Math.max(0, Math.sin(t * 3.2)) * 0.03; } },
    abrir(alTerminar) {
      const G = window.gsap;
      const materiales = new Set(); g.traverse((o) => o.material && materiales.add(o.material));
      if (!G) { g.visible = false; alTerminar(); return; }
      const tl = G.timeline({ onComplete: () => { g.visible = false; alTerminar(); } });
      tl.to(g.rotation, { z: 0.08, duration: 0.07, yoyo: true, repeat: 5 })
        .to(tapa.position, { y: H + 2.4, duration: 0.7, ease: 'power2.out' })
        .to(tapa.rotation, { x: -0.9, z: 0.6, duration: 0.7, ease: 'power2.out' }, '<')
        .to(bisagras.map((b) => b.rotation), { x: Math.PI / 2 * 0.97, duration: 0.55, ease: 'back.out(1.6)', stagger: 0.06 }, '<0.1')
        .add(() => materiales.forEach((m) => { m.transparent = true; }))
        .to([...materiales], { opacity: 0, duration: 0.6 }, '+=0.45');
      return tl;
    }
  };
}

/* ---------- modelos ---------- */
const MODELOS = {
  oso() {
    const g = new T.Group(), pelo = felpa('#A06E45', '#F3D9B8'), claro = felpa('#E2C29C', '#FFF4E4'), negro = estandar('#231A15', { roughness: 0.22 });
    const esf = (padre, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = sombra(new T.Mesh(new T.SphereGeometry(r, 48, 32), m)); me.position.set(x, y, z); me.scale.set(sx, sy, sz); padre.add(me); return me; };
    esf(g, 0.62, pelo, 0, 0.82, 0, 1, 1.08, 0.9);
    esf(g, 0.38, claro, 0, 0.76, 0.36, 1, 1.12, 0.55);
    const cab = new T.Group(); cab.position.set(0, 1.68, 0.04); g.add(cab);
    esf(cab, 0.5, pelo, 0, 0, 0, 1, 0.94, 0.92);
    for (const s of [-1, 1]) {
      esf(cab, 0.19, pelo, s * 0.37, 0.37, -0.04);
      esf(cab, 0.11, claro, s * 0.37, 0.37, 0.07, 1, 1, 0.45);
      esf(cab, 0.055, negro, s * 0.17, 0.09, 0.41);
      esf(cab, 0.016, estandar('#ffffff'), s * 0.17 + 0.016, 0.115, 0.458);
      const mejilla = new T.Mesh(new T.CircleGeometry(0.075, 24), new T.MeshBasicMaterial({ color: '#E8A5A0', transparent: true, opacity: 0.5 }));
      mejilla.position.set(s * 0.29, -0.07, 0.42); mejilla.rotation.y = s * 0.55; cab.add(mejilla);
    }
    esf(cab, 0.21, claro, 0, -0.12, 0.37, 1.15, 0.85, 0.85);
    esf(cab, 0.075, negro, 0, -0.03, 0.56, 1.35, 1, 1);
    const boca = new T.Mesh(new T.TorusGeometry(0.055, 0.011, 8, 24, Math.PI), negro); boca.position.set(0, -0.16, 0.548); boca.rotation.z = Math.PI; cab.add(boca);
    for (const s of [-1, 1]) {
      const brazo = sombra(new T.Mesh(new T.CapsuleGeometry(0.16, 0.4, 8, 24), pelo)); brazo.position.set(s * 0.5, 1.0, 0.3); brazo.rotation.set(-1.05, 0, s * 0.55); g.add(brazo);
      const pierna = sombra(new T.Mesh(new T.CapsuleGeometry(0.2, 0.32, 8, 24), pelo)); pierna.position.set(s * 0.36, 0.3, 0.32); pierna.rotation.x = Math.PI / 2.2; g.add(pierna);
      esf(g, 0.15, claro, s * 0.36, 0.29, 0.63, 1, 1, 0.35);
    }
    const cor = sombra(new T.Mesh(geoCorazon(0.3, 0.12, 0.08), fisico(P.rojo, { roughness: 0.35, clearcoat: 0.7 }))); cor.position.set(0, 1.0, 0.68); cor.rotation.x = -0.15; g.add(cor);
    const lazo = moño(P.rosaViejo, 0.75); lazo.position.set(0, 1.27, 0.4); g.add(lazo);
    return { grupo: g, animar(t) { cab.rotation.z = Math.sin(t * 1.3) * 0.07; cab.rotation.x = Math.sin(t * 0.9) * 0.04; cor.scale.setScalar(1 + Math.max(0, Math.sin(t * 5)) * 0.07); }, alTocar(v) { rebotar(g); v.chispas(new T.Vector3(0, 1.2, 0.7), '#F2A7A7', 50); } };
  },

  ramo() {
    const g = new T.Group();
    const papel1 = fisico('#ECE2D5', { roughness: 0.85, side: T.DoubleSide, sheen: 0.25 }), papel2 = fisico('#C9AF90', { roughness: 0.9, side: T.DoubleSide });
    const c1 = sombra(new T.Mesh(new T.ConeGeometry(1.0, 1.95, 7, 1, true), papel1)); c1.rotation.x = Math.PI; c1.position.y = 1.08; g.add(c1);
    const c2 = sombra(new T.Mesh(new T.ConeGeometry(0.88, 1.75, 6, 1, true), papel2)); c2.rotation.set(Math.PI, 0.45, 0); c2.position.y = 0.98; g.add(c2);
    const cintaMat = fisico(P.oro, { roughness: 0.3, metalness: 0.4, sheen: 0.6 });
    const anillo = sombra(new T.Mesh(new T.TorusGeometry(0.31, 0.045, 12, 48), cintaMat)); anillo.rotation.x = Math.PI / 2; anillo.position.y = 0.66; g.add(anillo);
    const lazo = moño(P.oro, 0.9); lazo.position.set(0, 0.62, 0.34); g.add(lazo);
    const rosa = (color) => {
      const r = new T.Group(), m = fisico(color, { roughness: 0.45, side: T.DoubleSide, sheen: 0.12, sheenColor: new T.Color('#FFE9E4'), clearcoat: 0.2 });
      const capullo = new T.Mesh(new T.SphereGeometry(0.1, 24, 16), m); capullo.scale.set(1, 1.3, 1); capullo.position.y = 0.09; r.add(capullo);
      const petalo = new T.SphereGeometry(0.2, 20, 12, 0, Math.PI * 0.8, 0, Math.PI * 0.5);
      for (let i = 0; i < 16; i++) {
        const capa = i / 16, piv = new T.Group(); piv.rotation.y = i * 2.39996; r.add(piv);
        const p = sombra(new T.Mesh(petalo, m)); const s = 0.5 + capa * 0.85;
        p.scale.set(s, s * 1.08, s); p.position.y = 0.03 + capa * 0.02; p.rotation.x = -0.15 - capa * 0.95; piv.add(p);
      }
      r.scale.setScalar(1.35); return r;
    };
    const colores = ['#C8706F', '#EBC2B6', '#B65A5D', '#DE9A90', '#A9474F', '#F0D5C9', '#D07F7C'];
    const lugares = [[0, 2.2, 0], [0.45, 2.04, 0.2], [-0.45, 2.04, 0.16], [0.22, 2.0, -0.4], [-0.27, 2.02, -0.36], [0.04, 1.97, 0.5], [0.52, 1.92, -0.16]];
    const arriba = new T.Vector3(0, 1, 0);
    lugares.forEach(([x, y, z], i) => { const r = rosa(colores[i]); r.position.set(x, y, z); r.quaternion.setFromUnitVectors(arriba, new T.Vector3(x, y - 1.35, z).normalize()); g.add(r); });
    const hojaMat = fisico(P.salvia, { roughness: 0.7, side: T.DoubleSide });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, h = sombra(new T.Mesh(new T.SphereGeometry(0.2, 16, 12), hojaMat)); h.scale.set(0.45, 1.7, 0.12); h.position.set(Math.cos(a) * 0.72, 1.95, Math.sin(a) * 0.72); h.lookAt(Math.cos(a) * 3, 3.2, Math.sin(a) * 3); g.add(h); }
    const nube = new T.InstancedMesh(new T.SphereGeometry(0.035, 10, 8), estandar('#FFFFFF', { roughness: 0.8 }), 70), m4 = new T.Matrix4();
    for (let i = 0; i < 70; i++) { const a = azar(0, Math.PI * 2), r = azar(0.2, 0.75); m4.setPosition(Math.cos(a) * r, 2.0 + azar(0, 0.35) - r * 0.2, Math.sin(a) * r); nube.setMatrixAt(i, m4); }
    g.add(nube);
    g.scale.setScalar(0.88);
    return { grupo: g, vista: { y: 2.6, objetivo: 1.35 }, animar(t) { g.rotation.z = Math.sin(t * 0.9) * 0.03; }, alTocar(v) { rebotar(g); v.chispas(new T.Vector3(0, 2.0, 0), '#F7D7D2', 70); } };
  },

  globo() {
    const g = new T.Group(), mat = fisico('#E3B3A6', { metalness: 0.65, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 });
    const cuerpo = new T.Group(); cuerpo.position.y = 2.2; g.add(cuerpo);
    cuerpo.add(sombra(new T.Mesh(geoCorazon(0.62, 0.32, 0.3), mat)));
    const nudo = new T.Mesh(new T.ConeGeometry(0.06, 0.11, 12), mat); nudo.position.y = -0.84; nudo.rotation.x = Math.PI; cuerpo.add(nudo);
    const curva = new T.CatmullRomCurve3([new T.Vector3(0, 1.34, 0), new T.Vector3(0.12, 1.0, 0.05), new T.Vector3(-0.08, 0.62, 0), new T.Vector3(0.05, 0.3, 0.02), new T.Vector3(0, 0.26, 0)]);
    g.add(new T.Mesh(new T.TubeGeometry(curva, 64, 0.008, 6), estandar('#FFFDF8')));
    const peso = sombra(new T.Mesh(new RoundedBoxGeometry(0.3, 0.26, 0.3, 3, 0.05), fisico('#EBDFCF', { roughness: 0.6 }))); peso.position.y = 0.13; g.add(peso);
    const mini = moño(P.oro, 0.4); mini.position.y = 0.3; g.add(mini);
    return { grupo: g, animar(t) { cuerpo.position.y = 2.2 + Math.sin(t * 1.4) * 0.07; cuerpo.rotation.y = Math.sin(t * 0.7) * 0.4; cuerpo.rotation.z = Math.sin(t * 1.1) * 0.05; }, alTocar(v) { animarHacia(cuerpo.rotation, { y: cuerpo.rotation.y + Math.PI * 2 }, 1.2, 'power3.out'); v.chispas(new T.Vector3(0, 2.2, 0.4), '#F8D2C8', 60); } };
  },
  esferaNieve(op) {
    const g = new T.Group();
    const base = sombra(new T.Mesh(new T.CylinderGeometry(0.8, 1.0, 0.52, 64), fisico('#E6D8C5', { roughness: 0.4, clearcoat: 0.5 }))); base.position.y = 0.26; g.add(base);
    const aro = new T.Mesh(new T.TorusGeometry(0.81, 0.035, 12, 80), oro()); aro.rotation.x = Math.PI / 2; aro.position.y = 0.52; g.add(aro);
    const placa = new T.Mesh(new T.PlaneGeometry(0.62, 0.2), new T.MeshStandardMaterial({ map: lienzo(512, 160, (x, w, h) => { x.fillStyle = '#F6EFE4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#C9A262'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#7A5A33'; x.textAlign = 'center'; x.font = '400 78px Parisienne, cursive'; x.fillText(`${op.para || ''} & ${op.de || ''}`, w / 2, 108); }), roughness: 0.5 }));
    placa.position.set(0, 0.27, 0.905); placa.rotation.x = -0.36; g.add(placa);
    const vidrio = new T.Mesh(new T.SphereGeometry(1, 64, 48), fisico('#ffffff', { transmission: 1, thickness: 0.12, roughness: 0.03, ior: 1.22, transparent: true }));
    vidrio.position.y = 1.43; g.add(vidrio);
    const dentro = new T.Group(); dentro.position.y = 1.43; g.add(dentro);
    const suelo = new T.Mesh(new T.CylinderGeometry(0.84, 0.84, 0.08, 48), estandar('#FFFFFF', { roughness: 0.95 })); suelo.position.y = -0.52; dentro.add(suelo);
    const casa = new T.Group(); casa.position.set(0, -0.48, -0.05); dentro.add(casa);
    const muro = sombra(new T.Mesh(new RoundedBoxGeometry(0.5, 0.34, 0.4, 2, 0.02), fisico('#EADFCF'))); muro.position.y = 0.17; casa.add(muro);
    const techo = sombra(new T.Mesh(new T.ConeGeometry(0.42, 0.26, 4), fisico('#B79C83'))); techo.position.y = 0.47; techo.rotation.y = Math.PI / 4; techo.scale.set(1, 1, 0.82); casa.add(techo);
    const luz = new T.MeshBasicMaterial({ color: '#FFD27A' });
    for (const x of [-0.13, 0.13]) { const v = new T.Mesh(new T.PlaneGeometry(0.09, 0.09), luz); v.position.set(x, 0.2, 0.202); casa.add(v); }
    const puerta = new T.Mesh(new T.PlaneGeometry(0.1, 0.16), luz); puerta.position.set(0, 0.08, 0.202); casa.add(puerta);
    for (const [x, z, s] of [[-0.5, 0.15, 1], [0.48, -0.2, 0.8], [0.32, 0.38, 0.6]]) { const a = sombra(new T.Mesh(new T.ConeGeometry(0.14 * s, 0.42 * s, 20), fisico(P.salvia, { roughness: 0.7 }))); a.position.set(x, -0.48 + 0.21 * s, z); dentro.add(a); }
    const n = 240, pos = new Float32Array(n * 3), vel = new Float32Array(n);
    const nuevo = (i, alto) => { const a = azar(0, Math.PI * 2), r = Math.sqrt(Math.random()) * 0.78; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = alto ? azar(0.2, 0.8) : azar(-0.45, 0.8); pos[i * 3 + 2] = Math.sin(a) * r; vel[i] = azar(0.05, 0.14); };
    for (let i = 0; i < n; i++) nuevo(i, false);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    const nieve = new T.Points(geo, new T.PointsMaterial({ size: 0.05, map: brillo(), color: '#ffffff', transparent: true, depthWrite: false }));
    dentro.add(nieve);
    let agitar = 0;
    return {
      grupo: g,
      animar(t, dt) {
        for (let i = 0; i < n; i++) {
          if (agitar > 0) { pos[i * 3 + 1] += azar(0.2, 1.6) * dt * agitar; pos[i * 3] += Math.sin(t * 6 + i) * dt * agitar * 0.6; pos[i * 3 + 2] += Math.cos(t * 5 + i) * dt * agitar * 0.6; }
          pos[i * 3 + 1] -= vel[i] * dt; pos[i * 3] += Math.sin(t + i) * 0.0008;
          const r2 = pos[i * 3] ** 2 + pos[i * 3 + 2] ** 2;
          if (pos[i * 3 + 1] < -0.46 || pos[i * 3 + 1] > 0.85 || r2 > 0.7) nuevo(i, true);
        }
        agitar = Math.max(0, agitar - dt * 0.8); geo.attributes.position.needsUpdate = true;
      },
      alTocar() { agitar = 2.2; const G = window.gsap; if (G) G.fromTo(g.rotation, { z: 0.12 }, { z: 0, duration: 1, ease: 'elastic.out(1, .3)' }); }
    };
  },

  taza() {
    const g = new T.Group(), ceramica = fisico('#F3EDE4', { roughness: 0.22, clearcoat: 0.8, side: T.DoubleSide });
    const plato = sombra(new T.Mesh(new T.CylinderGeometry(1.0, 0.82, 0.07, 64), ceramica)); plato.position.y = 0.035; g.add(plato);
    const taza = new T.Group(); taza.position.y = 0.07; g.add(taza);
    const perfil = [[0, 0.02], [0.56, 0.02], [0.6, 0.07], [0.68, 1.12], [0.62, 1.14], [0.57, 0.14], [0, 0.14]].map(([x, y]) => new T.Vector2(x, y));
    taza.add(sombra(new T.Mesh(new T.LatheGeometry(perfil, 72), ceramica)));
    const franja = new T.Mesh(new T.CylinderGeometry(0.652, 0.635, 0.12, 72, 1, true), oro()); franja.position.y = 0.78; taza.add(franja);
    const asa = sombra(new T.Mesh(new T.TorusGeometry(0.27, 0.07, 16, 40, Math.PI * 1.2), ceramica)); asa.position.set(0.7, 0.6, 0); asa.rotation.z = -Math.PI * 0.6; taza.add(asa);
    const liquido = new T.Mesh(new T.CircleGeometry(0.6, 48), fisico('#6A3F2A', { roughness: 0.12, clearcoat: 1 })); liquido.rotation.x = -Math.PI / 2; liquido.position.y = 0.98; taza.add(liquido);
    for (let i = 0; i < 6; i++) { const b = sombra(new T.Mesh(new RoundedBoxGeometry(0.17, 0.14, 0.17, 3, 0.05), fisico(i % 2 ? '#FFFFFF' : '#F2D4CF', { roughness: 0.85 }))); b.position.set(Math.cos(i * 1.2) * 0.3, 1.02, Math.sin(i * 1.2) * 0.26); b.rotation.set(azar(0, 1), azar(0, 3), azar(0, 1)); taza.add(b); }
    const vapor = [];
    for (let i = 0; i < 10; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: humo(), transparent: true, opacity: 0, depthWrite: false })); s.userData.fase = i / 10; s.userData.x = azar(-0.25, 0.25); taza.add(s); vapor.push(s); }
    return {
      grupo: g, vista: { y: 3.7, z: 6.3, objetivo: 0.85 },
      animar(t) { vapor.forEach((s) => { const f = (t * 0.22 + s.userData.fase) % 1; s.position.set(s.userData.x + Math.sin(t * 1.5 + s.userData.fase * 9) * 0.08, 1.15 + f * 1.4, 0); s.material.opacity = Math.sin(f * Math.PI) * 0.42; s.scale.setScalar(0.3 + f * 0.7); }); },
      alTocar(v) { rebotar(g); v.chispas(new T.Vector3(0, 1.4, 0), '#FFFFFF', 40, 1.6); }
    };
  },

  arbol() {
    const g = new T.Group(), verde = fisico('#7F927A', { roughness: 0.72, sheen: 0.35, sheenColor: new T.Color('#E8F0DD') });
    const tronco = sombra(new T.Mesh(new T.CylinderGeometry(0.12, 0.15, 0.35, 16), estandar('#7A5C45'))); tronco.position.y = 0.17; g.add(tronco);
    [[1.0, 0.95, 0.78], [0.82, 0.85, 1.3], [0.62, 0.75, 1.76], [0.4, 0.62, 2.16]].forEach(([r, h, y]) => { const c = sombra(new T.Mesh(new T.ConeGeometry(r, h, 48), verde)); c.position.y = y; g.add(c); });
    const radio = (y) => Math.max(0.05, 1.02 * (2.47 - y) / 1.95);
    const colores = [P.oro, '#F4ECE1', P.rosa, '#C9A262'], luces = [];
    for (let i = 0; i < 52; i++) {
      const y = azar(0.5, 2.3), a = azar(0, Math.PI * 2), r = radio(y) * 0.86, esLuz = i % 2 === 0;
      const m = esLuz ? new T.MeshStandardMaterial({ color: '#FFE2A8', emissive: '#FFC15A', emissiveIntensity: 1, roughness: 0.4 }) : fisico(colores[i % 4], { metalness: 0.6, roughness: 0.2, clearcoat: 1 });
      const b = new T.Mesh(new T.SphereGeometry(esLuz ? 0.035 : 0.07, 16, 12), m); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(b);
      if (esLuz) luces.push(m);
    }
    const estrella = sombra(new T.Mesh(geoEstrella(5, 0.22, 0.1, 0.05), oro())); estrella.position.y = 2.68; g.add(estrella);
    [[-0.62, 0.15, 0.32, '#EBDFCF'], [0.58, 0.12, 0.28, '#E2B9B1'], [0.1, 0.13, 0.62, '#F4ECE1']].forEach(([x, z, s, c]) => {
      const caja = sombra(new T.Mesh(new RoundedBoxGeometry(s, s * 0.85, s, 3, 0.03), fisico(c, { roughness: 0.6 }))); caja.position.set(x, s * 0.425, z); g.add(caja);
      const lazo = moño(P.oro, s * 0.9); lazo.position.set(x, s * 0.85 + 0.02, z); g.add(lazo);
    });
    let rapido = 0;
    return { grupo: g, animar(t, dt) { rapido = Math.max(0, rapido - dt); luces.forEach((m, i) => { m.emissiveIntensity = 0.35 + Math.abs(Math.sin(t * (rapido ? 9 : 2.2) + i * 1.7)) * 1.4; }); estrella.rotation.y = t * 0.8; }, alTocar(v) { rapido = 2; v.chispas(new T.Vector3(0, 2.7, 0), '#FFE2A8', 60); } };
  },

  avion() {
    const g = new T.Group(), geo = new T.BufferGeometry();
    const N = [0, 0, 1.1], A = [0, 0.03, -0.9], B = [0, -0.3, -0.9], L = [-0.95, 0.13, -0.9], R = [0.95, 0.13, -0.9];
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array([...N, ...A, ...L, ...N, ...R, ...A, ...N, ...B, ...A, ...N, ...A, ...B]), 3));
    geo.computeVertexNormals();
    const piloto = new T.Group(); g.add(piloto);
    const avion = sombra(new T.Mesh(geo, fisico('#FBF7F0', { roughness: 0.8, side: T.DoubleSide, flatShading: true }))); avion.scale.setScalar(0.55); piloto.add(avion);
    const nubeMat = estandar('#FFFFFF', { roughness: 0.95 });
    [[-0.9, 0.9, -0.3, 1], [0.8, 1.35, 0.2, 0.8], [0.1, 0.55, 0.5, 0.7]].forEach(([x, y, z, s]) => { const nube = new T.Group(); nube.position.set(x, y, z); nube.scale.setScalar(s); [[0, 0, 0, 0.32], [0.3, -0.05, 0, 0.24], [-0.3, -0.06, 0, 0.22], [0.12, 0.17, 0, 0.22]].forEach(([a, b, c, r]) => { const e = sombra(new T.Mesh(new T.SphereGeometry(r, 24, 16), nubeMat)); e.position.set(a, b, c); nube.add(e); }); g.add(nube); });
    const n = 40, rastro = new Float32Array(n * 3), geoR = new T.BufferGeometry(); geoR.setAttribute('position', new T.BufferAttribute(rastro, 3));
    g.add(new T.Points(geoR, new T.PointsMaterial({ size: 0.07, map: brillo(), color: P.oro, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })));
    const punto = (a) => new T.Vector3(Math.sin(a) * 1.7, 1.55 + Math.sin(a * 2) * 0.3, Math.sin(a) * Math.cos(a) * 1.5);
    let vel = 0.75, cuenta = 0;
    return {
      grupo: g, autoRotar: false,
      animar(t, dt) {
        cuenta += dt * vel; vel += (0.75 - vel) * dt;
        const p = punto(cuenta), sig = punto(cuenta + 0.04);
        piloto.position.copy(p); piloto.lookAt(sig); piloto.rotateZ(-Math.cos(cuenta) * 0.6);
        rastro.copyWithin(3, 0, (n - 1) * 3); rastro[0] = p.x; rastro[1] = p.y; rastro[2] = p.z; geoR.attributes.position.needsUpdate = true;
      },
      alTocar(v) { vel = 2.6; v.chispas(piloto.position.clone(), P.oro, 40, 1.4); }
    };
  },

  esfera(op) {
    const g = new T.Group();
    const tex = lienzo(1024, 512, (x, w, h) => {
      const grad = x.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, '#E4D3BB'); grad.addColorStop(0.5, '#F7F0E6'); grad.addColorStop(1, '#DDCAB0');
      x.fillStyle = grad; x.fillRect(0, 0, w, h);
      x.fillStyle = '#C9A262'; x.fillRect(0, 150, w, 5); x.fillRect(0, 360, w, 5);
      x.font = '400 26px serif'; for (let i = 0; i < 46; i++) { x.globalAlpha = azar(0.4, 0.9); x.fillText(i % 3 ? '✦' : '❄', azar(0, w), i % 2 ? azar(40, 130) : azar(390, 490)); }
      x.globalAlpha = 1; x.textAlign = 'center';
      for (const cx of [w * 0.25, w * 0.75]) {
        x.fillStyle = '#7E5D33'; x.font = '400 88px Parisienne, cursive'; x.fillText(`${op.para || ''} & ${op.de || ''}`, cx, 278);
        x.font = '600 30px "Bodoni Moda", Georgia, serif'; x.fillStyle = '#9C7438'; x.fillText(`NAVIDAD ${op.anio || ''}`, cx, 330);
      }
    });
    const pivote = new T.Group(); pivote.position.y = 3.6; g.add(pivote);
    const colgante = new T.Group(); colgante.position.y = -2.15; pivote.add(colgante);
    const bola = sombra(new T.Mesh(new T.SphereGeometry(0.9, 72, 48), fisico('#ffffff', { map: tex, roughness: 0.16, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06 })));
    colgante.add(bola);
    const tapa = sombra(new T.Mesh(new T.CylinderGeometry(0.16, 0.19, 0.2, 32), oro())); tapa.position.y = 0.94; colgante.add(tapa);
    const aro = new T.Mesh(new T.TorusGeometry(0.08, 0.02, 12, 32), oro()); aro.position.y = 1.1; colgante.add(aro);
    const hilo = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 1.0, 6), estandar(P.oro)); hilo.position.y = 1.65; colgante.add(hilo);
    return { grupo: g, animar(t) { pivote.rotation.z = Math.sin(t * 1.1) * 0.07; bola.rotation.y = t * 0.35; }, alTocar(v) { const G = window.gsap; if (G) G.fromTo(pivote.rotation, { z: 0.35 }, { z: 0, duration: 2.2, ease: 'elastic.out(1, .25)' }); v.chispas(new T.Vector3(0, 1.45, 0.6), P.oro, 50); } };
  },

  corazon() {
    const g = new T.Group();
    const cristal = fisico('#F1B9B0', { transmission: 0.6, thickness: 1.4, roughness: 0.06, ior: 1.5, attenuationColor: new T.Color('#D9646B'), attenuationDistance: 0.9, iridescence: 0.45, iridescenceIOR: 1.3, clearcoat: 1, envMapIntensity: 1.6, emissive: new T.Color('#E8505B'), emissiveIntensity: 0.15 });
    const cor = sombra(new T.Mesh(geoCorazon(0.78, 0.36, 0.24), cristal)); cor.position.y = 1.55; g.add(cor);
    const luz = new T.PointLight('#FF6B7A', 0, 5, 2); luz.position.set(0, 1.55, 0.7); g.add(luz);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: brillo(), color: '#FF8C96', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); halo.position.set(0, 1.55, -0.3); halo.scale.setScalar(3.4); g.add(halo);
    const ondas = [0, 1, 2].map(() => { const o = new T.Mesh(new T.RingGeometry(0.92, 0.99, 72), new T.MeshBasicMaterial({ color: '#FFB3BA', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); o.position.y = 1.55; g.add(o); return o; });
    const geoMini = geoCorazon(0.09, 0.03, 0.02);
    const minis = Array.from({ length: 16 }, (_, i) => { const m = new T.Mesh(geoMini, fisico('#E8636E', { roughness: 0.3, clearcoat: 1, emissive: new T.Color('#C8404C'), emissiveIntensity: 0.35, transparent: true })); m.userData = { fase: i / 16, x: azar(-1.4, 1.4), z: azar(-0.7, 0.7), giro: azar(-2, 2) }; g.add(m); return m; });
    const base = sombra(new T.Mesh(new T.CylinderGeometry(0.34, 0.42, 0.14, 48), oro())); base.position.y = 0.07; g.add(base);
    const latido = (f) => Math.exp(-(((f - 0.08) / 0.05) ** 2)) + 0.7 * Math.exp(-(((f - 0.3) / 0.06) ** 2));
    let rapido = 0, ultimo = -1;
    return {
      grupo: g,
      animar(t, dt, v) {
        rapido = Math.max(0, rapido - dt);
        const periodo = rapido ? 0.48 : 1.1, f = (t % periodo) / periodo, l = latido(f), ciclo = Math.floor(t / periodo);
        cor.scale.setScalar(1 + l * 0.17); cor.rotation.y = Math.sin(t * 0.8) * 0.55; cor.position.y = 1.55 + Math.sin(t * 1.3) * 0.05;
        cristal.emissiveIntensity = 0.12 + l * 0.95; luz.intensity = l * 10; halo.material.opacity = 0.12 + l * 0.6;
        if (ciclo !== ultimo) { ultimo = ciclo; ondas[ciclo % 3].userData.t0 = t; }
        ondas.forEach((o) => { if (o.userData.t0 == null) return; const e = (t - o.userData.t0) / 1.3; if (v) o.quaternion.copy(v.camara.quaternion); if (e > 1) { o.material.opacity = 0; return; } o.position.y = cor.position.y; o.scale.setScalar(1 + e * 1.9); o.material.opacity = (1 - e) * 0.75; });
        minis.forEach((m) => { const u = m.userData, k = (t * 0.2 + u.fase) % 1; m.position.set(u.x * (0.55 + k * 0.45), 0.5 + k * 2.9, u.z); m.rotation.set(0, t * u.giro, Math.sin(t * 2 + u.fase * 9) * 0.3); m.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * 1.15)); m.material.opacity = Math.sin(k * Math.PI); });
      },
      alTocar(v) { rapido = 3; v.chispas(cor.position.clone(), '#FF9AA5', 90, 2.6); }
    };
  },

  vela() {
    const g = new T.Group();
    const frasco = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 1.25, 56, 1, true), fisico('#F7F1E8', { transmission: 0.9, thickness: 0.08, roughness: 0.12, side: T.DoubleSide, transparent: true }));
    frasco.position.y = 0.66; g.add(frasco);
    const etiqueta = new T.Mesh(new T.CylinderGeometry(0.625, 0.625, 0.36, 56, 1, true, -0.9, 1.8), new T.MeshStandardMaterial({ roughness: 0.7, map: lienzo(512, 160, (x, w, h) => { x.fillStyle = '#EFE4D3'; x.fillRect(0, 0, w, h); x.fillStyle = '#7A5A33'; x.textAlign = 'center'; x.font = '400 56px Parisienne, cursive'; x.fillText('nuestra noche', w / 2, 82); x.font = '600 24px "Bodoni Moda", Georgia, serif'; x.fillText('VAINILLA · ÁMBAR', w / 2, 126); }) }));
    etiqueta.position.y = 0.6; g.add(etiqueta);
    const fondo = sombra(new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.05, 56), fisico('#EDE3D6', { roughness: 0.3 }))); fondo.position.y = 0.03; g.add(fondo);
    const cera = new T.Mesh(new T.CylinderGeometry(0.56, 0.56, 0.86, 56), fisico('#F3E8D8', { roughness: 0.55, sheen: 0.5 })); cera.position.y = 0.48; g.add(cera);
    const mecha = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.14, 8), estandar('#2A211B')); mecha.position.y = 0.97; g.add(mecha);
    const flama = new T.Mesh(new T.SphereGeometry(0.075, 24, 16), new T.MeshBasicMaterial({ color: '#FFD27A' })); flama.scale.set(1, 2.3, 1); flama.position.y = 1.13; g.add(flama);
    const nucleo = new T.Mesh(new T.SphereGeometry(0.035, 16, 12), new T.MeshBasicMaterial({ color: '#FFFFFF' })); nucleo.scale.set(1, 1.8, 1); nucleo.position.y = 1.08; g.add(nucleo);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: brillo(), color: '#FFC56B', transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.setScalar(1.1); halo.position.y = 1.13; g.add(halo);
    const luz = new T.PointLight('#FFB45A', 6, 6, 2); luz.position.y = 1.25; g.add(luz);
    let soplo = 0;
    return {
      grupo: g,
      animar(t, dt) {
        soplo = Math.max(0, soplo - dt);
        const f = 1 + Math.sin(t * 13) * 0.05 + Math.sin(t * 7.3) * 0.04 + (soplo ? Math.sin(t * 40) * 0.25 : 0);
        flama.scale.set(1, 2.3 * f, 1); flama.position.x = Math.sin(t * 3) * 0.01 + (soplo ? Math.sin(t * 30) * 0.03 : 0);
        luz.intensity = 5.5 + Math.sin(t * 11) * 0.8; halo.material.opacity = 0.7 + Math.sin(t * 9) * 0.1;
      },
      alTocar(v) { soplo = 1.4; v.chispas(new T.Vector3(0, 1.25, 0), '#FFD27A', 40, 1.4); }
    };
  },

  pinata() {
    const g = new T.Group(), pivote = new T.Group(); pivote.position.y = 3.9; g.add(pivote);
    const golpeG = new T.Group(); pivote.add(golpeG);
    const colores = ['#E4007C', '#F5A300', '#00A5A8', '#8A4FD8', '#F05A28', '#2BB673', '#FFD23F'];
    const cuerda = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 1.83, 6), estandar('#D8C8B3')); cuerda.position.y = -0.915; golpeG.add(cuerda);
    const burro = new T.Group(); burro.position.y = -2.25; golpeG.add(burro);
    const papel = (r = 1) => { const tex = texturaFlecos(colores); tex.repeat.set(r, r * 1.2); return estandar('#ffffff', { map: tex, roughness: 0.85 }); };
    const partes = [];
    const parte = (padre, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = sombra(new T.Mesh(geo, mat)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); padre.add(m); partes.push(m); return m; };
    parte(burro, new T.CapsuleGeometry(0.42, 0.85, 12, 32), papel(1), 0, 0, 0, 0, 0, Math.PI / 2);
    for (const [x, z] of [[0.38, 0.2], [0.38, -0.2], [-0.38, 0.2], [-0.38, -0.2]]) {
      parte(burro, new T.CylinderGeometry(0.11, 0.1, 0.62, 20), papel(0.5), x, -0.55, z);
      parte(burro, new T.CylinderGeometry(0.105, 0.11, 0.08, 20), estandar('#3A2A22', { roughness: 0.6 }), x, -0.88, z);
    }
    parte(burro, new T.CapsuleGeometry(0.17, 0.38, 8, 24), papel(0.6), 0.6, 0.35, 0, 0, 0, -0.7);
    const cabeza = new T.Group(); cabeza.position.set(0.86, 0.62, 0); burro.add(cabeza);
    parte(cabeza, new T.CapsuleGeometry(0.2, 0.32, 8, 24), papel(0.6), 0, 0, 0, 0, 0, Math.PI / 2 - 0.35);
    parte(cabeza, new T.SphereGeometry(0.17, 24, 16), estandar('#F4E7D6', { roughness: 0.8 }), 0.25, -0.1, 0).scale.set(1.1, 0.9, 1);
    for (const s of [-1, 1]) {
      parte(cabeza, new T.ConeGeometry(0.075, 0.36, 16), papel(0.3), -0.05, 0.32, s * 0.1, s * 0.25, 0, 0.35);
      parte(cabeza, new T.SphereGeometry(0.035, 12, 10), estandar('#111111', { roughness: 0.2 }), 0.08, 0.08, s * 0.165);
    }
    for (let i = 0; i < 9; i++) parte(burro, new T.PlaneGeometry(0.05, 0.28), estandar(colores[i % colores.length], { side: T.DoubleSide, roughness: 0.8 }), 0.47 + i * 0.035, 0.44 + i * 0.04, 0, 0, 0, -0.7 + Math.sin(i) * 0.2);
    for (let i = 0; i < 7; i++) parte(burro, new T.PlaneGeometry(0.04, 0.48), estandar(colores[(i + 2) % colores.length], { side: T.DoubleSide, roughness: 0.8 }), -0.74, -0.12, (i - 3) * 0.025, 0, 0, 0.4 + (i - 3) * 0.08);
    const sorpresa = sombra(new T.Mesh(geoCorazon(0.28, 0.12, 0.08), estandar(P.oro, { metalness: 1, roughness: 0.22 }))); sorpresa.position.y = 1.65; sorpresa.scale.setScalar(0.001); sorpresa.visible = false; g.add(sorpresa);
    let golpes = 0, rota = false;
    const columpiar = (fuerza) => { const G = window.gsap; if (G) G.fromTo(golpeG.rotation, { z: fuerza, x: azar(-0.25, 0.25) }, { z: 0, x: 0, duration: 1.9, ease: 'elastic.out(1, .2)' }); };
    return {
      grupo: g, rompible: true, golpesNecesarios: 5, vista: { y: 2.5, objetivo: 1.6 },
      golpes: () => golpes,
      animar(t) { pivote.rotation.z = rota ? 0 : Math.sin(t * 1.1) * 0.05; if (rota) sorpresa.rotation.y = t * 1.5; },
      golpear(v) {
        if (rota) return true;
        golpes++; columpiar((golpes % 2 ? 1 : -1) * 0.6);
        v.chispas(new T.Vector3(0, 1.7, 0.5), colores[golpes % colores.length], 30, 1.8);
        if (golpes < this.golpesNecesarios) return false;
        rota = true;
        const G = window.gsap, centro = new T.Vector3(0, 1.65, 0);
        partes.forEach((m) => {
          m.material = m.material.clone(); m.material.transparent = true;
          const dir = new T.Vector3(azar(-1, 1), azar(0.2, 1), azar(-1, 1)).normalize();
          if (G) { G.to(m.position, { x: m.position.x + dir.x * azar(1, 2.2), y: m.position.y - azar(1.5, 3), z: m.position.z + dir.z * azar(1, 2), duration: 1.5, ease: 'power2.in' }); G.to(m.rotation, { x: azar(-6, 6), y: azar(-6, 6), z: azar(-6, 6), duration: 1.5 }); G.to(m.material, { opacity: 0, duration: 0.6, delay: 0.9 }); }
          else m.visible = false;
        });
        cuerda.visible = false;
        v.chispas(centro.clone(), '#FFD27A', 140, 3.2); v.dulces(centro.clone());
        sorpresa.visible = true;
        if (G) { G.to(sorpresa.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'elastic.out(1, .45)', delay: 0.3 }); G.to(sorpresa.position, { y: 1.9, duration: 1.4, ease: 'power2.out', delay: 0.3 }); } else sorpresa.scale.setScalar(1);
        return true;
      },
      alTocar(v) { if (rota) { v.chispas(sorpresa.position.clone(), '#FFD27A', 50); return; } columpiar(0.4); }
    };
  },

  casaJengibre() {
    const g = new T.Group();
    const galleta = fisico('#B06A35', { roughness: 0.78, bumpMap: texturaRuido(5), bumpScale: 1.4 });
    const glaseado = fisico('#FFFDF7', { roughness: 0.45, clearcoat: 0.3 });
    const dulce = (c) => fisico(c, { roughness: 0.25, clearcoat: 1 });
    const colores = ['#D9534F', '#7FB069', '#F2C14E', '#F49AC2', '#6EC1E4'];
    const base = sombra(new T.Mesh(new T.CylinderGeometry(1.55, 1.6, 0.08, 64), fisico('#EDEDED', { metalness: 0.5, roughness: 0.3 }))); base.position.y = 0.04; g.add(base);
    const nieve = sombra(new T.Mesh(new T.CylinderGeometry(1.44, 1.5, 0.06, 64), glaseado)); nieve.position.y = 0.1; g.add(nieve);
    for (const [x, z, r] of [[-1.05, -0.55, 0.22], [1.0, -0.7, 0.18], [-0.95, 0.75, 0.16], [1.1, 0.35, 0.14]]) { const m = sombra(new T.Mesh(new T.SphereGeometry(r, 20, 14), glaseado)); m.scale.y = 0.45; m.position.set(x, 0.13, z); g.add(m); }
    const casa = new T.Group(); casa.position.y = 0.13; casa.scale.setScalar(1.15); g.add(casa);
    const cuerpo = sombra(new T.Mesh(new RoundedBoxGeometry(1.3, 0.95, 1.0, 3, 0.05), galleta)); cuerpo.position.y = 0.475; casa.add(cuerpo);
    const tri = new T.Shape(); tri.moveTo(-0.65, 0); tri.lineTo(0.65, 0); tri.lineTo(0, 0.5); tri.closePath();
    const hastial = sombra(new T.Mesh(new T.ExtrudeGeometry(tri, { depth: 0.98, bevelEnabled: false }), galleta)); hastial.position.set(0, 0.95, -0.49); casa.add(hastial);
    // techo: dos placas con filas de glaseado, dulces y gotas en el alero
    const ang = Math.atan2(0.5, 0.65);
    for (const lado of [-1, 1]) {
      const placa = sombra(new T.Mesh(new RoundedBoxGeometry(0.9, 0.09, 1.28, 3, 0.03), galleta));
      placa.position.set(lado * 0.352, 1.238, 0); placa.rotation.z = -lado * ang; casa.add(placa);
      for (let i = 0; i < 10; i++) { const b = new T.Mesh(new T.SphereGeometry(0.048, 12, 10), glaseado); b.position.set(lado * 0.44, -0.03, -0.58 + i * 0.129); placa.add(b); }
      for (const x of [-0.28, 0, 0.28]) { const fila = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 1.2, 6), glaseado); fila.rotation.x = Math.PI / 2; fila.position.set(x, 0.048, 0); placa.add(fila); }
      for (let i = 0; i < 6; i++) { const d = new T.Mesh(new T.SphereGeometry(0.046, 14, 10), dulce(colores[(i + (lado > 0 ? 2 : 0)) % 5])); d.scale.y = 0.7; d.position.set((i % 2 ? 0.14 : -0.14), 0.06, -0.42 + Math.floor(i / 2) * 0.42); placa.add(d); }
    }
    const cumbrera = sombra(new T.Mesh(new T.CapsuleGeometry(0.06, 1.22, 6, 12), glaseado)); cumbrera.rotation.x = Math.PI / 2; cumbrera.position.y = 1.53; casa.add(cumbrera);
    const chimenea = sombra(new T.Mesh(new RoundedBoxGeometry(0.17, 0.34, 0.17, 2, 0.02), galleta)); chimenea.position.set(0.36, 1.42, -0.26); casa.add(chimenea);
    const tapaNieve = new T.Mesh(new RoundedBoxGeometry(0.23, 0.07, 0.23, 2, 0.03), glaseado); tapaNieve.position.set(0.36, 1.6, -0.26); casa.add(tapaNieve);
    const humoMat = new T.MeshStandardMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
    const bocanadas = Array.from({ length: 4 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(0.07, 14, 10), humoMat.clone()); casa.add(m); return { m, fase: i / 4 }; });
    for (const [x, z] of [[-0.65, 0.5], [0.65, 0.5], [-0.65, -0.5], [0.65, -0.5]]) { const p = new T.Mesh(new T.CylinderGeometry(0.026, 0.026, 0.95, 8), glaseado); p.position.set(x, 0.475, z); casa.add(p); }
    for (let i = 0; i < 9; i++) { const o = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), glaseado); o.scale.set(1, 0.6, 0.5); o.position.set(-0.6 + i * 0.15, 0.93, 0.51); casa.add(o); }
    // puerta, ventanas y óculo con luz cálida
    const puerta = sombra(new T.Mesh(new RoundedBoxGeometry(0.3, 0.46, 0.04, 3, 0.02), fisico('#6B3A1E', { roughness: 0.6 }))); puerta.position.set(0, 0.24, 0.51); casa.add(puerta);
    const arco = new T.Mesh(new T.TorusGeometry(0.165, 0.02, 8, 28, Math.PI), glaseado); arco.position.set(0, 0.31, 0.535); casa.add(arco);
    const pomo = new T.Mesh(new T.SphereGeometry(0.025, 10, 8), dulce('#F2C14E')); pomo.position.set(0.08, 0.24, 0.54); casa.add(pomo);
    const luzVentana = new T.MeshStandardMaterial({ color: '#FFD27A', emissive: '#FFB347', emissiveIntensity: 1.2, roughness: 0.4 });
    const ventana = (x, y, z, ry) => { const v = new T.Group(); v.position.set(x, y, z); v.rotation.y = ry; v.add(new T.Mesh(new RoundedBoxGeometry(0.27, 0.27, 0.02, 2, 0.03), glaseado)); const vid = new T.Mesh(new T.PlaneGeometry(0.2, 0.2), luzVentana); vid.position.z = 0.012; v.add(vid); const c1 = new T.Mesh(new T.BoxGeometry(0.2, 0.022, 0.01), glaseado); c1.position.z = 0.016; v.add(c1); const c2 = new T.Mesh(new T.BoxGeometry(0.022, 0.2, 0.01), glaseado); c2.position.z = 0.016; v.add(c2); casa.add(v); };
    ventana(-0.4, 0.58, 0.505, 0); ventana(0.4, 0.58, 0.505, 0); ventana(0.655, 0.55, 0, Math.PI / 2); ventana(-0.655, 0.55, 0, -Math.PI / 2);
    const oculo = new T.Mesh(new T.CircleGeometry(0.09, 28), luzVentana); oculo.position.set(0, 1.16, 0.496); casa.add(oculo);
    const aro = new T.Mesh(new T.TorusGeometry(0.1, 0.02, 8, 28), glaseado); aro.position.copy(oculo.position); casa.add(aro);
    // bastón de caramelo con rayas en espiral
    const rayas = lienzo(64, 64, (x) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#D93B3B'; x.beginPath(); x.moveTo(0, 0); x.lineTo(22, 0); x.lineTo(0, 22); x.closePath(); x.fill(); x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 22); x.lineTo(22, 64); x.lineTo(0, 64); x.closePath(); x.fill(); });
    rayas.wrapS = rayas.wrapT = T.RepeatWrapping; rayas.repeat.set(9, 1);
    const curva = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(0, 0.42, 0), new T.Vector3(0.03, 0.53, 0), new T.Vector3(0.11, 0.57, 0), new T.Vector3(0.18, 0.5, 0)]);
    const matBaston = fisico('#ffffff', { map: rayas, roughness: 0.3, clearcoat: 1 });
    const baston = sombra(new T.Mesh(new T.TubeGeometry(curva, 48, 0.035, 12), matBaston)); baston.position.set(0.9, 0, 0.42); baston.rotation.y = -0.5; casa.add(baston);
    const punta = new T.Mesh(new T.SphereGeometry(0.035, 12, 10), fisico('#D93B3B', { roughness: 0.3, clearcoat: 1 })); punta.position.copy(curva.getPoint(1)); baston.add(punta);
    // paleta de espiral
    const espiral = lienzo(128, 128, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.lineWidth = 10; ['#F49AC2', '#6EC1E4', '#F2C14E'].forEach((c, k) => { x.strokeStyle = c; x.beginPath(); for (let a = 0; a < 18; a += 0.1) { const r = a * 3.4, an = a + (k * Math.PI * 2) / 3; x.lineTo(64 + Math.cos(an) * r, 64 + Math.sin(an) * r); } x.stroke(); }); });
    const paleta = new T.Group(); paleta.position.set(-0.92, 0, 0.36); paleta.rotation.y = 0.35; casa.add(paleta);
    const palo = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.42, 8), glaseado); palo.position.y = 0.21; paleta.add(palo);
    const disco = sombra(new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.035, 32), [dulce('#F49AC2'), new T.MeshStandardMaterial({ map: espiral, roughness: 0.3 }), new T.MeshStandardMaterial({ map: espiral, roughness: 0.3 })])); disco.position.y = 0.5; disco.rotation.x = Math.PI / 2; paleta.add(disco);
    // camino de galletas con gomitas a los lados
    const piedra = fisico('#C98B55', { roughness: 0.8, bumpMap: texturaRuido(3), bumpScale: 0.8 });
    for (const z of [0.66, 0.84, 1.02]) { const p = sombra(new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.025, 24), piedra)); p.position.set(0, 0.0125, z); casa.add(p); }
    for (let i = 0; i < 6; i++) { const gota = sombra(new T.Mesh(new T.ConeGeometry(0.06, 0.1, 16), dulce(colores[i % 5]))); gota.position.set(i % 2 ? 0.22 : -0.22, 0.05, 0.64 + Math.floor(i / 2) * 0.18); casa.add(gota); }
    return {
      grupo: g, vista: { y: 2.5, z: 7.2, objetivo: 1.0 },
      animar(t) {
        luzVentana.emissiveIntensity = 1 + Math.sin(t * 3) * 0.15 + Math.sin(t * 7.1) * 0.08;
        for (const { m, fase } of bocanadas) { const p = (t * 0.32 + fase) % 1; m.position.set(0.36 + p * 0.18, 1.68 + p * 0.75, -0.26); m.scale.setScalar(0.6 + p * 1.7); m.material.opacity = 0.55 * (1 - p); }
      },
      alTocar(v) { rebotar(g); v.chispas(new T.Vector3(0, 1.7, 0.5), '#FFE2A8', 60); }
    };
  },

  dulces(op) {
    const g = new T.Group(), carton = fisico('#EADCC8', { roughness: 0.7 }), fondo = fisico('#C9A27A', { roughness: 0.85 });
    const W = 1.8, D = 1.25, H = 0.42, e = 0.05, dulce = (c, o = {}) => fisico(c, { roughness: 0.28, clearcoat: 1, ...o });
    const caja = new T.Group(); caja.position.y = 0.03; g.add(caja);
    caja.add(sombra(new T.Mesh(new RoundedBoxGeometry(W, e, D, 2, 0.02), fondo)));
    [[0, D / 2, W, 0], [0, -D / 2, W, 0], [W / 2, 0, D, Math.PI / 2], [-W / 2, 0, D, Math.PI / 2]].forEach(([x, z, L, ry]) => { const p = sombra(new T.Mesh(new RoundedBoxGeometry(L + e, H, e, 2, 0.02), carton)); p.position.set(x, H / 2, z); p.rotation.y = ry; caja.add(p); });
    const cinta = fisico(P.oro, { roughness: 0.3, metalness: 0.45 });
    const banda = new T.Mesh(new T.BoxGeometry(W + e + 0.01, 0.07, 0.01), cinta); banda.position.set(0, H * 0.5, D / 2 + e / 2 + 0.006); caja.add(banda);
    const lazo = moño(P.oro, 0.62); lazo.position.set(W * 0.28, H * 0.55, D / 2 + e / 2 + 0.05); caja.add(lazo);
    for (const x of [-W / 6, W / 6]) { const div = new T.Mesh(new T.BoxGeometry(0.02, H * 0.75, D - e), carton); div.position.set(x, H * 0.375, 0); caja.add(div); }
    const divZ = new T.Mesh(new T.BoxGeometry(W - e, H * 0.75, 0.02), carton); divZ.position.set(0, H * 0.375, 0); caja.add(divZ);
    const celdas = [-W / 3, 0, W / 3].flatMap((x) => [-D / 4, D / 4].map((z) => [x, z]));
    const dulces = [];
    const poner = (m, [cx, cz], dx, dy, dz) => { m.position.set(cx + dx, dy, cz + dz); m.userData.y0 = dy; m.userData.salto = 0; m.traverse((o) => { if (o.isMesh) sombra(o); }); caja.add(m); dulces.push(m); return m; };
    for (let i = 0; i < 4; i++) poner(new T.Mesh(new RoundedBoxGeometry(0.17, 0.09, 0.17, 2, 0.03), dulce(i % 2 ? '#5A3825' : '#7B4A2E', { clearcoat: 0.6 })), celdas[0], ((i % 2) - 0.5) * 0.2, 0.08, (Math.floor(i / 2) - 0.5) * 0.2);
    const envuelto = (c) => { const gr = new T.Group(); gr.add(new T.Mesh(new T.SphereGeometry(0.07, 16, 12), dulce(c))); for (const lado of [-1, 1]) { const pt = new T.Mesh(new T.ConeGeometry(0.05, 0.08, 10), dulce(c)); pt.position.x = lado * 0.1; pt.rotation.z = lado * Math.PI / 2; gr.add(pt); } return gr; };
    ['#F49AC2', '#9ED9C6', P.oro, '#E8A0B4'].forEach((c, i) => { const m = envuelto(c); m.rotation.y = 0.4 + i * 0.7; poner(m, celdas[1], ((i % 2) - 0.5) * 0.24, 0.11, (Math.floor(i / 2) - 0.5) * 0.22); });
    const COL = ['#E84855', '#F9DC5C', '#3BB273', '#F28F3B'];
    for (let i = 0; i < 9; i++) { const c = COL[i % 4]; poner(new T.Mesh(new T.SphereGeometry(0.055, 14, 10), dulce(c, { emissive: c, emissiveIntensity: 0.08, roughness: 0.18 })), celdas[2], ((i % 3) - 1) * 0.12, 0.085 + (i % 2) * 0.02, (Math.floor(i / 3) - 1) * 0.12); }
    const espiral = lienzo(128, 128, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.lineWidth = 11; ['#E84855', '#F9DC5C', '#6EC1E4'].forEach((c, k) => { x.strokeStyle = c; x.beginPath(); for (let a = 0; a < 18; a += 0.1) { const r = a * 3.4, an = a + (k * Math.PI * 2) / 3; x.lineTo(64 + Math.cos(an) * r, 64 + Math.sin(an) * r); } x.stroke(); }); });
    for (let i = 0; i < 2; i++) { const p = new T.Group(); const palo = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.55, 8), estandar('#FFFFFF')); palo.position.y = 0.27; p.add(palo); const disco = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.035, 32), [dulce('#E84855'), new T.MeshStandardMaterial({ map: espiral, roughness: 0.3 }), new T.MeshStandardMaterial({ map: espiral, roughness: 0.3 })]); disco.position.y = 0.62; disco.rotation.x = Math.PI / 2; p.add(disco); p.rotation.z = (i ? -1 : 1) * 0.22; poner(p, celdas[3], (i - 0.5) * 0.2, 0.03, 0); }
    for (let i = 0; i < 3; i++) { const maz = new T.Group(); maz.add(new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.05, 24), fisico('#E7CFA3', { roughness: 0.95, bumpMap: texturaRuido(2), bumpScale: 0.6 }))); const papel = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.03, 24, 1, true), fisico('#FFFFFF', { side: T.DoubleSide, roughness: 0.6 })); papel.position.y = -0.01; maz.add(papel); poner(maz, celdas[4], (i - 1) * 0.175, 0.075, 0); }
    const geoCor = geoCorazon(0.09, 0.04, 0.03);
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(geoCor, dulce('#C7303F', { metalness: 0.6, roughness: 0.22 })); c.rotation.x = -1.2; poner(c, celdas[5], (i - 1) * 0.17, 0.11, 0); }
    // tapa recargada atrás, con la etiqueta de frente
    const tapa = new T.Group(); tapa.position.set(0, 0.7, -D / 2 - e - 0.24); tapa.rotation.x = -0.28; g.add(tapa);
    tapa.add(sombra(new T.Mesh(new RoundedBoxGeometry(W + 0.08, D + 0.08, 0.06, 2, 0.02), carton)));
    const etiqueta = lienzo(512, 320, (x, w, h) => { x.fillStyle = '#F6EFE4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#C9A262'; x.lineWidth = 8; x.strokeRect(14, 14, w - 28, h - 28); x.lineWidth = 2; x.strokeRect(30, 30, w - 60, h - 60); x.textAlign = 'center'; x.fillStyle = '#7A5A33'; x.font = '600 32px "Bodoni Moda", Georgia, serif'; x.fillText('TUS DULCES FAVORITOS', w / 2, 128); x.font = '400 70px Parisienne, cursive'; x.fillText(`Para ${op.para || ''}`, w / 2, 224); });
    const placa = new T.Mesh(new T.PlaneGeometry(1.5, 0.94), new T.MeshStandardMaterial({ map: etiqueta, roughness: 0.6 })); placa.position.z = 0.032; tapa.add(placa);
    const lv = new T.Mesh(new T.BoxGeometry(0.07, D + 0.09, 0.012), cinta); lv.position.set(0.84, 0, 0.036); tapa.add(lv);
    return {
      grupo: g, vista: { y: 4.1, z: 4.5, objetivo: 0.3 },
      animar(t) { dulces.forEach((m, i) => { m.position.y = m.userData.y0 + Math.sin(t * 2 + i) * 0.006 + m.userData.salto; }); },
      alTocar(v) { const G = window.gsap; if (G) dulces.forEach((m, i) => G.fromTo(m.userData, { salto: 0.22 + Math.random() * 0.12 }, { salto: 0, duration: 0.8, ease: 'bounce.out', delay: i * 0.012 })); v.chispas(new T.Vector3(0, 0.8, 0), '#FFE2A8', 60); }
    };
  },

  estrella() {
    const g = new T.Group(), pivote = new T.Group(); pivote.position.y = 3.7; g.add(pivote);
    const cuerda = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1.2, 6), estandar('#E8DCCB')); cuerda.position.y = -0.6; pivote.add(cuerda);
    const cuerpo = new T.Group(); cuerpo.position.y = -2.15; pivote.add(cuerpo);
    const rayas = texturaRayas(['#DDA79C', '#F6EEE3', '#D2AE6D', '#A9B89A']), papel = fisico('#ffffff', { map: rayas, roughness: 0.55, sheen: 0.5 });
    cuerpo.add(sombra(new T.Mesh(new T.SphereGeometry(0.42, 40, 30), papel)));
    const borlas = ['#D9A7A0', P.oro, P.salvia, '#F4ECE1'];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + Math.PI / 2, pico = sombra(new T.Mesh(new T.ConeGeometry(0.2, 0.82, 28), papel));
      pico.position.set(Math.cos(a) * 0.67, Math.sin(a) * 0.67, 0); pico.rotation.z = a - Math.PI / 2; cuerpo.add(pico);
      for (let j = 0; j < 3; j++) { const b = new T.Mesh(new T.CylinderGeometry(0.012, 0.04, 0.28, 8), estandar(borlas[(k + j) % 4])); b.position.set(Math.cos(a) * 1.17 + (j - 1) * 0.03, Math.sin(a) * 1.17, (j - 1) * 0.03); b.rotation.z = a - Math.PI / 2 + (j - 1) * 0.25; cuerpo.add(b); }
    }
    return { grupo: g, animar(t) { pivote.rotation.z = Math.sin(t * 1.2) * 0.09; cuerpo.rotation.y = Math.sin(t * 0.6) * 0.5; }, alTocar(v) { const G = window.gsap; if (G) G.fromTo(pivote.rotation, { z: 0.45 }, { z: 0, duration: 2.4, ease: 'elastic.out(1, .2)' }); v.chispas(new T.Vector3(0, 1.5, 0.5), '#F2C9A0', 80, 2.8); } };
  }
};

/* ---------- visor: escena, luces, podio, desenvolver y tocar ---------- */
function soportaWebGL() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } }

export async function montar(contenedor, nombre, op = {}) {
  if (!MODELOS[nombre] || !soportaWebGL()) return null;
  try { await Promise.all([document.fonts.load('400 80px Parisienne'), document.fonts.load('600 30px "Bodoni Moda"')]); } catch { /* fuentes del sistema */ }
  const ancho = () => contenedor.clientWidth || 320, alto = () => contenedor.clientHeight || 300;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(ancho(), alto());
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  contenedor.append(renderer.domElement);
  const escena = new T.Scene(), pmrem = new T.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camara = new T.PerspectiveCamera(32, ancho() / alto(), 0.1, 100);
  const sol = new T.DirectionalLight('#FFF4E6', 2.4); sol.position.set(3, 7, 4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.radius = 5;
  Object.assign(sol.shadow.camera, { near: 1, far: 20, left: -4, right: 4, top: 4, bottom: -4 });
  escena.add(sol, new T.HemisphereLight('#FFFAF2', '#CDB89F', 0.45));
  const blanco = fisico('#F4EDE3', { roughness: 0.75 });
  const podio1 = sombra(new T.Mesh(new T.CylinderGeometry(2.05, 2.1, 0.2, 72), blanco)); podio1.position.y = -0.4; escena.add(podio1);
  const podio2 = sombra(new T.Mesh(new T.CylinderGeometry(1.6, 1.62, 0.3, 72), blanco)); podio2.position.y = -0.15; escena.add(podio2);
  const controles = new OrbitControls(camara, renderer.domElement);
  Object.assign(controles, { enableDamping: true, enablePan: false, minDistance: 5, maxDistance: 10, minPolarAngle: 0.6, maxPolarAngle: 1.5, autoRotateSpeed: 1.1 });
  const modelo = MODELOS[nombre](op), vista = modelo.vista || {};
  camara.position.set(0, vista.y ?? 2.1, vista.z ?? 7.4); controles.target.set(0, vista.objetivo ?? 1.3, 0);
  controles.autoRotate = modelo.autoRotar !== false;
  escena.add(modelo.grupo);
  const efectos = [], visor = { camara, chispas: (pos, color, n, fuerza) => efectos.push(chispas(escena, pos, color, n, fuerza)), dulces: (pos) => efectos.push(lluviaDulces(escena, pos)) };
  let porRomper = !!(op.envuelto && modelo.rompible);
  let caja = null;
  if (op.envuelto && !modelo.rompible) { caja = cajaRegalo(); escena.add(caja.grupo); modelo.grupo.visible = false; modelo.grupo.scale.setScalar(0.001); }
  const reloj = new T.Clock();
  function cuadro() {
    const dt = Math.min(reloj.getDelta(), 0.05), t = reloj.elapsedTime;
    if (modelo.grupo.visible) modelo.animar?.(t, dt, visor);
    if (caja && caja.grupo.visible) caja.animar(t);
    for (let i = efectos.length - 1; i >= 0; i--) if (!efectos[i](dt)) efectos.splice(i, 1);
    controles.update(); renderer.render(escena, camara);
  }
  renderer.setAnimationLoop(cuadro);
  function desenvolver() {
    if (!caja || caja.abriendo) return;
    caja.abriendo = true; op.alDesenvolver?.();
    caja.abrir(() => { escena.remove(caja.grupo); });
    const G = window.gsap;
    setTimeout(() => {
      modelo.grupo.visible = true; visor.chispas(new T.Vector3(0, 1.2, 0), '#F2D399', 120, 3);
      if (G) G.to(modelo.grupo.scale, { x: 1, y: 1, z: 1, duration: 1.2, ease: 'elastic.out(1, .45)' }); else modelo.grupo.scale.setScalar(1);
      op.alAbrir?.();
    }, 650);
  }
  function golpearPinata() {
    const rota = modelo.golpear(visor);
    op.alGolpe?.(modelo.golpes(), modelo.golpesNecesarios);
    if (rota) { porRomper = false; setTimeout(() => op.alAbrir?.(), 1300); }
  }
  // Toque (sin arrastrar) sobre la escena: desenvolver o interactuar con el regalo
  const ray = new T.Raycaster(), ptr = new T.Vector2();
  let inicio = null;
  const abajo = (e) => { inicio = { x: e.clientX, y: e.clientY }; };
  const arriba = (e) => {
    if (!inicio || Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 6) { inicio = null; return; }
    inicio = null;
    if (caja && !caja.abriendo) return desenvolver();
    if (porRomper) return golpearPinata();
    const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camara);
    if (ray.intersectObject(modelo.grupo, true).length) modelo.alTocar?.(visor);
  };
  renderer.domElement.addEventListener('pointerdown', abajo);
  renderer.domElement.addEventListener('pointerup', arriba);
  const ajustar = () => { renderer.setSize(ancho(), alto()); camara.aspect = ancho() / alto(); camara.updateProjectionMatrix(); };
  const ro = new ResizeObserver(ajustar); ro.observe(contenedor);
  const api = {
    desenvolver, renderizar: cuadro,
    tocar: () => (caja && !caja.abriendo ? desenvolver() : porRomper ? golpearPinata() : modelo.alTocar?.(visor)),
    destruir() {
      renderer.setAnimationLoop(null); ro.disconnect(); controles.dispose();
      escena.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { Object.values(m).forEach((v) => v?.isTexture && v.dispose()); m.dispose(); }); });
      escena.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss?.(); renderer.domElement.remove();
      if (window.__regalo3d === api) window.__regalo3d = null;
    }
  };
  window.__regalo3d = api; // útil para pruebas
  return api;
}

window.Regalos3D = { montar, modelos: Object.keys(MODELOS) };

