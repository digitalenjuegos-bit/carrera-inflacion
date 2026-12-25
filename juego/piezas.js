/* Taller de formas: todo el arte del juego se construye aquí con código (sin modelos ni imágenes ajenas).
   Cada objeto junta sus partes en una sola malla con color por vértice: pocas llamadas de dibujo en laptops. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ══════════ Curvatura del mundo: la calle se pierde tras el horizonte y dobla suavemente ══════════ */
export const curva = { value: new THREE.Vector2(0, 0.0009) };
export function curvar(mat) {
  mat.onBeforeCompile = s => {
    s.uniforms.curva = curva;
    s.vertexShader = 'uniform vec2 curva;\n' + s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n float lejos = min(0.0, mvPosition.z + 6.0); mvPosition.y -= lejos * lejos * curva.y; mvPosition.x += lejos * lejos * curva.x; gl_Position = projectionMatrix * mvPosition;');
  };
  mat.customProgramCacheKey = () => 'curva';
  return mat;
}
const std = o => curvar(new THREE.MeshStandardMaterial(o));
export const MAT = {
  mate: std({ vertexColors: true, roughness: 0.82 }),
  brillo: std({ vertexColors: true, roughness: 0.22, metalness: 0.35 }),
  luz: std({ vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.0 }),
  hoja: std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })
};
for (const k in MAT) MAT[k].name = k;
/* «luz»: el color propio también brilla (ventanas encendidas, focos); de noche brilla más */
export const brilloLuz = { value: 0.95 };
{ const antes = MAT.luz.onBeforeCompile; MAT.luz.onBeforeCompile = s => { antes(s); s.uniforms.brilloLuz = brilloLuz; s.fragmentShader = 'uniform float brilloLuz;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor * brilloLuz;'); }; MAT.luz.customProgramCacheKey = () => 'curva-luz'; }

export const GEO = {
  caja: new THREE.BoxGeometry(1, 1, 1), cil: new THREE.CylinderGeometry(0.5, 0.5, 1, 12), cil6: new THREE.CylinderGeometry(0.5, 0.5, 1, 7),
  cono: new THREE.ConeGeometry(0.5, 1, 14), esf: new THREE.SphereGeometry(0.5, 14, 10), esfB: new THREE.SphereGeometry(0.5, 7, 5), toro: new THREE.TorusGeometry(0.5, 0.12, 8, 20)
};
export const redonda = (x, y, z, r = 0.08, s = 2) => new RoundedBoxGeometry(x, y, z, s, r);

/* Gente, palmas, faroles, bancas, macetas y puestos hechos en Blender (modelos/barrio.py). Vacío = se usan las piezas en código */
export const BARRIO = new Map();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
export class Pieza {
  constructor() { this.l = { mate: [], brillo: [], luz: [], hoja: [] }; this.marco = null; }
  add(geo, color, [x, y, z], s = 1, rot = null, mat = 'mate', ao = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.clearGroups();
    const [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s];
    _q.setFromEuler(_e.set(...(rot || [0, 0, 0]))); g.applyMatrix4(_m.compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(sx, sy, sz))); if (this.marco) g.applyMatrix4(this.marco);
    const n = g.attributes.position.count, col = new Float32Array(n * 3); _c.set(color);
    const y0 = this.marco ? this.marco.elements[13] : 0; for (let i = 0; i < n; i++) { const k = ao ? 1 - ao * Math.max(0, 1 - (g.attributes.position.getY(i) - y0) / 1.6) : 1; col.set([_c.r * k, _c.g * k, _c.b * k], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); this.l[mat].push(g); return this;
  }
  /* modelo de Blender (barrio.glb): sus partes se suman a la misma malla; tintes = {ropa, piel, pelo} */
  modelo(grupo, [x, y, z], s = 1, giro = 0, tintes = {}) {
    const [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s];
    for (const { mat, geo } of BARRIO.get(grupo)) {
      const g = geo.clone(); _q.setFromEuler(_e.set(0, giro, 0)); g.applyMatrix4(_m.compose(new THREE.Vector3(x, y, z), _q, new THREE.Vector3(sx, sy, sz))); if (this.marco) g.applyMatrix4(this.marco);
      if (!this.l[mat]) { const a = g.attributes.color.array; _c.set(tintes[mat] || '#ffffff'); for (let i = 0; i < a.length; i += 3) { a[i] *= _c.r; a[i + 1] *= _c.g; a[i + 2] *= _c.b; } }
      (this.l[mat] || this.l.mate).push(g);
    }
    return this;
  }
  caja(c, p, s, r, m, ao) { return this.add(GEO.caja, c, p, s, r, m, ao); }
  /* sombra = proyecta sombra */
  hacer(sombra = true) {
    const g = new THREE.Group();
    for (const k in this.l) if (this.l[k].length) { const m = new THREE.Mesh(mergeGeometries(this.l[k]), MAT[k]); m.castShadow = sombra && k !== 'luz'; m.receiveShadow = true; g.add(m); }
    return g;
  }
}

/* ══════════ Texturas pintadas en canvas ══════════ */
export function lienzo(w, h, pintar, { repetir = false, color = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pintar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export const letrero = (txt, { w = 512, h = 128, fondo = '#1b2540', tinta = '#fff', borde = null, sub = null, tam = 0.56 } = {}) => lienzo(w, h, g => {
  g.fillStyle = fondo; g.fillRect(0, 0, w, h); if (borde) { g.strokeStyle = borde; g.lineWidth = h * 0.08; g.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h - h * 0.08); }
  g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; let t = h * tam; g.font = `900 ${t}px system-ui, sans-serif`;
  while (g.measureText(txt).width > w * 0.9) { t *= 0.94; g.font = `900 ${t}px system-ui, sans-serif`; }
  g.fillText(txt, w / 2, sub ? h * 0.38 : h * 0.54); if (sub) { let k = h * 0.21; g.font = `700 ${k}px system-ui, sans-serif`; while (g.measureText(sub).width > w * 0.9) { k *= 0.94; g.font = `700 ${k}px system-ui, sans-serif`; } g.fillText(sub, w / 2, h * 0.76); }
});
export function cartel(tex, w, h, luz = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: tex, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: luz, side: THREE.DoubleSide })); return m;
}

/* ══════════ Vegetación y mobiliario ══════════ */
function geoPalma() {   /* hoja de palma: nervio curvo con foliolos a cada lado */
  const p = [], N = 13, pt = u => [0, 0.55 * Math.sin(u * 2.1) - 1.25 * u * u, 2.5 * u];
  for (let i = 1; i < N; i++) { const u = i / N, a = pt(u), b = pt(u + 0.06), l = 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.16)) + 0.08;
    [-1, 1].forEach(s => { const q = [s * l, a[1] - 0.28 * l, a[2] + 0.42 * l]; p.push(...(s > 0 ? [...a, ...q, ...b] : [...a, ...b, ...q])); }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
const HOJA = geoPalma();
export function palma(P, x, z, h, r) {
  if (BARRIO.size) { const e = 0.94 + r() * 0.16; P.modelo('palma-' + (r() < 0.5 ? 0 : 1), [x, 0, z], [e, h / 6.4, e], r() * 6.28); return; }
  const inc = (r() - 0.5) * 0.9, en = u => x + inc * u * u, NS = 12, t = h / NS;   /* tronco curvo y anillado */
  for (let k = 0; k < NS; k++) { const u = (k + 0.5) / NS, gr = 0.4 - 0.17 * Math.sqrt(u), g = -Math.atan(2 * inc * u / h); P.add(GEO.cil, k % 2 ? '#a58d6d' : '#98805f', [en(u), (k + 0.5) * t, z], [gr, t * 1.06, gr], [0, 0, g], 'mate', 0.25); P.add(GEO.cil, '#7f694d', [en((k + 1) / NS), (k + 1) * t, z], [gr + 0.025, 0.045, gr + 0.025], [0, 0, g]); }
  const py = h;
  const cx = en(1); for (let k = 0; k < 12; k++) P.add(HOJA, ['#4f9c3c', '#3f8a37', '#69b04a'][k % 3], [cx, py - 0.05, z], 0.95 + r() * 0.25, [k % 2 ? -0.35 : 0.12, k * Math.PI / 6 + r() * 0.3, 0], 'hoja');
  for (let k = 0; k < 3; k++) P.add(GEO.esfB, '#8a5a2c', [cx + Math.cos(k * 2.1) * 0.2, py - 0.18, z + Math.sin(k * 2.1) * 0.2], 0.24);
}
export function farol(P, x, z) {
  if (BARRIO.size) { P.modelo('farol', [x, 0, z]); return; }
  P.add(GEO.cil, '#22483f', [x, 0.18, z], [0.34, 0.36, 0.34]); P.add(GEO.cil6, '#22483f', [x, 2.1, z], [0.11, 4.2, 0.11]);
  P.caja('#22483f', [x, 4.1, z], [1.1, 0.07, 0.07]);
  [-0.5, 0.5].forEach(d => { P.add(GEO.esf, '#fff0c2', [x + d, 3.86, z], [0.34, 0.38, 0.34], null, 'luz'); P.add(GEO.cono, '#22483f', [x + d, 4.12, z], [0.36, 0.2, 0.36]); });
}
export function banca(P, x, z) { if (BARRIO.size) { P.modelo('banca', [x, 0, z]); return; } P.caja('#a8683a', [x, 0.5, z], [0.5, 0.07, 1.7]); P.caja('#a8683a', [x - 0.27, 0.85, z], [0.07, 0.45, 1.7], [0, 0, 0.15]); [-0.7, 0.7].forEach(d => P.caja('#2b3a44', [x, 0.25, z + d], [0.42, 0.5, 0.08])); }
export function maceta(P, x, z, r) {
  if (BARRIO.size) { P.modelo('maceta', [x, 0, z], 0.95 + r() * 0.15, r() * 6.28, { ropa: ['#ff5c8a', '#ffd23f', '#ff8a3d', '#ffffff'][Math.floor(r() * 4)] }); return; }
  P.add(GEO.cil, '#c65f3c', [x, 0.3, z], [0.7, 0.6, 0.7], null, 'mate', 0.35);
  for (let k = 0; k < 6; k++) P.add(GEO.esfB, k % 2 ? '#4c9a42' : '#66b150', [x + (r() - 0.5) * 0.5, 0.72 + r() * 0.3, z + (r() - 0.5) * 0.5], 0.42);
  const c = ['#ff5c8a', '#ffd23f', '#ff8a3d'][Math.floor(r() * 3)]; for (let k = 0; k < 7; k++) P.add(GEO.esfB, c, [x + (r() - 0.5) * 0.7, 0.95 + r() * 0.25, z + (r() - 0.5) * 0.7], 0.13);
}

/* ══════════ Casa de barrio patrimonial: balcones, persianas, zócalo, cornisa y teja ══════════ */
const PALETA = [['#f2b84b', '#fff4dc', '#2f7f86'], ['#e2725b', '#fff1e2', '#2c5b7c'], ['#5fb3b3', '#f7fbf4', '#b5483a'], ['#f4e3c1', '#ffffff', '#3d7a5a'], ['#7a9fd4', '#f7f7ff', '#8a4a2c'], ['#f08a7b', '#fff6ee', '#3b6c8e'], ['#a5c882', '#fbfff2', '#95513c'], ['#d98bb0', '#fff5fa', '#4a5f8f']];
export function casa(P, x, z, w, r, k, luces = 0.35) {
  const [muro, borde, madera] = PALETA[k % PALETA.length], pisos = 2 + Math.floor(r() * 2.4), PB = 3.2, A = 2.8, h = PB + (pisos - 1) * A, f = x - 0.02;
  P.caja(muro, [x + 2.5, h / 2, z], [5, h, w - 0.06], null, 'mate', 0.35);
  P.caja('#8d8378', [x + 2.45, 0.35, z], [5.06, 0.7, w - 0.02], null, 'mate', 0.3);
  P.caja(borde, [x + 2.3, PB + 0.02, z], [5, 0.16, w]); P.caja(borde, [x + 2.2, h, z], [5.2, 0.3, w]); P.caja(borde, [x + 2.1, h + 0.2, z], [5.4, 0.12, w]);
  for (const s of [-1, 1]) P.caja(borde, [x + 0.02, h / 2, z + s * (w / 2 - 0.16)], [0.14, h, 0.26], null, 'mate', 0.35);
  /* teja */
  P.caja('#b4553a', [x + 1.5, h + 0.75, z], [3.6, 0.16, w + 0.1], [0, 0, 0.32]); for (let i = 0; i < Math.floor(w / 0.5); i++) P.add(GEO.cil6, i % 2 ? '#c2613f' : '#a94c34', [x + 1.5, h + 0.84, z - w / 2 + 0.25 + i * 0.5], [0.22, 3.6, 0.3], [0, 0, 0.32 + Math.PI / 2]);
  /* planta baja: local con toldo rayado, vitrina y puerta */
  const lz = z + (r() < 0.5 ? -1 : 1) * w * 0.2, pz = 2 * z - lz;
  P.caja(borde, [f, 1.5, lz], [0.1, 2.3, w * 0.5]); P.caja('#c08a52', [f - 0.05, 1.5, lz], [0.06, 2, w * 0.45], null, 'luz');
  /* tienda abierta: dos repisas con frascos y latas */
  for (const y of [1.3, 1.95]) { P.caja('#7a5236', [f - 0.16, y, lz], [0.22, 0.06, w * 0.44]); const n = Math.floor(w * 0.44 / 0.34); for (let q = 0; q < n; q++) P.add(GEO.cil6, ['#e4513f', '#2f9e6e', '#f2b632', '#2f7de1', '#f7f3e8'][(q * 3 + (y > 1.5 ? 1 : 0) + n) % 5], [f - 0.17, y + 0.2 + (q % 3) * 0.03, lz - w * 0.22 + 0.17 + q * 0.34], [0.19, 0.32 + (q % 3) * 0.06, 0.21]); }
  P.caja(borde, [f, 1.35, pz], [0.1, 2.7, 1.5]); P.caja(madera, [f - 0.06, 1.28, pz], [0.1, 2.5, 1.2]); P.add(GEO.esfB, '#e8c15a', [f - 0.14, 1.2, pz + 0.42], 0.1, null, 'brillo');
  const tol = ['#e4513f', '#2f7de1', '#2f9e6e', '#f2a62b'][Math.floor(r() * 4)], nt = 8, tw = w * 0.56 / nt;
  for (let i = 0; i < nt; i++) { const tz = lz - w * 0.28 + tw * (i + 0.5); P.caja(i % 2 ? '#fffaf0' : tol, [f - 0.62, 2.82, tz], [1.35, 0.06, tw], [0, 0, 0.36]); P.add(GEO.cil6, i % 2 ? '#fffaf0' : tol, [f - 1.25, 2.52, tz], [0.05, 0.3, tw], null); }
  /* cajones de fruta frente al local */
  for (let i = 0; i < 3; i++) { const cz = lz + (i - 1) * 0.95, col = ['#f7941d', '#ffd23f', '#d9433a', '#7cb342'][Math.floor(r() * 4)]; P.caja('#b98a52', [f - 0.75, 0.55, cz], [0.75, 0.3, 0.8]); P.caja('#8a633a', [f - 0.75, 0.2, cz], [0.6, 0.4, 0.7]); for (let q = 0; q < 6; q++) P.add(GEO.esfB, col, [f - 0.95 + (q % 2) * 0.36, 0.75, cz - 0.25 + Math.floor(q / 2) * 0.25], 0.27); }
  /* pisos altos */
  for (let p = 1; p < pisos; p++) {
    const y = PB + (p - 1) * A + 1.4, nv = w > 8 ? 3 : 2, balcon = r() < 0.65;
    for (let i = 0; i < nv; i++) {
      const vz = z + (i - (nv - 1) / 2) * (w / (nv + 0.35)), enc = r() < luces;
      P.caja(borde, [f, y, vz], [0.12, 1.9, 1.3]); P.caja(enc ? '#ffd07a' : '#2c4a5e', [f - 0.06, y, vz], [0.06, 1.6, 0.95], null, enc ? 'luz' : 'brillo');
      P.caja(borde, [f - 0.09, y, vz], [0.05, 1.6, 0.06]); P.caja(borde, [f - 0.09, y + 0.2, vz], [0.05, 0.06, 0.95]);
      for (const s of [-1, 1]) { P.caja(madera, [f - 0.1, y, vz + s * 0.78], [0.08, 1.7, 0.5]); for (let q = 0; q < 5; q++) P.caja('#00000022'.slice(0, 7), [f - 0.142, y - 0.6 + q * 0.3, vz + s * 0.78], [0.01, 0.04, 0.4]); }
    }
    if (balcon) {
      const by = y - 1.15; P.caja(borde, [f - 0.5, by, z], [1.0, 0.14, w * 0.86]); P.caja(madera, [f - 0.95, by + 0.95, z], [0.1, 0.09, w * 0.86]);
      const nb = Math.floor(w * 0.86 / 0.36); for (let i = 0; i <= nb; i++) P.caja(madera, [f - 0.95, by + 0.5, z - w * 0.43 + i * 0.36], [0.05, 0.85, 0.05]);
      for (let i = 0; i < 3; i++) { const mz = z + (i - 1) * w * 0.3; P.add(GEO.esfB, '#57a548', [f - 1.0, by + 0.95, mz], [0.45, 0.4, 0.8]); for (let q = 0; q < 5; q++) P.add(GEO.esfB, '#ff4f7b', [f - 1.15 + r() * 0.2, by + 1.02 + r() * 0.15, mz - 0.3 + r() * 0.6], 0.14); }
    }
  }
}

/* ══════════ Obstáculos ══════════ */
/* ══ Modelos hechos en Blender (carpeta modelos/ → juego/*.glb). Mallas «grupo__material__n» con colores por vértice.
   Si un archivo no carga, el juego sigue con los modelos armados en código. ══ */
export function cargarGLB(nombre) {
  return new Promise(listo => new GLTFLoader().load(new URL('./' + nombre, import.meta.url).href, gltf => {
    const rgb = geo => { const c = geo.attributes.color; if (c && c.itemSize === 4) { const a = new Float32Array(c.count * 3);   /* Blender exporta RGBA; los materiales esperan RGB */
      for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); } return geo; };
    const por = {}; gltf.scene.traverse(o => { if (!o.isMesh) return; const [g, mat] = o.name.split('__'); ((por[g] ||= {})[mat] ||= []).push(rgb(o.geometry)); });
    listo(por); }, undefined, () => listo(null)));
}
/* Barrio (modelos/barrio.py): llena BARRIO; devuelve false si no carga */
export async function cargarBarrio() {
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('codigo')) return false;   /* prueba del respaldo */
  const por = await cargarGLB('barrio.glb'); if (!por) return false;
  /* viene comprimido e indexado: posición, normal y color pasan a tres números sueltos por vértice, como las piezas en código */
  const suelta = geo => { const g = new THREE.BufferGeometry(), ix = geo.index, n = ix ? ix.count : geo.attributes.position.count;
    for (const k of ['position', 'normal', 'color']) { const a = geo.attributes[k], v = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const j = ix ? ix.getX(i) : i; v[i * 3] = a.getX(j); v[i * 3 + 1] = a.getY(j); v[i * 3 + 2] = a.getZ(j); } g.setAttribute(k, new THREE.BufferAttribute(v, 3)); } return g; };
  try { const l = Object.entries(por).map(([g, m]) => [g, Object.entries(m).flatMap(([mat, gs]) => gs.map(x => ({ mat, geo: suelta(x) })))]); l.forEach(([g, v]) => BARRIO.set(g, v)); return true; }
  catch (e) { console.warn('Barrio:', e.message); return false; }
}
/* Mallas de un grupo, una por material (menos llamadas de dibujo); extra: materiales propios del modelo */
export function mallas(porMat, extra = {}) {
  return Object.entries(porMat).map(([mat, gs]) => { const geo = gs.length > 1 ? mergeGeometries(gs.map(x => x.index ? x.toNonIndexed() : x)) : gs[0];
    const m = new THREE.Mesh(geo, extra[mat] || MAT[mat] || MAT.mate); m.castShadow = mat !== 'luz'; m.receiveShadow = mat !== 'luz'; return m; });
}
/* Peatón (modelos/peaton.py): grupos cuerpo, p0, p1. Mira hacia +x; piernas p0/p1 giran en la cadera */
export async function cargarPeaton() {
  const por = await cargarGLB('peaton.glb'); if (!por) return null;
  const raiz = new THREE.Group(), nodos = { cuerpo: raiz };
  for (const [n, z] of [['p0', -0.1], ['p1', 0.1]]) { const g = new THREE.Group(); g.name = n; g.position.set(0, 0.86, z); raiz.add(g); nodos[n] = g; }
  for (const g in por) for (const m of mallas(por[g])) (nodos[g] || raiz).add(m);
  return raiz;
}
/* Obstáculos (modelos/obstaculos.py): cambia las piezas de código del molde por las de Blender y conserva lo demás
   (letreros, balizas y flecha del carrito que se cruza). Devuelve los moldes nuevos, o null si no carga. */
export async function cargarObstaculos(moldes) {
  const por = await cargarGLB('obstaculos.glb'); if (!por) return null;
  const propio = m => Object.values(MAT).includes(m.material), nuevos = {};
  const rehacer = (viejo, porMat) => { const g = new THREE.Group(); for (const m of mallas(porMat)) g.add(m); for (const h of viejo.children) if (!propio(h)) g.add(h.clone()); return g; };
  for (const k of ['bus', 'busMov', 'carrito', 'valla', 'cajas']) if (por[k] && moldes[k]) nuevos[k] = rehacer(moldes[k], por[k]);
  if (por.carrito && moldes.carritoMov) nuevos.carritoMov = rehacer(moldes.carritoMov, por.carrito);
  return nuevos;
}
/* Monstruo de la inflación (modelos/monstruo.py): grupos cuerpo, brazo0, brazo1 (giran en el hombro). Mira hacia −z */
export async function cargarMonstruo() {
  const por = await cargarGLB('monstruo.glb'); if (!por) return null;
  const ola = curvar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.1, emissive: '#4c0f96', emissiveIntensity: 0.4 }));
  const raiz = new THREE.Group(), nodos = { cuerpo: raiz };
  for (const [n, x] of [['brazo0', -2.0], ['brazo1', 2.0]]) { const g = new THREE.Group(); g.name = n; g.position.set(x, 0.75, -0.6); raiz.add(g); nodos[n] = g; }
  for (const g in por) for (const m of mallas(por[g], { ola })) (nodos[g] || raiz).add(m);
  return raiz;
}

export function crearObstaculos() {
  const o = {};
  { const P = new Pieza(); [-0.8, 0.8].forEach(x => { P.add(redonda(0.14, 1.0, 0.14, 0.04), '#f4f4f0', [x, 0.5, 0]); P.caja('#3a4450', [x, 0.05, 0], [0.2, 0.1, 0.75]); P.add(GEO.esf, '#ffb020', [x, 1.08, 0], 0.22, null, 'luz'); });
    for (const y of [0.45, 0.8]) { P.add(redonda(1.85, 0.26, 0.09, 0.03), '#fff8ee', [0, y, 0.06]); for (let k = 0; k < 5; k++) P.caja('#e8402c', [-0.74 + k * 0.37, y, 0.065], [0.17, 0.262, 0.095], [0, 0, 0]); }
    o.valla = P.hacer(); }
  { const P = new Pieza(); [[-0.5, 0, '#f7941d'], [0.5, 0, '#ffd23f']].forEach(([x, , c]) => { for (let k = 0; k < 3; k++) P.caja(k % 2 ? '#c79a60' : '#b78850', [x, 0.14 + k * 0.25, 0], [0.92, 0.2, 1]); P.caja('#7c5730', [x, 0.36, 0], [0.8, 0.7, 0.88]); for (let i = 0; i < 16; i++) P.add(GEO.esfB, c, [x - 0.33 + (i % 4) * 0.22, 0.8 + ((i * 7) % 3) * 0.04, -0.33 + Math.floor(i / 4) * 0.22], 0.25); });
    o.cajas = P.hacer(); }
  { const P = new Pieza(); [-1.02, 1.02].forEach(x => { P.add(GEO.cil, '#e9edf0', [x, 1.35, 0], [0.12, 2.7, 0.12], null, 'brillo'); P.add(GEO.cil, '#39424e', [x, 0.06, 0], [0.5, 0.12, 0.5]); });
    P.add(redonda(2.15, 1.15, 0.16, 0.06), '#6b2fb3', [0, 1.95, 0]); P.add(redonda(2.2, 0.12, 0.22, 0.04), '#ffd23f', [0, 1.36, 0], 1, null, 'luz'); P.add(redonda(2.2, 0.12, 0.22, 0.04), '#ffd23f', [0, 2.52, 0], 1, null, 'luz');
    o.toldo = P.hacer(); const c = cartel(letrero('PRECIOS ▲', { fondo: '#6b2fb3', tinta: '#ffe9a8', w: 512, h: 256, tam: 0.4 }), 2.0, 1.0, 0.5); c.position.set(0, 1.94, 0.09); o.toldo.add(c); }
  { const P = new Pieza();   /* puesto de mercado sobre ruedas */
    P.add(redonda(1.9, 0.95, 2, 0.08), '#2f9e8f', [0, 0.72, -1.05]); P.add(redonda(2, 0.1, 2.15, 0.04), '#f3e2bd', [0, 1.23, -1.05]);
    for (const x of [-0.95, 0.95]) for (const z of [-0.15, -1.95]) { P.add(GEO.cil6, '#f7f3e8', [x * 0.95, 1.8, z], [0.08, 1.2, 0.08]); P.add(GEO.cil, '#2a2f36', [x * 0.9, 0.24, z - 0.1 * Math.sign(z + 1)], [0.48, 0.16, 0.48], [0, 0, Math.PI / 2]); }
    for (let k = 0; k < 7; k++) { P.caja(k % 2 ? '#fffaf0' : '#e4513f', [-0.96 + k * 0.32, 2.55, -1.05], [0.32, 0.08, 2.5]); P.add(GEO.cil, k % 2 ? '#fffaf0' : '#e4513f', [-0.96 + k * 0.32, 2.45, 0.2], [0.32, 0.06, 0.34], [Math.PI / 2, 0, 0]); }
    const f = ['#f7941d', '#d9433a', '#7cb342', '#ffd23f']; for (let i = 0; i < 32; i++) P.add(GEO.esfB, f[Math.floor((i % 8) / 2)], [-0.77 + (i % 8) * 0.22, 1.36 + (i % 3) * 0.03, -0.25 - Math.floor(i / 8) * 0.3], 0.25);
    for (let k = 0; k < 6; k++) P.add(GEO.esfB, '#ffe066', [-0.3 + (k % 3) * 0.3, 0.75, 0], [0.1, 0.26, 0.1], [0, 0, 0.3]); o.carrito = P.hacer(); }
  { /* bus articulado (diseño propio, sin marcas) */
    const bus = (c1, c2) => { const P = new Pieza(), L = 12;
      P.add(redonda(2.05, 2.15, L, 0.2, 3), c1, [0, 1.48, -L / 2], 1, null, 'brillo'); P.add(redonda(2.08, 0.5, L - 0.1, 0.1), c2, [0, 0.75, -L / 2], 1, null, 'brillo');
      P.add(redonda(1.78, 0.95, 0.1, 0.04), '#18293a', [0, 1.72, -0.01], 1, null, 'brillo'); P.caja('#ffb84a', [0, 2.36, 0.0], [1.4, 0.24, 0.06], null, 'luz');
      [-0.72, 0.72].forEach(x => { P.add(GEO.esf, '#fff6d8', [x, 0.82, 0.02], [0.32, 0.26, 0.14], null, 'luz'); P.add(redonda(0.24, 0.1, 0.06, 0.02), '#ff5a3c', [x, 0.56, 0.02], 1, null, 'luz'); });
      P.add(redonda(2.0, 0.22, 0.2, 0.06), '#2a3038', [0, 0.36, 0]);
      for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) if (k !== 3) P.add(redonda(0.05, 0.8, 1.35, 0.02), '#1d3145', [s * 1.01, 1.75, -1.1 - k * 1.62], 1, null, 'brillo'); for (const z of [-1.9, -4.6, -8.2, -10.4]) { P.add(GEO.cil, '#20242a', [s * 0.92, 0.42, z], [0.84, 0.26, 0.84], [0, 0, Math.PI / 2]); P.add(GEO.cil, '#c8ced6', [s * 0.99, 0.42, z], [0.42, 0.16, 0.42], [0, 0, Math.PI / 2], 'brillo'); } }
      P.caja('#2f3640', [0, 1.45, -5.95], [2.1, 2.2, 0.5]); for (let k = 0; k < 4; k++) P.caja('#454e5a', [0, 1.45, -5.76 - k * 0.13], [2.14, 2.24, 0.05]);
      P.add(redonda(1.4, 0.16, 2.2, 0.06), '#e9eef2', [0, 2.6, -3]); P.add(redonda(1.4, 0.16, 2.2, 0.06), '#e9eef2', [0, 2.6, -9]);
      const g = P.hacer(), t = cartel(letrero('RUTA DEL MERCADO', { fondo: '#20160a', tinta: '#ffc24a', w: 512, h: 88 }), 1.36, 0.22, 1.1); t.position.set(0, 2.36, 0.035); g.add(t); return g; };
    o.bus = bus('#f5f7f8', '#1f8ed6'); o.busMov = bus('#ffcf3a', '#e8552f'); }
  { const P = new Pieza(), L = 5, a = Math.atan2(2.6, L), h = Math.hypot(2.6, L);
    P.add(redonda(1.9, 0.14, h, 0.04), '#d7a45f', [0, 1.28, L / 2], 1, [a, 0, 0]); for (let k = 0; k < 9; k++) P.caja('#a8753a', [0, 0.16 + k * 0.28, L - 0.35 - k * 0.54], [1.9, 0.07, 0.1], [a, 0, 0]);
    for (const x of [-0.85, 0.85]) { P.caja('#ffd23f', [x, 1.36, L / 2], [0.12, 0.08, h], [a, 0, 0], 'luz'); for (const [z, y] of [[0.3, 2.3], [1.8, 1.55], [3.2, 0.85]]) P.caja('#8a5f31', [x, y / 2, z], [0.12, y, 0.12]); }
    o.rampa = P.hacer(); }

  /* ══ Pila de precios: cuatro pisos de cajas; la escena muestra más pisos a medida que el corredor se acerca ══ */
  { const g = new THREE.Group(), alturas = [0, 0.6, 0.9, 1.2, 1.45], precios = ['$5', '$9', '$14', '$20'], cajaC = ['#c9934f', '#b98247', '#d6a25a', '#a8733e'];
    for (let k = 0; k < 4; k++) { const P = new Pieza(), y0 = alturas[k], y1 = alturas[k + 1], h = y1 - y0, w = 1.9 - k * 0.12;
      for (const x of [-w / 4, w / 4]) { P.add(redonda(w / 2 - 0.05, h - 0.04, 1.0 - k * 0.05, 0.03), cajaC[(k + (x > 0 ? 1 : 0)) % 4], [x, y0 + h / 2, -0.55], 1, null, 'mate', 0.15); P.caja('#7c5730', [x, y0 + h / 2, -0.04 + k * 0.025], [w / 2 - 0.2, 0.05, 0.02]); }
      const piso = P.hacer(); const t = cartel(lienzo(160, 96, q => { q.fillStyle = '#ffe07a'; q.beginPath(); q.moveTo(0, 48); q.lineTo(30, 4); q.lineTo(156, 4); q.lineTo(156, 92); q.lineTo(30, 92); q.closePath(); q.fill(); q.fillStyle = '#b3261e'; q.font = '900 54px system-ui'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(precios[k], 96, 52); q.fillStyle = '#7a2fc0'; q.beginPath(); q.arc(20, 48, 7, 0, 7); q.fill(); }), 0.62, Math.min(0.37, h * 0.9), 0.45);
      t.position.set(k % 2 ? 0.42 : -0.42, y0 + h / 2, 0.03 + k * 0.025); piso.add(t);
      if (k === 3) { const f = cartel(letrero('▲', { w: 128, h: 128, fondo: '#b3261e', tinta: '#ffffff', tam: 0.8 }), 0.42, 0.42, 0.6); f.position.set(0, y1 + 0.3, -0.4); piso.add(f); }
      g.add(piso); }
    o.precios = g; }

  /* ══ Carrito que se cruza: el mismo puesto con balizas y una flecha luminosa hacia el carril al que va ══ */
  { const g = o.carrito.clone(), baliza = new THREE.MeshBasicMaterial({ color: '#ffae1a' }); baliza.userData.propio = false;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(GEO.esf, curvar(baliza)); b.scale.setScalar(0.3); b.position.set(s * 0.95, 2.78, 0.15); b.name = s < 0 ? 'izq' : 'der'; g.add(b); }
    const fl = cartel(letrero('➜', { w: 256, h: 128, fondo: '#1b2540', tinta: '#ffae1a', borde: '#ffae1a', tam: 0.9 }), 1.2, 0.6, 0.9); fl.position.set(0, 3.25, 0.1); fl.name = 'flecha'; g.add(fl);
    o.carritoMov = g; }

  /* ══ Obra: cabecera con barrera y letrero, y tramos de 12 m con conos y vallas ══ */
  { const P = new Pieza();
    for (const s of [-1, 1]) { P.caja('#e9edf0', [s * 1.0, 0.65, 0], [0.12, 1.3, 0.12]); P.caja('#39424e', [s * 1.0, 0.04, 0], [0.5, 0.08, 0.6]); }
    for (let k = 0; k < 6; k++) { P.caja(k % 2 ? '#ffffff' : '#e8402c', [-0.84 + k * 0.336, 1.05, 0.04], [0.336, 0.3, 0.08]); P.caja(k % 2 ? '#e8402c' : '#ffffff', [-0.84 + k * 0.336, 0.55, 0.04], [0.336, 0.22, 0.08]); }
    for (const s of [-1, 1]) P.add(GEO.esf, '#ffae1a', [s * 1.0, 1.42, 0], 0.22, null, 'luz');
    const g = P.hacer(), t = cartel(letrero('OBRA', { w: 512, h: 256, fondo: '#ffcf3a', tinta: '#1b2540', borde: '#1b2540', sub: 'CARRIL CERRADO', tam: 0.48 }), 1.5, 0.75, 0.45); t.position.set(0, 1.95, 0.02); g.add(t);
    const P2 = new Pieza(); P2.caja('#d9c3a4', [0, 2.6, 0], [0.08, 1.6, 0.08]); g.add(P2.hacer());
    o.obraIni = g; }
  { const P = new Pieza(), L = 12;
    P.caja('#6e5238', [0, 0.03, -L / 2], [1.7, 0.06, L], null, 'mate');   /* zanja de tierra */
    for (let z = 0.6; z < L; z += 2.4) for (const s of [-1, 1]) { P.add(GEO.cono, '#ff6a1a', [s * 0.85, 0.38, -z], [0.42, 0.75, 0.42]); P.add(GEO.cil, '#ffffff', [s * 0.85, 0.42, -z], [0.3, 0.1, 0.3]); P.caja('#2a2f36', [s * 0.85, 0.02, -z], [0.5, 0.04, 0.5]); }
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) P.caja(k % 2 ? '#ffffff' : '#ff6a1a', [s * 0.98, 1.0, -1.2 - k * 2], [0.06, 0.18, 2]);
    for (let k = 0; k < 2; k++) { const z = -3.5 - k * 6; P.add(GEO.esf, '#8a6a48', [-0.2 + k * 0.4, 0.15, z], [1.1, 0.6, 1.4]); P.add(GEO.esf, '#9a7a56', [0.25 - k * 0.5, 0.3, z - 1.2], [0.7, 0.5, 0.8]); }
    P.caja('#f2b632', [0.2, 0.55, -7.5], [0.7, 0.5, 1.2], null, 'brillo'); P.add(GEO.cil, '#2a2f36', [0.2, 0.2, -7.0], [0.35, 0.2, 0.35], [0, 0, Math.PI / 2]);
    o.obra = P.hacer(); }

  /* ══ Peatón imprudente: cruza mirando el celular. Mira hacia +x; la escena lo gira según hacia dónde camina ══ */
  { const g = new THREE.Group(), P = new Pieza(), piel = '#c58c5c';
    P.add(redonda(0.34, 0.6, 0.46, 0.12), '#f2b632', [0, 1.2, 0]);                         /* camiseta */
    P.add(redonda(0.36, 0.14, 0.48, 0.05), '#27436b', [0, 0.88, 0]);                        /* cintura */
    P.add(GEO.esf, piel, [0.02, 1.68, 0], [0.32, 0.34, 0.3]); P.add(GEO.esf, '#2a1a14', [-0.03, 1.76, 0], [0.34, 0.24, 0.32]);   /* cabeza y pelo */
    P.add(GEO.esf, '#1b1b1b', [0.06, 1.66, 0], [0.05, 0.05, 0.3]);                          /* audífonos */
    P.add(GEO.cil6, '#f2b632', [0.14, 1.3, 0.24], [0.1, 0.34, 0.1], [0, 0, -1.0]); P.add(GEO.esf, piel, [0.3, 1.2, 0.2], 0.12);   /* brazo con el celular, cabeza gacha */
    P.caja('#20242a', [0.34, 1.27, 0.16], [0.05, 0.22, 0.13], [0, 0, 0.5]);
    P.add(GEO.cil6, '#f2b632', [0, 1.15, -0.27], [0.1, 0.5, 0.1]); P.add(GEO.esf, piel, [0, 0.88, -0.27], 0.1);
    g.add(P.hacer());
    const cel = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.17), new THREE.MeshBasicMaterial({ color: '#9fe3ff', side: THREE.DoubleSide })); cel.position.set(0.31, 1.28, 0.16); cel.rotation.set(0, -Math.PI / 2, 0.5); g.add(cel);
    for (const s of [-1, 1]) { const PL = new Pieza(); PL.add(GEO.cil6, '#27436b', [0, -0.4, 0], [0.15, 0.8, 0.15]); PL.add(GEO.esfB, '#f7f3e8', [0.07, -0.82, 0], [0.24, 0.12, 0.15]);
      const pierna = PL.hacer(); pierna.position.set(0, 0.86, s * 0.1); pierna.name = s < 0 ? 'p0' : 'p1'; g.add(pierna); }
    o.peaton = g; }

  /* ══ Peaje de impuestos: arco sobre un carril con cortina roja translúcida ══ */
  { const P = new Pieza();
    for (const s of [-1, 1]) { P.add(redonda(0.32, 3.7, 0.32, 0.06), '#f4ead2', [s * 1.12, 1.85, 0]); P.add(GEO.esf, '#ff5c5c', [s * 1.12, 3.9, 0], 0.32, null, 'luz'); P.caja('#39424e', [s * 1.12, 0.05, 0], [0.6, 0.1, 0.6]); }
    P.add(redonda(2.8, 0.3, 0.5, 0.08), '#b3261e', [0, 3.6, 0], 1, null, 'brillo');
    const g = P.hacer(), t = cartel(letrero('IMPUESTO', { w: 512, h: 256, fondo: '#b3261e', tinta: '#ffffff', borde: '#ffd23f', sub: 'pasar cuesta 15 %', tam: 0.42 }), 2.0, 1.0, 0.55); t.position.set(0, 2.95, 0.2); g.add(t);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.4), curvar(new THREE.MeshBasicMaterial({ color: '#ff4a4a', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }))); v.position.set(0, 1.2, 0); g.add(v);
    o.peaje = g; }
  return o;
}
