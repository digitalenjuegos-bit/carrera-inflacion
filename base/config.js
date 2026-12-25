/* ══════════════════════════════════════════════════════════════════════════
   Configuración del juego. Es el ÚNICO archivo de la base que cambia de un
   juego a otro (además del juego en sí).

   Datos en Firebase (rama kart_economia, la única con reglas abiertas):
   · Compartidos por todos los juegos: bancos/, nominas/, nominas_activo,
     docente/claveHash  → un banco Aiken, una nómina y una clave sirven para todos.
   · Propios de cada juego: juegos/<JUEGO.id>/{notas, ajustes, activa, curso_activo}
   ══════════════════════════════════════════════════════════════════════════ */

export const JUEGO = {
  id: 'carrera-inflacion',              /* minúsculas y guiones; nunca cambiarlo con notas guardadas */
  titulo: 'Carrera contra la Inflación',
  subtitulo: 'Economía IB',
  rankingMax: 10,
  maxPreguntas: 20,
  palabraJugador: 'corredor',
  palabraJugadores: 'corredores',
  tareas: true,   /* tareas para la casa, con fecha de inicio y de fin (base/tareas.js) */
  sala: { unidad: ' 💰', orden: 'puntos', regla: 'Va primero quien tiene más ingreso real; llegar antes no da ventaja.',
    reloj: 'visible', adelanto: 6000, podio: { dir: 'juego/podio/', figuras: ['nino'] } },   /* sala en línea (base/sala.js): puntos = ingreso real; gana quien tenga más, no quien llegue antes */
  /* Desempate después de los aciertos ocultos: poder de compra al llegar, luego tiempo de respuesta y menos tropiezos */
  metricas: [
    { clave: 'real', etiqueta: 'Ingreso real', formato: 'numero', orden: 'desc' },
    { clave: 'respuesta', etiqueta: 'Tiempo de respuesta', formato: 'tiempo', orden: 'asc' },   /* solo de los aciertos; nunca toca la nota */
    { clave: 'choques', etiqueta: 'Tropiezos', formato: 'numero', orden: 'asc' }
  ],
  ajustesExtra: [
    { clave: 'velocidad', etiqueta: 'Velocidad de respuesta en el ranking (no afecta la nota)', opciones: [['60', 'Cuenta, máximo 60 s por pregunta'], ['90', 'Cuenta, máximo 90 s por pregunta'], ['120', 'Cuenta, máximo 2 min por pregunta'], ['180', 'Cuenta, máximo 3 min por pregunta'], ['no', 'No cuenta']], defecto: '90' }
    /* sin «Ritmo de la carrera»: el juego corre siempre en Desafío (juego/juego.js) */
  ]
};

export const FIREBASE_DB_URL_REAL = 'https://coevaluacionhistoria-default-rtdb.firebaseio.com';
export const FIREBASE_ROOT = 'kart_economia';

/* Huella SHA-256 de la clave por defecto del panel. Si el docente cambió la clave
   (pestaña CLAVE, en cualquier juego), vale la del servidor, que es compartida. */
export const TEACHER_KEY_HASH = '7e1d67c1260f8592ee80e0eac8535a2b2aee7c80a92f9be791b7d4acbda7b699';

/* ?db=<url> solo en localhost, para probar con qa/fake-firebase.py sin tocar datos reales */
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const FIREBASE_DB_URL = (LOCAL && new URLSearchParams(location.search).get('db')) || FIREBASE_DB_URL_REAL;

/* Prefijo de todo lo que se guarda en el navegador: cada juego del mismo sitio
   (digitalenjuegos-bit.github.io) tiene el suyo y no se mezclan. */
export const LS = 'eco_' + JUEGO.id + '_';
/* La sesión del docente sí se comparte entre juegos y con el kart: misma clave, misma pestaña. */
export const SESSION_KEY = 'kart_docente_sesion';
export const LEVELS = ['1BGU', '2BGU', '3BGU'];
