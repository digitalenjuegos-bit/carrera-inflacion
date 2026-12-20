/* Personaje propio: corredor del barrio con buzo con capucha, gorra y mochila-alcancía.
   Esqueleto articulado y animado por fórmulas. Un contorno de luz suave (rim) lo despega del fondo en todas las zonas. */
import * as THREE from 'three';
import { Pieza, GEO, MAT, redonda } from './piezas.js';

const C = { piel: '#b5764a', piel2: '#a3653c', buzo: '#ff7a1a', buzo2: '#e45d0c', pant: '#27436b', pant2: '#1f3658', zap: '#ffffff', suela: '#1fc2b2', gorra: '#1fb5a8', gorra2: '#138a80', pelo: '#2a1a14', moch: '#7a3fd0', moch2: '#5b2aa8' };
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 14);
const mezcla = (a, b, t) => a + (b - a) * t;
const ALA = new THREE.CylinderGeometry(0.5, 0.5, 1, 20, 1, false, Math.PI / 2, Math.PI);   /* media luna: visera */
const MONEDA = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
const COPA = new THREE.SphereGeometry(0.5, 22, 10, 0, Math.PI * 2, 0, 1.45);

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
  const vestir = (nodo, f) => { const P = new Pieza(); f(P); const g = P.hacer(); nodo.add(g); return g; };
  const cadera = H(cuerpo, 0, 0.88, 0), tronco = H(cadera, 0, 0.05, 0), cabeza = H(tronco, 0, 0.62, -0.02), mochila = H(tronco, 0, 0.29, 0.22);
  const cara = H(cabeza, 0, 0, 0); cara.scale.setScalar(1.08);   /* cabeza un poco más grande: se lee mejor desde atrás */
  const ojos = H(cara, 0, 0.19, -0.152);

  vestir(cadera, P => { P.add(GEO.esf, C.pant, [0, 0, 0], [0.37, 0.29, 0.28]); });
  vestir(tronco, P => {
    const perfil = [[0.0, -0.06], [0.19, -0.05], [0.2, 0.02], [0.185, 0.12], [0.198, 0.28], [0.215, 0.4], [0.2, 0.5], [0.13, 0.57], [0.075, 0.6]].map(a => new THREE.Vector2(...a));
    P.add(new THREE.LatheGeometry(perfil, 24), C.buzo, [0, 0, 0], [1, 1, 0.74]);
    P.add(new THREE.TorusGeometry(0.188, 0.032, 8, 24), C.buzo2, [0, -0.03, 0], [1, 0.76, 1], [Math.PI / 2, 0, 0]);   /* elástico de abajo */
    P.add(new THREE.TorusGeometry(0.11, 0.05, 8, 18), C.buzo2, [0, 0.565, 0.02], [1.15, 1, 1], [Math.PI / 2 - 0.25, 0, 0]);   /* cuello */
    P.add(GEO.esf, C.buzo2, [0, 0.55, 0.13], [0.27, 0.15, 0.13], [0.5, 0, 0]);   /* capucha caída sobre la espalda */
    P.add(redonda(0.25, 0.11, 0.014, 0.006, 2), '#f06d12', [0, 0.15, -0.138], 1, [0.05, 0, 0]);   /* bolsillo canguro, plano sobre el buzo */
    for (const s of [-1, 1]) P.caja(C.buzo2, [s * 0.125, 0.15, -0.141], [0.01, 0.1, 0.008], [0.05, 0, s * 0.35]);
    for (const s of [-1, 1]) {
      P.add(GEO.cil6, '#fff6ea', [s * 0.045, 0.47, -0.158], [0.014, 0.15, 0.014], [0.1, 0, s * 0.06]); P.add(GEO.esfB, '#fff6ea', [s * 0.05, 0.39, -0.16], 0.026);   /* cordones */
      P.add(new THREE.TorusGeometry(0.17, 0.024, 6, 14, Math.PI), C.moch2, [s * 0.125, 0.36, 0.05], [1, 1.1, 1], [0, Math.PI / 2, 0]);   /* tirante por el hombro… */
      P.add(redonda(0.044, 0.3, 0.014, 0.006, 2), C.moch2, [s * 0.112, 0.33, -0.146], 1, [0.1, 0, s * 0.1]);   /* …y por el pecho */
      P.caja('#c9c3d6', [s * 0.106, 0.25, -0.157], [0.048, 0.026, 0.01], [0.1, 0, s * 0.1], 'brillo');   /* hebilla */
      P.add(cap(0.088, 0.02), C.buzo, [s * 0.2, 0.455, 0], 1, [0, 0, 1.2]);
    }
  });
  vestir(mochila, P => {   /* mochila-alcancía: va en su propio nodo para rebotar al correr */
    P.add(redonda(0.34, 0.42, 0.18, 0.08, 4), C.moch, [0, 0, 0]); P.add(redonda(0.26, 0.2, 0.09, 0.04, 3), C.moch2, [0, -0.09, 0.1]);
    P.add(MONEDA, '#ffd23f', [0, 0.12, 0.095], [0.15, 0.03, 0.15], [Math.PI / 2, 0, 0], 'brillo'); P.add(new THREE.TorusGeometry(0.06, 0.008, 6, 28), '#e0a91c', [0, 0.12, 0.112], 1, null, 'brillo'); P.caja('#2a1650', [0, 0.215, 0], [0.15, 0.02, 0.035]);
    P.add(GEO.toro, C.moch2, [0, 0.225, 0], [0.16, 0.16, 0.12], [0, 0, 0]);   /* asa */
    P.caja('#3a2070', [0, 0.045, 0.1], [0.29, 0.012, 0.012]);   /* cierre */
    for (const s of [-1, 1]) P.caja('#ffffff', [s * 0.11, -0.09, 0.148], [0.018, 0.2, 0.012], null, 'luz');
  });
  vestir(cara, P => {
    P.add(GEO.cil, C.piel, [0, 0.03, 0], [0.12, 0.12, 0.12]);   /* cuello */
    P.add(GEO.esf, C.piel, [0, 0.2, -0.01], [0.33, 0.36, 0.34]); P.add(GEO.esf, C.piel, [0, 0.13, -0.04], [0.26, 0.2, 0.25]);   /* cráneo y mentón */
    P.add(GEO.esf, C.pelo, [0, 0.205, 0.035], [0.345, 0.335, 0.32]); P.add(GEO.esf, C.pelo, [0, 0.15, 0.075], [0.29, 0.19, 0.22]);   /* pelo y nuca */
    for (const s of [-1, 1]) P.caja(C.pelo, [s * 0.158, 0.215, -0.03], [0.03, 0.07, 0.05]);   /* patillas */
    /* gorra: copa, banda, botón y visera con su cara de abajo más oscura */
    P.add(COPA, C.gorra, [0, 0.245, 0.005], [0.372, 0.33, 0.378]); P.add(new THREE.TorusGeometry(0.184, 0.011, 6, 28), C.gorra2, [0, 0.267, 0.005], 1, [Math.PI / 2, 0, 0]);
    P.add(GEO.esfB, C.gorra2, [0, 0.408, 0.005], 0.04);
    P.add(ALA, C.gorra, [0, 0.272, -0.12], [0.34, 0.018, 0.3], [0.17, 0, 0]); P.add(ALA, C.gorra2, [0, 0.262, -0.12], [0.335, 0.008, 0.295], [0.17, 0, 0]);
    P.caja(C.gorra2, [0, 0.29, 0.183], [0.1, 0.028, 0.02]);
    for (const s of [-1, 1]) {
      P.add(GEO.esfB, C.piel, [s * 0.168, 0.185, 0], [0.05, 0.1, 0.07]); P.add(GEO.esfB, C.piel2, [s * 0.172, 0.185, -0.005], [0.025, 0.06, 0.04]);   /* orejas */
      P.caja(C.pelo, [s * 0.068, 0.252, -0.166], [0.08, 0.018, 0.022], [0.15, 0, -s * 0.1]);   /* cejas */
      P.add(GEO.esf, '#bd7350', [s * 0.098, 0.138, -0.128], [0.05, 0.028, 0.03]);   /* mejillas */
    }
    P.add(GEO.esfB, C.piel2, [0, 0.152, -0.178], [0.05, 0.045, 0.05]);   /* nariz */
    P.add(new THREE.TorusGeometry(0.042, 0.011, 6, 14, Math.PI), '#7a3226', [0, 0.116, -0.152], [1, 1, 0.45], [0.35, 0, Math.PI]);   /* sonrisa pegada a la cara */
  });
  vestir(ojos, P => { for (const s of [-1, 1]) {
    P.add(GEO.esf, '#ffffff', [s * 0.066, 0, 0], [0.075, 0.088, 0.05]);
    P.add(GEO.esf, '#3a2414', [s * 0.064, -0.004, -0.02], [0.046, 0.056, 0.03], null, 'brillo');
    P.add(GEO.esfB, '#ffffff', [s * 0.054, 0.012, -0.034], 0.016, null, 'luz'); } });

  const brazos = [-1, 1].map(s => { const h = H(tronco, s * 0.235, 0.46, 0), c = H(h, 0, -0.27, 0);
    vestir(h, P => { P.add(cap(0.068, 0.2), C.buzo, [0, -0.13, 0]); P.add(GEO.esf, C.buzo, [0, -0.27, 0], 0.12); });
    vestir(c, P => { P.add(cap(0.058, 0.17), C.buzo, [0, -0.11, 0]); P.add(GEO.cil, C.buzo2, [0, -0.215, 0], [0.128, 0.055, 0.128]);
      P.add(GEO.esf, C.piel, [0, -0.275, 0], [0.095, 0.115, 0.105]); P.add(GEO.esfB, C.piel, [-s * 0.035, -0.255, -0.045], [0.04, 0.06, 0.04]);   /* puño y pulgar */
      if (s < 0) P.add(GEO.cil, '#1b2540', [0, -0.235, 0], [0.122, 0.03, 0.122], null, 'brillo'); });
    return { s, h, c }; });
  /* imán del subsidio en la mano derecha: aparece al tomarlo, las monedas vuelan hacia él */
  const iman = H(brazos[1].c, 0, -0.31, -0.01), puntaIman = H(iman, 0, -0.24, 0);
  vestir(iman, P => {
    P.add(new THREE.TorusGeometry(0.075, 0.03, 8, 20, Math.PI), '#e8323c', [0, -0.055, 0], 1, null, 'brillo');
    for (const s of [-1, 1]) { P.add(GEO.cil, '#e8323c', [s * 0.075, -0.11, 0], [0.06, 0.11, 0.06], null, 'brillo'); P.add(GEO.cil, '#dfe4ea', [s * 0.075, -0.19, 0], [0.062, 0.05, 0.062], null, 'brillo'); }
    P.add(GEO.cil, '#ffffff', [0, -0.025, 0], [0.03, 0.02, 0.03], null, 'luz');
  });
  iman.scale.setScalar(0.001); iman.visible = false;
  const piernas = [-1, 1].map(s => { const m = H(cadera, s * 0.095, -0.03, 0), r = H(m, 0, -0.4, 0), p = H(r, 0, -0.37, 0);
    vestir(m, P => { P.add(cap(0.09, 0.28), C.pant, [0, -0.2, 0]); P.caja(C.pant2, [s * 0.088, -0.2, 0], [0.008, 0.4, 0.03]); });
    vestir(r, P => { P.add(GEO.esf, C.pant, [0, 0, 0], 0.16); P.add(cap(0.072, 0.22), C.pant, [0, -0.14, 0]); P.add(GEO.cil, '#3b5f93', [0, -0.27, 0], [0.15, 0.06, 0.15]); P.add(GEO.cil, '#ffffff', [0, -0.325, 0], [0.095, 0.08, 0.095]); });
    vestir(p, P => {   /* zapatilla: capellada, puntera redonda, lengüeta, cordones, entresuela y suela */
      const y = 0.012;
      P.add(redonda(0.13, 0.12, 0.25, 0.05, 4), C.zap, [0, y - 0.005, -0.045]); P.add(GEO.esf, C.zap, [0, y - 0.035, -0.165], [0.13, 0.1, 0.13]);
      P.add(redonda(0.075, 0.05, 0.12, 0.02, 2), '#f1ede6', [0, y + 0.06, -0.08], 1, [0.35, 0, 0]);
      for (let k = 0; k < 3; k++) P.caja('#cfd4da', [0, y + 0.052 - k * 0.014, -0.05 - k * 0.038], [0.085, 0.012, 0.016], [0.35, 0, 0]);
      for (const l of [-1, 1]) P.add(redonda(0.012, 0.035, 0.15, 0.01, 2), l === s ? C.buzo : C.suela, [l * 0.066, y - 0.02, -0.06], 1, [0.22, 0, 0]);
      P.add(redonda(0.14, 0.05, 0.31, 0.02, 3), '#f4f1ea', [0, y - 0.065, -0.06]); P.add(redonda(0.143, 0.022, 0.315, 0.01, 2), '#178e84', [0, y - 0.094, -0.06]);
      P.caja(C.suela, [0, y + 0.04, 0.078], [0.05, 0.07, 0.02]);   /* talón */
    });
    return { s, m, r, p }; });
  raiz.traverse(o => { if (o.isMesh) o.material = materialRim(o.material); });

  let fase = 0, parpado = 2.5; const pose = { corre: 1, salta: 0, agacha: 0, golpe: 0, iman: 0, festeja: 0 };
  /* e = { vel, enSuelo, vy, agacha, golpe (0–1), lado (velocidad lateral), quieto, iman, festeja } */
  function animar(dt, e) {
    const ir = (k, v, r = 12) => { pose[k] += (v - pose[k]) * Math.min(1, r * dt); };
    ir('agacha', e.agacha ? 1 : 0, 18); ir('salta', !e.enSuelo && !e.agacha ? 1 : 0, 14); ir('golpe', e.golpe ? 1 : 0, 10); ir('corre', e.quieto ? 0 : 1, 6); ir('iman', e.iman ? 1 : 0, 9); ir('festeja', e.festeja ? 1 : 0, 5);
    fase += dt * (e.quieto ? 0 : Math.min(17, 6.5 + e.vel * 0.5)); const t = performance.now() / 1000;
    const { salta: S, agacha: A, corre: R, golpe: B, iman: I, festeja: F } = pose, s = Math.sin(fase), bote = Math.abs(Math.cos(fase));
    cadera.position.y = mezcla(mezcla(0.87 + Math.sin(t * 2) * 0.006, 0.82 + bote * 0.11, R), 0.3, A) + S * 0.02;
    cadera.rotation.set(mezcla(0, 1.05, A), s * 0.16 * R * (1 - A), -s * 0.05 * R);
    tronco.rotation.set(mezcla(-0.02, -0.24, R) * (1 - A) - B * 0.45 + S * 0.08 + A * 0.12, -s * 0.36 * R * (1 - A) * (1 - S * 0.6), s * 0.05 * R);
    cabeza.rotation.set(mezcla(0, 0.16, R) - A * 0.75 + B * 0.3, s * 0.2 * R * (1 - A) - e.lado * 0.03, 0);
    raiz.rotation.z += (-e.lado * 0.022 - raiz.rotation.z) * Math.min(1, 14 * dt); raiz.rotation.y += (-e.lado * 0.035 - raiz.rotation.y) * Math.min(1, 14 * dt);
    /* mochila: rebota a destiempo del paso y se despega un poco al saltar */
    const rb = Math.cos(fase * 2 + 0.9);
    mochila.position.y = 0.29 + rb * 0.018 * R * (1 - A) + S * 0.025; mochila.rotation.x = rb * 0.07 * R * (1 - A) - S * 0.18 + B * 0.2; mochila.position.z = 0.22 + S * 0.02;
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
    if (F > 0.001) { cadera.position.y += Math.abs(Math.sin(t * 7)) * 0.12 * F; cabeza.rotation.x -= 0.25 * F; }
    iman.visible = I > 0.01; iman.scale.setScalar(Math.max(0.001, I * 1.55)); iman.rotation.y = Math.sin(t * 3) * 0.15;
  }
  /* dónde está la punta del imán en el mundo (para que las monedas vuelen ahí) */
  const mano = v => { raiz.updateMatrixWorld(true); return puntaIman.getWorldPosition(v); };
  return { raiz, animar, mano, saludar: () => { } };
}
