/* La tarde cae poco a poco dentro de cada zona y se encienden las luces de la ciudad: guirnaldas sobre la calle, halos y
   fuegos artificiales lejanos en la última noche. Todo queda por encima de la vista de la calle y no cambia ninguna regla. */
import * as THREE from 'three';
import { Pieza, GEO, curvar } from './piezas.js';
import { ZONAS } from './zonas.js';

const HALO = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.25, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const matHalo = curvar(new THREE.PointsMaterial({ map: HALO, size: 2.6, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
const FOCOS = ['#ffae2b', '#ff5a2a', '#ffd25a', '#ff3f7a', '#3fb8ff'], NOCHE = [0.12, 0.5, 0.75, 1], X = 6.9, _a = new THREE.Color(), _b = new THREE.Color();
let geoHalos = null;
/* Dos guirnaldas por cuadra, de poste a poste. La Bahía ya tiene su lona sobre la calle y no las lleva */
export function guirnaldas(zona) {
  if (zona === 2) return null; const P = new Pieza(), pos = [], col = [];
  for (const z of [-9, -29]) { for (const l of [-1, 1]) { P.add(GEO.cil6, '#4a3b36', [l * X, 4.4, z], [0.13, 8.8, 0.13]); P.add(GEO.esfB, '#e9c271', [l * X, 8.85, z], 0.26); }
    let px, py; for (let k = 0; k <= 14; k++) { const u = k / 14 * 2 - 1, x = u * X, y = 7.2 + u * u * 1.5; if (k) { const dx = x - px, dy = y - py; P.caja('#3a302e', [(x + px) / 2, (y + py) / 2, z], [Math.hypot(dx, dy), 0.035, 0.035], [0, 0, Math.atan2(dy, dx)]); } px = x; py = y; if (!k || k === 14) continue; const c = FOCOS[(k + (z === -9 ? 0 : 2)) % 5]; P.add(GEO.esfB, '#' + new THREE.Color(c).multiplyScalar(0.38).getHexString(), [x, y - 0.2, z], [0.24, 0.3, 0.24], null, 'luz');/* color hondo: de noche no queda blanco */ _a.set(c); pos.push(x, y - 0.2, z); col.push(_a.r, _a.g, _a.b); } }
  const g = P.hacer(false); if (!geoHalos) { geoHalos = new THREE.BufferGeometry(); geoHalos.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geoHalos.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); }
  const h = new THREE.Points(geoHalos, matHalo); h.frustumCulled = false; g.add(h); g.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 14; } }); return g;
}
export function crearTarde({ luzBase, hemi, sol, brilloLuz, fx }) {
  let f = 0, zAntes = -1, espera = 2;
  /* hora: 0 a 4, una unidad por zona. Devuelve la exposición del momento */
  function mover(dt, z, hora, equipo) {
    const Z = ZONAS[z], S = ZONAS[Math.min(3, z + 1)], meta = Math.max(0, Math.min(1, hora - z)) * 0.42; if (z !== zAntes) { zAntes = z; f = meta; } f += (meta - f) * Math.min(1, dt * 0.6); const m = (a, b) => a + (b - a) * f;
    luzBase.hemi = m(Z.hemi[2], S.hemi[2]); luzBase.sol = m(Z.luz[1], S.luz[1]); luzBase.niebla.set(Z.niebla[0]).lerp(_b.set(S.niebla[0]), f * 0.6); hemi.color.set(Z.hemi[0]).lerp(_b.set(S.hemi[0]), f); sol.color.set(Z.luz[0]).lerp(_b.set(S.luz[0]), f);
    brilloLuz.value = m(Z.brillo, S.brillo); matHalo.opacity = m(NOCHE[z], NOCHE[Math.min(3, z + 1)]) * 0.62; matHalo.visible = equipo < 3;
    if (hora > 3.45 && equipo < 2 && !fx.calma && fx.potencia === 1) { espera -= dt; if (espera < 0) { espera = 2.6 + fx.azar() * 3; const c = FOCOS[Math.floor(fx.azar() * 5)]; fx.estallido(-46 + fx.azar() * 40, 30 + fx.azar() * 10, -92, c, 26, 3.4, { color2: '#fff6d8', tam: 1.5, vida: 1.7, grav: 3 }); } }
    return m(Z.exp, S.exp);
  }
  return { mover };
}
