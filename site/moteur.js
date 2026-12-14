/* Animations du site : les personnages parcourent des workflows.
   Les scènes (blocs, trajets, textes) se règlent dans scenes.js. */
window.creerScene = function (cv, cfg) {
const g = cv.getContext('2d');

/* ---------- Réglages ---------- */
const AMBRE = '#f5b74f', BOIS = '#c98a45', BOIS_F = '#75491f';
const DUREE = cfg.duree, ECH = .42, C = 92;             // boucle (s), taille des personnages, côté d'un bloc
const bloc = (x, y, icone, nom, plus = {}) => ({ x, y, w: plus.large ? 260 : C, h: C, icone, nom, ...plus });
const N = {};
for (const id in cfg.blocs) N[id] = bloc(...cfg.blocs[id]);
const ICONES = {
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M22 7l-10 7L2 7',
  robot: 'M12 8V4H8 M6 8h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z M9 13v2 M15 13v2 M2 14h2 M20 14h2',
  choix: 'M12 3v18 M5 5h12l3 2.500-3 2.500H5z M19 12H7l-3 2.500L7 17h12z',
  agenda: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M16 2v4 M8 2v4 M3 10h18 M9 16l2 2 4-4',
  devis: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h5',
  facture: 'M5 2v20l2.300-1.500L9.600 22l2.400-1.500 2.400 1.500 2.300-1.500L19 22V2l-2.300 1.500L14.400 2 12 3.500 9.600 2 7.300 3.500z M9 8h6 M9 12h6 M9 16h3',
  envoi: 'M22 2L11 13 M22 2l-7 20-4-9-9-4z',
  clients: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.900 M16 3.100a4 4 0 0 1 0 7.800',
  signe: 'M3 21h18 M15.500 3.500a2.100 2.100 0 0 1 3 3L8 17l-4 1 1-4z',
  cloche: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9 M13.700 21a2 2 0 0 1-3.400 0',
  appel: 'M22 16.900v3a2 2 0 0 1-2.200 2 19.800 19.800 0 0 1-8.600-3.100 19.500 19.500 0 0 1-6-6A19.800 19.800 0 0 1 2.100 4.200 2 2 0 0 1 4.100 2h3a2 2 0 0 1 2 1.700c.1 1 .4 1.900.7 2.800a2 2 0 0 1-.5 2.100L8.100 9.900a16 16 0 0 0 6 6l1.300-1.300a2 2 0 0 1 2.100-.4c.9.300 1.800.6 2.800.7a2 2 0 0 1 1.700 2z',
  sms: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z M8 8h8 M8 12h5',
  table: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M3 9h18 M3 15h18 M12 9v12',
  courbe: 'M3 3v16a2 2 0 0 0 2 2h16 M7 15l4-5 3 3 6-7',
  coche: 'M20 6L9 17l-5-5',
  loupe: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M21 21l-4.300-4.300',
  globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20',
  oeil: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  base: 'M12 8c5 0 9-1.300 9-3s-4-3-9-3-9 1.300-9 3 4 3 9 3z M3 5v14c0 1.700 4 3 9 3s9-1.300 9-3V5 M3 12c0 1.700 4 3 9 3s9-1.300 9-3',
  plus: 'M12 5v14 M5 12h14',
};
for (const k in ICONES) ICONES[k] = new Path2D(ICONES[k]);

/* ---------- Outils ---------- */
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => borne((t - a) / (b - a));
const doux = x => x * x * (3 - 2 * x);
const mix = (a, b, u) => a + (b - a) * u;
const modulo = (a, n) => ((a % n) + n) % n;
const hasard = n => modulo(Math.sin(n * 127.1) * 43758.5453, 1);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const teinte = (a, b, u) => { const A = rgb(a), B = rgb(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], u))).join(',')})`; };
let px = 1;
const halo = (c, r) => { g.shadowColor = c; g.shadowBlur = r * px; };
const sansHalo = () => { g.shadowBlur = 0; g.shadowColor = 'transparent'; };
const icone = (nom, x, y, t, c, e = 2) => {
  g.save(); g.translate(x - t / 2, y - t / 2); g.scale(t / 24, t / 24);
  g.strokeStyle = c; g.lineWidth = e; g.lineCap = g.lineJoin = 'round'; g.stroke(ICONES[nom]); g.restore();
};
const texte = (s, x, y, taille, graisse, c, al = 'center') => {
  g.font = `${graisse} ${taille}px Poppins, sans-serif`; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y);
};
const cx = n => n.x + n.w / 2;

/* ---------- Trajets : on donne la liste des blocs, les temps se calculent ---------- */
function trajet(ids, { entree, sortie, fin, cartes }) {
  const seg = [], arrivee = {}, fils = [];
  let t = 0, n = N[ids[0]], x = cx(n), y = n.y;
  seg.push({ k: 'saut', a: -.7, b: 0, x0: entree[0], y0: entree[1], x1: x, y1: y, h: entree[2], vide: true });
  ids.forEach((id, i) => {
    n = N[id]; arrivee[id] = t;
    const dernier = i === ids.length - 1;
    if (n.large) { seg.push({ k: 'course', a: t, b: t + .85, x0: x, y0: y, x1: n.x + n.w - 34 }); t += .85; x = n.x + n.w - 34; }
    else { const d = i === 0 ? .95 : dernier ? .6 : .34; seg.push({ k: 'pose', a: t, b: t + d, x0: x, y0: y, debut: i === 0, fin: dernier }); t += d; }
    if (dernier) return;
    const m = N[ids[i + 1]], x1 = m.large ? m.x + 34 : cx(m), D = .6;
    seg.push({ k: 'saut', a: t, b: t + D, x0: x, y0: y, x1, y1: m.y, h: m.y > y + 50 ? 70 : y === cfg.basse ? 18 : 36 });
    fils.push({ de: id, vers: ids[i + 1], a: t, b: t + D });
    t += D; x = x1; y = m.y;
  });
  seg.push({ k: 'saut', a: t, b: t + .8, x0: x, y0: y, x1: sortie[0], y1: sortie[1], h: sortie[2], vide: true, salto: true });
  return { ids, seg, arrivee, fils, fin, cartes, jet: t - .3, total: t + .8 };
}
const T = {};
for (const k in cfg.trajets) T[k] = trajet(...cfg.trajets[k]);
// Chaque départ est un personnage : [trajet, instant de départ en secondes]
const DEPARTS = (cfg.departs || []).map(([k, t0]) => ({ tr: T[k], t0 }));
const local = (d, t) => modulo(t - d.t0 + .7, DUREE) - .7;      // temps propre au personnage, de -0,7 s à la sortie
const JET = .55;                                                 // durée du lancer vers le tableau de bord

/* ---------- Lumière des blocs ---------- */
const PASSAGES = {};
for (const id in N) PASSAGES[id] = [];
for (const d of DEPARTS) {
  for (const id in d.tr.arrivee) PASSAGES[id].push(d.t0 + d.tr.arrivee[id]);
  if (d.tr.fin === 'jet') PASSAGES.suivi.push(d.t0 + d.tr.jet + JET);
}
const lumiere = (id, t) => Math.max(0, ...PASSAGES[id].map(q => { const d = modulo(t - q, DUREE); return prog(d, 0, .1) * (1 - doux(prog(d, 1.15, 2.3))); }));
const eclat = (id, t) => Math.max(0, ...PASSAGES[id].map(q => { const d = modulo(t - q, DUREE); return prog(d, 0, .05) * Math.exp(-d * 3.4); }));

/* ---------- Fils ---------- */
const bez = (a, b, u) => {
  const c = Math.max(30, Math.abs(b.x - a.x) * .5), v = 1 - u;
  return { x: v ** 3 * a.x + 3 * v * v * u * (a.x + c) + 3 * v * u * u * (b.x - c) + u ** 3 * b.x, y: v ** 3 * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u ** 3 * b.y };
};
const FILS = {};
const ajoute = (de, vers) => FILS[de + vers] ??= {
  a: { x: N[de].x + N[de].w, y: N[de].y + C / 2 + (de === 'choix' ? (vers === 'devis' ? 18 : -18) : 0) }, b: { x: N[vers].x, y: N[vers].y + C / 2 },
  mot: de === 'choix' ? (vers === 'devis' ? 'devis' : 'rendez-vous') : '', temps: [],
};
for (const d of DEPARTS) {
  for (const f of d.tr.fils) ajoute(f.de, f.vers).temps.push([d.t0 + f.a, f.b - f.a]);
  if (d.tr.fin === 'jet') ajoute('compta', 'suivi').temps.push([d.t0 + d.tr.jet, JET]);
}
const ligne = (f, u0, u1) => { g.beginPath(); for (let i = 0; i <= 30; i++) { const q = bez(f.a, f.b, mix(u0, u1, i / 30)); i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); } g.stroke(); };
for (const [a, b] of cfg.fils || []) ajoute(a, b);
function dessinerFil(f, t) {
  g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = '#64656d'; ligne(f, 0, 1);
  for (const [q, D] of f.temps) {
    const d = modulo(t - q, DUREE); if (d > D + 1.3) continue;
    const u = prog(d, 0, D), v = doux(prog(d, D + .1, D + 1.3));
    g.strokeStyle = AMBRE; g.lineWidth = 3.8; halo(AMBRE, 13); if (v < 1) ligne(f, v, u);
    if (u < 1) { const p = bez(f.a, f.b, u); g.fillStyle = '#fff'; halo('#ffe2ae', 20); g.beginPath(); g.arc(p.x, p.y, 6, 0, 7); g.fill(); }
    sansHalo();
  }
  g.fillStyle = '#c3c5cf'; g.beginPath(); g.arc(f.a.x, f.a.y, 6.5, 0, 7); g.fill();
  g.fillRect(f.b.x - 3.5, f.b.y - 8, 7, 16);
  g.beginPath(); g.moveTo(f.b.x - 3, f.b.y); g.lineTo(f.b.x - 13, f.b.y - 7); g.lineTo(f.b.x - 13, f.b.y + 7); g.fill();
  if (f.mot) {
    g.font = '500 16px Poppins'; const w = g.measureText(f.mot).width, x = f.a.x + 16;
    g.fillStyle = '#000'; g.fillRect(x - 4, f.a.y - 11, w + 8, 22); texte(f.mot, x, f.a.y + 5.500, 16, 500, '#b4b4ba', 'left');
  }
}

/* ---------- Blocs ---------- */
function dessinerBloc(id, t) {
  const n = N[id], L = lumiere(id, t), E = eclat(id, t);
  g.save(); g.translate(0, 6 * E);
  const forme = () => { g.beginPath(); g.roundRect(n.x, n.y, n.w, n.h, n.depart ? [36, 9, 9, 36] : 9); };
  g.fillStyle = teinte('#151516', '#3d2a11', L * .75 + E * .25); forme();
  if (L > 0) halo(`rgba(245,183,79,${.5 * L + .45 * E})`, 22 + 36 * E);
  g.fill(); sansHalo(); g.lineWidth = 2.6; g.strokeStyle = teinte('#9c9ea8', AMBRE, L); forme(); if (n.vide) g.setLineDash([9, 8]); g.stroke(); g.setLineDash([]);
  const ci = teinte('#e8e8ec', '#ffd58c', L);
  if (n.large) {
    icone(n.icone, n.x + 56, n.y + n.h / 2, 48, ci, 1.8);
    texte(n.nom, n.x + 96, n.y + 43, 21, 600, '#fff', 'left'); texte(n.info, n.x + 96, n.y + 66, 16, 400, '#a3a3aa', 'left');
  } else {
    icone(n.icone, cx(n) + (n.depart ? 3 : 0), n.y + n.h / 2, 42, ci, 1.9);
    texte(n.nom, cx(n), n.y + n.h + 27, 17.500, 500, '#ededf0');
  }
  g.restore();
}

/* ---------- Documents ---------- */
function carte(type, x, y, e, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(e, e);
  g.fillStyle = BOIS; g.beginPath(); g.roundRect(-38, -30, 76, 60, 7); g.fill(); sansHalo();
  icone(type, 0, 0, 46, BOIS_F, 2.4); g.restore();
}

/* ---------- Personnage ---------- */
function plier(a, b, l1, l2, sens) {
  const dx = b.x - a.x, dy = b.y - a.y, d = borne(Math.hypot(dx, dy), 1, l1 + l2 - .5), k = Math.atan2(dy, dx);
  const q = Math.acos(borne((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * sens;
  return { m: { x: a.x + Math.cos(k + q) * l1, y: a.y + Math.sin(k + q) * l1 }, f: { x: a.x + Math.cos(k) * d, y: a.y + Math.sin(k) * d } };
}
function bonhomme(x, y, pose, rot = 0) {
  const { hanche: H, epaule: S, tete: T, pieds, mains } = pose;
  g.save(); g.translate(x, y); g.scale(ECH, ECH);
  if (rot) { g.translate(0, -175); g.rotate(rot); g.translate(0, 175); }
  g.strokeStyle = '#fff'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; halo('rgba(255,255,255,.75)', 10);
  g.beginPath(); g.moveTo(S.x, S.y); g.lineTo(H.x, H.y);
  for (const p of pieds) { const j = plier(H, p, 80, 80, -1); g.moveTo(H.x, H.y); g.lineTo(j.m.x, j.m.y); g.lineTo(j.f.x, j.f.y); }
  for (const m of mains) { const j = plier(S, m, 62, 66, 1); g.moveTo(S.x, S.y); g.lineTo(j.m.x, j.m.y); g.lineTo(j.f.x, j.f.y); }
  g.stroke();
  g.lineWidth = 9; g.fillStyle = '#000'; g.beginPath(); g.arc(T.x, T.y, 27, 0, 7); g.fill(); g.stroke();
  sansHalo(); g.restore();
}

function dessinerCoureur(d, t) {
  const l = local(d, t), tr = d.tr; if (l >= tr.total) return;
  const i = tr.seg.findIndex(s => l < s.b), s = tr.seg[i], suiv = tr.seg[i + 1], u = prog(l, s.a, s.b);
  let X = s.x0, Y = s.y0, flex = 0, rot = 0;
  if (s.k === 'saut') { X = mix(s.x0, s.x1, u); Y = mix(s.y0, s.y1, u * (s.y1 > s.y0 + 50 ? u : 1)) - 4 * s.h * u * (1 - u); }
  if (s.k === 'course') X = mix(s.x0, s.x1, u);
  if (s.k === 'pose') {
    flex = Math.exp(-(l - s.a) * 7) * Math.cos((l - s.a) * 9) * .9;
    if (suiv) flex = Math.max(flex, doux(prog(l, s.b - .2, s.b - .03)) * .8);
  }
  if (s.k === 'course') flex = .7 * Math.exp(-(l - s.a) * 8) + .6 * doux(prog(l, s.b - .14, s.b));
  let hanche = { x: -8 - 14 * flex, y: -156 + 52 * flex }, pench = 10 + 34 * flex, pieds, doc;
  if (s.k === 'saut') {
    const m = Math.sin(Math.PI * u);
    hanche = { x: 0, y: -158 }; pench = mix(34, 4, u);
    pieds = [{ x: mix(-70, 38, doux(u)), y: -158 + mix(140, 148, u) - 48 * m }, { x: mix(-10, 6, u) + 46 * m, y: -4 - 66 * m }];
    doc = { x: mix(88, 80, u) + 22 * m, y: -226 - 14 * m };
    if (s.salto) rot = doux(prog(u, .08, .85)) * Math.PI * 2;
  } else if (s.k === 'course') {
    const f = u * Math.PI * 2 * 2, v = prog(l, s.a, s.a + .14) * prog(l, s.b + .02, s.b - .12);
    pieds = [0, Math.PI].map(q => ({ x: Math.sin(f + q) * 64 * v - 4, y: -4 - Math.max(0, Math.cos(f + q)) * 48 * v }));
    hanche.y += 6 - Math.abs(Math.sin(f)) * 8 * v; pench += 18 * v; doc = { x: 84, y: -224 + Math.sin(f * 2) * 6 };
  } else { pieds = [{ x: -24, y: -4 }, { x: 10, y: -4 }]; doc = { x: 76, y: -220 + 40 * flex }; }
  const epaule = { x: hanche.x + pench, y: hanche.y - 125 + pench * .12 }, tete = { x: epaule.x + 7, y: epaule.y - 54 };
  const tenir = p => [{ x: p.x - 30, y: p.y + 16 }, { x: p.x - 12, y: p.y + 28 }];
  let mains = tenir(doc), porte = !s.vide, alpha = 1, taille = 1;

  if (s.vide) { const m = Math.sin(Math.PI * u); mains = [{ x: 84, y: -250 - 66 * m }, { x: epaule.x - 62, y: epaule.y - 10 - 60 * m }]; }
  if (s.debut) {                         // attrape le document qui tombe
    const c = prog(l, .04, .42), r = doux(prog(l, .42, .64));
    alpha = prog(c, 0, .25); const haut = { x: 76, y: mix(-470, -300, c * c) };
    mains = c < 1 ? [{ x: 44, y: -272 }, { x: 70, y: -266 }] : null;
    doc = c < 1 ? haut : { x: 76, y: mix(-300, doc.y, r) }; mains ??= tenir(doc);
  }
  if (s.fin) {
    const q = l - tr.jet;                // instant du lâcher : 0
    if (tr.fin === 'depot') {            // dépose le document dans le bloc
      const b = doux(prog(q, -.22, 0)), c = prog(q, 0, .18);
      doc = { x: 80, y: mix(mix(doc.y, -120, b), -6, c) }; mains = tenir({ x: 80, y: mix(-216, -120, b) }); taille = 1 - .75 * c; porte = c < 1;
    } else {                             // arme puis lance
      const a = doux(prog(q, -.28, -.1)), b = doux(prog(q, -.1, .02));
      const m = { x: mix(mix(60, -50, a), 122, b), y: mix(mix(-215, -318, a), -290, b) };
      mains = [m, { x: mix(60, 40, b), y: mix(-205, -190, b) }]; doc = { x: m.x + mix(14, -14, a), y: m.y - 24 }; porte = q < 0;
    }
  }
  // le document change de nature à chaque bloc traversé
  let rang = 0, change = 0;
  tr.ids.forEach((id, k) => { if (!k) return; const q = tr.arrivee[id] + (N[id].large ? .42 : .1); if (l >= q) rang = k; change = Math.max(change, Math.exp(-((l - q) ** 2) / .006)); });
  const sous = s.k === 'saut' ? 0 : 6 * eclat(tr.ids[tr.seg.slice(1, i + 1).filter(q => q.k !== 'saut').length - 1], t);
  Y += sous;
  bonhomme(X, Y, { hanche, epaule, tete, pieds, mains }, rot);
  if (porte) {
    g.globalAlpha = alpha; if (change > .02) halo('#ffe2ae', 36 * change);
    carte(tr.cartes[rang], X + doc.x * ECH, Y + doc.y * ECH, ECH * taille * (1 + .35 * change)); g.globalAlpha = 1; sansHalo();
  }
}

/* ---------- Ce que les personnages lancent ---------- */
function lancers(d, t) {
  const q = modulo(t - d.t0 - d.tr.jet, DUREE), n = N[d.tr.ids.at(-1)];
  const main = { x: cx(n) + 52, y: n.y - 128 };
  if (d.tr.fin === 'jet' && q < JET) {
    const u = q / JET, b = N.suivi; carte('table', mix(main.x, cx(b) - 24, u), mix(main.y, b.y + 8, u * u) - 60 * Math.sin(Math.PI * u), ECH * (1 - .45 * prog(u, .75, 1)), u * 5);
  }
  if (d.tr.fin === 'avion' && q < 1.3) {
    const u = q / 1.3, f = v => ({ x: main.x + Math.sin(v * 2.2) * 44, y: main.y - v * 430 }), p = f(u), r = f(u + .02);
    g.save(); g.globalAlpha = 1 - prog(u, .6, 1); g.strokeStyle = 'rgba(245,183,79,.5)'; g.lineWidth = 2.2; g.setLineDash([8, 9]); g.beginPath();
    for (let i = 0; i <= 10; i++) { const w = f(Math.max(0, u - .04 - .22 * i / 10)); i ? g.lineTo(w.x, w.y) : g.moveTo(w.x, w.y); } g.stroke(); g.setLineDash([]);
    g.translate(p.x, p.y); g.rotate(Math.atan2(r.y - p.y, r.x - p.x)); g.scale(.85, .85); halo(AMBRE, 16);
    g.fillStyle = '#ffd58c'; g.beginPath(); g.moveTo(34, 0); g.lineTo(-22, -20); g.lineTo(-10, 0); g.fill(); sansHalo();
    g.fillStyle = BOIS; g.beginPath(); g.moveTo(34, 0); g.lineTo(-10, 0); g.lineTo(-20, 15); g.fill(); g.restore();
  }
}
function etincelles(t) {
  for (const d of DEPARTS) for (const id of d.tr.ids) {
    const q = modulo(t - d.t0 - d.tr.arrivee[id], DUREE); if (q > .7) continue;
    const n = N[id], x0 = n.large ? n.x + 34 : cx(n);
    for (let i = 0; i < 12; i++) {
      const r = hasard(i + d.t0 * 7 + n.x), k = -Math.PI * (.08 + .84 * hasard(i * 3 + n.x + n.y)), v = 70 + 160 * r;
      g.globalAlpha = (1 - q / .7) * .95; g.fillStyle = i % 3 ? AMBRE : '#fff';
      g.beginPath(); g.arc(x0 + Math.cos(k) * v * q, n.y - 4 + Math.sin(k) * v * q + 330 * q * q, 1.6 + 1.8 * r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
}

/* ---------- Celui qui surveille, assis sur le tableau de bord ---------- */
function assis(t) {
  const n = N[cfg.assis], X = cx(n) + 18, Y = n.y + 6 * eclat(cfg.assis, t), w = t * Math.PI * 2 / DUREE;
  const gorgee = Math.max(...(DUREE > 10 ? [2.2, 9.2] : [2.2]).map(a => doux(prog(t, a, a + .6)) * (1 - doux(prog(t, a + 1.5, a + 2.1)))));
  const S = { x: -24 - 8 * gorgee, y: -134 }, tete = { x: S.x + 8 - 8 * gorgee, y: S.y - 55 };
  const M = { x: mix(54, 22, gorgee), y: mix(-112, -176, gorgee) };
  bonhomme(X, Y, { hanche: { x: 0, y: -10 }, epaule: S, tete, pieds: [{ x: 84 + 12 * Math.sin(w * 7), y: 64 }, { x: 80 - 14 * Math.sin(w * 7), y: 62 }], mains: [M, { x: -64, y: -8 }] });
  g.save(); g.translate(X + M.x * ECH, Y + M.y * ECH); g.rotate(-.55 * gorgee); g.scale(ECH, ECH);
  g.strokeStyle = AMBRE; g.lineWidth = 7; g.beginPath(); g.arc(30, -14, 12, -1.4, 1.4); g.stroke();
  g.fillStyle = AMBRE; halo('rgba(245,183,79,.6)', 9); g.beginPath(); g.roundRect(-8, -36, 38, 42, [3, 3, 10, 10]); g.fill(); sansHalo();
  g.strokeStyle = `rgba(255,255,255,${.4 * (1 - gorgee)})`; g.lineWidth = 5; g.lineCap = 'round';
  for (const a of [2, 20]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const q = i / 8; g.lineTo(a + Math.sin(q * 6 - w * 14 + a) * 5, -46 - q * 34); } g.stroke(); }
  g.restore();
}

/* ---------- Image complète ---------- */
function monde(t) {
  for (const k in FILS) dessinerFil(FILS[k], t);
  for (const id in N) dessinerBloc(id, t);
  for (const k in FILS) { const f = FILS[k]; g.fillStyle = '#c3c5cf'; g.beginPath(); g.arc(f.a.x, f.a.y, 6.5, 0, 7); g.fill(); }
  etincelles(t); if (cfg.assis) assis(t);
  for (const d of DEPARTS) { lancers(d, t); dessinerCoureur(d, t); }
}
// Position du personnage, pour que la caméra le suive sur téléphone
function regard(t) {
  const d = DEPARTS[0]; if (!d) return 0;
  const l = local(d, t), s = d.tr.seg.find(q => l < q.b); if (!s) return 0;
  return s.x1 === undefined ? s.x0 : mix(s.x0, s.x1, prog(l, s.a, s.b));
}
function image(t) {
  const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (!W || !H) return;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  t = modulo(t, DUREE);
  const [LM, HM] = cfg.monde, etroit = W <= 820 && W / LM < .62, e = etroit ? cfg.echelleMobile : W / LM, vue = W / e;
  let cam = 0;
  if (etroit && cfg.panoramique) cam = (LM - vue) * (.5 - .5 * Math.cos(t / DUREE * Math.PI * 2));
  else if (etroit) { let s = 0; for (let i = -9; i <= 9; i++) s += borne(regard(t + i * .08) - vue * .42, 0, LM - vue); cam = s / 19; }
  px = e * dpr;
  g.setTransform(1, 0, 0, 1, 0, 0); sansHalo(); g.globalAlpha = 1; g.textBaseline = 'alphabetic'; g.clearRect(0, 0, cv.width, cv.height);
  g.setTransform(px, 0, 0, px, -cam * px, (H / e - HM) * px);
  g.save();
  if (etroit && cfg.coupeMobile) { g.beginPath(); g.rect(0, cfg.coupeMobile, LM, HM); g.clip(); }
  monde(t); g.restore();
}
return { cv, image, visible: false, temps: cfg.depart || 0, fige: cfg.fige || 2 };
};
