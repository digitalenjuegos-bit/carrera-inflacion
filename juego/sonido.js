/* Sonidos y música propios, sintetizados con Web Audio (sin archivos). */
import { LS } from '../base/config.js';
let ctx = null, mudo = localStorage.getItem(LS + 'mudo') === '1', bus = null;
function ac() { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); ctx.addEventListener('statechange', () => { if (ctx.state === 'running') listosM.forEach(f => f()); }); bus = ctx.createGain(); bus.gain.value = mudo ? 0 : 1; bus.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
addEventListener('pointerdown', () => ac(), { once: true, capture: true }); addEventListener('keydown', () => ac(), { once: true, capture: true });
export const estaMudo = () => mudo;
export function alternarMudo() { mudo = !mudo; if (saleM) saleM.gain.value = mudo ? 0 : 1; localStorage.setItem(LS + 'mudo', mudo ? '1' : '0'); if (bus) bus.gain.value = mudo ? 0 : 1; return mudo; }
function tono(f, dur, { tipo = 'sine', vol = 0.12, a = 0, fin = null, en = null } = {}) {
  const c = ac(); if (!c || mudo) return; const t = (en ?? c.currentTime) + a, o = c.createOscillator(), g = c.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
let ruidoB = null;
function ruido(dur, vol, frec, en) { const c = ac(); if (!c || mudo) return; if (!ruidoB) { ruidoB = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = ruidoB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = en ?? c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruidoB; f.type = 'bandpass'; f.frequency.value = frec; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + dur); }
let racha = 0, ultM = 0;
export const sonar = {
  moneda() { const n = performance.now(); racha = n - ultM < 600 ? Math.min(racha + 1, 10) : 0; ultM = n; const f = 880 * Math.pow(2, racha / 12); tono(f, 0.07, { tipo: 'triangle', vol: 0.09 }); tono(f * 1.5, 0.12, { tipo: 'triangle', vol: 0.07, a: 0.045 }); },
  salto() { tono(260, 0.2, { tipo: 'triangle', vol: 0.12, fin: 620 }); }, agacha() { ruido(0.28, 0.16, 900); }, lado() { ruido(0.1, 0.09, 1800); }, cae() { tono(130, 0.1, { vol: 0.16, fin: 60 }); },
  choque() { ruido(0.3, 0.4, 380); tono(170, 0.32, { tipo: 'sawtooth', vol: 0.13, fin: 55 }); }, roce() { ruido(0.14, 0.22, 600); }, escudo() { tono(700, 0.4, { vol: 0.14, fin: 1400 }); ruido(0.2, 0.14, 3200); },
  poder() { [523, 784, 1047, 1318].forEach((f, i) => tono(f, 0.14, { tipo: 'triangle', vol: 0.11, a: i * 0.06 })); }, decision() { [392, 587].forEach((f, i) => tono(f, 0.2, { tipo: 'triangle', vol: 0.12, a: i * 0.1 })); },
  alcanzado() { tono(400, 0.7, { tipo: 'sawtooth', vol: 0.12, fin: 70 }); }, acierto() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.18, { tipo: 'triangle', vol: 0.13, a: i * 0.08 })); }, fallo() { tono(330, 0.18, { tipo: 'triangle', vol: 0.12 }); tono(247, 0.3, { tipo: 'triangle', vol: 0.12, a: 0.15 }); },
  meta() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tono(f, i > 4 ? 0.45 : 0.16, { tipo: 'triangle', vol: 0.12, a: i * 0.11 })); },
  bocina() { tono(415, 0.16, { tipo: 'square', vol: 0.07 }); tono(415, 0.22, { tipo: 'square', vol: 0.07, a: 0.2 }); tono(330, 0.22, { tipo: 'square', vol: 0.05, a: 0.2 }); },
  estacion() { [659, 523, 784].forEach((f, i) => tono(f, 0.3, { vol: 0.12, a: i * 0.16 })); }, cuenta(ya) { tono(ya ? 880 : 440, ya ? 0.4 : 0.14, { tipo: 'square', vol: 0.05 }); }
};
/* Tormenta: trueno (crujido + retumbo largo), silbido de viento y lluvia continua */
export function trueno() { const c = ac(); if (!c || mudo) return; const t = c.currentTime; ruido(0.22, 0.35, 2600, t); ruido(2.4, 0.55, 90, t + 0.12); ruido(1.6, 0.3, 160, t + 0.4); }
export function viento() { const c = ac(); if (!c || mudo) return; const t = c.currentTime; for (let k = 0; k < 4; k++) ruido(0.5, 0.07, 500 + k * 260, t + k * 0.18); }
let lluviaS = null;
export function lluvia(si) {
  const c = ac(); if (!c) return;
  if (si && !lluviaS && !mudo) { ruido(0.01, 0.0001, 1000); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruidoB; s.loop = true; f.type = 'highpass'; f.frequency.value = 2200; g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.06, c.currentTime + 1.2); s.connect(f).connect(g).connect(bus); s.start(); lluviaS = { s, g }; }
  else if (!si && lluviaS) { const { s, g } = lluviaS; lluviaS = null; g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4); s.stop(c.currentTime + 2); }
}
/* Base rítmica original en la menor; suena solo mientras se corre */
let proxima = 0, pasoM = 0, sonando = false; const BAJO = [110, 110, 87.3, 98], MEL = [0, 7, 12, 7, 3, 12, 10, 7, 0, 7, 15, 12, 10, 7, 3, 5];
export function musica(si) { sonando = si; if (si && ac()) proxima = Math.max(proxima, ctx.currentTime + 0.05); }
setInterval(() => { if (!sonando || callada() || mudo || !ctx || document.hidden) return; if (proxima < ctx.currentTime) proxima = ctx.currentTime + 0.05; while (proxima < ctx.currentTime + 0.25) { const c = Math.floor(pasoM / 16) % 4, k = pasoM % 16, t = proxima, b = BAJO[c];
  if (k % 4 === 0) tono(120, 0.13, { vol: 0.17, fin: 45, en: t }); if (k % 8 === 4) ruido(0.12, 0.09, 1700, t); if (k % 2 === 0) ruido(0.035, 0.035, 7500, t); if ([0, 3, 6, 10, 12].includes(k)) tono(b, 0.17, { tipo: 'triangle', vol: 0.11, en: t }); if (pasoM % 128 >= 32 && k % 2 === 0) tono(b * 4 * Math.pow(2, MEL[(k + c * 2) % 16] / 12), 0.15, { vol: 0.035, en: t }); pasoM++; proxima += 0.119; } }, 80);

/* Con música de sala, la del juego calla */
let callada = () => false; export const callarSi = f => { callada = f; };

/* Salida para la música de la sala (musica.js): respeta el botón de sonido */
let saleM = null; const listosM = [];
export const salidaSonido = abrir => { if (abrir) ac(); if (!ctx) return null; if (!saleM) { saleM = ctx.createGain(); saleM.gain.value = mudo ? 0 : 1; saleM.connect(ctx.destination); } return { c: ctx, a: saleM }; };
export const alPreparar = f => { listosM.push(f); };
