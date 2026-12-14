/* Contenu des animations. Un bloc : [x, y, icône, nom, options].
   Un trajet : [blocs traversés, { entrée, sortie, geste final, documents portés }]. */
(() => {
const R1 = 250, R2 = 615, R3 = 922;
const large = info => ({ large: true, info });

const hero = {
  monde: [1920, 1080], duree: 14, basse: R3, assis: 'suivi', panoramique: true, echelleMobile: .5, coupeMobile: 415, fige: 4.2,
  blocs: {
    sujet:   [1040, R1, 'oeil', 'Sujet repéré', { depart: true }],
    redac:   [1290, R1, 'robot', 'Agent IA', large('écrit le post')],
    valide:  [1740, R1, 'coche', 'Vous validez'],
    mail:    [130, R2, 'mail', 'E-mail reçu', { depart: true }],
    agent:   [380, R2, 'robot', 'Agent IA', large('lit la demande')],
    choix:   [840, R2, 'choix', 'Quelle demande ?'],
    agenda:  [1240, R2, 'agenda', 'Réserver le créneau'],
    fiche:   [1490, R2, 'clients', 'Mettre à jour le CRM'],
    envoi:   [1740, R2, 'envoi', 'Répondre au client'],
    devis:   [1240, R3, 'devis', 'Préparer le devis'],
    signe:   [1490, R3, 'signe', 'Faire signer'],
    relance: [1740, R3, 'cloche', 'Relancer'],
    facture: [130, R3, 'facture', 'Facture reçue', { depart: true }],
    lecture: [350, R3, 'robot', 'Agent IA', large('lit les montants')],
    compta:  [700, R3, 'table', 'Comptabilité'],
    suivi:   [930, R3, 'courbe', 'Tableau de bord'],
  },
  trajets: {
    rdv:      [['mail', 'agent', 'choix', 'agenda', 'fiche', 'envoi'], { entree: [-130, R2 + 40, 12], sortie: [2060, R2 + 40, 95], fin: 'avion', cartes: ['mail', 'devis', 'agenda', 'agenda', 'clients', 'envoi'] }],
    devis:    [['mail', 'agent', 'choix', 'devis', 'signe', 'relance'], { entree: [-130, R2 + 40, 12], sortie: [2060, R3 + 60, 95], fin: 'depot', cartes: ['mail', 'devis', 'devis', 'devis', 'signe', 'cloche'] }],
    posts:    [['sujet', 'redac', 'valide'], { entree: [985, -210, 12], sortie: [2060, R1 + 50, 80], fin: 'avion', cartes: ['oeil', 'sms', 'coche'] }],
    factures: [['facture', 'lecture', 'compta'], { entree: [-110, R3, 45], sortie: [860, 1300, 95], fin: 'jet', cartes: ['facture', 'table', 'table'] }],
  },
  departs: [
    ['rdv', 0], ['devis', 2.8], ['rdv', 5.6], ['devis', 8.4], ['devis', 11.2],
    ['posts', 1], ['posts', 4.5], ['posts', 8], ['posts', 11.5],
    ['factures', 1.6], ['factures', 5.1], ['factures', 8.6], ['factures', 12.1],
  ],
};

// Petites scènes des services : quatre blocs, un personnage
const Y = 205;
const ligne = (a, b, c, d, cartes, fin = 'avion', depart = 0) => ({
  monde: [930, 345], duree: 6.4, echelleMobile: .66, depart, fige: 2.4,
  blocs: { a: [62, Y, ...a, { depart: true }], b: [222, Y, 'robot', 'Agent IA', large(b)], c: [578, Y, ...c], d: [776, Y, ...d] },
  trajets: { t: [['a', 'b', 'c', 'd'], { entree: [-70, Y + 30, 12], sortie: [1080, Y + 40, 60], fin, cartes }] },
  departs: [['t', .75]],
});
const SCENES = {
  hero,
  prospection: ligne(['loupe', 'Prospects ciblés'], 'complète la fiche', ['mail', 'E-mail envoyé'], ['cloche', 'Relance'], ['loupe', 'clients', 'mail', 'cloche'], 'depot'),
  seo:         ligne(['loupe', 'Mot-clé choisi'], 'rédige la page', ['oeil', 'Vous relisez'], ['globe', 'Page en ligne'], ['loupe', 'devis', 'coche', 'globe'], 'avion', 1.6),
  reseaux:     ligne(['oeil', 'Veille du secteur'], 'écrit le post', ['coche', 'Vous validez'], ['agenda', 'Post programmé'], ['oeil', 'sms', 'coche', 'agenda'], 'avion', 3.2),
  emails:      ligne(['mail', 'E-mail reçu'], 'trie et prépare', ['sms', 'Réponse prête'], ['devis', 'Devis envoyé'], ['mail', 'sms', 'sms', 'devis'], 'avion', 4.8),
  reporting:   ligne(['base', 'Vos outils'], 'réunit les données', ['courbe', 'Tableau de bord'], ['mail', 'Rapport hebdo'], ['base', 'table', 'courbe', 'mail'], 'avion', .8),
  admin:       ligne(['facture', 'Facture reçue'], 'lit et classe', ['table', 'Google Sheets'], ['cloche', 'Rappel'], ['facture', 'table', 'table', 'cloche'], 'depot', 2.4),
  veille:      ligne(['loupe', 'Sources suivies'], 'résume l’actualité', ['oeil', 'Relecture'], ['globe', 'Page en ligne'], ['loupe', 'devis', 'coche', 'globe'], 'avion'),
  premiere:    ligne(['agenda', 'Chaque semaine'], 'suit vos étapes', ['coche', 'Vous vérifiez'], ['courbe', 'Temps récupéré'], ['agenda', 'table', 'coche', 'courbe'], 'depot'),
  facture:     ligne(['facture', 'Facture reçue'], 'lit les données', ['coche', 'Vous validez'], ['table', 'Comptabilité'], ['facture', 'table', 'coche', 'table'], 'depot'),
  outils:      ligne(['sms', 'Demande reçue'], 'lit la demande', ['clients', 'Fiche client'], ['devis', 'Devis préparé'], ['sms', 'clients', 'clients', 'devis'], 'depot'),
  mesure: {
    monde: [930, 345], duree: 7, echelleMobile: .66, assis: 'a', fige: 2.8, fils: [['a', 'b'], ['b', 'c']],
    blocs: { a: [150, Y, 'sms', 'Votre tâche', { depart: true }], b: [420, Y, 'plus', '', { vide: true }], c: [690, Y, 'plus', '', { vide: true }] },
  },
};

const params = new URLSearchParams(location.search);
const actives = [...document.querySelectorAll('canvas[data-scene]')].map(cv => creerScene(cv, SCENES[cv.dataset.scene]));
window.images = t => actives.forEach(s => s.image(t === undefined ? s.fige : t + s.temps));
window.pret = Promise.all([400, 500, 600].map(w => document.fonts.load(w + ' 20px Poppins'))).catch(() => {}).then(() => {
  if (params.has('capture')) { images(0); return true; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { images(); addEventListener('resize', () => images()); return true; }
  const io = new IntersectionObserver(l => l.forEach(e => actives.find(s => s.cv === e.target).visible = e.isIntersecting), { rootMargin: '80px' });
  actives.forEach(s => io.observe(s.cv));
  let avant = performance.now();
  requestAnimationFrame(function boucle(n) {
    const d = Math.min(.1, (n - avant) / 1000); avant = n;
    for (const s of actives) if (s.visible) { s.temps += d; s.image(s.temps); }
    requestAnimationFrame(boucle);
  });
  return true;
});
})();
