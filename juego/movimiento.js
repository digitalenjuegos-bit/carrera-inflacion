/* Efectos de movimiento del corredor: estelas al cambiar de carril, líneas de velocidad, cámara que se abre, ondas y destellos.
   Solo dibuja: mira lo que hace el corredor y nunca cambia su velocidad, sus monedas ni la ola. */
import { crearEfectos } from './efectos.js';

export function crearMovimiento({ scene, renderer, camera }) {
  const fx = crearEfectos({ scene, renderer }), izq = fx.cinta({ ancho: 0.075, vida: 0.34, color: '#ffd76a', n: 26 }), der = fx.cinta({ ancho: 0.075, vida: 0.34, color: '#ff8f5a', n: 26 }), capa = fx.cinta({ ancho: 0.36, vida: 0.3, color: '#ffffff', n: 24, fuerza: 0.5 });
  const q = { dist: 0, suelo: true, carril: 1, agacha: false, iman: false, tasa: false, inmune: 0, barrido: 0, k: 0, vy: 0, escudo: false }; let base = 0, abre = 0;
  function cuadro(v, dt) {
    const { c } = v, corre = !!v.nivel && !v.portada && !v.estacion && !v.llegada && !v.quieto, av = Math.max(0, Math.min(2, v.dist - q.dist)); q.dist = v.dist; if (av) fx.mover(0, 0, av);
    const rap = corre ? Math.max(0, Math.min(1, ((c.vel || 0) - 11) / 15)) : 0;
    if (corre && dt > 0) {
      if (c.carril !== q.carril) { q.barrido = 1; const s = Math.sign(c.carril - q.carril); for (let k = 0; k < 9; k++) fx.luz(c.x - s * 0.2, c.y + 0.15 + k * 0.17, 0.1, k % 2 ? '#ffd76a' : '#7fe9ff', { vx: -s * (2 + fx.azar() * 2), vz: 2, tam: 0.24, vida: 0.35 }); }
      if (q.suelo && !c.enSuelo) { fx.onda(c.x, 0.07 + c.y * 0.2, 0.1, '#fff0cf', { radio: 1.1, vida: 0.35 }); for (let k = 0; k < 8; k++) fx.luz(c.x + (fx.azar() - 0.5) * 0.5, c.y + 0.1, 0.2, '#fff0cf', { vy: 1 + fx.azar() * 2, tam: 0.22, vida: 0.4 }); }
      if (!q.suelo && c.enSuelo) { const f = Math.min(1, -q.vy / 14) || 0.5; fx.onda(c.x, c.y + 0.07, 0, '#ffe3ad', { radio: 1.2 + f, vida: 0.42 }); fx.estallido(c.x, c.y + 0.1, 0, '#ffd9a0', 8 + 12 * f, 0.8, { plano: true, grav: 2, tam: 0.26, vida: 0.4 }); }
      if (c.agacha > 0) { if (fx.azar() < dt * 50) fx.luz(c.x + (fx.azar() - 0.5) * 0.4, c.y + 0.06, 0.4, fx.azar() < 0.5 ? '#ffb23f' : '#fff3c4', { vx: (fx.azar() - 0.5) * 3, vy: 1 + fx.azar(), vz: 3, tam: 0.18, vida: 0.32, grav: 4 }); }
      if (v.iman && !q.iman) { fx.onda(c.x, c.y + 1.1, -0.2, '#ff8fb1', { radio: 2.2, vida: 0.5, suelo: false }); fx.estallido(c.x, c.y + 1.2, -0.2, '#ff5c8a', 24, 1, { color2: '#ffd84a' }); }
      if (c.tasa > 0 && !q.tasa) { fx.onda(c.x, 0.08, 0, '#7fe9ff', { radio: 4, vida: 0.7 }); fx.estallido(c.x, 1, 0, '#7fe9ff', 26, 1.1, { color2: '#ffffff' }); }
      if (v.escudo && !q.escudo) fx.onda(c.x, c.y + 1, 0, '#8fe3ff', { radio: 1.9, vida: 0.5, suelo: false });
      if (c.inmune > q.inmune + 0.2 && !(c.agacha > 0 && !q.agacha)) { fx.fogonazo(c.x, c.y + 1, -0.5, '#ffffff', 2.4); fx.onda(c.x, c.y + 1, -0.4, '#ffb199', { radio: 2.2, vida: 0.4, suelo: false }); fx.estallido(c.x, c.y + 1, -0.4, '#ff7a4d', 26, 1.4, { color2: '#ffe27a' }); }
      if (v.iman && fx.azar() < dt * 22) { const a = fx.azar() * 6.283; fx.luz(c.x + Math.cos(a) * 1.3, c.y + 1.2 + Math.sin(a) * 1.1, -0.6, a > 3 ? '#ff5c8a' : '#ffd84a', { vx: -Math.cos(a) * 2.6, vy: -Math.sin(a) * 2.2, tam: 0.17, vida: 0.4, freno: 0 }); }
      const enAire = !c.enSuelo, fz = Math.max(q.barrido, rap * 0.85, enAire ? 0.7 : 0); izq.fuerza = der.fuerza = 0.85 * fz; capa.fuerza = 0.5 * q.barrido + (enAire ? 0.18 : 0);
      const col = v.iman ? '#ff7fa8' : c.tasa > 0 ? '#7fe9ff' : null; izq.color(col || '#ffd76a'); der.color(col || '#ff9a5a'); capa.color(col || '#fff0c8');
      const h = c.agacha > 0 ? 0.25 : 0.95; izq.punto(c.x - 0.24, c.y + h, 0.28); der.punto(c.x + 0.24, c.y + h, 0.28); capa.punto(c.x, c.y + h * 0.9, 0.2);
    } else if (!corre) { izq.cortar(); der.cortar(); capa.cortar(); }
    q.barrido = Math.max(0, q.barrido - dt * 2.6); Object.assign(q, { suelo: c.enSuelo, vy: c.enSuelo ? 0 : c.vy, carril: c.carril, agacha: c.agacha > 0, iman: !!v.iman, tasa: c.tasa > 0, inmune: c.inmune || 0, escudo: !!v.escudo });
    fx.velocidad(rap > 0.12 ? 0.18 + rap * 0.5 : 0);
    /* la cámara se abre un poco con la velocidad; se quita después de dibujar para no pisar el ajuste de pantalla */
    abre += ((fx.calma || fx.potencia < 0.3 ? 0 : rap * 7) - abre) * Math.min(1, dt * 2.5); fx.cuadro(dt, camera);
  }
  function dibujar(hacer) { if (abre < 0.02) return hacer(); base = camera.fov; camera.fov = base + abre; camera.updateProjectionMatrix(); hacer(); camera.fov = base; camera.updateProjectionMatrix(); }
  function moneda(x, y, z) { fx.fogonazo(x, y, z, '#ffd84a', 0.7); fx.estallido(x, y, z, '#ffe27a', 4, 0.55, { tam: 0.17, vida: 0.35 }); }
  const festejo = (x, y, z, color) => { fx.fogonazo(x, y, z, color, 1.8); fx.estallido(x, y, z, color, 26, 1.1, { color2: '#ffffff', grav: 3, vida: 0.9 }); };
  return { fx, cuadro, dibujar, moneda, festejo };
}
