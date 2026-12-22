/* ══════════════════════════════════════════════════════════════════════════
   Carrera contra la Inflación — reglas puras (sin gráficos ni navegador).
   Se prueban con: node qa/motor-test.mjs

   El mundo se mide en metros recorridos (dist). Cada tramo va de una estación a la
   siguiente. Va de fácil a difícil: sube la velocidad, se acortan los respiros y aparecen
   patrones más exigentes, tanto de una estación a otra como dentro de cada tramo.
   El orden de los patrones sale de una semilla de la ADA: es igual para todo el curso
   (el ranking es justo), pero cambia entre evaluaciones.
   Nunca hay «fin del juego»: chocar cuesta poder de compra, no preguntas.
   ══════════════════════════════════════════════════════════════════════════ */
export const CARRIL = 2.3;
export const TIPOS = {
  valla:   { modo: 'salta', alto: 0.95, largo: 0.4 },
  cajas:   { modo: 'salta', alto: 1.0, largo: 1.1 },
  toldo:   { modo: 'agacha', bajo: 1.2, alto: 2.7, largo: 0.5 },
  carrito: { modo: 'bloque', alto: 2.7, largo: 2.2 },
  bus:     { modo: 'bloque', alto: 2.6, largo: 12 },
  /* Obstáculos nuevos */
  precios: { modo: 'salta', alto: 1.45, largo: 1.1 },    /* pila de cajas con precios que crece mientras te acercas (ver altoDe) */
  carritoMov: { modo: 'bloque', alto: 2.7, largo: 2.2 }, /* carrito que se cruza al carril de al lado (ver xObs) */
  obra:    { modo: 'bloque', alto: 1.3, largo: 40 },     /* carril cerrado por obra: su largo sale del patrón */
  peaje:   { modo: 'cobra', largo: 0.6 },                /* no estorba: cobra impuesto a quien pasa por debajo */
  peaton:  { modo: 'bloque', alto: 1.75, largo: 0.5, ancho: 0.75 }   /* cruza la calle mirando el celular; se esquiva o se salta alto */
};
export const RAMPA = 5, MOV = 1.6;   /* MOV: rapidez de un bus en contra al principio; al final llega a 2,3 (ver crearNivel) */
const G = 25, SALTO = 9.1, T_AGACHA = 0.62;
export const RITMO = { suave: 0.85, normal: 1, rapido: 1.15, desafio: 1.2 };
/* Nivel Desafío: más rápido, lo difícil llega antes, menos respiro, y chocar cuesta monedas */
export const DESAFIO = { perdida: 0.12, alcanza: 1 / 3, ola: 60, baja: 3, inmune: 0.9 };
export const IMPUESTO = 0.15;

/* La pila de precios crece por escalones a medida que el corredor se acerca */
export const PISOS_PRECIOS = [0.6, 0.9, 1.2, 1.45];
export const pisoPrecios = r => r > 32 ? 0 : r > 21 ? 1 : r > 11 ? 2 : 3;
export const altoDe = (o, r) => o.tipo === 'precios' ? PISOS_PRECIOS[pisoPrecios(r)] : TIPOS[o.tipo].alto;
/* Dónde está (en x) un obstáculo: el carrito que se cruza avisa con luces y pasa de carril entre 26 y 15 m antes */
export const avanceCruce = r => { const u = Math.max(0, Math.min(1, (26 - r) / 11)); return u * u * (3 - 2 * u); };
/* Peatón imprudente: sale de la acera mirando el celular y cruza. A 30 m «decide» meterse en el carril
   donde va el corredor (c.peat guarda la decisión) y llega a pararse ahí unos 8 m antes. Se esquiva cambiándose
   después de que decide, o se salta alto. Sin corredor (dibujo antiguo, pruebas) va a su carril «hacia». */
export const PEATON = { sale: 44, decide: 30, llega: 8 };
const entre = (a, b, r) => Math.max(0, Math.min(1, (a - r) / (a - b)));
export const avancePeaton = (o, r, c) => { const d = c && c.peat && c.peat[o.id]; return d ? entre(d.r0, PEATON.llega, r) : entre(PEATON.sale, PEATON.llega, r); };
export function lugarPeaton(o, r, c) {
  const d = c && c.peat && c.peat[o.id]; if (d) return d.x0 + (d.l - d.x0) * entre(d.r0, PEATON.llega, r);
  const s = Math.sign(o.hacia - o.carril) || 1, desde = o.carril - 0.85 * s; return desde + (o.hacia - desde) * entre(PEATON.sale, PEATON.llega, r);
}
export const xObs = (o, r, c) => (o.tipo === 'carritoMov' ? o.carril + (o.hacia - o.carril) * avanceCruce(r) : o.tipo === 'peaton' ? lugarPeaton(o, r, c) : o.carril) * CARRIL - CARRIL;

function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ══════════ Patrones: o = obstáculos [tipo, carril, metro, extra]; m = monedas [carril, metro, cuántas, forma] ══════════ */
const PATRONES = [
  { n: 1, largo: 34, o: [['valla', 0, 6], ['valla', 1, 6]], m: [[2, 0, 8]] },
  { n: 1, largo: 36, o: [['cajas', 0, 12], ['valla', 1, 12], ['cajas', 2, 12]], m: [[1, 8, 7, 'arco']] },
  { n: 1, largo: 36, o: [['toldo', 0, 12], ['toldo', 1, 12], ['toldo', 2, 12]], m: [[1, 7, 7, 'bajo']] },
  { n: 1, largo: 48, o: [['carrito', 0, 8], ['carrito', 1, 8], ['carrito', 1, 34], ['carrito', 2, 34]], m: [[2, 2, 7], [0, 28, 7]] },
  { n: 2, largo: 50, o: [['bus', 0, 8], ['bus', 2, 8], ['valla', 1, 28], ['toldo', 0, 38]], m: [[1, 6, 8], [1, 25, 6, 'arco']] },
  { n: 2, largo: 46, o: [['bus', 1, 10, 'rampa'], ['carrito', 0, 12], ['valla', 2, 16]], m: [[1, 11, 8, 'techo']] },
  { n: 2, largo: 52, o: [['bus', 1, 34, 'mov'], ['cajas', 0, 24], ['toldo', 2, 24]], m: [[0, 20, 7, 'arco']] },
  { n: 2, largo: 38, o: [['toldo', 0, 12], ['valla', 1, 12], ['carrito', 2, 12]], m: [[0, 7, 7, 'bajo']] },
  { n: 3, largo: 62, o: [['bus', 0, 8, 'rampa'], ['bus', 0, 24], ['carrito', 1, 14], ['bus', 2, 12], ['valla', 1, 34]], m: [[0, 9, 7, 'techo'], [0, 25, 7, 'techo']] },
  { n: 3, largo: 58, o: [['bus', 0, 36, 'mov'], ['bus', 1, 36, 'mov'], ['valla', 2, 24], ['cajas', 2, 44]], m: [[2, 20, 7, 'arco'], [2, 32, 6]] },
  /* Más exigentes: aparecen a medida que avanza la evaluación */
  { n: 3, largo: 34, o: [['valla', 0, 6], ['valla', 1, 6], ['valla', 2, 6], ['toldo', 0, 24], ['toldo', 1, 24], ['toldo', 2, 24]], m: [[1, 3, 6, 'arco'], [1, 22, 5, 'bajo']] },
  { n: 3, largo: 46, o: [['carrito', 0, 6], ['carrito', 1, 6], ['carrito', 1, 22], ['carrito', 2, 22], ['carrito', 0, 38], ['carrito', 1, 38]], m: [[2, 4, 5], [0, 20, 5], [2, 36, 5]] },
  { n: 3, largo: 40, o: [['cajas', 1, 6], ['carrito', 0, 6], ['toldo', 2, 6], ['valla', 2, 20], ['carrito', 1, 20], ['cajas', 0, 34], ['toldo', 1, 34]], m: [[1, 3, 6, 'arco'], [2, 18, 5, 'arco'], [0, 32, 5, 'arco']] },
  { n: 4, largo: 52, o: [['bus', 0, 8], ['bus', 2, 8], ['bus', 1, 44, 'mov'], ['valla', 1, 12], ['toldo', 1, 22]], m: [[1, 10, 5, 'arco'], [1, 20, 5, 'bajo']] },
  { n: 4, largo: 58, o: [['bus', 1, 6, 'rampa'], ['bus', 1, 20], ['bus', 1, 35], ['valla', 0, 26], ['valla', 2, 26], ['toldo', 0, 42], ['toldo', 2, 42]], m: [[1, 7, 8, 'techo'], [1, 21, 8, 'techo'], [1, 36, 8, 'techo']] },
  { n: 4, largo: 46, o: [['bus', 0, 34, 'mov'], ['bus', 2, 34, 'mov'], ['valla', 1, 8], ['toldo', 1, 22], ['cajas', 1, 36]], m: [[1, 6, 5, 'arco'], [1, 20, 5, 'bajo'], [1, 34, 5, 'arco']] },
  /* Nivel 5 (último quinto de la evaluación): encadenados sin respiro, como en el tramo final de los corredores del género */
  { n: 5, largo: 50, o: [['bus', 0, 36, 'mov'], ['bus', 2, 36, 'mov'], ['valla', 1, 6], ['toldo', 1, 23], ['cajas', 1, 38]], m: [[1, 4, 5, 'arco'], [1, 22, 4, 'bajo'], [1, 36, 5, 'arco']] },
  { n: 5, largo: 44, o: [['carrito', 0, 6], ['carrito', 1, 6], ['carrito', 1, 22], ['carrito', 2, 22], ['carrito', 0, 38], ['carrito', 1, 38], ['valla', 2, 52]], m: [[2, 2, 5], [0, 17, 5], [2, 33, 4]] },
  { n: 5, largo: 56, o: [['bus', 1, 8, 'rampa'], ['bus', 0, 46, 'mov'], ['bus', 2, 50, 'mov'], ['toldo', 1, 34], ['valla', 1, 50]], m: [[1, 9, 8, 'techo'], [1, 34, 4, 'bajo']] },
  /* ══ Obstáculos nuevos. extra: 'aN' = el carrito se cruza al carril N; un número = largo de la obra ══ */
  /* Precios que suben: hay que saltar alto y a tiempo, o cambiarse */
  { n: 2, largo: 34, o: [['precios', 0, 12], ['precios', 1, 12], ['carrito', 2, 12]], m: [[1, 9, 7, 'arco']] },
  { n: 3, largo: 44, o: [['precios', 1, 8], ['valla', 0, 8], ['carrito', 2, 8], ['precios', 0, 28], ['precios', 2, 28], ['toldo', 1, 28]], m: [[1, 5, 6, 'arco'], [1, 26, 5, 'bajo']] },
  /* Carrito que se cruza: hay que ir al carril que deja libre */
  { n: 3, largo: 34, o: [['carritoMov', 0, 22, 'a1'], ['carrito', 2, 22]], m: [[0, 14, 7]] },
  { n: 4, largo: 50, o: [['carritoMov', 2, 18, 'a1'], ['carrito', 0, 18], ['carritoMov', 0, 40, 'a1'], ['valla', 2, 40]], m: [[2, 12, 6], [0, 34, 6]] },
  /* Obra: un carril cerrado mientras los otros dos se alternan */
  { n: 3, largo: 60, o: [['obra', 0, 4, 52], ['valla', 1, 14], ['carrito', 2, 24], ['toldo', 1, 36], ['cajas', 2, 48]], m: [[2, 12, 5], [1, 22, 5], [2, 34, 5]] },
  { n: 4, largo: 62, o: [['obra', 2, 4, 54], ['carrito', 1, 12], ['valla', 0, 12], ['carrito', 0, 28], ['toldo', 1, 28], ['carritoMov', 1, 50, 'a0']], m: [[0, 6, 5, 'arco'], [1, 20, 6], [1, 44, 5]] },
  /* Tren de buses con huecos: por el techo se salta de bus en bus; abajo, carritos */
  { n: 4, largo: 66, o: [['bus', 1, 6, 'rampa'], ['bus', 1, 25, 'sig'], ['bus', 1, 44, 'sig'], ['carrito', 0, 16], ['carrito', 2, 16], ['carrito', 0, 36], ['carrito', 2, 36], ['valla', 0, 54], ['valla', 2, 54]], m: [[1, 8, 7, 'techo'], [1, 27, 7, 'techo'], [1, 46, 7, 'techo']] },
  /* Peaje de impuestos: los carriles cómodos cobran; el libre es el difícil */
  { n: 2, largo: 40, o: [['peaje', 0, 18], ['peaje', 1, 18], ['valla', 2, 8], ['toldo', 2, 18], ['cajas', 2, 28]], m: [[2, 5, 5, 'arco'], [2, 15, 5, 'bajo'], [2, 25, 5, 'arco']] },
  /* Peatón imprudente: cruza mirando el celular; se esquiva o se salta alto */
  { n: 2, largo: 36, o: [['peaton', 0, 22, 'a2'], ['valla', 1, 8]], m: [[1, 14, 6]] },
  { n: 3, largo: 40, o: [['peaton', 2, 24, 'a1'], ['carrito', 0, 24]], m: [[2, 16, 6]] },
  { n: 4, largo: 50, o: [['peaton', 0, 16, 'a1'], ['carrito', 2, 16], ['peaton', 2, 40, 'a0'], ['valla', 1, 40]], m: [[0, 10, 5], [2, 34, 5]] },
  /* Nivel 5: mezclas */
  { n: 5, largo: 58, o: [['obra', 2, 4, 50], ['carritoMov', 0, 22, 'a1'], ['valla', 1, 8], ['precios', 0, 40], ['toldo', 1, 40]], m: [[0, 12, 6], [1, 34, 5, 'bajo']] },
  { n: 5, largo: 48, o: [['peaje', 1, 14], ['peaje', 2, 14], ['precios', 0, 6], ['carritoMov', 0, 30, 'a1'], ['carrito', 2, 30], ['toldo', 0, 42]], m: [[0, 3, 5, 'arco'], [0, 40, 4, 'bajo']] }
];
/* Dificultad 0–1 según cuánto va de la evaluación (av) y cuánto va del tramo (u) */
export const dificultad = (av, u) => Math.min(1, av * 0.85 + u * 0.2);
/* Semilla de la evaluación: con la misma ADA, el mismo orden para todos */
export function semillaDe(texto = '') { let h = 2166136261; for (const ch of String(texto)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

/* tramo 0 = calentamiento (corto, enseña los controles); tramo k = después de la pregunta k */
export function crearNivel(tramo, total, semilla = 0, ritmo = 1, desafio = false) {
  const r = azar(9173 + tramo * 7717 + semilla), obs = [], mon = [], pod = []; let dec = null;
  const av = total ? tramo / total : 0, avD = desafio ? Math.min(1, 0.2 + av * 1.35) : av;   /* en Desafío lo difícil llega antes */
  /* esc estira o encoge el patrón: a más velocidad, más metros, pero menos tiempo para reaccionar */
  let fmov = MOV;   /* los buses en contra vienen más rápido a medida que sube la dificultad */
  /* Pone un patrón desde el metro d y devuelve dónde termina su último obstáculo */
  const poner = (p, d, esp, esc, v = 15) => {
    const c = x => esp ? 2 - x : x, finBus = {}; let fin = d;
    const cambio = av > 0.3 ? r() : 1;   /* variantes: valla↔cajas para que no se memorice */
    /* Desde la misión 2 los buses quietos empiezan a circular en contra (cada vez más). No se mueven los que sirven de rampa,
       los del tren ni los que llevan monedas en el techo. Llegan al mismo punto y a la misma hora: solo se ven venir antes. */
    const techo = new Set(p.m.filter(m => m[3] === 'techo').map(m => m[0])), tren = p.o.some(x => x[3] === 'sig');
    const pMov = tramo >= 2 && !tren ? Math.min(0.9, 0.62 + 0.4 * av) : 0;
    p.o.forEach(([tipo, l, m, x]) => { const t = cambio < 0.5 && (tipo === 'valla' || tipo === 'cajas') ? (tipo === 'valla' ? 'cajas' : 'valla') : tipo;
      /* 'sig': bus del tren que va detrás del anterior con un hueco de ~0,36 s (saltable desde el techo; si no saltas, caes y chocas) */
      const od = x === 'sig' && finBus[l] != null ? finBus[l] + v * 0.36 : d + m * esc, largo = typeof x === 'number' ? x * esc : TIPOS[t].largo;
      const o = { id: obs.length, tipo: t, carril: c(l), d: od, largo, rampa: x === 'rampa', mov: x === 'mov' ? fmov : t === 'bus' && x === undefined && !techo.has(l) && r() < pMov ? fmov : 0 };
      if (t === 'carritoMov' || t === 'peaton') o.hacia = c(+String(x).slice(1));
      if (t === 'bus') finBus[l] = od + largo;
      obs.push(o); fin = Math.max(fin, od + largo); });
    p.m.forEach(([l, m, n, f]) => { for (let k = 0; k < n; k++) {
      const u = n > 1 ? k / (n - 1) : 0;
      const y = f === 'techo' ? TIPOS.bus.alto + 0.8 : f === 'bajo' ? 0.45 : f === 'arco' ? 0.8 + Math.sin(u * Math.PI) * 1.35 : 0.8;
      mon.push({ id: mon.length, carril: c(l), d: d + m * esc + k * 1.5, y });
    } });
    return fin;
  };
  let d = 45;
  if (tramo === 0) {
    poner({ o: [['carrito', 1, 0]], m: [[0, -2, 6]] }, d, false, 1); d += 42;
    poner(PATRONES[1], d, false, 1); d += 45;
    poner(PATRONES[2], d, false, 1); d += 50;
    return { obs, mon, pod, dec, largo: d + 12 };
  }
  const fin = Math.round(largoTramo(tramo, total)), tope = avD < 0.15 ? 1 : avD < 0.35 ? 2 : avD < 0.6 ? 3 : avD < 0.8 ? 4 : 5, piso = Math.max(1, tope - 2);
  let ultimo = -1, poderes = 0, peaton = false;
  const conPeaton = PATRONES.map((p, i) => i).filter(i => PATRONES[i].o.some(x => x[0] === 'peaton'));
  while (d < fin - 50) {
    if (!dec && d > 120) {
      for (let l = 0; l < 3; l++) for (let k = 0; k < 4; k++) mon.push({ id: mon.length, carril: l, d: d + 4 + k * 1.5, y: 0.8 });
      dec = { d: d + 26 }; d += 46; continue;
    }
    const D = dificultad(avD, d / fin), v = velocidadBase(tramo, total, d, ritmo);
    const posibles = PATRONES.map((p, i) => i).filter(i => PATRONES[i].n <= tope && PATRONES[i].n >= piso && i !== ultimo);
    /* los patrones del techo de dificultad salen más seguido al final */
    const peso = i => PATRONES[i].n === tope ? 1 + 2 * D : 1, total_ = posibles.reduce((a, i) => a + peso(i), 0);
    let x = r() * total_, i = posibles[0]; for (const k of posibles) { x -= peso(k); if (x <= 0) { i = k; break; } }
    if (dec && !peaton) {   /* en cada tramo cruza al menos un peatón imprudente */
      const ok = conPeaton.filter(k => PATRONES[k].n <= Math.max(2, tope)); i = ok[(tramo + semilla) % ok.length]; peaton = true; }
    const p = PATRONES[i]; ultimo = i;
    const esc = Math.max(0.9, (v / 15) * (1.05 - 0.22 * D)); fmov = 1.4 + 0.9 * D + 0.3 * av;
    const extension = poner(p, d, r() < 0.5, esc, v) - d;
    d += extension + v * (desafio ? 1.25 - 0.8 * D : 1.5 - 0.85 * D);   /* respiro entre patrones: de 1,5 s a 0,65 s (Desafío: de 1,25 s a 0,45 s) */
    if (poderes < 2 && (poderes === 0 || d > 220)) { pod.push({ id: pod.length, tipo: (tramo + poderes) % 2 ? 'subsidio' : 'tasa', carril: Math.floor(r() * 3), d: d - v * 0.4, y: 1 }); poderes++; }
  }
  const largo = Math.max(fin, d + 22);
  return { obs, mon, pod, dec, largo, tormenta: crearTormenta(tramo, total, semilla, ritmo, desafio, largo, r) };
}

/* ══════════ Tormenta: truenos de aviso, lluvia (piso mojado y choque de oferta) y ráfagas que empujan un carril ══════════
   Sale en puntos fijos (misma semilla = mismo recorrido para todo el curso). Cada ráfaga avisa ~1 s antes;
   pulsar hacia el lado contrario durante el aviso la aguanta. Nunca empuja hacia algo a menos de 0,55 s. */
export const TORMENTA = { dur: 14, aviso: 2.2, rafagaAviso: 1.0, ipc: 0.6, mojado: 9 };
export const hayTormenta = (tramo, total, semilla, desafio) => tramo >= 2 && total >= 2 && (tramo === Math.ceil(total * 0.6) || (tramo + semilla % 3) % (desafio ? 2 : 3) === 0);
function crearTormenta(tramo, total, semilla, ritmo, desafio, largo, r) {
  if (!hayTormenta(tramo, total, semilla, desafio)) return null;
  const d0 = Math.round(largo * (0.3 + r() * 0.12)), v = velocidadBase(tramo, total, d0, ritmo), d1 = Math.min(largo - 40, d0 + v * TORMENTA.dur);
  const n = desafio ? 5 : 3, raf = []; let d = d0 + v * 2.6;
  for (let k = 0; k < n && d < d1 - v; k++) { raf.push({ d: Math.round(d), dir: r() < 0.5 ? -1 : 1 }); d += v * ((d1 - d0 - v * 3.5) / n / v + (r() - 0.5) * 0.6); }
  return { d0, d1, raf };
}
/* ¿Hay algo en el carril l que el corredor alcanzaría en menos de «seg» segundos (o que ya tiene al lado)? */
function ocupado(nivel, c, l, seg) {
  return nivel.obs.some(q => { if (TIPOS[q.tipo].modo === 'cobra' || q.roto) return false; const rq = relativo(q, c.dist); return Math.round(xObs(q, rq, c) / CARRIL) + 1 === l && rq < (c.vel || 12) * seg && rq + q.largo > -0.8; });
}

/* ══════════ Economía: lo que se conserva entre tramos ══════════ */
export const economiaInicial = () => ({ monedas: 0, ipc: 100, choques: 0, escudo: false, apartado: null, turbo: 0, racha: 0, limpio: true });
/* Racha: cada tramo sin tropezar multiplica las monedas que tomas (x2, x3, x4); un tropiezo la borra */
export const multiplicador = e => 1 + Math.min(3, e.racha || 0);
export function cerrarTramo(e) { const sube = e.limpio !== false; e.racha = sube ? Math.min(3, (e.racha || 0) + 1) : 0; e.limpio = true; return sube; }
/* Ingreso real = ingreso nominal deflactado por el índice de precios (base 100) */
export const ingresoReal = e => Math.round((e.monedas + (e.apartado ? e.apartado.monto : 0)) * 100 / e.ipc);
export const PRECIO_ESCUDO = 20;
export function decidir(e, carril) {
  const mitad = Math.floor(e.monedas / 2);
  if (carril === 0) { e.monedas -= mitad; e.apartado = { tipo: 'ahorro', monto: mitad, limpio: true }; return { tipo: 'ahorro', monto: mitad }; }
  if (carril === 1) { e.monedas -= mitad; e.apartado = { tipo: 'inversion', monto: mitad, limpio: true }; return { tipo: 'inversion', monto: mitad }; }
  if (e.monedas < PRECIO_ESCUDO) return { tipo: 'sinfondos', monto: 0 };
  e.monedas -= PRECIO_ESCUDO; e.escudo = true; return { tipo: 'gasto', monto: PRECIO_ESCUDO };
}
/* En la estación vuelve lo apartado: el ahorro gana 10 %; la inversión, 40 % sin choques o pierde 20 % */
export function liquidar(e) {
  const a = e.apartado; if (!a) return null;
  const f = a.tipo === 'ahorro' ? 1.1 : a.limpio ? 1.4 : 0.8, vuelve = Math.round(a.monto * f);
  e.monedas += vuelve; e.apartado = null; return { tipo: a.tipo, monto: a.monto, vuelve, limpio: a.limpio };
}
export function premiar(e, ok) { e.ipc = Math.max(90, e.ipc + (ok ? -4 : 4)); e.turbo = ok ? 8 : 0; }

/* ══════════ Corredor y simulación ══════════ */
export const nuevoCorredor = () => ({ dist: 0, carril: 1, previo: 1, x: 0, y: 0, vy: 0, enSuelo: true, agacha: 0, freno: 1, inmune: 0, ola: 0, iman: 0, tasa: 0, quiere: null, coyote: 0, ri: 0, rAviso: false, resiste: false, lluvia: false, trueno: false, peat: {} });
/* Sube entre tramos y también dentro de cada tramo, cada vez más despacio (como en los corredores del género): de 13 m/s a unos 27 m/s */
/* Velocidad continua en toda la partida: nunca baja de una misión a la siguiente. En Desafío va de 15 m/s al salir
   a ~34 m/s al final de la última misión (el tope que se probó jugable con una acción cada 0,35 s). */
export const largoTramo = (tramo, total) => 330 + 190 * (total ? tramo / total : 0);
export const avancePartida = (tramo, total, dist) => total ? Math.min(1, (tramo + Math.min(1, Math.max(0, dist) / largoTramo(tramo, total))) / (total + 1)) : 0;
export const velocidadBase = (tramo, total, dist, ritmo = 1) => (12.5 + 16 * Math.pow(avancePartida(tramo, total, dist), 0.9)) * ritmo;
export const relativo = (o, dist) => (o.d - dist) * (o.mov || 1);
const xDe = l => (l - 1) * CARRIL;

/* accion: 'izq' | 'der' | 'salta' | 'agacha' | null. Devuelve la lista de sucesos del paso */
export function paso(c, e, nivel, dt, accion, { tramo = 0, total = 1, ritmo = 1, desafio = false } = {}) {
  const ev = [];
  const TT = nivel.tormenta, raf = TT && TT.raf[c.ri || 0];
  if (accion === 'izq' || accion === 'der') {
    const n = c.carril + (accion === 'izq' ? -1 : 1);
    if (c.rAviso && raf && (accion === 'izq' ? -1 : 1) === -raf.dir) c.resiste = true;   /* se inclina contra el viento: aguanta la ráfaga */
    if (n >= 0 && n <= 2) { c.previo = c.carril; c.carril = n; ev.push({ t: 'lado', s: n > c.previo ? 1 : -1 }); }
  } else if (accion === 'salta') {
    if (c.enSuelo || c.coyote > 0) { c.vy = SALTO; c.enSuelo = false; c.coyote = 0; c.agacha = 0; ev.push({ t: 'salto' }); } else c.quiere = { t: 0.22 };   /* salto pedido un poco antes de caer: se guarda y sale al tocar el suelo */
  } else if (accion === 'agacha') { c.agacha = T_AGACHA; if (!c.enSuelo) c.vy = Math.min(c.vy, -16); ev.push({ t: 'agacha' }); }

  c.freno = Math.min(1, c.freno + dt * 0.7);
  c.inmune = Math.max(0, c.inmune - dt); c.coyote = Math.max(0, c.coyote - dt); c.agacha = Math.max(0, c.agacha - dt); c.iman = Math.max(0, c.iman - dt); e.turbo = Math.max(0, e.turbo - dt);
  c.vel = velocidadBase(tramo, total, c.dist, ritmo) * c.freno;
  c.dist += c.vel * dt;
  const dx = xDe(c.carril) - c.x, tope = (c.lluvia ? TORMENTA.mojado : 15) * dt;   /* piso mojado: cambiar de carril cuesta más */ c.x += Math.max(-tope, Math.min(tope, dx));

  /* Precios y ola: la tasa de interés los detiene un momento */
  if (c.tasa > 0) c.tasa = Math.max(0, c.tasa - dt); else e.ipc += (c.lluvia ? 0.22 + TORMENTA.ipc : 0.22) * dt;   /* tormenta: choque de oferta */
  if (TT) {
    if (!c.trueno && c.dist >= TT.d0 - c.vel * TORMENTA.aviso) { c.trueno = true; ev.push({ t: 'relampago' }); }
    const en = c.dist >= TT.d0 && c.dist < TT.d1; if (en !== !!c.lluvia) { c.lluvia = en; ev.push({ t: en ? 'tormenta' : 'calma' }); }
    if (raf) {
      if (!c.rAviso && c.dist >= raf.d - c.vel * TORMENTA.rafagaAviso) { c.rAviso = true; c.resiste = false; ev.push({ t: 'rafagaAviso', dir: raf.dir }); }
      if (c.rAviso && c.dist >= raf.d) {
        const l = c.carril + raf.dir, tarde = c.dist >= raf.d + c.vel * 0.6;
        if (c.resiste) { ev.push({ t: 'rafaga', dir: raf.dir, resistio: true }); c.ri = (c.ri || 0) + 1; c.rAviso = false; }
        else if (l < 0 || l > 2 || ocupado(nivel, c, l, 0.55) || tarde) { ev.push({ t: 'rafaga', dir: raf.dir, empujo: false }); c.ri = (c.ri || 0) + 1; c.rAviso = false; }
        else if (c.enSuelo && c.y < 0.3) { c.previo = c.carril; c.carril = l; ev.push({ t: 'rafaga', dir: raf.dir, empujo: true }); c.ri = (c.ri || 0) + 1; c.rAviso = false; }
        /* en el aire o sobre un techo: espera a que toque el suelo (hasta 0,6 s) */
      }
    }
  }
  c.ola = Math.max(0, c.ola - (desafio ? DESAFIO.baja : 4) * dt);

  /* El peatón decide meterse en tu carril cuando estás a 30 m */
  for (const o of nivel.obs) { if (o.tipo !== 'peaton') continue; const r = relativo(o, c.dist);
    const p = c.peat || {};
    if (r <= PEATON.decide && r > PEATON.llega && !p[o.id]) { c.peat = { ...p, [o.id]: { l: c.carril, x0: lugarPeaton(o, r, null), r0: r } }; ev.push({ t: 'peaton', o, l: c.carril }); }
    else if (p[o.id] && r < -10) { const q = { ...p }; delete q[o.id]; c.peat = q; } }   /* ya quedó atrás: se olvida */

  /* Suelo: calle, rampa o techo del bus */
  let suelo = 0;
  for (const o of nivel.obs) {
    if (o.tipo !== 'bus') continue;
    const r = relativo(o, c.dist); if (r > RAMPA + 1 || r + o.largo < -1 || Math.abs(c.x - xObs(o, r, c)) > 1.15) continue;
    const H = TIPOS.bus.alto;
    if (o.rampa && r > 0 && r <= RAMPA) { const h = H * (1 - r / RAMPA); if (c.y >= h - 0.9) suelo = Math.max(suelo, h); }
    else if (r <= 0.4 && r + o.largo >= -0.3 && c.y >= H - 0.55) suelo = Math.max(suelo, H);
  }
  if (!c.enSuelo || c.y > suelo + 0.02) {
    if (c.enSuelo && c.y - suelo < 0.35) c.y = suelo;
    else { if (c.enSuelo && c.vy === 0) c.coyote = 0.12;   /* se acaba el techo: un instante más para saltar */
      c.enSuelo = false; c.vy -= G * dt; c.y += c.vy * dt; }
  }
  if (c.y <= suelo) { if (!c.enSuelo) ev.push({ t: 'cae', fuerte: c.vy < -10 }); c.y = suelo; c.vy = 0; c.enSuelo = true; }
  if (c.quiere) { c.quiere.t -= dt; if (c.enSuelo) { c.quiere = null; c.vy = SALTO; c.enSuelo = false; c.agacha = 0; ev.push({ t: 'salto' }); } else if (c.quiere.t <= 0) c.quiere = null; }

  /* Choques. La caja del corredor es más chica que su dibujo, como piden los jugadores de este género:
     un roce de pixeles o un salto apenas tardío no deben contar como tropiezo */
  const altura = c.agacha > 0 ? 0.85 : 1.7;
  for (const o of nivel.obs) {
    if (o.roto) continue;
    const r = relativo(o, c.dist); if (r > 0.15 || r + o.largo < -0.1) continue;
    const lado = Math.abs(c.x - xObs(o, r, c)), T = TIPOS[o.tipo];
    if (lado > (T.ancho || 1.0)) continue;
    if (T.modo === 'cobra') { if (!o.cobrado && c.y < 3) { o.cobrado = true; const m = e.monedas > 0 ? Math.max(1, Math.round(e.monedas * IMPUESTO)) : 0; e.monedas -= m; ev.push({ t: 'impuesto', o, monto: m }); } continue; }
    if (T.modo === 'salta' && c.y > altoDe(o, r) - 0.42) continue;
    if (T.modo === 'agacha' && (c.y + altura < T.bajo + 0.1 || c.y > T.alto - 0.2)) continue;
    if (T.modo === 'bloque' && c.y >= T.alto - 0.55) continue;
    if (o.rampa && c.enSuelo && c.y > 1.5) continue;
    if (c.inmune > 0) continue;
    /* De costado contra algo largo: rebota a su carril */
    const lo = Math.round(xObs(o, r, c) / CARRIL) + 1;   /* carril donde está ahora (el carrito que se cruza cambia) */
    if (T.modo === 'bloque' && lado > 0.55 && r < -0.7 && c.carril === lo && c.previo !== c.carril) {
      c.carril = c.previo; c.ola = Math.min(100, c.ola + 22); c.inmune = 0.45; ev.push({ t: 'roce', o }); continue;
    }
    if (e.escudo) { e.escudo = false; c.inmune = 1.4; ev.push({ t: 'escudo', o }); }
    else {
      e.choques++; e.ipc += 3; c.ola += desafio ? DESAFIO.ola : 48; c.freno = 0.35; c.inmune = desafio ? DESAFIO.inmune : 1.8;
      if (e.apartado) e.apartado.limpio = false;
      const perdio = desafio ? Math.ceil(e.monedas * DESAFIO.perdida) : 0, racha = e.racha || 0; e.monedas -= perdio; e.limpio = false; e.racha = 0;
      ev.push({ t: 'choque', o, perdio, racha });
    }
    if (T.modo === 'bloque') {   /* pasa al carril de al lado que esté libre */
      const libre = [c.carril - 1, c.carril + 1].filter(l => l >= 0 && l <= 2).find(l => !nivel.obs.some(q => { const rq = relativo(q, c.dist); return q !== o && Math.round(xObs(q, rq, c) / CARRIL) + 1 === l && TIPOS[q.tipo].modo === 'bloque' && rq < 5 && rq + q.largo > -1; }));
      if (libre !== undefined) { c.previo = c.carril; c.carril = libre; }
    } else o.roto = true;
  }
  if (c.ola >= 100) { c.ola = 15; e.ipc += 8; const perdio = desafio ? Math.floor(e.monedas * DESAFIO.alcanza) : 0; e.monedas -= perdio; ev.push({ t: 'alcanzado', perdio }); }

  /* Monedas y ayudas */
  for (const m of nivel.mon) {
    if (m.fin) continue; const r = m.d - c.dist; if (r > 8) continue; if (r < -1.2) { m.fin = true; continue; }
    const toca = r < 0.9 && Math.abs(c.x - xDe(m.carril)) < 1 && Math.abs(c.y + (c.agacha > 0 ? 0.4 : 0.9) - m.y) < 1.15;
    if (toca || (c.iman > 0 && r < 7)) { m.fin = true; m.toma = true; const k = (e.turbo > 0 ? 2 : 1) * multiplicador(e); e.monedas += k; ev.push({ t: 'moneda', m, doble: e.turbo > 0, k }); }
  }
  for (const p of nivel.pod) {
    if (p.fin) continue; const r = p.d - c.dist; if (r > 1) continue; if (r < -1.2) { p.fin = true; continue; }
    if (Math.abs(c.x - xDe(p.carril)) < 1 && c.y < 2) {
      p.fin = true; if (p.tipo === 'subsidio') c.iman = 8; else { c.tasa = 8; c.ola = Math.max(0, c.ola - 50); }
      ev.push({ t: 'poder', tipo: p.tipo });
    }
  }
  if (nivel.dec && !nivel.dec.fin && c.dist >= nivel.dec.d) { nivel.dec.fin = true; nivel.dec.elegida = c.carril; ev.push({ t: 'decision', carril: c.carril, r: decidir(e, c.carril) }); }
  if (c.dist >= nivel.largo) ev.push({ t: 'estacion' });
  return ev;
}
