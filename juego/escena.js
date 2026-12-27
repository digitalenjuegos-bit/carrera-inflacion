/* Escena 3D: malecón al atardecer, corredor, obstáculos, monedas y la ola de la inflación.
   Solo dibuja; las reglas están en motor.js. El corredor se queda en z = 0 y el mundo avanza hacia la cámara. */
import * as THREE from 'three';
import { crearMovimiento } from './movimiento.js';
import { CARRIL, MOV, RAMPA, relativo, xObs, pisoPrecios, avanceCruce, avancePeaton } from './motor.js';
import { Pieza, GEO, curva, curvar, lienzo, letrero, cartel, redonda, crearObstaculos, cargarPeaton, cargarObstaculos, cargarBarrio, cargarMonstruo, brilloLuz } from './piezas.js';
import { ZONAS, TRAMO, pintarCielo, ACERAS, cuadra, fondo as crearFondo } from './zonas.js';
import { crearCorredor, contorno } from './corredor.js';
import { guirnaldas, crearTarde } from './luces.js';
import { LS } from '../base/config.js';

const NT = 5;
const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

export function crearEscena(canvas) {
  let R; try { R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
  R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  let escala = Math.min(window.devicePixelRatio || 1, 1.75);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 420);
  scene.fog = new THREE.Fog('#ffc99a', 55, 178);

  /* ══════════ Luces: sol (o luna), cielo y un relleno suave desde la cámara para leer al corredor ══════════ */
  const hemi = new THREE.HemisphereLight('#dcecff', '#b98a62', 0.75); scene.add(hemi);
  const sol = new THREE.DirectionalLight('#ffe0ae', 2.7); sol.position.set(-15, 17, 5); sol.target.position.set(1, 0, -13); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
  Object.assign(sol.shadow.camera, { left: -26, right: 24, top: 22, bottom: -20, near: 1, far: 70 }); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.035; scene.add(sol, sol.target);
  const relleno = new THREE.DirectionalLight('#fff4e6', 0.25); relleno.position.set(0, 6, 12); relleno.target.position.set(0, 1, 0); scene.add(relleno, relleno.target);

  /* ══════════ Suelo y río (fijos; se desplaza la textura) ══════════ */
  const L = 270, plano = (x0, x1, y, mat, sombra = true) => { const g = new THREE.PlaneGeometry(x1 - x0, L, Math.max(1, Math.round((x1 - x0) / 12)), 90); const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, -L / 2 + 16); m.receiveShadow = sombra; m.frustumCulled = false; scene.add(m); return m; };
  const desplazan = [];   /* [textura, metros por repetición] */
  const piso = (pintar, ancho, metros, w, h, extra = {}) => {
    const t = lienzo(w, h, pintar, { repetir: true }); t.repeat.set(1, L / metros);
    const b = lienzo(w / 2, h / 2, (g, a, c) => { g.filter = 'grayscale(1)'; g.drawImage(t.image, 0, 0, a, c); }, { repetir: true, color: false }); b.repeat.copy(t.repeat);
    return curvar(new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.6, roughness: 0.78, ...extra }));
  };
  const desplaza = (malla, metros) => desplazan.push([malla, metros]);
  const calle = piso((g, w, h) => {   /* adoquín con rieles de carril en bronce */
    const r = azar(5); g.fillStyle = '#6b6560'; g.fillRect(0, 0, w, h); const n = 22, bw = w / n, bh = bw * 0.62, f = Math.round(h / bh);
    for (let j = 0; j < f; j++) for (let i = -1; i < n; i++) { const v = 128 + (r() - 0.5) * 44, x = (i + (j % 2) * 0.5) * bw, hh = h / f; g.fillStyle = `rgb(${v + 14},${v + 3},${v - 8})`; g.beginPath(); g.roundRect(x + 2, j * hh + 2, bw - 4, hh - 4, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 5, j * hh + 4, bw - 10, 3); }
    for (const l of [0, 1, 2]) { const x = w * (l + 0.5) / 3; const s = g.createLinearGradient(x - w * 0.12, 0, x + w * 0.12, 0); s.addColorStop(0, 'rgba(255,240,215,0)'); s.addColorStop(0.5, 'rgba(255,240,215,.13)'); s.addColorStop(1, 'rgba(255,240,215,0)'); g.fillStyle = s; g.fillRect(x - w * 0.12, 0, w * 0.24, h); }
    for (const l of [1, 2]) { const x = w * l / 3; g.fillStyle = '#4d4742'; g.fillRect(x - 9, 0, 18, h); g.fillStyle = '#e9c271'; g.fillRect(x - 5, 0, 10, h); }
    g.fillStyle = '#f5efe2'; g.fillRect(0, 0, 14, h); g.fillRect(w - 14, 0, 14, h);
  }, 7, 7, 1024, 1024);
  desplaza(plano(-3.55, 3.55, 0, calle), 7);
  let expBase = 1.12; const luzBase = { hemi: 0.75, sol: 2.7, niebla: new THREE.Color(), near: 55, far: 178 }, GRIS = new THREE.Color('#58606f');
  const aceraI = plano(-6.9, -3.75, 0.16, new THREE.MeshStandardMaterial()), aceraD = plano(3.75, 7.4, 0.16, new THREE.MeshStandardMaterial()); desplaza(aceraI, 4); desplaza(aceraD, 4);
  const normal = lienzo(256, 256, (g, w, h) => {   /* oleaje: mapa de normales hecho con senos que encajan al repetirse */
    const d = g.createImageData(w, h), P2 = Math.PI * 2 / w, r = azar(9), o = Array.from({ length: 42 }, () => { const f = 2 + Math.floor(r() * 20), a = (r() - 0.5) * 2.2; return [Math.round(Math.sin(a) * f), Math.round(Math.cos(a) * f) || 1, r() * 7, 1 / Math.pow(f, 1.05)]; });
    const H = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (const [fx, fy, p, q] of o) v += q * Math.sin((x * fx + y * fy) * P2 + p); H[y * w + x] = v; }
    const alto = (x, y) => H[(y % h) * w + (x % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = alto(x, y); d.data[i] = 128 + (a - alto(x + 1, y)) * 300; d.data[i + 1] = 128 + (a - alto(x, y + 1)) * 300; d.data[i + 2] = 235; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  }, { repetir: true, color: false }); normal.repeat.set(17, 20);
  const rio = plano(-230, -7.1, -1.5, curvar(new THREE.MeshStandardMaterial({ color: '#2d6d86', roughness: 0.16, metalness: 0.55, normalMap: normal, normalScale: new THREE.Vector2(0.42, 0.42), envMapIntensity: 1.25 })), false);
  const tierra = curvar(new THREE.MeshStandardMaterial({ color: '#c9a079', roughness: 1 })); plano(7.3, 130, -0.1, tierra, false); const tierraI = plano(-230, -7.3, -0.1, tierra, false);

  /* ══════════ Zona: cielo, luces, aceras, cuadras y fondo (cambia durante la parada en la estación) ══════════ */
  const fondo = new THREE.Group(); scene.add(fondo); let rueda = null, cuadras = [], zonaActual = -1;
  const pm = new THREE.PMREMGenerator(R), acerasZ = {};
  const tirar = o => o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.userData.propio) m.material.dispose(); } });
  const armarCuadras = z => { cuadras.forEach(g => { scene.remove(g); tirar(g); }); cuadras = Array.from({ length: NT }, (_, i) => { const g = cuadra(z, i), l = guirnaldas(z); if (l) g.add(l); scene.add(g); return g; }); };
  cargarBarrio().then(ok => { if (ok && zonaActual >= 0) armarCuadras(zonaActual); });   /* gente, palmas y puestos de Blender */
  function ponerZona(z) {
    if (z === zonaActual) return; zonaActual = z; const Z = ZONAS[z];
    const cielo = pintarCielo(Z); cielo.mapping = THREE.EquirectangularReflectionMapping; if (scene.background) scene.background.dispose(); scene.background = cielo;
    if (scene.environment) scene.environment.dispose(); scene.environment = pm.fromEquirectangular(cielo).texture;
    scene.fog.color.set(Z.niebla[0]); if (nivelG < 4) { scene.fog.near = Z.niebla[1]; scene.fog.far = Z.niebla[2]; }
    luzBase.hemi = Z.hemi[2]; luzBase.sol = Z.luz[1]; expBase = Z.exp; luzBase.niebla.set(Z.niebla[0]); luzBase.near = scene.fog.near; luzBase.far = scene.fog.far;
    hemi.color.set(Z.hemi[0]); hemi.groundColor.set(Z.hemi[1]); hemi.intensity = Z.hemi[2]; sol.color.set(Z.luz[0]); sol.intensity = Z.luz[1]; relleno.intensity = Z.relleno; R.toneMappingExposure = Z.exp; brilloLuz.value = Z.brillo; contorno.value.set(Z.hemi[0]).multiplyScalar(z === 3 ? 0.75 : z === 2 ? 0.5 : 0.3);
    const [pi, pd] = acerasZ[Z.id] ||= ACERAS[Z.id].map(f => piso(f, 3, 4, 512, 512)); aceraI.material = pi; aceraD.material = pd;
    rio.visible = Z.rio; tierraI.visible = !Z.rio; lanchas.forEach(l => { l.visible = Z.rio; });
    armarCuadras(z);
    fondo.children.slice().forEach(g => { fondo.remove(g); tirar(g); }); const f = crearFondo(z); fondo.add(f.grupo); rueda = f.rueda;
  }

  /* lanchas en el río */
  const lanchas = [0, 1, 2].map(i => { const P = new Pieza(), c = ['#e4513f', '#2f7de1', '#f2b632'][i]; P.add(GEO.esf, c, [0, 0, 0], [2.2, 1.3, 7]); P.caja('#fff8ea', [0, 0.45, 0], [1.7, 0.2, 5]); P.caja('#fff8ea', [0, 1.9, 0.4], [2, 0.12, 3]); [-0.9, 0.9].forEach(x => [-0.9, 1.7].forEach(z => P.add(GEO.cil6, '#ffffff', [x, 1.2, z], [0.08, 1.4, 0.08]))); const g = P.hacer(false); scene.add(g); return g; });

  /* ══════════ Obstáculos, monedas, ayudas, decisión y estación ══════════ */
  const moldes = crearObstaculos(), usados = new Map(), libres = {};
  const pedir = t => { const a = (libres[t] ||= []); const g = a.pop() || moldes[t].clone(); g.userData.t = t; g.userData.m = moldes[t]; g.rotation.set(0, 0, 0); g.visible = true; scene.add(g); return g; };
  const soltar = g => { g.visible = false; if (g.userData.m === moldes[g.userData.t]) libres[g.userData.t].push(g); else scene.remove(g); };   /* las copias del molde viejo se descartan */
  cargarPeaton().then(m => { if (m) { moldes.peaton = m; libres.peaton = []; } });
  cargarObstaculos(moldes).then(n => { if (n) for (const k in n) { moldes[k] = n[k]; libres[k] = []; } });   /* bus, carrito, valla y cajas de Blender */
  const oroCara = lienzo(128, 128, g => { g.fillStyle = '#f6b81f'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ffe79a'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 49, 0, 7); g.stroke(); g.fillStyle = '#fff3c0'; g.font = '900 80px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 64, 69); });
  const oro = { metalness: 0.75, roughness: 0.24, emissive: '#ff9d00', emissiveIntensity: 0.22 }, matM = [curvar(new THREE.MeshStandardMaterial({ color: '#ffc531', ...oro })), curvar(new THREE.MeshStandardMaterial({ map: oroCara, ...oro }))];
  const geoM = new THREE.CylinderGeometry(0.36, 0.36, 0.09, 26); const MAXM = 110, monedas = new THREE.InstancedMesh(geoM, [matM[0], matM[1], matM[1]], MAXM); monedas.castShadow = true; monedas.frustumCulled = false; scene.add(monedas);
  const poder = (txt, c1, c2) => { const g = new THREE.Group(), P = new Pieza(); P.add(new THREE.TorusGeometry(0.62, 0.07, 10, 36), c1, [0, 0, 0], 1, null, 'luz'); P.add(GEO.cil, c2, [0, 0, 0], [1.1, 0.12, 1.1], [Math.PI / 2, 0, 0], 'brillo'); g.add(P.hacer()); for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.CircleGeometry(0.5, 28), curvar(new THREE.MeshStandardMaterial({ map: lienzo(256, 256, q => { q.fillStyle = c2; q.fillRect(0, 0, 256, 256); q.font = '150px system-ui'; q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 128, 138); }), emissive: c2, emissiveIntensity: 0.35, roughness: 0.4 }))); c.position.z = 0.07 * s; if (s < 0) c.rotation.y = Math.PI; g.add(c); } g.visible = false; scene.add(g); return g; };
  const poderes = { subsidio: poder('🧲', '#ff5c8a', '#b01e55'), tasa: poder('%', '#5ce1ff', '#0f5f9c') };
  const arco = (anchoTotal, alto, color, tex, w, h) => { const P = new Pieza(); for (const s of [-1, 1]) { P.add(redonda(0.5, alto, 0.5, 0.1), color, [s * anchoTotal / 2, alto / 2, 0]); P.add(GEO.esf, '#ffd98a', [s * anchoTotal / 2, alto + 0.25, 0], 0.5, null, 'luz'); } P.add(redonda(anchoTotal + 0.9, 0.35, 0.6, 0.1), color, [0, alto - 0.1, 0]); const g = P.hacer(), c = cartel(tex, w, h, 0.4); c.position.set(0, alto - h / 2 - 0.35, 0.1); g.add(c); const d = cartel(tex, w, h, 0.4); d.position.set(0, alto - h / 2 - 0.35, -0.1); d.rotation.y = Math.PI; g.add(d);   /* también se lee desde el otro lado */ g.visible = false; scene.add(g); return g; };
  const estacion = arco(8.4, 6, '#f4ead2', letrero('ESTACIÓN', { w: 1024, h: 256, fondo: '#12506e', tinta: '#ffffff', borde: '#ffd23f', sub: 'Banco de preguntas' }), 6.4, 1.6);
  const meta = arco(8.4, 6, '#ffd23f', letrero('META', { w: 1024, h: 256, fondo: '#b3261e', tinta: '#ffffff', borde: '#ffffff' }), 6.4, 1.6);
  { const P = new Pieza(); for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) P.caja((i + j) % 2 ? '#ffffff' : '#1b2540', [-3.25 + i * 0.5, 0.012, -j * 0.5], [0.5, 0.012, 0.5]); const a = P.hacer(false); estacion.add(a); meta.add(a.clone()); }
  const decision = new THREE.Group(); decision.visible = false; scene.add(decision);
  [['AHORRAR', '+10 % en la estación', '#1d8a55'], ['INVERTIR', '+40 % sin choques · −20 % si chocas', '#2358c9'], ['GASTAR', '20 monedas: un escudo', '#c8431f']].forEach(([a, b, c], i) => {
    const P = new Pieza(), x = (i - 1) * CARRIL; for (const s of [-1, 1]) P.add(GEO.cil, c, [x + s * 1.06, 1.7, 0], [0.1, 3.4, 0.1], null, 'luz'); decision.add(P.hacer());
    const t = cartel(letrero(a, { w: 512, h: 256, fondo: c, borde: '#ffffff', sub: b, tam: 0.36 }), 2.16, 1.08, 0.5); t.position.set(x, 3.2, 0.06); decision.add(t);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.7), curvar(new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }))); v.position.set(x, 1.35, 0); decision.add(v); });

  /* ══════════ Corredor ══════════ */
  const cor = crearCorredor(); cor.raiz.scale.setScalar(1.12); scene.add(cor.raiz);
  const _mano = new THREE.Vector3();
  /* aro azul en el suelo mientras la tasa de interés frena los precios */
  const aro = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40, 1), new THREE.MeshBasicMaterial({ color: '#5ce1ff', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); aro.rotation.x = -Math.PI / 2; aro.renderOrder = 3; scene.add(aro);
  const burbuja = new THREE.Mesh(new THREE.SphereGeometry(1.2, 28, 20), curvar(new THREE.MeshStandardMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.3, depthWrite: false }))); scene.add(burbuja);

  /* ══════════ Ola de la inflación: masa viva con etiquetas de precio ══════════ */
  const NB = 64, ola = new THREE.Group(); scene.add(ola);
  const gota = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 16, 12), curvar(new THREE.MeshStandardMaterial({ color: '#8b35e0', roughness: 0.16, metalness: 0.1, emissive: '#4c0f96', emissiveIntensity: 0.55 })), NB); gota.frustumCulled = false; gota.castShadow = true; ola.add(gota);
  /* Monstruo de Blender: reemplaza las burbujas en cuanto carga */
  let monstruo = null; cargarMonstruo().then(m => { if (m) { monstruo = m; m.visible = false; ola.add(m); gota.visible = false; } });
  const etiq = ['$2', '$4', '$8', '▲', '$9', '▲'].map((t, i) => { const c = cartel(lienzo(128, 160, g => { g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(64, 4); g.lineTo(122, 44); g.lineTo(122, 156); g.lineTo(6, 156); g.lineTo(6, 44); g.fill(); g.fillStyle = '#7a2fc0'; g.beginPath(); g.arc(64, 34, 8, 0, 7); g.fill(); g.font = '900 62px system-ui'; g.textAlign = 'center'; g.fillText(t, 64, 122); }), 0.62, 0.78, 0.4); c.material.transparent = true; c.material.alphaTest = 0.5; c.userData.k = i; ola.add(c); return c; });

  /* ══════════ Lluvia: gotas alargadas alrededor de la cámara; caen, vienen hacia ti y se inclinan con el viento ══════════ */
  const NL = 620, gotas = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), new THREE.MeshBasicMaterial({ color: '#e8f1ff', transparent: true, opacity: 0.6, depthWrite: false, fog: false }), NL), gv = [];
  gotas.frustumCulled = false; gotas.visible = false; gotas.count = 0; scene.add(gotas);
  for (let i = 0; i < NL; i++) gv.push({ x: (Math.random() - 0.5) * 24, y: Math.random() * 15, z: -48 + Math.random() * 56, v: 0.85 + Math.random() * 0.3 });
  let tormentaK = 0;

  /* ══════════ Partículas ══════════ */
  const NP = 130, parts = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.1), curvar(new THREE.MeshBasicMaterial({ color: '#ffffff' })), NP), pv = Array.from({ length: NP }, () => ({ v: 0 })); parts.frustumCulled = false; scene.add(parts); let ip = 0; const _col = new THREE.Color();
  for (let i = 0; i < NP; i++) parts.setColorAt(i, _col.set('#fff'));
  function chispas(x, y, z, color, n, f = 1) { for (let k = 0; k < n; k++) { const p = pv[ip]; parts.setColorAt(ip, _col.set(color)); ip = (ip + 1) % NP; Object.assign(p, { v: 0.5 + Math.random() * 0.35, x, y, z, vx: (Math.random() - 0.5) * 6 * f, vy: (1.5 + Math.random() * 4) * f, vz: (Math.random() - 0.3) * 4 * f, g: 1 }); } parts.instanceColor.needsUpdate = true; }

  /* ══════════ Cuadro ══════════ */
  const D = new THREE.Object3D(), cam = { x: 0, y: 4.2, z: 7, s: 0, modo: 0 }, volando = [], rotos = []; let camaraLista = false;
  const movi = crearMovimiento({ scene, renderer: R, camera });   /* efectos de movimiento: solo dibujan */
  const tarde = crearTarde({ luzBase, hemi, sol, brilloLuz, fx: movi.fx });   /* la luz cambia de a poco dentro de cada zona */
  function ajustar() { const w = innerWidth, h = innerHeight; R.setPixelRatio(escala); R.setSize(w, h, false); camera.aspect = w / h; camera.fov = camera.aspect < 1 ? Math.min(82, 2 * Math.atan(Math.tan(0.44) / camera.aspect) * 180 / Math.PI) : 58; camera.updateProjectionMatrix(); }
  addEventListener('resize', ajustar); ajustar();

  /* v = { dist (total, para el paisaje), c (corredor), nivel, portada, quieto, escudo, ola, estacionD, esMeta, sacudir } */
  function dibujar(v, dt, t) {
    const { c, nivel } = v, d = v.dist, dl = c.dist;
    desplazan.forEach(([malla, m]) => { const u = (d / m) % 1, mt = malla.material; if (mt.map) mt.map.offset.y = u; if (mt.bumpMap) mt.bumpMap.offset.y = u; }); normal.offset.set((t * 0.004) % 1, (d * 20 / L + t * 0.03) % 1);
    curva.value.x += (Math.sin(d * 0.0075) * 0.00075 - curva.value.x) * Math.min(1, dt * 2);
    const base = Math.floor((d - 14) / TRAMO); cuadras.forEach((g, i) => { const k = base + ((i - base) % NT + NT) % NT; g.position.z = d - k * TRAMO; });
    lanchas.forEach((g, i) => { const z = ((i * 80 + d * 0.8) % 240) - 200; g.position.set(-18 - i * 9, -1.2 + Math.sin(t * 1.3 + i) * 0.1, z); g.rotation.z = Math.sin(t + i) * 0.04; });
    if (rueda) rueda.rotation.z = t * 0.06; fondo.position.x = -curva.value.x * 14000;

    /* Corredor */
    const lado = v.portada ? 0 : ((c.carril - 1) * CARRIL - c.x) * 6; cor.raiz.position.set(c.x, c.y, 0); cor.animar(dt, { vel: c.vel || 12, enSuelo: c.enSuelo, vy: c.vy, agacha: c.agacha > 0, golpe: c.freno < 0.75 && c.inmune > 0, lado, quieto: v.quieto, iman: !!v.iman, festeja: !!v.festeja });
    if (v.iman) { cor.mano(_mano); if (Math.random() < dt * 14) chispas(_mano.x, _mano.y, _mano.z, Math.random() < 0.5 ? '#ff5c8a' : '#ffd84a', 1, 0.25); }
    aro.visible = c.tasa > 0 && !v.portada; if (aro.visible) { aro.position.set(c.x, 0.06, 0); aro.rotation.z = t * 1.5; aro.material.opacity = 0.35 + Math.sin(t * 6) * 0.15; }
    cor.raiz.visible = !(c.inmune > 0 && (t * 7) % 1 < 0.28 && !v.quieto); burbuja.visible = !!v.escudo && !v.llegada; burbuja.material.opacity = v.estacion ? 0.1 : 0.2; burbuja.position.set(c.x, c.y + 1, 0); burbuja.scale.setScalar(1 + Math.sin(t * 4) * 0.03);
    if (!v.quieto && c.enSuelo && Math.random() < dt * 16) { const p = pv[ip]; parts.setColorAt(ip, _col.set('#d9c3a4')); parts.instanceColor.needsUpdate = true; ip = (ip + 1) % NP; Object.assign(p, { v: 0.4, x: c.x + (Math.random() - 0.5) * 0.4, y: c.y + 0.06, z: 0.3, vx: (Math.random() - 0.5), vy: 1 + Math.random(), vz: 5, g: 0.5 }); }

    /* Obstáculos visibles */
    const vivos = new Set();
    if (nivel) for (const o of nivel.obs) {
      const r = relativo(o, dl); if (r > 170 || r + o.largo < -9) continue;
      const poner = (clave, tipo, z) => { vivos.add(clave); let g = usados.get(clave); if (!g) { g = pedir(tipo); usados.set(clave, g); } g.position.set(xObs(o, r, c), 0, z); return g; };
      if (o.tipo === 'obra') {   /* cabecera y tramos de 12 m a lo largo de todo el carril cerrado */
        poner('i' + o.id, 'obraIni', -r); for (let k = 0; k * 12 < o.largo; k++) { const zk = r + k * 12; if (zk > 170 || zk + 12 < -9) continue; const s = poner('o' + o.id + '_' + k, 'obra', -zk); s.scale.z = Math.min(1, (o.largo - k * 12) / 12); }
        continue; }
      const g = poner(o.id, o.tipo === 'bus' && o.mov ? 'busMov' : o.tipo, -r - (o.tipo === 'cajas' ? 0.55 : o.tipo === 'valla' || o.tipo === 'toldo' ? 0.2 : 0));
      if (o.rampa) poner('r' + o.id, 'rampa', -r);
      if (o.tipo === 'precios' && !o.roto) { const n = pisoPrecios(r); g.children.forEach((p, k) => { p.visible = k <= n; p.scale.y = 1; });
        if (o.n !== n) { o.n = n; o.pop = 0; } o.pop = Math.min(1, (o.pop ?? 1) + dt * 5); const p = g.children[n]; if (p && o.pop < 1) p.scale.set(1, 0.6 + 0.4 * o.pop + Math.sin(o.pop * Math.PI) * 0.25, 1); }
      if (o.tipo === 'carritoMov') { const u = avanceCruce(r), s = Math.sign(o.hacia - o.carril), on = Math.floor(t * 7) % 2 === 0 && u < 1;
        g.rotation.y = -s * Math.sin(u * Math.PI) * 0.4; g.getObjectByName('izq').visible = on && s < 0; g.getObjectByName('der').visible = on && s > 0; const f = g.getObjectByName('flecha'); f.visible = u < 1 && (on || r > 26); f.scale.x = s; }
      if (o.tipo === 'peaton') {   /* camina hacia su lado; al llegar a su carril se queda mirando el celular */
        const pd = c.peat && c.peat[o.id], u = avancePeaton(o, r, c), anda = u > 0 && u < 1, f = t * 9 + o.id;
        const s = pd ? Math.sign(pd.l - pd.x0) || o.s || 1 : Math.sign(o.hacia - o.carril) || 1; o.s = s;
        /* camina de lado; al plantarse en tu carril gira de a poco hacia ti, todavía mirando el celular */
        const ry = anda || u === 0 ? (s > 0 ? 0 : Math.PI) : (s > 0 ? -Math.PI / 2 : Math.PI * 1.5);   /* +z es hacia el corredor */
        g.rotation.y += (ry - g.rotation.y) * Math.min(1, dt * 6); g.position.y = anda ? Math.abs(Math.sin(f)) * 0.05 : 0;
        g.getObjectByName('p0').rotation.z = anda ? Math.sin(f) * 0.5 : 0; g.getObjectByName('p1').rotation.z = anda ? -Math.sin(f) * 0.5 : 0; }
      if (o.tipo === 'peaje') g.children[g.children.length - 1].material.opacity = o.cobrado ? 0.05 : 0.2 + Math.sin(t * 4) * 0.06;
      if (o.roto) { o.tr = (o.tr || 0) + dt; g.position.y = o.tr * 5 - 9 * o.tr * o.tr; g.position.x += o.tr * 3 * (o.carril === 0 ? -1 : 1); g.rotation.set(-o.tr * 7, 0, o.tr * 4); if (o.tr > 1.2) g.visible = false; }
    }
    for (const [k, g] of usados) if (!vivos.has(k)) { soltar(g); usados.delete(k); }

    /* Monedas (las tomadas vuelan al corredor) */
    let n = 0; const pon = (x, y, z, e = 1) => { if (n >= MAXM) return; D.position.set(x, y, z); D.rotation.set(Math.PI / 2, 0, t * 3.2 + z * 0.25); D.scale.setScalar(e); D.updateMatrix(); monedas.setMatrixAt(n++, D.matrix); };
    if (nivel) { for (const m of nivel.mon) { const r = m.d - dl; if (m.toma && !m.vis) { m.vis = true; volando.push({ x: (m.carril - 1) * CARRIL, y: m.y, z: -r, t: 0 }); } else if (!m.toma && r < 120 && r > -8) pon((m.carril - 1) * CARRIL, m.y, -r); } }
    for (let i = volando.length - 1; i >= 0; i--) { const m = volando[i]; m.t += dt * 6; if (m.t >= 1) { volando.splice(i, 1); movi.moneda(m.ax ?? c.x, m.ay ?? c.y + 1.1, m.az ?? -0.2); chispas(m.ax ?? c.x, m.ay ?? c.y + 1.1, m.az ?? -0.2, '#ffd84a', 3, 0.6); continue; } const u = m.t * m.t * (3 - 2 * m.t); if (v.iman) cor.mano(_mano); else _mano.set(c.x, c.y + 1.2, -0.2); m.ax = _mano.x; m.ay = _mano.y; m.az = _mano.z; pon(m.x + (_mano.x - m.x) * u, m.y + (_mano.y - m.y) * u + Math.sin(u * Math.PI) * 0.6, m.z + (_mano.z - m.z) * u, 1 - u * 0.5); }
    if (v.portada && c.portada != null) for (let i = 0; i < 12; i++) pon(-2.3, 0.7, -1 + (i * 1.9 + d) % 22.8, 0.75);   /* hilera de monedas a un lado: no tapa al niño */
    monedas.count = n; monedas.instanceMatrix.needsUpdate = true;
    poderes.subsidio.visible = poderes.tasa.visible = false;
    if (nivel) for (const p of nivel.pod) { const r = p.d - dl; if (p.fin || r > 110 || r < -6) continue; const g = poderes[p.tipo]; g.visible = true; g.position.set((p.carril - 1) * CARRIL, 1.15 + Math.sin(t * 3) * 0.12, -r); g.rotation.y = Math.sin(t * 1.8) * 0.6; }
    decision.visible = !!(nivel && nivel.dec && nivel.dec.d - dl < 150 && nivel.dec.d - dl > -8); if (decision.visible) decision.position.z = -(nivel.dec.d - dl);
    const re = nivel ? nivel.largo - dl + 2.5 : 999; estacion.visible = re < 170 && !v.esMeta && !v.portada; meta.visible = re < 170 && !!v.esMeta; estacion.position.z = meta.position.z = -re;

    /* Ola: de lejos apenas asoma; cerca, casi toca los talones */
    const o = v.ola / 100; ola.visible = v.portada || !v.estacion && !v.llegada && o > 0.02; const zo = 3.9 - o * 2.2;
    if (monstruo && v.portada) {   /* en la portada persigue al niño de frente a la cámara y a ratos casi lo agarra */
      const q = c.portada || 0, L = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, cerca = L((q - 4.6) / 1.1) * (1 - L((q - 7.5) / 0.6)), br = Math.sin(t * 6); monstruo.visible = true;
      const vt = camera.aspect < 1; monstruo.position.set((vt ? 0 : -0.75) + Math.sin(t * 1.1) * 0.3, Math.abs(Math.sin(t * 4.6)) * 0.16 + 0.1, 4.4 - cerca * 1.5); const e = 1.45 + cerca * 0.1; monstruo.scale.set(e * (1 + Math.sin(t * 9) * 0.03), e * (1 - Math.sin(t * 9) * 0.05), e); monstruo.rotation.set(-0.08 - cerca * 0.12, Math.PI, Math.sin(t * 2.3) * 0.07);
      const b0 = monstruo.getObjectByName('brazo0'), b1 = monstruo.getObjectByName('brazo1'); b0.rotation.set(-0.3 + br * 0.35 - cerca * 0.5, -0.15, 0); b1.rotation.set(-0.3 - br * 0.35 - cerca * 0.5, 0.15, 0);
    } else if (monstruo) {   /* se asoma desde abajo; al acercarse crece, sube y estira las garras hacia los talones */
      /* Nunca tapa al corredor: los ojos quedan bajo la línea cámara → pies (y = 0,6·z, cámara en y 4,2, z 7); solo las puntas de la cresta asoman */
      monstruo.visible = true; const e = 0.62 + o * 0.12, br = Math.sin(t * 4.2), Z = 3.6 - o * 1.4;
      const Y = Math.min(0, 0.6 * (Z + 0.5 * e) - 2.25 * e) - 0.1 + Math.abs(Math.sin(t * 5)) * 0.06;
      monstruo.position.set(Math.sin(t * 1.3) * 0.2, Y, Z);
      monstruo.scale.set(e * (1 + Math.sin(t * 6) * 0.03), e * (1 - Math.sin(t * 6) * 0.05), e); monstruo.rotation.z = Math.sin(t * 1.3) * 0.05;
      const b0 = monstruo.getObjectByName('brazo0'), b1 = monstruo.getObjectByName('brazo1');
      b0.rotation.set(-0.15 + br * 0.3 - o * 0.25, -0.15 + br * 0.1, 0); b1.rotation.set(-0.15 - br * 0.3 - o * 0.25, 0.15 + br * 0.1, 0);
    } else for (let i = 0; i < NB; i++) { const u = (i % 16) / 15, f = Math.floor(i / 16), x = -3.6 + u * 7.2, a = Math.sin(t * 5 + i * 1.7); D.position.set(x, -0.05 + f * (0.26 + o * 0.2) + a * 0.12 + o * 0.75, zo + f * 0.45 + Math.sin(t * 3 + i) * 0.12); D.rotation.set(0, 0, 0); const e = 0.75 + 0.28 * Math.sin(i * 2.3) + a * 0.1; D.scale.set(e * (0.8 + o * 0.25), e * (0.6 + o * 0.5), e * 0.7); D.updateMatrix(); gota.setMatrixAt(i, D.matrix); } gota.instanceMatrix.needsUpdate = true;
    etiq.forEach((g, i) => { const u = (t * 0.7 + i / 6) % 1; const ex = -3 + i * 1.2 + Math.sin(t * 2 + i) * 0.2, sep = ex - c.x; g.position.set(c.x + (sep < 0 ? Math.min(sep, -1.15) : Math.max(sep, 1.15)),   /* las etiquetas no tapan al corredor */ 0.4 + o * 0.6 + Math.sin(u * Math.PI) * (0.5 + o * 0.7), zo - 0.2 - u * 0.6); g.rotation.set(0, Math.sin(t * 2 + i) * 0.5, Math.sin(t * 3 + i * 2) * 0.4); });

    /* Tormenta: menos luz, niebla gris, calle brillante de mojada y lluvia (en equipos lentos, menos gotas) */
    const kL = v.lluvia || 0, fl = v.flash || 0, vi = v.viento || 0;
    if (!v.portada && v.hora != null && zonaActual >= 0) expBase = tarde.mover(dt, zonaActual, v.hora, nivelG);
    {
      hemi.intensity = luzBase.hemi * (1 - 0.5 * kL) + fl * 1.6; sol.intensity = luzBase.sol * (1 - 0.78 * kL) + fl * 2.2; R.toneMappingExposure = expBase * (1 - 0.22 * kL) + fl * 0.4;
      scene.fog.color.copy(luzBase.niebla).lerp(GRIS, 0.62 * kL); if (nivelG < 4) { scene.fog.near = luzBase.near * (1 - 0.35 * kL); scene.fog.far = luzBase.far * (1 - 0.3 * kL); }
      calle.roughness = 0.78 - 0.42 * kL; calle.metalness = 0.28 * kL;
    }
    tormentaK = Math.max(kL, fl);
    gotas.visible = kL > 0.02;
    if (gotas.visible) { const n = Math.floor((nivelG >= 3 ? 260 : NL) * kL), avanza = (c.vel || 10) * dt; gotas.count = n;
      for (let i = 0; i < n; i++) { const g = gv[i]; g.y -= 26 * g.v * dt; g.z += avanza; g.x += vi * 9 * dt;
        if (g.y < 0 || g.z > 8 || Math.abs(g.x) > 13) { g.y = 9 + Math.random() * 6; g.z = -48 + Math.random() * 50; g.x = (Math.random() - 0.5) * 24 - vi * 4; }
        D.position.set(g.x, g.y, g.z); D.rotation.set(0.12, 0, -vi * 0.45); D.scale.set(1, 1, 1); D.updateMatrix(); gotas.setMatrixAt(i, D.matrix); }
      gotas.instanceMatrix.needsUpdate = true; gotas.material.opacity = 0.6 * Math.min(1, kL * 1.4); }

    /* Partículas */
    for (let i = 0; i < NP; i++) { const p = pv[i]; if (p.v > 0) { p.v -= dt; p.vy -= 11 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; D.position.set(p.x, p.y, p.z); D.rotation.set(t * 5 + i, i, 0); D.scale.setScalar(Math.max(0, p.v) * 1.8); } else D.scale.setScalar(0); D.updateMatrix(); parts.setMatrixAt(i, D.matrix); } parts.instanceMatrix.needsUpdate = true;

    dibujarCompaneros(v.portada ? null : v.companeros, t);

    /* Cámara */
    const vert = camera.aspect < 1, k = Math.min(1, dt * 7); let cx, cy, cz, mx, my, mz;
    if (v.portada) { const a = 0.42 + Math.sin(t * 0.25) * 0.14; cx = vert ? 0.5 : 0.2 - a * 1.4; cy = vert ? 2 : 1.7; cz = vert ? -7.6 : -4.5; mx = vert ? 0 : 1.25; my = vert ? -0.8 : 1.35; mz = 1.5; }
    else if (v.llegada) {   /* meta: la cámara gira hasta verlo de frente celebrando */
      const a = Math.min(1, v.llegadaT / 2.4), e = a * a * (3 - 2 * a), ang = e * (Math.PI - 0.55), Rr = mezclar(5.9, vert ? 5.2 : 4.6, e);
      cx = c.x + Math.sin(ang) * Rr * (vert ? 0.5 : 1); cz = Math.cos(ang) * Rr; cy = mezclar(3.75, 1.9, e); mx = c.x + (vert ? 0 : mezclar(0, -0.9, e)); my = mezclar(1.45, 1.15, e); mz = mezclar(-7.5, 0, e); }
    else if (v.estacion) {   /* estación: sigue detrás y se corre a un lado para dejar sitio a la pregunta */
      if (vert) { cx = c.x * 0.85; cy = 4.3; cz = 6.4; mx = c.x * 0.9; my = -0.9; mz = -1.5; }
      else { cx = c.x + 1.5; cy = 2.6; cz = 5; mx = c.x + 2.6; my = 1.3; mz = -6; } }
    else { cx = c.x * (vert ? 0.85 : 0.72); cy = (vert ? 4.5 : 3.75) + c.y * 0.5; cz = vert ? 7.6 : 5.9; mx = c.x * (vert ? 0.92 : 0.8); my = 1.45 + c.y * 0.45; mz = -7.5; }
    const modo = v.portada ? 1 : 0;
    if (!camaraLista || modo !== cam.modo) { Object.assign(cam, { x: cx, y: cy, z: cz, mx, my, mz, modo }); camaraLista = true; }
    else { const f = v.llegada ? Math.min(1, dt * 9) : v.estacion || v.quieto ? k * 0.4 : null;
      for (const [a, b] of [['x', cx], ['y', cy], ['z', cz], ['mx', mx], ['my', my], ['mz', mz]]) cam[a] += (b - cam[a]) * (f ?? (a === 'y' || a === 'my' ? k * 0.8 : Math.min(1, k * 1.4))); }
    const s = (v.sacudir || 0) * 0.35; camera.position.set(cam.x + Math.sin(t * 61) * s, cam.y + Math.sin(t * 47) * s, cam.z); camera.lookAt(cam.mx, cam.my, cam.mz); relleno.position.set(camera.position.x, camera.position.y + 2, camera.position.z); relleno.target.position.set(c.x, 1, 0);   /* el relleno sale de la cámara: el corredor se lee de frente y de espalda */
    movi.cuadro(v, dt); movi.dibujar(() => R.render(scene, camera));
  }
  /* Compañeros de la sala: siluetas translúcidas (formas compartidas, sin sombra) con su nombre encima */
  const FANT = [], gCuerpo = new THREE.CapsuleGeometry(0.27, 0.5, 4, 10), gCabeza = new THREE.SphereGeometry(0.27, 14, 10), gPierna = new THREE.CapsuleGeometry(0.1, 0.42, 3, 6);
  gPierna.translate(0, -0.26, 0);
  function fantasma() {
    const mat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.15 });
    const g = new THREE.Group(), cuerpo = new THREE.Mesh(gCuerpo, mat), cabeza = new THREE.Mesh(gCabeza, mat), p0 = new THREE.Mesh(gPierna, mat), p1 = new THREE.Mesh(gPierna, mat);
    cuerpo.position.y = 1.05; cabeza.position.y = 1.72; p0.position.set(-0.12, 0.66, 0); p1.position.set(0.12, 0.66, 0); g.add(cuerpo, cabeza, p0, p1);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const nombre = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); nombre.scale.set(1.6, 0.4, 1); nombre.position.y = 2.35; g.add(nombre);
    g.visible = false; scene.add(g);
    return { g, mat, p0, p1, cv, tx, quien: '' };
  }
  function pintarNombre(f, texto, color) {
    const x = f.cv.getContext('2d'); x.clearRect(0, 0, 256, 64); x.font = '800 30px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = Math.min(250, x.measureText(texto).width + 28); x.fillStyle = 'rgba(20,35,61,.72)'; x.beginPath(); x.roundRect(128 - w / 2, 8, w, 48, 22); x.fill();
    x.fillStyle = color; x.fillText(texto, 128, 33); f.tx.needsUpdate = true;
  }
  function dibujarCompaneros(lista, t) {
    lista = lista || [];
    while (FANT.length < lista.length) FANT.push(fantasma());
    FANT.forEach((f, i) => {
      const c = lista[i]; f.g.visible = !!c; if (!c) return;
      if (f.quien !== c.id) { f.quien = c.id; f.mat.color.set(c.color); f.mat.emissive.set(c.color); pintarNombre(f, c.nombre, '#ffffff'); }
      const fase = t * 11 + i * 1.3, cerca = Math.max(0, Math.min(1, (c.rel + 6) / 3, 0.25 + Math.abs(c.rel) / 2.5));   /* se desvanece encima del jugador y al quedar atrás */
      f.g.position.set(c.x, Math.abs(Math.sin(fase)) * 0.12, -c.rel); f.mat.opacity = 0.55 * cerca;
      f.p0.rotation.x = Math.sin(fase) * 0.8; f.p1.rotation.x = -Math.sin(fase) * 0.8;
    });
  }
  function mezclar(a, b, t) { return a + (b - a) * t; }
  function limpiar() { for (const [, g] of usados) soltar(g); usados.clear(); volando.length = 0; }
  /* Equipos lentos: primero baja la resolución, luego las sombras */
  /* Calidad: se recuerda en el equipo; sin tarjeta gráfica se empieza en la más liviana */
  let nivelG = 0; const guardada = +localStorage.getItem(LS + 'calidad') || 0;
  let gpu = ''; try { const g = R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) {}
  const inicial = /swiftshader|llvmpipe|software|basic render/i.test(gpu) ? 4 : guardada;
  function aliviar() { nivelG++; if (nivelG === 1) escala = Math.min(escala, 1); else if (nivelG === 2) { sol.shadow.mapSize.set(1024, 1024); sol.shadow.map?.dispose(); sol.shadow.map = null; escala = 0.8; } else if (nivelG === 3) { R.shadowMap.enabled = false; sol.castShadow = false; escala = 0.7; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
    else if (nivelG === 4) { scene.fog.near = 30; scene.fog.far = 105; camera.far = 120; camera.updateProjectionMatrix(); escala = 0.6; }
    else { nivelG = 4; return false; }
    try { localStorage.setItem(LS + 'calidad', String(nivelG)); } catch (e) {} ajustar(); return true; }
  while (nivelG < inicial && aliviar());
  ponerZona(0);
  return { corredorVisible: () => cor.raiz.visible, movi, ponerZona, zona: () => zonaActual, dibujar, chispas, limpiar, aliviar, info: () => ({ llamadas: R.info.render.calls, triangulos: R.info.render.triangles, nivelG, escala, gpu }), compilar: () => R.compile(scene, camera) };
}
