/* Zonas de la carrera: cada una tiene su cielo, su luz, sus aceras, sus cuadras y su fondo.
   Avanzan con la tarde: malecón dorado → Las Peñas al atardecer → la Bahía al anochecer → malecón de noche.
   Todo es diseño propio y estilizado (ningún edificio real copiado, ninguna marca). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Pieza, GEO, BARRIO, curvar, lienzo, palma, farol, banca, maceta, casa } from './piezas.js';

export const TRAMO = 40;
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
export const zonaDe = (tramo, total) => Math.min(3, Math.floor(tramo * 4 / (total + 1)));

export const ZONAS = [
  { id: 'malecon', nombre: 'El Malecón', sub: 'Tarde dorada', rio: true,
    cielo: [[0, '#2f6fc0'], [0.22, '#5e9fdc'], [0.38, '#a9cfe6'], [0.46, '#ffe0b8'], [0.5, '#ffc99a'], [0.56, '#ffc99a'], [1, '#8a6a5c']], sol: [0.19, 0.425, 'rgba(255,240,190,.95)', 420], nubes: [255, 244, 228, 0.42],
    niebla: ['#ffc99a', 55, 178], hemi: ['#dcecff', '#b98a62', 0.75], luz: ['#ffe0ae', 2.7], relleno: 0.25, exp: 1.12, brillo: 0.95, bruma: '#f3b993' },
  { id: 'penas', nombre: 'Barrio Las Peñas', sub: 'Atardecer', rio: true,
    cielo: [[0, '#34478f'], [0.24, '#7a72bd'], [0.38, '#e89bb0'], [0.46, '#ffbe96'], [0.5, '#ffad86'], [0.56, '#f7a585'], [1, '#6d4b55']], sol: [0.2, 0.47, 'rgba(255,214,160,.95)', 520], nubes: [255, 205, 200, 0.5],
    niebla: ['#f4a98c', 50, 170], hemi: ['#f0d8ff', '#a0705a', 0.7], luz: ['#ffb27a', 2.3], relleno: 0.35, exp: 1.12, brillo: 1.2, bruma: '#ec9f8f' },
  { id: 'bahia', nombre: 'La Bahía', sub: 'Anochecer', rio: false,
    cielo: [[0, '#1b2763'], [0.24, '#433c8e'], [0.38, '#a65e9b'], [0.46, '#ff8d6c'], [0.5, '#ff9874'], [0.56, '#d9738a'], [1, '#3b2a40']], sol: [0.21, 0.495, 'rgba(255,170,120,.9)', 380], nubes: [255, 160, 170, 0.45],
    niebla: ['#b9708c', 45, 160], hemi: ['#b6b4ff', '#6a4a5a', 0.85], luz: ['#ff9566', 1.5], relleno: 0.55, exp: 1.18, brillo: 1.7, bruma: '#a7688a' },
  { id: 'noche', nombre: 'El Malecón de noche', sub: 'Noche', rio: true, estrellas: true,
    cielo: [[0, '#040a20'], [0.3, '#0b1a45'], [0.44, '#1f3672'], [0.5, '#34477e'], [0.56, '#2c3c6c'], [1, '#10142a']], luna: [0.27, 0.3], nubes: [120, 140, 200, 0.18],
    niebla: ['#243466', 40, 150], hemi: ['#6f86c8', '#2a2235', 0.75], luz: ['#a9c0ff', 0.9], relleno: 0.8, exp: 1.25, brillo: 2.6, bruma: '#1d2b55' }
];

/* ══════════ Cielo (mapa equirectangular: -z queda en u = 0,25) ══════════ */
export function pintarCielo(Z) {
  return lienzo(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); Z.cielo.forEach(([p, c]) => gr.addColorStop(p, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (Z.estrellas) { const r = azar(3); for (let k = 0; k < 900; k++) { const y = r() * h * 0.47, a = (1 - y / (h * 0.47)) * (0.35 + r() * 0.65); g.fillStyle = `rgba(255,255,${220 + r() * 35 | 0},${a})`; const t = r() < 0.06 ? 2.4 : 1.2; g.fillRect(r() * w, y, t, t); } }
    if (Z.sol) { const [u, v, c, rad] = Z.sol, sx = w * u, sy = h * v, s = g.createRadialGradient(sx, sy, 0, sx, sy, rad); s.addColorStop(0, 'rgba(255,250,225,1)'); s.addColorStop(0.06, c); s.addColorStop(0.22, c.replace(/[\d.]+\)$/, '.45)')); s.addColorStop(1, 'rgba(255,170,120,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    if (Z.luna) { const [u, v] = Z.luna, x = w * u, y = h * v, s = g.createRadialGradient(x, y, 0, x, y, 160); s.addColorStop(0, 'rgba(220,230,255,.5)'); s.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = s; g.fillRect(x - 160, y - 160, 320, 320); g.fillStyle = '#f4f1e2'; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); g.fillStyle = 'rgba(190,190,175,.5)'; [[-6, -5, 6], [7, 4, 4], [-2, 9, 3]].forEach(([a, b, q]) => { g.beginPath(); g.arc(x + a, y + b, q, 0, 7); g.fill(); }); }
    const [cr, cg, cb, ca] = Z.nubes, r = azar(77);
    for (let k = 0; k < 46; k++) { const cx = r() * w, cy = h * (0.2 + r() * 0.24), t = (40 + r() * 110) * (0.4 + (0.46 - cy / h) * 2.6);
      for (let i = 0; i < 30; i++) { const x = cx + (r() - 0.5) * t * 3.4, y = cy + (r() - 0.6) * t * 0.42, q = t * (0.14 + r() * 0.3), n = g.createRadialGradient(x, y - q * 0.2, 0, x, y, q); n.addColorStop(0, `rgba(${cr},${cg - i},${cb - i * 2},${ca})`); n.addColorStop(1, `rgba(${cr},${cg},${cb},0)`); g.fillStyle = n; g.fillRect(x - q, y - q, q * 2, q * 2); } }
  });
}

/* ══════════ Aceras ══════════ */
const ondas = (a, b, c) => (g, w, h) => {   /* baldosa en ondas de paseo junto al río */
  g.fillStyle = a; g.fillRect(0, 0, w, h); for (let k = -1; k < 5; k++) { g.beginPath(); for (let y = 0; y <= h; y += 4) { const x = w * (k * 0.25 + 0.07 + 0.07 * Math.sin(y / h * Math.PI * 2)); y ? g.lineTo(x, y) : g.moveTo(x, y); } for (let y = h; y >= 0; y -= 4) g.lineTo(w * (k * 0.25 + 0.19 + 0.07 * Math.sin(y / h * Math.PI * 2)), y); g.closePath(); g.fillStyle = k % 2 ? b : c; g.fill(); }
  g.strokeStyle = 'rgba(60,40,30,.28)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * h / 8); g.lineTo(w, i * h / 8); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); }
};
const piedra = (base, var_) => (g, w, h) => {   /* piedra irregular de barrio antiguo */
  const r = azar(41); g.fillStyle = '#5d554d'; g.fillRect(0, 0, w, h);
  for (let j = 0; j < 9; j++) { let x = -r() * 40; while (x < w) { const bw = 40 + r() * 46, v = (r() - 0.5) * var_; const c = new THREE.Color(base).offsetHSL(0, 0, v).getStyle(); g.fillStyle = c; g.beginPath(); g.roundRect(x + 3, j * h / 9 + 3, bw - 6, h / 9 - 6, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 7, j * h / 9 + 6, bw - 14, 3); x += bw; } }
};
const cuadros = (a, b) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * w / 8 + 2, j * h / 8 + 2, w / 8 - 4, h / 8 - 4); } g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 40; k++) g.fillRect((k * 97) % w, (k * 53) % h, 18, 3); };
export const ACERAS = {
  malecon: [ondas('#f3e4c8', '#c8714c', '#3f8f92'), ondas('#efdfc4', '#d59a62', '#b9583f')],
  penas: [piedra('#b9a58c', 0.12), piedra('#c2a383', 0.14)],
  bahia: [cuadros('#c9c3bb', '#a9a39b'), cuadros('#c4bdb4', '#a39c93')],
  noche: [ondas('#d9d2c4', '#a56a54', '#3f7f88'), ondas('#d3ccbd', '#b08460', '#9b5644')]
};

/* ══════════ Detalles compartidos ══════════ */
const ROPA = ['#e4513f', '#2f7de1', '#2f9e6e', '#f2b632', '#8a4fd0', '#ff7a9c', '#f7f3e8', '#27303a', '#3fb6c8'], PIEL = ['#7a4a2c', '#a8683e', '#c58c5c', '#e0b083', '#5a3520'], PIEL_B = ['#8f5a38', '#b57548', '#cf9566', '#e6b98e', '#6e452c'];
function persona(P, x, z, r, giro = 0) {   /* vecino quieto: seis figuras de Blender con ropa, piel y pelo variados */
  if (BARRIO.size) { const uno = l => l[Math.floor(r() * l.length)]; P.modelo('vecino-' + Math.floor(r() * 6), [x, x > 8.4 ? Math.floor((x - 8.1) / 0.62) * 0.34 : 0.16, z], 0.94 + r() * 0.12, giro * 0.6 + (r() - 0.5) * 0.7, { ropa: uno(ROPA), piel: uno(PIEL_B), pelo: uno(['#2a1a14', '#4a2d1c', '#1c1718', '#6b4326']) }); return; }
  const c = ROPA[Math.floor(r() * ROPA.length)], pa = ['#27436b', '#3a3a40', '#6b5a44', '#1f5f5a'][Math.floor(r() * 4)], pi = PIEL[Math.floor(r() * PIEL.length)], a = 0.92 + r() * 0.18, s = Math.sin(giro), k = Math.cos(giro);
  const en = (dx, dz) => [x + dx * k + dz * s, z - dx * s + dz * k];
  for (const l of [-1, 1]) { const [px, pz] = en(l * 0.1, 0); P.add(GEO.cil6, pa, [px, 0.42 * a, pz], [0.13, 0.84 * a, 0.13]); P.add(GEO.esfB, '#2a2a2e', [px, 0.05, pz], [0.15, 0.1, 0.22]); }
  { const [px, pz] = en(0, 0); P.add(GEO.cil, c, [px, 1.12 * a, pz], [0.4, 0.62 * a, 0.28]); P.add(GEO.esfB, pi, [px, 1.6 * a, pz], [0.24, 0.27, 0.24]); P.add(GEO.esfB, r() < 0.5 ? '#2a1a14' : '#4a2d1c', [px, 1.67 * a, pz], [0.25, 0.18, 0.25]); }
  for (const l of [-1, 1]) { const [px, pz] = en(l * 0.25, 0.02); P.add(GEO.cil6, c, [px, 1.1 * a, pz], [0.1, 0.58 * a, 0.1], [0, 0, -l * 0.08]); P.add(GEO.esfB, pi, [px + 0.0, 0.8 * a, pz], 0.09); }
}
function bombillas(P, x0, x1, y, z, colores, n = 15, caida = 0.9) {   /* guirnalda de focos de lado a lado */
  const pt = u => [x0 + (x1 - x0) * u, y - caida * Math.sin(u * Math.PI)];
  for (let b = 0; b <= n; b++) { const [x, yy] = pt(b / n); P.add(GEO.esfB, colores[b % colores.length], [x, yy - 0.14, z], 0.17, null, 'luz');
    if (b < n) { const [x2, y2] = pt((b + 1) / n); P.caja('#2b2b2b', [(x + x2) / 2, (yy + y2) / 2, z], [Math.hypot(x2 - x, y2 - yy), 0.025, 0.025], [0, 0, Math.atan2(y2 - yy, x2 - x)]); } }
}
/* Charcos de luz en el suelo bajo los faroles (de noche y al anochecer) */
const HALO = lienzo(128, 128, g => { const s = g.createRadialGradient(64, 64, 0, 64, 64, 64); s.addColorStop(0, 'rgba(255,214,150,.9)'); s.addColorStop(0.45, 'rgba(255,190,120,.35)'); s.addColorStop(1, 'rgba(255,180,110,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); });
const matHalo = curvar(new THREE.MeshBasicMaterial({ map: HALO, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
function halos(lista, fuerza) {   /* lista de [x, z, radio] → una sola malla */
  const g = mergeGeometries(lista.map(([x, z, rad]) => { const p = new THREE.PlaneGeometry(rad * 2, rad * 2); p.rotateX(-Math.PI / 2); p.translate(x, 0.2, z); return p; }));
  const m = new THREE.Mesh(g, matHalo.clone()); m.material.userData.propio = true; m.material.opacity = fuerza; m.renderOrder = 2; return m;
}

/* ══════════ Letreros de tiendas: un atlas, una sola malla por cuadra ══════════ */
const NOMBRES = ['ROPA', 'ZAPATOS', 'TELAS', 'CELULARES', 'JUGUETES', 'BAZAR', 'MOCHILAS', 'PERFUMES', 'RELOJES', 'CALZADO', 'LENCERÍA', 'ÚTILES', 'GORRAS', 'ACCESORIOS', 'HOGAR', 'REPUESTOS'];
const COLS = ['#d93a3a', '#1f6fd1', '#1d9a5b', '#f2b632', '#8a4fd0', '#e86a1a', '#0f8c8c', '#c7357a'];
const ATLAS = lienzo(1024, 2048, (g, w, h) => { const fh = h / 16; NOMBRES.forEach((t, i) => { const c = COLS[i % 8]; g.fillStyle = c; g.fillRect(0, i * fh, w, fh); g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(10, i * fh + 10, w - 20, fh - 20); g.fillStyle = c; g.fillRect(18, i * fh + 18, w - 36, fh - 36); g.fillStyle = '#fff'; g.font = `900 ${fh * 0.56}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, i * fh + fh * 0.54); }); });
const matAtlas = curvar(new THREE.MeshStandardMaterial({ map: ATLAS, emissive: '#ffffff', emissiveMap: ATLAS, emissiveIntensity: 0.35, roughness: 0.55 }));
class Letreros { constructor() { this.g = []; } add(i, centro, ancho, alto, marco) { const p = new THREE.PlaneGeometry(ancho, alto), uv = p.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - ((i % 16) + 1 - uv.getY(k)) / 16); p.rotateY(-Math.PI / 2); p.translate(...centro); if (marco) p.applyMatrix4(marco); this.g.push(p); }
  hacer() { if (!this.g.length) return null; const m = new THREE.Mesh(mergeGeometries(this.g), matAtlas); m.castShadow = false; return m; } }

/* ══════════ El Malecón (tarde y noche) ══════════ */
function malecon(P, i, r, noche, extra) {
  let z = 0, k = i * 3;
  while (z < TRAMO - 0.1) { const w = Math.min(TRAMO - z, [10, 8, 12, 10][(k + i) % 4]), ww = TRAMO - z - w < 6 ? TRAMO - z : w; casa(P, 8.2, -(z + ww / 2), ww, r, k++, noche ? 0.8 : 0.35); z += ww; }
  for (const s of [-1, 1]) P.caja('#d9d2c4', [s * 3.66, 0.08, -TRAMO / 2], [0.26, 0.24, TRAMO]);
  baranda(P);
  for (const q of [4, 17.5, 31]) palma(P, -5.9, -q - r() * 2, 6.2 + r() * 1.6, r); palma(P, 6.4, -12 - r() * 12, 5.6 + r(), r);
  for (const q of [10, 30]) { farol(P, -4.35, -q); farol(P, 4.35, -q); }
  banca(P, -5.9, -12 - r() * 2); banca(P, -5.9, -26); maceta(P, -4.5, -20, r); maceta(P, 4.6, -20, r); maceta(P, 4.6, -38, r); maceta(P, -4.5, -1.5, r);
  if (noche) { for (const q of [10, 30]) bombillas(P, -4.35, 4.35, 6.1, -q, ['#ffe7a8', '#ffd27a', '#fff3cf'], 16, 1.1);
    extra.push(halos([[-4.35, -10, 3.4], [4.35, -10, 3.4], [-4.35, -30, 3.4], [4.35, -30, 3.4], [0, -10, 3], [0, -30, 3]], 0.75)); }
  else for (const q of [10, 30]) for (let b = 0; b < 17; b++) { const u = b / 16, x = -4.35 + 8.7 * u, y = 6.1 - 1.1 * Math.sin(u * Math.PI); P.add(GEO.cono, ['#ff5c5c', '#ffd23f', '#3fb6c8', '#ffffff', '#7bc65a'][b % 5], [x, y - 0.2, -q], [0.36, 0.44, 0.03], [Math.PI, 0, 0]); P.caja('#f7f2e6', [x, y + 0.02, -q], [0.56, 0.02, 0.02], [0, 0, -Math.cos(u * Math.PI) * 0.38]); }
  for (const q of [10, 30]) for (const s of [-1, 1]) P.add(GEO.cil6, '#22483f', [s * 4.35, 5.1, -q], [0.07, 2, 0.07]);
  for (let n = 0; n < 3; n++) persona(P, -5.4 + r() * 1.2, -6 - n * 12 - r() * 5, r, Math.PI / 2 * (r() < 0.5 ? 1 : -1));
}
function baranda(P) {
  P.caja('#e9e0cf', [-7, -0.5, -TRAMO / 2], [0.5, 1.7, TRAMO]); for (const y of [0.75, 1.15]) P.add(GEO.cil6, '#2d6f6a', [-6.95, y, -TRAMO / 2], [0.08, TRAMO, 0.08], [Math.PI / 2, 0, 0], 'brillo');
  for (let q = 0; q < 20; q++) P.add(GEO.cil6, '#2d6f6a', [-6.95, 0.75, -q * 2 - 1], [q % 4 ? 0.06 : 0.16, 0.95, q % 4 ? 0.06 : 0.16], null, 'brillo');
}

/* ══════════ Barrio Las Peñas: casas de madera en terrazas que suben el cerro, escalinata numerada ══════════ */
const MADERA = [['#f2c14e', '#ffffff', '#2f6f8f'], ['#6fb3d2', '#fff7e6', '#b5483a'], ['#e98b6d', '#fff1e2', '#2c5b4c'], ['#9ccf8a', '#fffdf2', '#7a4a2c'], ['#f4e6c4', '#3d6f8f', '#b5483a'], ['#d891b5', '#ffffff', '#3b5b8e'], ['#f6a43f', '#fff9ea', '#2a5f7a']];
function casaMadera(P, x, y, z, w, r, k, detalle, luces) {
  const [muro, borde, ac] = MADERA[k % MADERA.length], pisos = detalle ? 2 : 1 + Math.floor(r() * 2), h = pisos * 2.9, f = x - 0.02;
  P.caja(muro, [x + 2.2, y + h / 2, z], [4.4, h, w - 0.1], null, 'mate', detalle ? 0.25 : 0);
  if (detalle) { const raya = '#' + new THREE.Color(muro).multiplyScalar(0.78).getHexString(); for (let j = 1; j < h / 0.32; j++) P.caja(raya, [f - 0.005, y + j * 0.32, z], [0.012, 0.03, w - 0.2]); }
  P.caja('#9aa3ad', [x + 1.8, y + h + 0.35, z], [4.2, 0.1, w + 0.5], [0, 0, 0.3], 'brillo'); P.caja(borde, [f, y + h, z], [0.3, 0.22, w]);
  for (let p = 0; p < pisos; p++) { const yy = y + p * 2.9 + 1.6, nv = w > 7 ? 3 : 2;
    for (let i = 0; i < nv; i++) { const vz = z + (i - (nv - 1) / 2) * (w / (nv + 0.3)), enc = r() < luces; P.caja(borde, [f, yy, vz], [0.1, 1.75, 1.2]); P.caja(enc ? '#ffd07a' : '#2c4a5e', [f - 0.05, yy, vz], [0.05, 1.45, 0.9], null, enc ? 'luz' : 'brillo'); if (detalle) for (const s of [-1, 1]) P.caja(ac, [f - 0.08, yy, vz + s * 0.72], [0.06, 1.6, 0.42]); }
    if (detalle && p === pisos - 1) { const by = yy - 1.35; P.caja(borde, [f - 0.7, by, z], [1.4, 0.12, w * 0.9]); P.caja(borde, [f - 1.35, by + 0.9, z], [0.08, 0.08, w * 0.9]); for (let q = 0; q <= Math.floor(w * 0.9 / 0.4); q++) P.caja(borde, [f - 1.35, by + 0.45, z - w * 0.45 + q * 0.4], [0.05, 0.8, 0.05]); for (const s of [-1, 1]) P.add(GEO.cil6, borde, [f - 1.3, (y + by) / 2, z + s * w * 0.42], [0.12, by - y, 0.12]); }
  }
}
const ESC = [17.4, 22.6];   /* hueco para la escalinata, en metros desde el inicio de la cuadra */
function llenar(z0, z1, anchos, f) { let z = z0, k = 0; while (z1 - z > 3.5) { let w = anchos[k++ % anchos.length]; if (z1 - z - w < 3.5) w = z1 - z; f(z, Math.min(w, z1 - z)); z += w; } }
function penas(P, i, r, extra) {
  for (const s of [-1, 1]) P.caja('#cfc4b2', [s * 3.66, 0.08, -TRAMO / 2], [0.26, 0.24, TRAMO]);
  let k = i * 2; const tramos = [[0, ESC[0]], [ESC[1], TRAMO]];
  /* calle: fila de casas con portal */
  for (const [a, b] of tramos) llenar(a, b, [8, 7, 9, 6].map(x => x + (i % 2)), (z, w) => casaMadera(P, 8.2, 0, -(z + w / 2), w, r, k++, true, 0.4));
  /* terrazas del cerro: muros de piedra, pasto y casitas cada vez más arriba */
  for (let t = 1; t <= 4; t++) { const x = 8.2 + t * 6, y = t * 3.4;
    for (const [a, b] of tramos) { P.caja('#8c7f6e', [x - 0.6, y / 2 - 0.2, -(a + b) / 2], [1.6, y + 0.4, b - a], null, 'mate', 0.2); P.caja('#6a9a4c', [x + 2.5, y - 0.05, -(a + b) / 2], [6, 0.12, b - a]);
      llenar(a + 0.3, b - 0.3, [6, 5, 7].map(x => x + r() * 1.5), (z, w) => casaMadera(P, x + 0.4, y, -(z + w / 2), w - 0.4, r, k++, false, 0.3)); }
    P.add(GEO.esfB, ['#4e8f3a', '#5fa646', '#3f7a33'][t % 3], [x + 0.2, y + 0.7, -ESC[0] + 1.2], [1.4, 1.2, 1.4]); }
  /* escalinata numerada que sube entre las casas */
  for (let n = 0; n < 40; n++) { const x = 8.4 + n * 0.62, y = n * 0.34 + 0.17; P.caja(n % 2 ? '#ded6c6' : '#d2c9b8', [x, y / 2, -20], [0.64, y, 5], null, 'mate', 0.15); if (n % 5 === 0) P.caja('#2f5f8a', [x - 0.33, y - 0.12, -21.5], [0.02, 0.16, 0.3]); }
  for (const s of [-1, 1]) for (let n = 0; n < 8; n++) { const x = 8.6 + n * 3.1, y = n * 1.7 + 1.1; P.add(GEO.cil6, '#2f5f5a', [x, y, -20 + s * 2.4], [0.07, 1.1, 0.07]); P.caja('#2f5f5a', [x + 1.55, y + 0.85, -20 + s * 2.4], [3.15, 0.06, 0.06], [0, 0, 0.5]); }
  /* orilla: baranda, muelle de madera y faroles antiguos */
  baranda(P); P.caja('#8a6a48', [-10.2, -0.25, -14], [6, 0.18, 2.4]); for (const x of [-8, -10, -12.6]) for (const s of [-1, 1]) P.add(GEO.cil6, '#5c4632', [x, -1, -14 + s * 1.1], [0.16, 1.8, 0.16]);
  for (const q of [10, 30]) { farol(P, -4.35, -q); farol(P, 4.35, -q); }
  palma(P, -5.9, -24 - r() * 6, 6.5, r); maceta(P, -4.5, -5, r); banca(P, -5.9, -34);
  for (let n = 0; n < 3; n++) persona(P, -5.3 + r(), -3 - n * 13 - r() * 4, r, Math.PI / 2 * (r() < 0.5 ? 1 : -1));
  persona(P, 9.4, -19.6, r, -Math.PI / 2); persona(P, 12, -20.4, r, -Math.PI / 2);
  extra.push(halos([[-4.35, -10, 3], [4.35, -10, 3], [-4.35, -30, 3], [4.35, -30, 3]], 0.3));
}

/* ══════════ La Bahía: calle comercial con lonas, puestos, letreros y gente ══════════ */
const CEMENTO = ['#e8d9c4', '#cfd9e0', '#f0c9a8', '#d7e3cf', '#e6c6cf', '#f2e2a8', '#c9d3ea'];
/* Vitrina iluminada que sobresale de la fachada, con mercadería según el letrero y puerta a un lado (f = plano de la fachada) */
const VENDE = ['ropa', 'zapato', 'tela', 'caja', 'juguete', 'frasco', 'bolso', 'frasco', 'reloj', 'zapato', 'ropa', 'caja', 'gorra', 'bolso', 'frasco', 'caja'];
function vitrina(P, f, z, w, letrero, k) {
  const tipo = VENDE[letrero], lado = k % 2 ? 1 : -1, pz = 1.25, a = w - pz - 0.15, c = z - lado * (pz + 0.15) / 2, dz = z + lado * (w - pz) / 2, x = f - 0.3, col = q => ROPA[(k * 2 + q) % 8], marco = '#4a3b36';
  P.caja('#c08a52', [f - 0.02, 1.6, c], [0.04, 2.2, a], null, 'luz'); P.caja('#ffe6b4', [f - 0.3, 2.68, c], [0.4, 0.05, a * 0.92], null, 'luz');
  P.caja('#6b5548', [f - 0.28, 0.36, c], [0.56, 0.44, a]); P.caja(marco, [f - 0.3, 2.8, z], [0.6, 0.16, w]);
  for (const s of [-1, 1]) P.caja(marco, [f - 0.3, 1.55, c + s * a / 2], [0.6, 2.5, 0.1]);
  P.caja(marco, [f - 0.06, 1.45, dz], [0.1, 2.6, pz]); P.caja('#b9824e', [f - 0.12, 1.55, dz], [0.04, 2.1, pz * 0.74], null, 'luz'); P.caja('#e9c271', [f - 0.17, 1.35, dz - lado * pz * 0.28], [0.05, 0.4, 0.05], null, 'brillo');
  const fila = (n, y, fn) => { for (let q = 0; q < n; q++) fn(q, y, c - a / 2 + a * (q + 0.5) / n); };
  if (tipo === 'ropa') fila(Math.max(3, Math.round(a / 1.2)), 0.58, (q, y, zz) => { P.add(GEO.cil6, '#8a8f96', [x, y + 0.3, zz], [0.06, 0.6, 0.06]); if (q % 2) P.add(GEO.cono, col(q), [x, y + 0.72, zz], [0.5, 0.8, 0.62]); else P.caja(col(q + 3), [x, y + 0.55, zz], [0.2, 0.6, 0.4]); P.caja(col(q), [x, y + 1.15, zz], [0.26, 0.56, 0.5]); for (const s of [-1, 1]) P.caja(col(q), [x, y + 1.18, zz + s * 0.31], [0.18, 0.44, 0.14], [s * 0.25, 0, 0]); P.add(GEO.esfB, '#e8dccb', [x, y + 1.6, zz], [0.22, 0.28, 0.22]); });
  else if (tipo === 'tela') fila(Math.round(a / 0.42), 0.58, (q, y, zz) => P.add(GEO.cil, col(q), [x + 0.05, y + 0.75 + (q % 3) * 0.12, zz], [0.32, 1.5 + (q % 3) * 0.24, 0.32]));
  else {
    P.caja('#8a6248', [f - 0.22, 1.6, c], [0.4, 0.06, a * 0.96]);
    for (const [y, s] of [[0.58, 0], [1.63, 5]]) fila(Math.round(a / 0.72), y, (q0, yy, zz) => { const q = q0 + s, C = col(q), X = x + (s ? 0.06 : 0);
      if (tipo === 'zapato') for (const d of [-0.13, 0.13]) { P.caja(C, [X, yy + 0.13, zz + d], [0.42, 0.14, 0.17]); P.caja(C, [X + 0.12, yy + 0.27, zz + d], [0.18, 0.18, 0.16]); P.caja('#f7f3e8', [X, yy + 0.04, zz + d], [0.44, 0.06, 0.18]); }
      else if (tipo === 'juguete') { if (q % 3 === 0) P.add(GEO.esfB, C, [X, yy + 0.27, zz], 0.54); else if (q % 3 === 1) for (let h = 0; h < 3; h++) P.caja(col(q + h), [X, yy + 0.13 + h * 0.24, zz], 0.24); else { P.add(GEO.esfB, C, [X, yy + 0.22, zz], 0.42); P.add(GEO.esfB, C, [X, yy + 0.54, zz], 0.32); for (const d of [-1, 1]) P.add(GEO.esfB, C, [X, yy + 0.69, zz + d * 0.12], 0.13); } }
      else if (tipo === 'frasco') { P.add(GEO.cil6, C, [X, yy + 0.22, zz - 0.1], [0.26, 0.44, 0.26], null, 'brillo'); P.add(GEO.cil6, '#e9c271', [X, yy + 0.5, zz - 0.1], [0.12, 0.14, 0.12]); P.caja(col(q + 2), [X, yy + 0.17, zz + 0.17], [0.22, 0.34, 0.2], null, 'brillo'); }
      else if (tipo === 'bolso') { P.caja(C, [X, yy + 0.24, zz], [0.26, 0.46, 0.46]); P.caja(col(q + 3), [X - 0.14, yy + 0.17, zz], [0.06, 0.2, 0.32]); P.add(GEO.toro, C, [X, yy + 0.5, zz], [0.26, 0.26, 0.26], [0, Math.PI / 2, 0]); }
      else if (tipo === 'reloj') { P.add(GEO.cil, C, [X + 0.1, yy + 0.4, zz], [0.54, 0.1, 0.54], [0, 0, Math.PI / 2]); P.add(GEO.cil, '#fff6e0', [X + 0.04, yy + 0.4, zz], [0.42, 0.04, 0.42], [0, 0, Math.PI / 2], 'luz'); P.caja('#27303a', [X, yy + 0.47, zz], [0.02, 0.16, 0.035]); P.caja('#27303a', [X, yy + 0.4, zz + 0.05], [0.02, 0.035, 0.13]); }
      else if (tipo === 'gorra') { P.add(GEO.esf, C, [X, yy + 0.2, zz], [0.42, 0.4, 0.42]); P.caja(C, [X - 0.24, yy + 0.17, zz], [0.28, 0.05, 0.34]); }
      else { P.caja(C, [X, yy + 0.2 + (q % 2) * 0.06, zz], [0.3, 0.4 + (q % 2) * 0.12, 0.44]); P.caja('#f7f3e8', [X - 0.16, yy + 0.22, zz], [0.02, 0.16, 0.26]); } });
  }
}
function edificio(P, L, x, z, w, r, k, marco) {
  const pisos = 3 + Math.floor(r() * 3), h = 3.6 + pisos * 2.8, c = CEMENTO[k % CEMENTO.length], f = x - 0.02;
  P.caja(c, [x + 3, h / 2, z], [6, h, w - 0.08], null, 'mate', 0.3); P.caja('#8f8a84', [x + 2.9, h + 0.15, z], [6.2, 0.3, w]);
  vitrina(P, f, z, w * 0.86, (k * 5 + 3) % 16, k);
  for (let q = 0; q < 5; q++) P.caja('#b9bec4', [f - 0.03, 3.28 - q * 0.07, z], [0.06, 0.06, w * 0.86], null, 'brillo');
  L.add((k * 5 + 3) % 16, [f - 0.08, 3.85, z], Math.min(w * 0.85, 6.2), 0.85, marco); P.caja('#2b2b2b', [f - 0.04, 3.85, z], [0.06, 0.95, Math.min(w * 0.85, 6.2) + 0.12]);
  for (let p = 0; p < pisos; p++) { const y = 5.6 + p * 2.8; P.caja('#3d5466', [f - 0.01, y, z], [0.05, 1.3, w * 0.8], null, 'brillo'); for (let q = 0; q < 4; q++) if (r() < 0.45) P.caja('#ffd58a', [f - 0.03, y, z - w * 0.3 + q * w * 0.2], [0.04, 1.1, w * 0.16], null, 'luz');
    if (r() < 0.5) { P.caja('#e8eaec', [f - 0.35, y - 0.7, z + w * 0.3], [0.7, 0.55, 0.8]); P.add(GEO.cil, '#8a9096', [f - 0.71, y - 0.7, z + w * 0.3], [0.4, 0.02, 0.4], [0, 0, Math.PI / 2]); } }
  P.caja('#6f7780', [f - 0.6, 3.15, z], [1.3, 0.08, w * 0.9], [0, 0, 0.18]);
}
function puesto(P, x, z, r, k) {   /* puesto de vereda: mesa, mercadería y sombrilla */
  if (BARRIO.size) { P.modelo('puesto-' + k % 2, [x, 0.14, z], 1, 0, { ropa: COLS[k % 8] }); return; }
  P.caja('#e8e2d6', [x, 0.75, z], [1.2, 0.08, 1.8]); for (const a of [-1, 1]) for (const b of [-1, 1]) P.add(GEO.cil6, '#6a6f75', [x + a * 0.5, 0.37, z + b * 0.8], [0.05, 0.74, 0.05]);
  for (let q = 0; q < 6; q++) P.caja(ROPA[(k + q) % ROPA.length], [x + (q % 2 - 0.5) * 0.5, 0.9 + Math.floor(q / 4) * 0.12, z - 0.6 + (q % 3) * 0.6], [0.45, 0.16, 0.5]);
  const c = COLS[k % 8]; P.add(GEO.cil6, '#5a5f66', [x, 1.5, z], [0.05, 1.5, 0.05]); P.add(new THREE.ConeGeometry(1.4, 0.55, 10, 1, true), c, [x, 2.4, z], 1, null, 'hoja');
}
const LONA = new THREE.CylinderGeometry(9, 9, 5.5, 16, 1, true, -0.55, 1.1);
function bahia(P, L, i, r, extra) {
  for (const s of [-1, 1]) P.caja('#b7b1a8', [s * 3.66, 0.08, -TRAMO / 2], [0.26, 0.24, TRAMO]);
  const lado = (marco, sem) => { P.marco = marco; const prev = P.marco; let z = 0, k = i * 4 + sem; while (z < TRAMO - 0.1) { const w = [8, 10, 7, 9][(k + i) % 4], ww = TRAMO - z - w < 5 ? TRAMO - z : Math.min(w, TRAMO - z); edificio(P, L, 7.8, marco ? z + ww / 2 : -(z + ww / 2), ww, r, k++, prev); z += ww; }
    for (let q = 0; q < 4; q++) { const zz = 4 + q * 10 + r() * 3; puesto(P, 5.6, marco ? zz : -zz, r, k + q); persona(P, 4.6 + r() * 0.5, marco ? zz + 1.4 : -zz - 1.4, r, -Math.PI / 2 + (r() - 0.5)); }
    P.marco = null; };
  lado(null, 0); lado(new THREE.Matrix4().makeRotationY(Math.PI), 9);
  /* lonas de colores sobre la calle, un poco combadas: dan sombra */
  for (let q = 0; q < 3; q++) { const zz = -6 - q * 13.3, c = COLS[(i + q) % 8]; P.add(LONA, c, [0, 18.2, zz], 1, [Math.PI / 2, 0, 0], 'hoja'); P.add(LONA, '#ffffff', [0, 18.18, zz + 2.7], [1.001, 0.05, 1.001], [Math.PI / 2, 0, 0], 'hoja'); }
  for (const q of [2, 18, 34]) bombillas(P, -7.6, 7.6, 7.2, -q, ['#fff3cf', '#ffd27a', '#ff9a6b', '#9fe3ff'], 22, 0.9);
  extra.push(halos([[-5.2, -10, 3.2], [5.2, -10, 3.2], [-5.2, -30, 3.2], [5.2, -30, 3.2], [0, -2, 3.2], [0, -18, 3.2], [0, -34, 3.2]], 0.45));
}

export function cuadra(zona, i) {
  const P = new Pieza(), L = new Letreros(), r = azar(101 + i * 37 + zona * 1000), extra = [];
  if (zona === 0) malecon(P, i, r, false, extra); else if (zona === 1) penas(P, i, r, extra); else if (zona === 2) bahia(P, L, i, r, extra); else malecon(P, i, r, true, extra);
  const g = P.hacer(); const l = L.hacer(); if (l) g.add(l); extra.forEach(m => g.add(m));
  g.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 14; } });
  return g;
}

/* ══════════ Fondo lejano (no se curva ni recibe niebla: se «brumea» a mano) ══════════ */
export function fondo(zona) {
  const Z = ZONAS[zona], noche = zona === 3, mezcla = (c, k) => '#' + new THREE.Color(c).lerp(new THREE.Color(Z.bruma), k).getHexString();
  const plana = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), encendida = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); plana.userData.propio = encendida.userData.propio = true;
  const P = new Pieza(), r = azar(31), colores = ['#e8735a', '#f2c14e', '#5fa8b3', '#f4ead2', '#8fb96a', '#d88ab0', '#6f8fd0'], k0 = noche ? 0.72 : 0.42, grupo = new THREE.Group();
  const ventana = (x, y, z, t) => P.caja(noche || zona === 2 ? '#ffd88a' : mezcla('#ffdf9a', 0.1), [x, y, z], [t, t * 1.3, 0.1], null, noche || zona === 2 ? 'luz' : 'mate');
  if (zona !== 2) {   /* cerro con casitas y faro */
    const cx = zona === 1 ? 44 : 62, cz = zona === 1 ? -175 : -205;
    P.add(GEO.esf, mezcla('#5f8a4c', k0), [cx, -34, cz], [150, 92, 70]); P.add(GEO.esf, mezcla('#6f9450', k0 + 0.08), [cx + 66, -30, cz - 10], [130, 70, 60]);
    for (let k = 0; k < 190; k++) { const a = r() * 2 - 1, u = r(), x = cx + a * 62 * (1 - u * 0.55), y = -34 + Math.sqrt(Math.max(0, 1 - ((x - cx) / 75) ** 2)) * 46 * (0.78 + u * 0.22), t = 3 + r() * 2.6; if (y < -8) continue;
      const z = cz + 35 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 75) ** 2 - ((y + 34) / 46) ** 2)); P.caja(mezcla(colores[k % 7], noche ? 0.75 : 0.3), [x, y, z], [t, t * 1.1, 3]); P.caja(mezcla('#a9523a', noche ? 0.75 : 0.35), [x, y + t * 0.62, z], [t * 1.15, t * 0.2, 3.4]); if (!noche || r() < 0.7) ventana(x + t * 0.2, y, z + 1.6, t * 0.2); }
    for (let k = 0; k < 5; k++) P.add(GEO.cil, mezcla(k % 2 ? '#2f7fb5' : '#ffffff', noche ? 0.5 : 0.15), [cx, 13 + k * 2.8, cz + 9], [5 - k * 0.45, 2.8, 5 - k * 0.45]); P.add(GEO.cil, '#ffe7a0', [cx, 27.6, cz + 9], [2.8, 2.4, 2.8], null, noche ? 'luz' : 'mate'); P.add(GEO.cono, mezcla('#c5402f', 0.1), [cx, 30, cz + 9], [4.2, 2.6, 4.2]);
  }
  /* ciudad al otro lado (o alrededor, en la Bahía) */
  const torres = zona === 2 ? 60 : 26;
  for (let k = 0; k < torres; k++) { const lado = zona === 2 ? (k % 2 ? 1 : -1) : -1, x = zona === 2 ? lado * (40 + (k >> 1) * 7) : -235 + k * 9.5, h = zona === 2 ? 14 + r() * 40 : 5 + r() * 17 * (k > 10 ? 1 : 0.5), z = zona === 2 ? -150 - r() * 60 : -232;
    P.caja(mezcla(['#8fa3b8', '#b9a48f', '#9db0a8'][k % 3], noche ? 0.8 : zona === 2 ? 0.55 : 0.78), [x, h / 2 - 12, z], [7.5, h + 8, 8]); if (noche || zona === 2) for (let q = 0; q < h / 4; q++) if (r() < 0.55) ventana(x + (r() - 0.5) * 5, q * 3.8 - 9 + r(), z + 4.1, 0.8); }
  if (zona !== 2) { P.caja(mezcla('#6f8f5a', 0.6), [-130, -12, -226], [290, 6, 8]); P.caja(mezcla('#4f87a0', 0.45), [-130, -35, -224], [300, 42, 8]); }
  const g = P.hacer(false);
  g.children.forEach(m => { m.material = m.material.name === 'luz' ? encendida : plana; m.receiveShadow = false; m.castShadow = false; }); grupo.add(g);
  let rueda = null;
  if (zona !== 2) { const W = new Pieza(), n = 20; W.add(new THREE.TorusGeometry(17, 0.35, 6, 48), noche ? '#9fd8ff' : '#ffffff', [0, 0, 0], 1, null, noche ? 'luz' : 'mate'); W.add(new THREE.TorusGeometry(15.4, 0.18, 5, 48), mezcla('#ffffff', noche ? 0.6 : 0), [0, 0, 0]);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; W.caja(mezcla('#f2f2f2', noche ? 0.6 : 0), [Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0], [17, 0.12, 0.12], [0, 0, a]); W.add(GEO.esfB, ['#ff5c5c', '#ffd23f', '#3fb6c8', '#7b5cd6'][k % 4], [Math.cos(a) * 17.6, Math.sin(a) * 17.6, 0], 2.3, null, noche ? 'luz' : 'mate'); }
    rueda = W.hacer(false); rueda.children.forEach(m => { m.material = m.material.name === 'luz' ? encendida : plana; }); rueda.position.set(zona === 1 ? -55 : -40, 8, zona === 1 ? -190 : -165);
    const S = new Pieza(); [-1, 1].forEach(s => S.caja(mezcla('#e9e4dc', noche ? 0.6 : 0), [rueda.position.x + s * 6, -3, rueda.position.z - 1], [0.9, 25, 0.9], [0, 0, s * 0.5])); const sg = S.hacer(false); sg.children.forEach(m => { m.material = plana; }); grupo.add(rueda, sg); }
  return { grupo, rueda };
}
