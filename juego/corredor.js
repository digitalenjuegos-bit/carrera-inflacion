/* Personaje propio: un niño del barrio (unos 10 años), pelo castaño despeinado, chaqueta con capucha abierta
   sobre un buzo gris, pantalón gris con basta doblada, zapatillas de lona y su mochila-alcancía.
   Proporciones de niño: cabeza grande, torso y piernas cortos, ojos grandes.
   Esqueleto articulado y animado por fórmulas. Un contorno de luz suave (rim) lo despega del fondo en todas las zonas. */
import * as THREE from 'three';
import { Pieza, GEO, MAT, redonda } from './piezas.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
/* Modelo hecho en Blender (modelos/nino.py → juego/nino.glb). Si no carga, queda el niño armado en código */
const URL_NINO = new URL('./nino.glb', import.meta.url).href;

const C = { piel: '#f0b48a', piel2: '#d8906c', chaq: '#c4482b', chaq2: '#9c351d', gris: '#7d7772', gris2: '#5f5a56', pant: '#5b6470', pant2: '#4b535e',
  lona: '#bf452f', blanco: '#f4f0e8', suela: '#ddd2c1', pelo: '#7a4527', pelo2: '#5c321b', ceja: '#4e2a16', moch: '#1f9e94', moch2: '#167a71' };
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 16);
const mezcla = (a, b, t) => a + (b - a) * t;
const ESF = new THREE.SphereGeometry(0.5, 20, 14);   /* esfera suave para cara y pelo */
const MECHON = new THREE.SphereGeometry(0.5, 9, 7); MECHON.translate(0, 0.18, 0);   /* mechón: gota blanda, más gruesa en la raíz */
{ const p = MECHON.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 - Math.max(0, y) * 1.1; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } MECHON.computeVertexNormals(); }
const MONEDA = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3();
/* rotación que apunta la punta de un mechón hacia d */
const hacia = (x, y, z) => { _q.setFromUnitVectors(_a, _d.set(x, y, z).normalize()); _e.setFromQuaternion(_q); return [_e.x, _e.y, _e.z]; };

/* Contorno de luz: más fuerte de noche (lo ajusta la escena al cambiar de zona) */
export const contorno = { value: new THREE.Color('#dcecff').multiplyScalar(0.35) };
const conRim = {};
function materialRim(base) {
  if (conRim[base.name]) return conRim[base.name];
  const m = base.clone(), antes = base.onBeforeCompile;
  m.onBeforeCompile = s => { antes.call(m, s); s.uniforms.contorno = contorno;
    s.fragmentShader = 'uniform vec3 contorno;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += contorno * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'rim-' + base.name; return (conRim[base.name] = m);
}

export function crearCorredor() {
  const raiz = new THREE.Group(), cuerpo = new THREE.Group(); raiz.add(cuerpo);
  const H = (padre, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; };
  const vestidos = new Map(), vestir = (nodo, f) => { const P = new Pieza(); f(P); const g = P.hacer(); nodo.add(g); if (!vestidos.has(nodo)) vestidos.set(nodo, []); vestidos.get(nodo).push(g); return g; };
  const cadera = H(cuerpo, 0, 0.7, 0), tronco = H(cadera, 0, 0.04, 0), cabeza = H(tronco, 0, 0.5, -0.02), mochila = H(tronco, 0, 0.25, 0.2);
  const cara = H(cabeza, 0, -0.02, 0); cara.scale.setScalar(1.3);   /* cabeza de niño: grande, se lee bien desde atrás */
  const ojos = H(cara, 0, 0.19, -0.143); ojos.scale.set(1.05, 1.15, 0.9);

  vestir(cadera, P => { P.add(ESF, C.pant, [0, 0, 0], [0.35, 0.25, 0.27]); P.add(new THREE.TorusGeometry(0.17, 0.025, 8, 26), C.gris2, [0, 0.07, 0], [1, 0.78, 1], [Math.PI / 2, 0, 0]); });
  vestir(tronco, P => {
    const perfil = [[0.0, -0.06], [0.19, -0.05], [0.2, 0.02], [0.185, 0.12], [0.198, 0.28], [0.215, 0.4], [0.2, 0.5], [0.13, 0.57], [0.075, 0.6]].map(a => new THREE.Vector2(...a));
    P.add(new THREE.LatheGeometry(perfil, 28), C.chaq, [0, 0, 0], [1, 1, 0.74]);   /* chaqueta */
    P.add(new THREE.TorusGeometry(0.19, 0.03, 8, 26), C.chaq2, [0, -0.04, 0], [1, 0.76, 1], [Math.PI / 2, 0, 0]);   /* basta de la chaqueta */
    /* abierta adelante: se ve el buzo gris con sus cordones, y los bordes blancos del cierre */
    P.add(redonda(0.16, 0.5, 0.03, 0.01, 2), C.gris, [0, 0.27, -0.152]);
    P.add(redonda(0.16, 0.05, 0.022, 0.01, 2), C.gris2, [0, -0.01, -0.143]);
    for (const s of [-1, 1]) {
      P.add(redonda(0.024, 0.52, 0.018, 0.007, 2), C.blanco, [s * 0.09, 0.26, -0.16], 1, [0, s * 0.3, 0]);
      P.add(GEO.cil6, C.blanco, [s * 0.04, 0.45, -0.17], [0.014, 0.16, 0.014], [0.1, 0, s * 0.05]); P.add(GEO.esfB, C.gris2, [s * 0.042, 0.365, -0.172], 0.024);   /* cordones */
      P.add(redonda(0.012, 0.13, 0.012, 0.005, 2), C.chaq2, [s * 0.15, 0.1, -0.125], 1, [0.05, s * 0.35, s * 0.45]);   /* bolsillos */
      P.add(new THREE.TorusGeometry(0.17, 0.024, 6, 14, Math.PI), C.moch2, [s * 0.13, 0.36, 0.05], [1, 1.1, 1], [0, Math.PI / 2, 0]);   /* tirante por el hombro… */
      P.add(redonda(0.04, 0.26, 0.014, 0.006, 2), C.moch2, [s * 0.155, 0.35, -0.128], 1, [0.1, s * 0.25, s * 0.08]);   /* …y por el pecho */
      P.add(cap(0.09, 0.02), C.chaq, [s * 0.2, 0.455, 0], 1, [0, 0, 1.2]);
    }
    /* capucha de la chaqueta caída sobre la espalda, con su forro gris */
    P.add(new THREE.TorusGeometry(0.115, 0.05, 10, 22), C.chaq, [0, 0.565, 0.02], [1.15, 1, 1], [Math.PI / 2 - 0.25, 0, 0]);
    P.add(ESF, C.chaq, [0, 0.53, 0.14], [0.3, 0.18, 0.14], [0.5, 0, 0]); P.add(ESF, C.gris2, [0, 0.555, 0.125], [0.2, 0.1, 0.08], [0.5, 0, 0]);
  }).scale.set(0.96, 0.8, 1.02);   /* torso corto de niño */
  vestir(mochila, P => {   /* mochila-alcancía: va en su propio nodo para rebotar al correr */
    P.add(redonda(0.34, 0.42, 0.18, 0.08, 4), C.moch, [0, 0, 0]); P.add(redonda(0.26, 0.2, 0.09, 0.04, 3), C.moch2, [0, -0.09, 0.1]);
    P.add(MONEDA, '#ffd23f', [0, 0.12, 0.095], [0.15, 0.03, 0.15], [Math.PI / 2, 0, 0], 'brillo'); P.add(new THREE.TorusGeometry(0.06, 0.008, 6, 28), '#e0a91c', [0, 0.12, 0.112], 1, null, 'brillo'); P.caja('#0d3f3a', [0, 0.215, 0], [0.15, 0.02, 0.035]);
    P.add(GEO.toro, C.moch2, [0, 0.225, 0], [0.16, 0.16, 0.12], [0, 0, 0]);   /* asa */
    P.caja('#0f4d47', [0, 0.045, 0.1], [0.29, 0.012, 0.012]);   /* cierre */
    for (const s of [-1, 1]) P.caja('#ffffff', [s * 0.11, -0.09, 0.148], [0.018, 0.2, 0.012], null, 'luz');
  }).scale.setScalar(0.9);
  vestir(cara, P => {
    P.add(GEO.cil, C.piel, [0, 0.03, 0], [0.1, 0.14, 0.1]);   /* cuello */
    P.add(ESF, C.piel, [0, 0.2, -0.005], [0.33, 0.35, 0.33]); P.add(ESF, C.piel, [0, 0.13, -0.035], [0.27, 0.21, 0.26]);   /* cara redonda y mentón chico */
    for (const s of [-1, 1]) { P.add(ESF, C.piel, [s * 0.165, 0.18, 0.005], [0.05, 0.09, 0.065]); P.add(GEO.esfB, C.piel2, [s * 0.17, 0.18, 0], [0.024, 0.055, 0.038]); }   /* orejas */
    /* pelo castaño despeinado: una base y mechones que apuntan hacia atrás y hacia un lado */
    P.add(ESF, C.pelo, [0, 0.245, 0.03], [0.37, 0.34, 0.36]); P.add(ESF, C.pelo, [0, 0.15, 0.07], [0.29, 0.2, 0.24]);
    const c0 = [0, 0.225, 0.005], R = 0.152;
    const mechon = (fi, el, dx, dy, dz, r, l, col) => { const o = [Math.cos(el) * Math.sin(fi), Math.sin(el), Math.cos(el) * Math.cos(fi)];
      const d = [o[0] * 0.3 + dx, o[1] * 0.3 + dy, o[2] * 0.3 + dz], n = Math.hypot(...d);
      P.add(MECHON, col, [c0[0] + o[0] * R + d[0] / n * l * 0.3, c0[1] + o[1] * R + d[1] / n * l * 0.3, c0[2] + o[2] * R + d[2] / n * l * 0.3], [r, l, r * 0.62], hacia(...d)); };
    for (let i = 0; i < 10; i++) mechon(i / 10 * Math.PI * 2 + 0.3, 0.7 + ((i * 37) % 7) / 7 * 0.35, 0.15 * Math.sin(i * 2.1), 0.05, 0.95, 0.16, 0.19, i % 3 ? C.pelo : C.pelo2);   /* coronilla peinada hacia atrás */
    for (let k = -2; k <= 2; k++) mechon(Math.PI + k * 0.3, 0.55 + Math.abs(k) * 0.06, 0.85, -0.15, 0.05, 0.14, 0.17, k % 2 ? C.pelo2 : C.pelo);   /* flequillo hacia un lado */
    mechon(Math.PI - 0.25, 0.95, 0.35, 0.45, -0.25, 0.17, 0.17, C.pelo); mechon(Math.PI + 0.35, 0.9, 0.55, 0.35, -0.1, 0.15, 0.16, C.pelo2);   /* jopo */
    for (const s of [-1, 1]) for (const k of [0, 1]) mechon(s * (Math.PI / 2 + 0.35 - k * 0.6), 0.3, 0, -0.85, 0.35, 0.1, 0.15, k ? C.pelo2 : C.pelo);   /* sobre las orejas */
    for (const k of [-1, 0, 1]) mechon(k * 0.5, 0.15, k * 0.2, -0.9, 0.4, 0.15, 0.12, C.pelo2);   /* nuca */
    for (const s of [-1, 1]) {   /* cejas gruesas y arqueadas */
      P.add(new THREE.TorusGeometry(0.06, 0.017, 7, 16, Math.PI * 0.72), C.ceja, [s * 0.07, 0.212, -0.158], [1, 0.6, 0.6], [0.3, 0, Math.PI * 0.14 + (s > 0 ? -0.08 : 0.08)]);
      P.add(GEO.esfB, '#ec9f86', [s * 0.105, 0.13, -0.133], [0.05, 0.028, 0.026]);   /* mejillas */
    }
    P.add(ESF, '#e8937a', [0, 0.148, -0.176], [0.062, 0.05, 0.056]);   /* nariz redonda */
    P.add(new THREE.TorusGeometry(0.046, 0.009, 6, 16, Math.PI * 0.8), '#9a4434', [0.012, 0.112, -0.154], [1, 0.9, 0.45], [0.35, 0, Math.PI * 1.1 + 0.05]);   /* sonrisa de medio lado */
  });
  vestir(ojos, P => { for (const s of [-1, 1]) {
    P.add(ESF, '#ffffff', [s * 0.066, 0, 0], [0.082, 0.096, 0.05]);
    P.add(ESF, '#7a4320', [s * 0.064, -0.006, -0.02], [0.058, 0.066, 0.03], null, 'brillo');
    P.add(GEO.esfB, '#1c0f08', [s * 0.064, -0.006, -0.03], [0.028, 0.032, 0.02], null, 'brillo');
    P.add(GEO.esfB, '#ffffff', [s * 0.054, 0.012, -0.036], 0.017, null, 'luz');
    P.add(new THREE.TorusGeometry(0.044, 0.007, 5, 14, Math.PI * 0.8), '#3a2012', [s * 0.066, 0.004, -0.018], [1, 1, 0.5], [0, 0, Math.PI * 0.1]); } });   /* párpado */

  const brazos = [-1, 1].map(s => { const h = H(tronco, s * 0.225, 0.37, 0), c = H(h, 0, -0.215, 0);
    vestir(h, P => { P.add(cap(0.07, 0.2), C.chaq, [0, -0.13, 0]); P.add(ESF, C.chaq, [0, -0.27, 0], 0.125); }).scale.set(1.08, 0.8, 1.08);
    vestir(c, P => { P.add(cap(0.062, 0.16), C.chaq, [0, -0.1, 0]); P.add(GEO.cil, C.chaq2, [0, -0.205, 0], [0.13, 0.06, 0.13]);   /* puño acanalado */
      P.add(ESF, C.piel, [0, -0.27, 0], [0.095, 0.115, 0.105]); P.add(GEO.esfB, C.piel, [-s * 0.035, -0.25, -0.045], [0.04, 0.06, 0.04]); }).scale.set(1.06, 0.85, 1.06);   /* puño y pulgar */
    return { s, h, c }; });
  /* imán del subsidio en la mano derecha: aparece al tomarlo, las monedas vuelan hacia él */
  const iman = H(brazos[1].c, 0, -0.27, -0.01), puntaIman = H(iman, 0, -0.24, 0);
  vestir(iman, P => {
    P.add(new THREE.TorusGeometry(0.075, 0.03, 8, 20, Math.PI), '#e8323c', [0, -0.055, 0], 1, null, 'brillo');
    for (const s of [-1, 1]) { P.add(GEO.cil, '#e8323c', [s * 0.075, -0.11, 0], [0.06, 0.11, 0.06], null, 'brillo'); P.add(GEO.cil, '#dfe4ea', [s * 0.075, -0.19, 0], [0.062, 0.05, 0.062], null, 'brillo'); }
    P.add(GEO.cil, '#ffffff', [0, -0.025, 0], [0.03, 0.02, 0.03], null, 'luz');
  });
  iman.scale.setScalar(0.001); iman.visible = false;
  const piernas = [-1, 1].map(s => { const m = H(cadera, s * 0.095, -0.03, 0), r = H(m, 0, -0.31, 0), p = H(r, 0, -0.3, 0);
    vestir(m, P => { P.add(cap(0.092, 0.28), C.pant, [0, -0.2, 0]); P.caja(C.pant2, [s * 0.09, -0.2, 0], [0.008, 0.4, 0.03]); }).scale.set(1.05, 0.78, 1.05);
    vestir(r, P => { P.add(ESF, C.pant, [0, 0, 0], 0.16); P.add(cap(0.076, 0.2), C.pant, [0, -0.13, 0]);
      P.add(new THREE.TorusGeometry(0.075, 0.03, 8, 20), C.pant2, [0, -0.255, 0], [1, 1, 1.4], [Math.PI / 2, 0, 0]);   /* basta doblada */
      P.add(GEO.cil, C.blanco, [0, -0.315, 0], [0.09, 0.07, 0.09]); }).scale.set(1.05, 0.81, 1.05);
    vestir(p, P => {   /* zapatilla de lona: capellada roja, puntera y suela blancas, cordones blancos */
      const y = 0.012;
      P.add(redonda(0.13, 0.12, 0.25, 0.05, 4), C.lona, [0, y - 0.005, -0.045]); P.add(ESF, C.blanco, [0, y - 0.035, -0.165], [0.135, 0.1, 0.13]);
      P.add(redonda(0.075, 0.05, 0.12, 0.02, 2), C.lona, [0, y + 0.06, -0.08], 1, [0.35, 0, 0]);
      for (let k = 0; k < 3; k++) P.caja(C.blanco, [0, y + 0.052 - k * 0.014, -0.05 - k * 0.038], [0.088, 0.013, 0.017], [0.35, 0, 0]);
      P.add(new THREE.TorusGeometry(0.03, 0.008, 5, 10), C.blanco, [s * 0.03, y + 0.085, -0.06], 1, [0.3, 0.6 * s, 0]);   /* lazo */
      P.add(redonda(0.142, 0.06, 0.315, 0.02, 3), C.blanco, [0, y - 0.07, -0.06]); P.add(redonda(0.145, 0.02, 0.32, 0.01, 2), C.suela, [0, y - 0.1, -0.06]);
      P.add(redonda(0.144, 0.012, 0.318, 0.004, 2), C.lona, [0, y - 0.055, -0.06]);   /* línea de color en la suela */
      P.caja(C.lona, [0, y + 0.04, 0.078], [0.05, 0.07, 0.02]);   /* talón */
    });
    return { s, m, r, p }; });
  raiz.traverse(o => { if (o.isMesh) o.material = materialRim(o.material); });
  /* Cambia las piezas en código por las de Blender, articulación por articulación */
  const nodos = { cadera, tronco, cara, ojos, mochila };
  brazos.forEach(({ h, c }, i) => { nodos['h' + i] = h; nodos['c' + i] = c; }); piernas.forEach(({ m, r, p }, i) => { nodos['m' + i] = m; nodos['r' + i] = r; nodos['p' + i] = p; });
  const cargado = new Promise(listo => new GLTFLoader().load(URL_NINO, gltf => {
    const rgb = geo => { const c = geo.attributes.color; if (c && c.itemSize === 4) {   /* Blender exporta RGBA: los materiales del juego esperan RGB */
      const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); } return geo; };
    const piezas = {}; gltf.scene.traverse(o => { if (!o.isMesh) return; const [g, mat] = o.name.split('__'); (piezas[g] ||= []).push([rgb(o.geometry), mat]); });
    for (const g in piezas) { const nodo = nodos[g]; if (!nodo) continue;
      for (const v of vestidos.get(nodo) || []) nodo.remove(v);
      const porMat = {}; for (const [geo, mat] of piezas[g]) (porMat[mat] ||= []).push(geo);   /* una malla por material: menos llamadas de dibujo */
      for (const mat in porMat) { const geo = porMat[mat].length > 1 ? mergeGeometries(porMat[mat].map(x => x.index ? x.toNonIndexed() : x)) : porMat[mat][0];
        const m = new THREE.Mesh(geo, materialRim(MAT[mat] || MAT.mate)); m.castShadow = mat === 'mate' && g !== 'ojos'; m.receiveShadow = mat === 'mate'; nodo.add(m); } }
    listo(true); }, undefined, () => listo(false)));

  let fase = 0, parpado = 2.5; const pose = { corre: 1, salta: 0, agacha: 0, golpe: 0, iman: 0, festeja: 0 };
  /* e = { vel, enSuelo, vy, agacha, golpe (0–1), lado (velocidad lateral), quieto, iman, festeja } */
  function animar(dt, e) {
    const ir = (k, v, r = 12) => { pose[k] += (v - pose[k]) * Math.min(1, r * dt); };
    ir('agacha', e.agacha ? 1 : 0, 18); ir('salta', !e.enSuelo && !e.agacha ? 1 : 0, 14); ir('golpe', e.golpe ? 1 : 0, 10); ir('corre', e.quieto ? 0 : 1, 6); ir('iman', e.iman ? 1 : 0, 9); ir('festeja', e.festeja ? 1 : 0, 5);
    fase += dt * (e.quieto ? 0 : Math.min(17, 6.5 + e.vel * 0.5)); const t = performance.now() / 1000;
    const { salta: S, agacha: A, corre: R, golpe: B, iman: I, festeja: F } = pose, s = Math.sin(fase), bote = Math.abs(Math.cos(fase));
    cadera.position.y = mezcla(mezcla(0.69 + Math.sin(t * 2) * 0.006, 0.65 + bote * 0.09, R), 0.25, A) + S * 0.02;
    cadera.rotation.set(mezcla(0, 1.05, A), s * 0.16 * R * (1 - A), -s * 0.05 * R);
    tronco.rotation.set(mezcla(-0.02, -0.24, R) * (1 - A) - B * 0.45 + S * 0.08 + A * 0.12, -s * 0.36 * R * (1 - A) * (1 - S * 0.6), s * 0.05 * R);
    cabeza.rotation.set(mezcla(0, 0.16, R) - A * 0.75 + B * 0.3, s * 0.2 * R * (1 - A) - e.lado * 0.03, 0);
    raiz.rotation.z += (-e.lado * 0.022 - raiz.rotation.z) * Math.min(1, 14 * dt); raiz.rotation.y += (-e.lado * 0.035 - raiz.rotation.y) * Math.min(1, 14 * dt);
    /* mochila: rebota a destiempo del paso y se despega un poco al saltar */
    const rb = Math.cos(fase * 2 + 0.9);
    mochila.position.y = 0.25 + rb * 0.018 * R * (1 - A) + S * 0.025; mochila.rotation.x = rb * 0.07 * R * (1 - A) - S * 0.18 + B * 0.2; mochila.position.z = 0.2 + S * 0.02;
    /* parpadeo cada pocos segundos */
    parpado -= dt; if (parpado < -0.12) parpado = 2 + ((t * 7.31) % 1) * 2.5; ojos.scale.y = parpado < 0 ? 0.12 : 1;
    piernas.forEach(({ s: l, m, r, p }) => {
      const f = fase + (l > 0 ? Math.PI : 0), sn = Math.sin(f), cs = Math.cos(f);
      const mc = 0.28 + 0.92 * sn, rc = -(0.22 + 1.5 * Math.pow(Math.max(0, Math.cos(f + 0.45)), 1.15));
      const ms = l > 0 ? 1.35 : -0.35, rs = l > 0 ? -1.5 : -0.95;
      m.rotation.x = mezcla(mezcla(mezcla(0.02, mc, R), ms, S), l > 0 ? 0.55 : 0.15, A); m.rotation.z = -l * 0.03 + A * l * 0.06;
      r.rotation.x = mezcla(mezcla(mezcla(-0.04, rc, R), rs, S), l > 0 ? -0.75 : -0.05, A);
      p.rotation.x = mezcla(mezcla(0, 0.1 - 0.45 * Math.max(0, -sn) + 0.2 * Math.max(0, cs), R), -0.35, S);
    });
    brazos.forEach(({ s: l, h, c }) => {
      const sn = Math.sin(fase + (l > 0 ? 0 : Math.PI)), resp = Math.sin(t * 2 + l) * 0.03;
      h.rotation.x = mezcla(mezcla(mezcla(0.05 + resp, -0.1 + 0.95 * sn, R), l > 0 ? -0.9 : 1.9, S), l > 0 ? -0.9 : -0.5, A) + B * Math.sin(t * 24 + l) * 0.9;
      h.rotation.z = l * mezcla(mezcla(0.1, 0.14, R), 0.55, Math.max(S, A)) + B * l * 1.1;
      c.rotation.x = mezcla(mezcla(0.25, 1.5 + 0.35 * sn, R), 0.6, Math.max(S, A));
      if (l > 0 && I > 0.001) {   /* brazo adelante sosteniendo el imán */
        h.rotation.x = mezcla(h.rotation.x, 2.35 + Math.sin(fase * 2) * 0.06, I); h.rotation.z = mezcla(h.rotation.z, 0.32, I); c.rotation.x = mezcla(c.rotation.x, 0.3, I); }   /* en alto, para que se vea desde atrás */
      if (F > 0.001) {   /* celebración: brazos arriba, saludando */
        h.rotation.x = mezcla(h.rotation.x, 2.75 + Math.sin(t * 9 + l) * 0.18, F); h.rotation.z = l * mezcla(Math.abs(h.rotation.z), 0.45 + Math.sin(t * 9 + l) * 0.12, F); c.rotation.x = mezcla(c.rotation.x, 0.35, F); }
    });
    if (F > 0.001) { cadera.position.y += Math.abs(Math.sin(t * 7)) * 0.1 * F; cabeza.rotation.x -= 0.25 * F; }
    iman.visible = I > 0.01; iman.scale.setScalar(Math.max(0.001, I * 1.55)); iman.rotation.y = Math.sin(t * 3) * 0.15;
  }
  /* dónde está la punta del imán en el mundo (para que las monedas vuelen ahí) */
  const mano = v => { raiz.updateMatrixWorld(true); return puntaIman.getWorldPosition(v); };
  return { raiz, animar, mano, cargado, saludar: () => { } };
}
