/* ══════════════════════════════════════════════════════════════════════════
   Carrera contra la Inflación — corredor 3D de tres carriles, diseño propio.
   Tramo 0 (calentamiento) → pregunta 1 → tramo 1 → … → pregunta N → tramo N → META.
   Todos responden las N preguntas: no existe «perder». La nota sale solo de los aciertos.
   Se reanuda desde la última estación (el tramo empieza de nuevo con la economía guardada).
   ══════════════════════════════════════════════════════════════════════════ */
import { iniciarEvaluacion } from '../base/estudiante.js';
import { crearVelocidad } from '../base/velocidad.js';
import { podioEnJuego } from '../base/podio.js';
import { dormirOculto } from '../base/pulso.js';
import { entrarSala, salidaComun, avisoCerrada } from '../base/sala.js';
import { avisoTiempo } from '../base/candado.js';
import { avisoPlazo } from '../base/tareas.js';
import { tableroSala, tarjetaSala, textoFin, textoCerrada } from '../base/sala-hud.js';
import * as M from './motor.js';
import { crearEscena } from './escena.js';
import { ZONAS, zonaDe } from './zonas.js';
import { crearCelebracion } from './celebrar.js';
import { sonar, musica, alternarMudo, estaMudo, trueno, viento, lluvia, callarSi } from './sonido.js';
import { oirSala, musicaSala, nivelSala, sonidoSala } from './musica.js';
callarSi(() => !!musicaSala());

const $ = id => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const canvas = $('ciEscena'), t0 = performance.now(), E3 = crearEscena(canvas); window.__tEscena = Math.round(performance.now() - t0);
if (!E3) document.body.insertAdjacentHTML('afterbegin', '<p class="ev-card" style="position:relative;z-index:9">Este equipo no puede mostrar gráficos 3D. Prueba con otro navegador o computador.</p>');

/* ══════════ Estado de pantalla ══════════ */
let fase = 'portada', corredor = M.nuevoCorredor(), nivel = null, ec = M.economiaInicial(), recorrido = 0, sacudir = 0, pausado = false, docente = false, mirando = false, entradas = [], tiempoMs = 0, ultimo = performance.now(), acum = 0;
let tramoN = 0, sesion = null, N = 1, ritmo = 1, desafio = false, semilla = 0, st = null, vel = null; const respondidas = new Set();
const PASO = 1 / 60;
const otros = new Map(); let tablero = null;   /* sala en línea (ver más abajo) */

/* Portada: el niño esquiva, salta y se agacha mientras el monstruo de la inflación casi lo alcanza (10 s que se repiten) */
let portadaT = 0; const PORTADA_SALTOS = [[2.1, 0.8, 1.25], [7.4, 0.95, 1.7]], suaveP = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function portadaCorre(dt) {
  portadaT += dt; const c = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.5 : portadaT % 10, s = PORTADA_SALTOS.find(q => c >= q[0] && c < q[0] + q[1]), u = s ? (c - s[0]) / s[1] : 0;
  corredor.vel = 11 + 5 * suaveP((c - 5.4) / 0.8) * (1 - suaveP((c - 8.6) / 0.8)); corredor.enSuelo = !s; corredor.y = s ? 4 * u * (1 - u) * s[2] : 0; corredor.vy = s ? 4 * (1 - 2 * u) * s[2] / s[1] : 0;
  corredor.agacha = c > 4.1 && c < 4.75 ? 1 : 0; corredor.x = 0.45 * (suaveP((c - 1) / 0.5) - suaveP((c - 3.3) / 0.5) * 2 + suaveP((c - 6.2) / 0.6)); corredor.portada = c;
}
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.1, (ahora - ultimo) / 1000); ultimo = ahora; if (!E3 || fase === 'fin') return;
  const parado = pausado || docente || mirando || document.hidden || fase === 'cerrada';
  if (!parado) {
    if (fase === 'portada') { recorrido += 10.5 * dt; portadaCorre(dt); }
    if (fase === 'corre') { acum += dt; while (acum >= PASO && fase === 'corre') { acum -= PASO; simular(); } }
    if (fase === 'estacion' || fase === 'llegada') trotar(dt);
    sacudir = Math.max(0, sacudir - dt * 2);
  }
  clima(parado ? 0 : dt);
  E3.dibujar({ hora: (tramoN + (nivel ? Math.min(1, corredor.dist / nivel.largo) : 0)) * 4 / (N + 1), lluvia: lluviaK, flash, viento: vientoK, companeros: companeros(ahora), dist: recorrido, c: corredor, nivel, portada: fase === 'portada', quieto: fase === 'cuenta' || (fase === 'llegada' && corredor.vel < 0.5), estacion: fase === 'estacion', llegada: fase === 'llegada', llegadaT, festeja: (fase === 'llegada' && llegadaT > 1.1) || (fase === 'estacion' && celebraT > 0), iman: fase === 'corre' && corredor.iman > 0, escudo: ec.escudo && fase !== 'portada', ola: corredor.ola, esMeta: respondidas.size >= N && !!sesion, sacudir }, parado ? 0 : dt, ahora / 1000);
  nivelSala(pausado || docente ? 0 : fase === 'estacion' ? 0.5 : 1);
  if (fase === 'corre') { hud(); medir(dt); }
}
/* En la estación el corredor no se detiene: trota despacio mientras se responde. En la meta frena y celebra. */
let llegadaT = 0, confeti = 0;
function trotar(dt) {
  const c = corredor, meta = fase === 'llegada'; celebraT = Math.max(0, celebraT - dt);
  if (meta) { llegadaT += dt; confeti -= dt; if (llegadaT > 0.6 && llegadaT < 3.4 && confeti <= 0) { confeti = 0.18; E3.chispas(c.x + (Math.random() - 0.5) * 3, 2.6 + Math.random(), -1.5 - Math.random() * 2, ['#ffd23f', '#ff5c8a', '#3fb6c8', '#7bc65a', '#ffffff'][Math.floor(Math.random() * 5)], 9, 1.1); E3.movi.festejo(c.x + (E3.movi.fx.azar() - 0.5) * 3, 2.4 + E3.movi.fx.azar(), -1.5, ['#ffd23f', '#ff5c8a', '#3fb6c8', '#7bc65a'][Math.floor(E3.movi.fx.azar() * 4)]); } }
  const objetivo = meta ? (llegadaT > 1.1 ? 0 : 6) : 3.4;
  c.vel += (objetivo - c.vel) * Math.min(1, dt * (meta ? 2.6 : 1.8)); if (c.vel < 0.05 && objetivo === 0) c.vel = 0;
  c.dist += c.vel * dt; recorrido += c.vel * dt; if (st) st.metros += c.vel * dt;
  if (c.y > 0 || c.vy > 0) { c.vy -= 25 * dt; c.y = Math.max(0, c.y + c.vy * dt); if (c.y === 0) { c.vy = 0; c.enSuelo = true; } } else c.enSuelo = true;
  c.agacha = 0; c.inmune = 0; c.iman = Math.max(0, c.iman - dt); c.tasa = Math.max(0, c.tasa - dt); c.ola = Math.max(0, c.ola - 40 * dt);
  const dx = (c.carril - 1) * M.CARRIL - c.x; c.x += Math.max(-dt * 10, Math.min(dt * 10, dx));
}
/* Tormenta en pantalla: cielo oscuro, relámpagos de ambiente y flecha de la ráfaga */
let lluviaK = 0, flash = 0, vientoK = 0, proxRayo = 0;
function clima(dt) {
  const enTormenta = fase === 'corre' && corredor.lluvia, raf = nivel && nivel.tormenta && nivel.tormenta.raf[corredor.ri || 0];
  lluviaK += ((enTormenta ? 1 : 0) - lluviaK) * Math.min(1, dt * 1.1); if (lluviaK < 0.003) lluviaK = 0;
  if (enTormenta && dt) { proxRayo -= dt; if (proxRayo <= 0) { proxRayo = 3 + Math.random() * 4; flash = 0.7; setTimeout(trueno, 250 + Math.random() * 500); } }
  flash = Math.max(0, flash - dt * 3.2); const fv = flash > 0.05 && Math.floor(flash * 9) % 2 ? flash : flash * 0.4;
  vientoK += ((fase === 'corre' && corredor.rAviso && raf ? raf.dir : 0) - vientoK) * Math.min(1, dt * 4);
  $('ciNubes').style.opacity = (lluviaK * 0.62).toFixed(3); $('ciRayo').style.opacity = (fv * 0.75).toFixed(3);
  const av = $('ciViento'), ver = fase === 'corre' && corredor.rAviso && !corredor.resiste && raf;
  if (ver && !av.classList.contains('ver')) { const d = raf.dir; av.className = 'ci-viento ver ' + (d > 0 ? 'der' : 'izq'); av.querySelector('b').textContent = d > 0 ? '💨➡' : '⬅💨';
    av.querySelector('small').textContent = 'Ráfaga: ' + (tactil() ? (d > 0 ? 'desliza a la izquierda' : 'desliza a la derecha') : (d > 0 ? 'pulsa ←' : 'pulsa →')) + ' para aguantar'; }
  else if (!ver && av.classList.contains('ver')) av.className = 'ci-viento';
}
/* Fundido corto para cambiar de zona sin detener la carrera */
async function fundir(f) { const v = $('ciFundido'); v.classList.add('ver'); await espera(320); f(); await espera(80); v.classList.remove('ver'); }

/* Si el equipo va lento, baja la calidad sola */
let mt = 0, mn = 0; function medir(dt) { if (pausado || docente || mirando) return; mt += dt; mn++; if (mt > 3) { if (mn / mt < 30) E3.aliviar(); mt = mn = 0; } }

function simular() {
  const antes = corredor.dist, ev = M.paso(corredor, ec, nivel, PASO, entradas.shift() || null, { tramo: respondidas.size, total: N, ritmo, desafio });
  recorrido += corredor.dist - antes; st.metros += corredor.dist - antes; tiempoMs += PASO * 1000; const y = corredor.y + 1;
  if (reto && reto.id === 'techo' && corredor.enSuelo && corredor.y > 2) cumplir();
  for (const v of ev) {
    if (v.t === 'moneda') { sonar.moneda(); if (reto && reto.id === 'monedas' && ++reto.n >= reto.meta) cumplir(); }
    else if (v.t === 'salto') sonar.salto(); else if (v.t === 'agacha') sonar.agacha(); else if (v.t === 'lado') sonar.lado(); else if (v.t === 'cae' && v.fuerte) { sonar.cae(); E3.chispas(corredor.x, corredor.y + 0.1, 0, '#d9c3a4', 6, 0.5); }
    else if (v.t === 'choque') { sonar.choque(); sacudir = 1; E3.chispas(corredor.x, y, -0.4, '#ffffff', 14); if (v.perdio) E3.chispas(corredor.x, y, 0.3, '#ffc531', Math.min(24, 6 + v.perdio), 1.3);
      avisar(`Tropezaste con ${COMO[v.o.tipo][0]}: ${COMO[v.o.tipo][1]()}. ${v.perdio ? `Pierdes ${monedas(v.perdio)} y` : 'Los precios'} ${v.perdio ? 'los precios suben' : 'suben'} 3 puntos.${v.racha ? ` Se acabó tu racha x${v.racha + 1}.` : ''}`, 'malo', 3000); if (reto && reto.id === 'limpio') reto.fallo = true; }
    else if (v.t === 'impuesto') { sonar.roce(); if (v.monto) E3.chispas(corredor.x, y + 0.6, -0.2, '#ffc531', 8, 0.8); avisar(v.monto ? `Pasaste por el peaje: pagas ${monedas(v.monto)} de impuesto (15 %). El carril libre era más difícil.` : 'Pasaste por el peaje, pero no tenías monedas que pagar.', '', 2800); }
    else if (v.t === 'roce') { sonar.roce(); sacudir = 0.4; }
    else if (v.t === 'escudo') { sonar.escudo(); E3.chispas(corredor.x, y, -0.3, '#8fe3ff', 18); avisar('Tu escudo absorbió el golpe.'); }
    else if (v.t === 'alcanzado') { sonar.alcanzado(); sacudir = 1; E3.chispas(corredor.x, y, 0.4, '#a855f7', 26); avisar(v.perdio ? `¡Te alcanzó la ola! Se lleva ${monedas(v.perdio)} y los precios suben 8 puntos.` : '¡Te alcanzó la ola! Los precios suben 8 puntos: las mismas monedas compran menos.', 'malo', 3200); }
    else if (v.t === 'poder') { sonar.poder(); E3.chispas(corredor.x, y, -0.4, '#7fe9ff', 14); avisar(v.tipo === 'subsidio' ? 'Subsidio: las monedas vienen a ti.' : 'Sube la tasa de interés: los precios se detienen.', 'bueno'); if (reto && reto.id === 'poder') cumplir(); }
    else if (v.t === 'decision') { sonar.decision(); const r = v.r; avisar({ ahorro: `Ahorras ${r.monto} monedas. Renuncias a la ganancia de invertir.`, inversion: `Inviertes ${r.monto} monedas. Si no chocas, ganas 40 %.`, gasto: 'Compras un escudo. Renuncias a que esas 20 monedas crezcan.', sinfondos: 'No te alcanza para el escudo: cuesta 20 monedas.' }[r.tipo], '', 3000); }
    else if (v.t === 'relampago') { flash = 1; trueno(); proxRayo = 4; avisar('⛈ ¡Se viene una tormenta! Daña cosechas y transporte: es un choque de oferta y los precios suben más rápido. Atento al viento.', 'malo', 4600); }
    else if (v.t === 'tormenta') lluvia(true);
    else if (v.t === 'calma') { lluvia(false); avisar('Pasó la tormenta: el piso se seca y los precios vuelven a su ritmo.', 'bueno', 2400); }
    else if (v.t === 'rafagaAviso') viento();
    else if (v.t === 'peaton') { sonar.bocina(); if (!$('ciAviso').matches('.nuevo.ver')) avisar('📱 ¡Un peatón se mete en tu carril!', 'malo', 1300); }
    else if (v.t === 'rafaga') { if (v.empujo) { sacudir = 0.35; sonar.roce(); E3.chispas(corredor.x - v.dir * 0.6, 1.2, 0, '#cfe3ff', 10, 0.7); } else if (v.resistio) { sonar.poder(); avisar('¡Aguantaste la ráfaga!', 'bueno', 1500); } }
    else if (v.t === 'estacion') llegar();
  }
  avisarNuevo();
}
/* La primera vez que asoma un obstáculo nuevo se explica cómo pasarlo (una sola vez por partida) */
const NUEVOS = { precios: '¡Ojo! Una pila de precios: crece mientras te acercas. Salta alto o cámbiate de carril.', carritoMov: '¡Ojo! El carrito que parpadea se va a cruzar de carril: ve al carril que deja libre.', obra: '¡Ojo! Una obra cierra un carril: corre por los otros dos.', peaton: '¡Ojo! En cada tramo un peatón cruza mirando el celular y se mete en TU carril: cuando suene la bocina, cámbiate o sáltalo alto.', peaje: '¡Ojo! El peaje cobra impuesto a quien pasa por debajo. El carril libre es más difícil.' };
const TREN = '¡Ojo! Tren de buses: desde el techo, salta de un bus al otro o caerás en el hueco.';
function avisarNuevo() {
  if (!nivel || !st) return; const vistos = st.vistos ||= [];
  for (const o of nivel.obs) { const r = o.d - corredor.dist; if (r < 0 || r > 75) continue;
    const k = NUEVOS[o.tipo] ? o.tipo : o.tipo === 'bus' && nivel.obs.some(q => q !== o && q.tipo === 'bus' && q.carril === o.carril && Math.abs(q.d - (o.d + o.largo)) < 12) ? 'tren' : null;
    if (k && !vistos.includes(k)) { vistos.push(k); avisar(k === 'tren' ? TREN : NUEVOS[k], 'nuevo', 3600); return; } }
}

/* Qué te hizo tropezar y cómo se pasa: los jugadores piden saber por qué perdieron */
const monedas = n => n === 1 ? '1 moneda' : n + ' monedas';
const tactil = () => matchMedia('(pointer: coarse)').matches;
const COMO = { valla: ['la valla', () => tactil() ? 'desliza hacia arriba para saltarla' : 'salta con ↑ o Espacio'], cajas: ['las cajas', () => tactil() ? 'desliza hacia arriba para saltarlas' : 'salta con ↑ o Espacio'],
  toldo: ['el toldo', () => tactil() ? 'desliza hacia abajo para pasar agachado' : 'agáchate con ↓'], carrito: ['el carrito', () => 'cambia de carril antes de llegar'], bus: ['el bus', () => 'cambia de carril, sube por su rampa o, desde el techo, salta el hueco'],
  precios: ['la pila de precios', () => 'crece mientras te acercas: salta alto o cámbiate de carril'], carritoMov: ['el carrito que se cruzó', () => 'mira hacia dónde parpadea y ve al carril que deja libre'], obra: ['la obra', () => 'ese carril está cerrado: cámbiate antes'], peaton: ['un peatón distraído', () => 'cuando suena la bocina se mete en tu carril: cámbiate apenas lo veas venir, o sáltalo alto'] };

/* ══════════ Reto del tramo: una meta corta y distinta en cada tramo, con un bono de monedas (no toca la nota) ══════════ */
const BONO = 15; let reto = null;
function retoDe(tramo, nv) {
  if (tramo === 0) return null;
  const lista = [{ id: 'monedas', meta: Math.round(nv.mon.length * 0.55), texto: m => `Junta ${m} monedas` }, { id: 'limpio', texto: () => 'Llega sin tropezar' }];
  if (nv.pod.length) lista.push({ id: 'poder', texto: () => 'Toma una ayuda: 🧲 o %' });
  if (nv.obs.some(o => o.tipo === 'bus' && o.rampa)) lista.push({ id: 'techo', texto: () => 'Corre sobre el techo de un bus' });
  const orden = ['monedas', 'poder', 'limpio', 'techo'];   /* rota: cada tramo pide algo distinto */
  for (let k = 0; k < 4; k++) { const r = lista.find(x => x.id === orden[(tramo - 1 + k) % 4]); if (r) return { ...r, n: 0, ok: false, fallo: false }; }
  return null;
}
const textoReto = () => reto.ok ? '✔ Reto cumplido' : reto.fallo ? '✖ Reto perdido' : '🎯 ' + reto.texto(reto.meta) + (reto.id === 'monedas' ? ` (${reto.n}/${reto.meta})` : '');
function cumplir() { if (!reto || reto.ok || reto.fallo) return; reto.ok = true; sonar.poder(); E3.chispas(corredor.x, corredor.y + 1.6, -0.2, '#ffd23f', 22); avisar(`¡Reto cumplido! Ganas ${BONO} monedas de bono al llegar.`, 'bueno', 2600); }

/* ══════════ HUD ══════════ */
let prev = {};
const pon = (id, v) => { if (prev[id] !== v) { prev[id] = v; $(id).textContent = v; } };
function hud() {
  pon('ciReal', M.ingresoReal(ec)); pon('ciMon', ec.monedas + (ec.apartado ? ec.apartado.monto : 0)); pon('ciIpc', Math.round(ec.ipc));
  $('ciIpc').parentNode.className = 'ci-caja ci-ipc ' + (corredor.tasa > 0 ? 'fijo' : ec.ipc > 115 ? 'sube' : '');
  const k = respondidas.size; pon('ciTramo', fase === 'estacion' ? `Estación ${k + 1} de ${N}` : fase === 'cuenta' ? ZONAS[zonaDe(k, N)].nombre : k >= N ? 'Último tramo: ¡a la meta!' : k === 0 ? 'Calentamiento' : `Hacia la estación ${k + 1} de ${N}`);
  $('ciAv').style.transform = `scaleX(${nivel ? Math.min(1, corredor.dist / nivel.largo) : 0})`;
  const o = corredor.ola; $('ciOla').classList.toggle('ver', o > 12); $('ciOla').querySelector('i').style.transform = `scaleX(${o / 100})`; $('ciVelo').style.opacity = Math.max(0, (o - 45) / 70);
  const p = [reto && textoReto(), fase === 'corre' && corredor.lluvia && '⛈ Tormenta: los precios suben más rápido', M.multiplicador(ec) > 1 && `🔥 Racha x${M.multiplicador(ec)}`, ec.turbo > 0 && `Monedas dobles ${Math.ceil(ec.turbo)} s`, corredor.iman > 0 && `🧲 Subsidio ${Math.ceil(corredor.iman)} s`, corredor.tasa > 0 && `% Tasa de interés ${Math.ceil(corredor.tasa)} s`, ec.escudo && 'Escudo listo', ec.apartado && (ec.apartado.tipo === 'ahorro' ? `Ahorrando ${ec.apartado.monto}` : ec.apartado.limpio ? `Invirtiendo ${ec.apartado.monto}` : `Inversión en pérdida ${ec.apartado.monto}`)].filter(Boolean).join('|');
  if (prev.p !== p) { prev.p = p; $('ciPoderes').replaceChildren(...(p ? p.split('|') : []).map(x => el('span', null, x))); }
}
function avisar(t, c = '', ms = 2200) { const a = $('ciAviso'); a.textContent = t; a.className = 'ci-aviso ver ' + c; clearTimeout(avisar.h); avisar.h = setTimeout(() => { a.className = 'ci-aviso ' + c; }, ms); }

/* ══════════ Controles ══════════ */
const pedir = a => { if (fase === 'corre' && !pausado && !docente && entradas.length < 3) entradas.push(a); };
const TECLAS = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', ArrowUp: 'salta', KeyW: 'salta', Space: 'salta', ArrowDown: 'agacha', KeyS: 'agacha' };
addEventListener('keydown', e => {
  if (e.code === 'KeyP' || e.code === 'Escape') { if (fase === 'corre') pausar(!pausado); return; }
  if (fase === 'corre' && TECLAS[e.code] && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); if (!e.repeat) pedir(TECLAS[e.code]); }
  else if (fase === 'estacion' && !e.repeat && !docente && /^[1-4]$/.test(e.key)) { const b = $('ciCard').querySelectorAll('.ci-op')[+e.key - 1]; if (b && !b.disabled) b.click(); }
});
let toque = null;
canvas.addEventListener('pointerdown', e => { toque = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
canvas.addEventListener('pointermove', e => { if (!toque || toque.id !== e.pointerId) return; const dx = e.clientX - toque.x, dy = e.clientY - toque.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(18, Math.min(innerWidth, innerHeight) * 0.045)) return; pedir(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'izq' : 'der') : dy < 0 ? 'salta' : 'agacha'); toque.x = e.clientX; toque.y = e.clientY; });   /* sin levantar el dedo se puede encadenar otro gesto */
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { toque = null; });

let reanudo = 0;
function pausar(si) {   /* al volver de la pausa hay 3-2-1: nadie choca en el primer cuadro */
  if (fase !== 'corre') return;
  if (si) { reanudo++; $('ciCuenta').textContent = ''; if (pausado && !$('ciCapa').hidden) return; pausado = true; musica(false); lluvia(false); $('ciPausa').textContent = '▶';
    const b = el('button', 'ev-btn verde grande', 'Continuar'); b.type = 'button'; b.onclick = () => pausar(false); $('ciCard').replaceChildren(el('h2', null, 'Pausa'), ...(sala && !sala.solo ? [el('p', 'ci-liq', 'La competencia sigue: el reloj de la sala no se detiene. Tu corredor te espera aquí y no pierdes nada.')] : []), ...(reto ? [el('p', 'ci-liq', textoReto())] : []), b); $('ciCapa').hidden = false; b.focus(); return; }
  if (!pausado || $('ciCapa').hidden) return; $('ciCapa').hidden = true; const k = ++reanudo;
  (async () => { for (const x of ['3', '2', '1']) { if (k !== reanudo) return; $('ciCuenta').textContent = x; sonar.cuenta(false); await new Promise(r => setTimeout(r, 380)); }
    if (k !== reanudo) return; $('ciCuenta').textContent = ''; pausado = false; ultimo = performance.now(); entradas = []; musica(true); if (corredor.lluvia) lluvia(true); $('ciPausa').textContent = '⏸'; })();
}
$('ciPausa').onclick = e => { e.currentTarget.blur(); pausar(!pausado); };
const icono = () => { $('ciMudo').textContent = estaMudo() ? '🔇' : '🔊'; }; icono(); $('ciMudo').onclick = e => { alternarMudo(); icono(); e.currentTarget.blur(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); }); addEventListener('blur', () => pausar(true));
$('ciComo').onclick = () => { $('ciComoCapa').hidden = false; }; $('ciComoCerrar').onclick = () => { $('ciComoCapa').hidden = true; };

requestAnimationFrame(cuadro);

/* ══════════ Evaluación (la base) ══════════ */
sesion = await iniciarEvaluacion({
  raiz: $('inicio'),
  reglasExtra: 'En cada estación la carrera baja a un trote mientras respondes, sin reloj que te apure. Tropezar sube los precios y baja tu ingreso real, pero nunca te quita preguntas ni nota.',
  alAbrirDocente: () => { docente = true; musica(false); lluvia(false); }, alCerrarDocente: () => { docente = false; ultimo = performance.now(); musica(fase === 'corre' && !pausado); }
});
N = sesion.preguntas.length; ritmo = M.RITMO.desafio; desafio = true;   /* Desafío siempre activo (decisión del docente, 2026-12-21) */ semilla = M.semillaDe(sesion.examen.codigo || sesion.examen.titulo);   /* mismo recorrido para todo el curso en esta ADA */ sesion.respondidas.forEach(a => respondidas.add(a.pos));
st = Object.assign({ fase: 'corre', qPos: null, ec: M.economiaInicial(), tiempoMs: 0, premiada: null, metros: 0 }, sesion.estadoGuardado || {}); tiempoMs = st.tiempoMs;
const guardar = () => { if (fase !== 'fin') sesion.guardarEstado(structuredClone(st)); };
vel = crearVelocidad({ sesion, st, guardar });
/* Sala en línea: si el docente abrió una, aquí se espera la salida. null = partida normal, como siempre */
if (!sesion.tarea) oirSala({ ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba }).catch(() => {});   /* música de la sala: nunca frena la entrada */
const sala = sesion.tarea ? null : await entrarSala({ sesion, personaje: 'nino' });
let salidaSala = !!(sala && sala.salida) && st.fase === 'corre';
$('portada').hidden = true; $('ciComoCapa').hidden = true; document.body.classList.remove('en-portada'); $('juego').hidden = false;

const espera = ms => new Promise(r => setTimeout(r, ms));
async function correr() {
  const sigue = fase === 'estacion' && !!E3, previo = corredor;   /* viene de una estación: sigue corriendo sin cuenta regresiva */
  tramoN = respondidas.size; nivel = M.crearNivel(tramoN, N, semilla, ritmo, desafio); corredor = M.nuevoCorredor(); ec = structuredClone(st.ec); reto = retoDe(respondidas.size, nivel); entradas = []; acum = 0; E3 && E3.limpiar(); $('ciCapa').hidden = true; $('ciCapa').classList.remove('lado');
  const z = zonaDe(respondidas.size, N), nueva = E3 && E3.zona() !== z;
  const cartel = () => { const c = $('ciZona'); c.querySelector('b').textContent = ZONAS[z].nombre; c.querySelector('small').textContent = ZONAS[z].sub; c.className = 'ci-zona ver'; setTimeout(() => { c.className = 'ci-zona'; }, 2600); };
  if (sigue) {
    Object.assign(corredor, { carril: previo.carril, previo: previo.carril, x: previo.x, vel: previo.vel });
    fase = 'estacion'; if (nueva) { await fundir(() => E3.ponerZona(z)); cartel(); }
    corredor.dist = 0; corredor.freno = Math.max(0.2, Math.min(1, corredor.vel / M.velocidadBase(respondidas.size, N, 0, ritmo))); fase = 'corre';   /* acelera desde el trote */ ultimo = performance.now(); musica(true); hud();
    if (reto) setTimeout(() => { if (fase === 'corre') avisar(`Reto del tramo: ${reto.texto(reto.meta)}. Premio: ${BONO} monedas.`, '', 3200); }, nueva ? 1800 : 300);
    return;
  }
  fase = 'cuenta'; if (E3) E3.ponerZona(z); hud();
  if (nueva && respondidas.size) { cartel(); await espera(1300); }
  if (salidaSala) { salidaSala = false; await salidaComun(sala, x => sonar.cuenta(x === 'ya')); }   /* todo el curso sale a la vez */
  else { for (const x of ['3', '2', '1']) { while (docente || document.hidden) await espera(200); $('ciCuenta').textContent = x; sonar.cuenta(false); await espera(respondidas.size ? 420 : 620); }
    $('ciCuenta').textContent = ''; sonar.cuenta(true); }
  fase = 'corre'; ultimo = performance.now(); musica(true);
  if (!document.hasFocus()) pausar(true);
  if (reto) avisar(`Reto del tramo: ${reto.texto(reto.meta)}. Premio: ${BONO} monedas.`, '', 3200);
  if (respondidas.size === 0) { const tactil = matchMedia('(pointer: coarse)').matches; guias = [[4, tactil ? 'Desliza a los lados para cambiar de carril' : 'Usa ← y → para cambiar de carril'], [72, tactil ? 'Desliza hacia arriba para saltar' : 'Pulsa ↑ o Espacio para saltar'], [117, tactil ? 'Desliza hacia abajo para agacharte' : 'Pulsa ↓ para agacharte']]; if (desafio) guias.push([160, 'Ojo: cada tropiezo te quita monedas y, si la ola te alcanza, se lleva un tercio.']); }
}
let guias = []; setInterval(() => { if (fase === 'corre' && guias.length && corredor.dist > guias[0][0]) avisar(guias.shift()[1], '', 2400); }, 120);

function llegar() {
  musica(false); lluvia(false); if (respondidas.size < N) sonar.estacion(); if (reto && reto.id === 'limpio' && !reto.fallo) reto.ok = true;
  const antes = M.multiplicador(ec), limpio = M.cerrarTramo(ec); st.racha = { limpio, antes, ahora: M.multiplicador(ec) }; st.bono = reto && reto.ok ? BONO : 0; ec.monedas += st.bono; reto = null; st.liq = M.liquidar(ec); st.ec = structuredClone(ec); st.ec.turbo = 0; st.tiempoMs = tiempoMs;
  if (respondidas.size >= N) return finalizar();
  abrirEstacion();
}
function abrirEstacion() {
  const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (!p) { st.fase = 'corre'; return correr(); }
  fase = 'estacion'; st.fase = 'estacion'; st.qPos = p.pos; guardar(); hud(); $('ciOla').classList.remove('ver'); $('ciVelo').style.opacity = 0;
  const ops = el('div', 'ci-ops'), bs = p.options.map((o, i) => { const b = el('button', 'ci-op'); b.type = 'button'; b.append(el('b', null, 'ABCD'[i]), el('span', null, o)); b.onclick = () => responder(p, i, bs); ops.append(b); return b; });
  const liq = st.liq, hijos = [vel.reloj(p.pos), el('h2', null, `Estación ${respondidas.size + 1} de ${N}`)];
  if (liq && liq.monto) hijos.push(el('p', 'ci-liq', liq.tipo === 'ahorro' ? `Tu ahorro de ${liq.monto} monedas vuelve con 10 % de interés: ${liq.vuelve}.` : liq.limpio ? `Tu inversión de ${liq.monto} rindió 40 %: recibes ${liq.vuelve}.` : `Chocaste y tu inversión de ${liq.monto} perdió 20 %: recibes ${liq.vuelve}.`));
  if (st.bono) hijos.push(el('p', 'ci-liq', `Cumpliste el reto del tramo: recibes un bono de ${st.bono} monedas.`));
  const ra = st.racha; if (ra && respondidas.size) hijos.push(el('p', 'ci-liq', ra.limpio ? (ra.ahora > ra.antes ? `🔥 Tramo sin tropiezos: desde ahora cada moneda vale x${ra.ahora}.` : `🔥 Otro tramo limpio: mantienes la racha x${ra.ahora}.`) : 'Tropezaste en este tramo: tu racha vuelve a x1. Un tramo limpio la hace subir.'));
  hijos.push(el('p', 'ci-q', p.q), ops);
  setTimeout(() => { if (fase !== 'estacion') return; $('ciCard').replaceChildren(...hijos); $('ciCapa').classList.add('lado'); $('ciCapa').hidden = false; $('ciCard').scrollTop = 0;
    bs.forEach(b => { b.disabled = true; }); setTimeout(() => bs.forEach(b => { if (!respondidas.has(p.pos)) b.disabled = false; }), 1000); }, 700);   /* un segundo para leer: un toque o tecla perdida no responde */
}
const celebra = crearCelebracion({ figura: () => innerWidth < 900 ? './juego/podio/nino.webp' : null }); let celebraT = 0;   /* solo visual: celebra el propio corredor; en celular, donde lo tapa la tarjeta, asoma su figura */
function responder(p, i, bs) {
  if (respondidas.has(p.pos)) return;
  const r = vel.contar(() => sesion.responder(p.pos, i)); respondidas.add(p.pos);
  M.premiar(st.ec, r.ok); st.liq = null; st.bono = 0; st.fase = 'corre'; ec = structuredClone(st.ec); guardar(); hud(); (r.ok ? sonar.acierto : sonar.fallo)();
  bs.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); });
  if (r.ok) { const n = Math.min(5, celebra.acertar(bs[i], $('ciCard'))), F = E3.movi.fx, x = corredor.x; celebraT = 1.5 + n * 0.15; F.onda(x, 0.08, 0, '#ffd23f', { radio: 1.6 + n * 0.5, vida: 0.7 }); for (let k = 0; k < n; k++) setTimeout(() => { if (fase === 'estacion') E3.movi.festejo(x + (F.azar() - 0.5) * 2.4, 1.6 + F.azar() * 1.4, -0.6, ['#ffd23f', '#7ee36b', '#3fd0c9', '#ff5c8a'][k % 4]); }, 120 + k * 170); } else celebra.fallar(bs[i], bs[r.correctaIdx]);
  const card = $('ciCard'); card.append(el('p', 'ci-fb ' + (r.ok ? 'ok' : 'bad'), r.ok ? 'Correcto. Los precios bajan 4 puntos y tus monedas valen doble por 8 segundos.' : `La respuesta correcta es la ${'ABCD'[r.correctaIdx]}. Los precios suben 4 puntos.`));
  if (r.explicacion) card.append(el('p', 'ci-exp', r.explicacion.replace(/\*\*/g, '')));
  const b = el('button', 'ev-btn verde grande', respondidas.size >= N ? 'Correr a la meta' : 'Seguir corriendo'); b.type = 'button'; b.onclick = () => { b.disabled = true; celebra.limpiar(); correr(); }; card.append(b); b.focus({ preventScroll: true }); card.scrollTop = card.scrollHeight;
}
let finalizando = false;
async function finalizar(directo = false) {
  if (finalizando) return; finalizando = true; st.fase = 'fin'; guardar();
  if (!directo) { fase = 'llegada'; llegadaT = 0; sonar.meta(); $('ciOla').classList.remove('ver'); $('ciVelo').style.opacity = 0; }
  if (sala && !sala.solo && !st.llegada) st.llegada = sala.llegadaPrevia || Math.max(1, Math.round((sala.hora() - sala.inicio) / 1000));
  const salaTermina = sala ? sala.terminar() : null;   /* en paralelo: no demora ni condiciona la nota */
  const real = M.ingresoReal(ec), sg = Math.round(tiempoMs / 1000), t = Math.floor(sg / 60) + ':' + String(sg % 60).padStart(2, '0');
  const [res] = await Promise.all([sesion.terminar({ metricas: { ...vel.metrica(), real, choques: ec.choques, timeMs: Math.round(tiempoMs) } }), espera(directo ? 0 : 3600)]);   /* la nota se guarda mientras celebra */
  fase = 'fin';
  $('juego').hidden = true; document.body.classList.add('en-final'); scrollTo(0, 0);
  sesion.mostrarResumen($('final'), res, { titulo: '¡LLEGASTE A LA META!', subtitulo: `Juntaste ${monedas(ec.monedas)}, pero con el índice de precios en ${Math.round(ec.ipc)} compran lo que antes compraban ${real}.`,
    datos: [[real, 'Ingreso real'], [ec.choques, 'Tropiezos'], vel.activa ? [vel.texto(), 'Tiempo de respuesta'] : [t, 'Tiempo']],
    extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Ingreso nominal', ec.monedas + ' monedas'], ['Índice de precios final', Math.round(ec.ipc)], ['Ingreso real', real], ['Tropiezos', ec.choques], ['Tiempo corriendo', t]] });
  if (tablero) tablero.quitar();
  if (salaTermina) salaTermina.then(s => { const c = tarjetaSala((tablero && tablero.fin) || s, sala); if (c) $('final').append(c); }).catch(() => {});
}

/* ══════════ Sala en línea: puesto, compañeros en la calle y cierre ══════════
   Todos corren el mismo recorrido (misma ADA = misma semilla): cada compañero se dibuja en su metro del tramo,
   como un corredor translúcido que no choca ni estorba. Solo adorno: no toca la nota ni la economía. */
const COLORES = ['#3fb6c8', '#a855f7', '#f59e0b', '#22c55e', '#ec4899', '#3b82f6', '#ef4444', '#14b8a6'];
function companeros(ahora) {
  if (!otros.size || !nivel || fase === 'portada' || fase === 'fin') return null;
  const l = [];
  otros.forEach(o => {
    if (o.a.lugar !== tramoN || o.a.fin) return;
    const seg = Math.min(3, (ahora - o.t) / 1000), d = o.a.dx + o.v * seg;   /* llega un dato cada 2,5 s: entre medio se adivina con su velocidad */
    const rel = d - corredor.dist; if (rel > 90 || rel < -7) return;
    o.ver = o.ver == null ? rel : o.ver + (rel - o.ver) * 0.15; o.x = o.x == null ? o.a.dy : o.x + (o.a.dy - o.x) * 0.08;
    l.push({ id: o.id, nombre: o.nombre, color: o.color, rel: o.ver, x: o.x });
  });
  return l.sort((a, b) => Math.abs(a.rel) - Math.abs(b.rel)).slice(0, 5);
}
if (sala && !sala.solo) {
  tablero = tableroSala(sala, { alTerminar: s => { if (fase !== 'fin') avisar(textoFin(s), '', 7000); } });
  sala.alCambiar(s => {
    const ahora = performance.now(), vistos = new Set();
    (s ? s.jugadores : []).forEach((j, i) => {
      if (j.id === sala.yoId || !j.activo) return; vistos.add(j.id); let o = otros.get(j.id);
      if (!o) { let h = 0; for (const ch of j.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; o = { id: j.id, nombre: j.nombre.split(',').pop().trim().split(' ')[0] || j.nombre, color: COLORES[h % COLORES.length], a: j, t: ahora, v: 0 }; otros.set(j.id, o); }
      else if (o.a.seq !== j.seq) { const dt = (ahora - o.t) / 1000; o.v = j.lugar === o.a.lugar && dt > 0.5 ? Math.max(0, Math.min(32, (j.dx - o.a.dx) / dt)) : 0; if (j.lugar !== o.a.lugar) o.ver = null; o.a = j; o.t = ahora; }
    });
    otros.forEach((o, k) => { if (!vistos.has(k)) otros.delete(k); });
  });
}
/* El docente cerró la sala o se acabó el tiempo de clase (porHora): se detiene la carrera. Con todo respondido se
   registra la nota; si faltan preguntas, queda guardado sin nota */
function cerrarPartida(porHora) {
  if (finalizando || fase === 'fin' || fase === 'cerrada') return;
  if (respondidas.size >= N) { $('ciCapa').hidden = true; finalizar(true); return; }
  if (fase === 'estacion' && !respondidas.has(st.qPos)) vel.interrumpir();
  st.tiempoMs = tiempoMs; guardar(); fase = 'cerrada'; musica(false); lluvia(false); entradas = []; $('ciCapa').hidden = true;
  if (porHora && sesion.tarea) avisoPlazo(respondidas.size, N); else if (porHora) avisoTiempo(respondidas.size, N); else { avisoCerrada(textoCerrada(respondidas.size, N)); sesion.esperarNota(); }
}
sesion.alCerrarse(() => cerrarPartida(true));
if (sala) {
  sala.alCerrarse(() => cerrarPartida(false));
  sala.mover(() => ({ lugar: tramoN, dx: nivel ? corredor.dist : 0, dy: corredor.x, puntos: M.ingresoReal(ec), prog: nivel ? (tramoN + Math.min(1, corredor.dist / nivel.largo)) / (N + 1) : tramoN / (N + 1), llegada: st.llegada || 0 }), dormirOculto);   /* el puesto y los compañeros se mantienen al día aunque la ventana no se vea */
  /* Podio en la pantalla del estudiante al terminar la competencia o cerrarse la sala */
  podioEnJuego({ sala, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel: vel, jugando: () => !finalizando && fase !== 'fin' && fase !== 'cerrada', ocupado: () => fase === 'estacion' && !$('ciCapa').hidden,
    alAbrir() { mirando = true; entradas = []; musica(false); lluvia(false); }, alCerrar() { mirando = false; ultimo = performance.now(); if (fase === 'corre' && !pausado) { pausar(true); pausar(false); }   /* vuelve con 3-2-1 */ } });
}

/* ══════════ Arranque y reanudar ══════════ */
if (st.fase === 'estacion' && !respondidas.has(st.qPos)) { if (E3) E3.ponerZona(zonaDe(respondidas.size, N)); tramoN = respondidas.size; nivel = M.crearNivel(tramoN, N, semilla, ritmo, desafio); corredor.dist = nivel.largo; ec = structuredClone(st.ec); abrirEstacion(); }
else if (st.fase === 'fin') { ec = structuredClone(st.ec); finalizar(true); }
else correr();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__ci = { M, E3, pedir, get c() { return corredor; }, get ec() { return ec; }, get nivel() { return nivel; }, get fase() { return fase; }, get llegadaT() { return llegadaT; }, get N() { return N; }, sesion, respondidas, sala, otros, get st() { return st; } };   /* solo pruebas */
