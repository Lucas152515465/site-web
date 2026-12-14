/* Fabrique la veille, les guides et les fichiers SEO à partir de veille/*.md, guides/*.md et config.json.
   Lancer : node construire.js
   Tant que "domaine" est vide dans config.json, les adresses canoniques et le plan du site
   ne sont pas générés : une mauvaise adresse ferait plus de mal que pas d'adresse. */
const fs = require('fs'), path = require('path');
const racine = __dirname, site = path.join(racine, 'site');
const cfg = JSON.parse(fs.readFileSync(path.join(racine, 'config.json'), 'utf8'));
const domaine = (process.env.DOMAINE || cfg.domaine || '').replace(/\/+$/, '');
const url = p => domaine ? `${domaine}/${p}` : undefined;
const ecrire = (f, t) => { const p = path.join(site, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };

/* ---------- Texte ---------- */
const html = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const typo = s => s.replace(/'/g, '’').replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
  .replace(/(\d) (?=\d{3})/g, '$1\u00a0').replace(/(\d) (salariés|heures|minutes|euros|fois|semaines|crédits|tâches|exécutions)/g, '$1\u00a0$2').replace(/(\d|1er) (janvier|septembre|décembre|juin)/g, '$1\u00a0$2');
const insec = s => s.replace(/\be-mails?\b/gi, '<span class="insecable">$&</span>');
const gras = s => insec(typo(html(s))).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const ligne = (s, base) => s.split(/(\[[^\]]+\]\([^)]+\))/).map(m => {
  const l = m.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
  if (!l) return gras(m);
  const cible = l[2].startsWith('page:') ? `${l[2].slice(5)}.html` : l[2].startsWith('article:') ? base + trouver(l[2].slice(8)).page : l[2];
  if (!/^(https?:|mailto:|page:|article:)/.test(l[2])) throw new Error(`Lien refusé : ${l[2]}`);
  return `<a href="${html(cible)}">${gras(l[1])}</a>`;
}).join('');
const brut = s => typo(s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, ''));
const ancre = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function corps(md, base) {
  const titres = [], sortie = [];
  for (const b of md.trim().split(/\r?\n\s*\r?\n/)) {
    const L = b.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (/^### /.test(L[0])) sortie.push(`<h3>${gras(L[0].slice(4))}</h3>`);
    else if (/^## /.test(L[0])) { const t = L[0].slice(3); titres.push([ancre(t), typo(t)]); sortie.push(`<h2 id="${ancre(t)}">${gras(t)}</h2>`); }
    else if (/^\|/.test(L[0])) {
      const r = L.filter((_, i) => i !== 1).map(x => x.slice(1, -1).split('|').map(c => ligne(c.trim(), base)));
      sortie.push(`<div class="tableau" tabindex="0" role="region" aria-label="Tableau"><table><thead><tr>${r[0].map(c => c ? `<th scope="col">${c}</th>` : '<td></td>').join('')}</tr></thead><tbody>${r.slice(1).map(x => `<tr><th scope="row">${x[0]}</th>${x.slice(1).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    }
    else if (/^- /.test(L[0])) sortie.push(`<ul>${L.map(x => `<li>${ligne(x.slice(2), base)}</li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(L[0])) sortie.push(`<ol>${L.map(x => `<li>${ligne(x.replace(/^\d+\. /, ''), base)}</li>`).join('')}</ol>`);
    else sortie.push(`<p>${ligne(L.join(' '), base)}</p>`);
  }
  return { html: sortie.join('\n'), titres };
}

/* ---------- Articles ---------- */
const charger = (dossier, sortie) => fs.readdirSync(path.join(racine, dossier)).filter(f => f.endsWith('.md')).map(f => {
  const ici = dossier + '/' + f, m = fs.readFileSync(path.join(racine, ici), 'utf8').match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error(`${ici} : en-tête entre --- manquant`);
  if (!/^[a-z0-9-]+\.md$/.test(f)) throw new Error(`${ici} : nom de fichier en minuscules, chiffres et tirets uniquement`);
  const a = Object.fromEntries(m[1].split(/\r?\n/).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1')]; }));
  if (a.statut === 'brouillon') { console.log(`Brouillon non publié : ${ici}`); return null; }
  for (const k of ['titre', 'description', 'theme', 'date']) if (!a[k]) throw new Error(`${ici} : « ${k} » manquant`);
  a.maj ||= a.date; a.titre_google ||= a.titre; a.veille = dossier === 'veille'; a.scene ||= 'veille';
  for (const d of [a.date, a.maj]) if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || isNaN(new Date(d))) throw new Error(`${ici} : date ${d} incorrecte, format AAAA-MM-JJ`);
  if (a.veille && !/\(https?:/.test(m[2].split('## Sources')[1] || '')) throw new Error(`${ici} : partie « ## Sources » avec au moins un lien obligatoire`);
  a.slug = f.slice(0, -3); a.md = m[2]; a.page = `${sortie}/${a.slug}.html`;
  a.partage = fs.existsSync(path.join(site, 'partage', a.slug + '.jpg')) ? `partage/${a.slug}.jpg` : 'partage/veille.jpg';
  a.mots = brut(m[2]).split(/\s+/).length; a.minutes = Math.max(1, Math.round(a.mots / 220));
  return a;
}).filter(Boolean);
const veille = charger('veille', 'veille-ia').sort((x, y) => y.date.localeCompare(x.date) || x.slug.localeCompare(y.slug));
const rang = a => { const i = cfg.ordre.indexOf(a.slug); return i < 0 ? -1 : i; };
const guides = charger('guides', 'guides').sort((x, y) => rang(x) - rang(y) || y.date.localeCompare(x.date));
const articles = [...veille, ...guides];
if (!veille.length) throw new Error('Aucune page de veille publiée');
const trouver = s => articles.find(a => a.slug === s) || (() => { throw new Error(`Article inconnu : ${s}`); })();
for (const a of articles) { corps(a.md, '../'); if (a.suite) a.suite.split(',').forEach(s => trouver(s.trim())); } // tout est contrôlé avant d’effacer l’ancienne version
const jour = d => typo(new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er '));

/* ---------- Données structurées ---------- */
const ID = { pro: url('') ? url('') + '#entreprise' : '#entreprise', moi: url('') ? url('') + '#lucas' : '#lucas', site: url('') ? url('') + '#site' : '#site' };
const personne = { '@type': 'Person', '@id': ID.moi, name: cfg.nom, url: url(''), jobTitle: 'Consultant en automatisation et IA', worksFor: { '@id': ID.pro } };
const services = ['Prospection et commercial', 'Rédaction de pages pour le référencement (SEO)', 'Réseaux sociaux et contenu', 'E-mails et service client', 'Reporting et données', 'Administratif et organisation', 'Automatisation sur mesure'];
const entreprise = {
  '@type': 'ProfessionalService', '@id': ID.pro, name: cfg.nom, url: url(''), logo: url('logo.png'), image: url('partage/accueil.jpg'),
  description: 'Automatisation des tâches répétitives et intégration de l’IA pour les TPE et PME, près d’Annecy en Haute-Savoie.',
  email: cfg.legal.email || undefined,
  address: { '@type': 'PostalAddress', streetAddress: cfg.legal.rue, postalCode: cfg.legal.codePostal, addressLocality: cfg.legal.ville, addressRegion: 'Haute-Savoie', addressCountry: 'FR' },
  areaServed: [{ '@type': 'City', name: 'Annecy' }, { '@type': 'AdministrativeArea', name: 'Haute-Savoie' }],
  legalName: cfg.nom + ' EI', identifier: { '@type': 'PropertyValue', propertyID: 'SIRET', value: cfg.legal.siret.replace(/ /g, '') },
  audience: { '@type': 'BusinessAudience', audienceType: 'TPE et PME' }, founder: { '@id': ID.moi },
  potentialAction: { '@type': 'ReserveAction', name: 'Réserver un appel gratuit', target: cfg.rendezvous },
  knowsAbout: ['Automatisation des processus', 'Intelligence artificielle', 'n8n', 'CRM', 'Référencement naturel'],
  hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Automatisations', itemListElement: services.map(name => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, provider: { '@id': ID.pro } } })) },
};
const jsonld = g => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c')}</script>`;
const fil = e => ({ '@type': 'BreadcrumbList', itemListElement: e.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })) });

/* ---------- Gabarits ---------- */
const meta = ({ titre, description, page, image, type = 'website', extra = '' }) => `<title>${html(typo(titre))}</title>
<meta name="description" content="${html(typo(description))}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
${domaine ? `<link rel="canonical" href="${url(page)}">\n<meta property="og:url" content="${url(page)}">\n<meta property="og:image" content="${url(image)}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n` : ''}<meta property="og:type" content="${type}">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="${html(cfg.nom)}">
<meta property="og:title" content="${html(typo(titre))}">
<meta property="og:description" content="${html(typo(description))}">
<meta name="twitter:card" content="summary_large_image">${cfg.verificationGoogle ? `\n<meta name="google-site-verification" content="${html(cfg.verificationGoogle)}">` : ''}${extra}`;

const page = ({ base, tete, donnees, contenu }) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${tete}
<meta name="theme-color" content="#000000">
<link rel="icon" href="${base}favicon.ico" sizes="48x48">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Veille IA de ${cfg.nom}" href="${base}flux.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="${base}style.css">
${jsonld(donnees)}
</head>
<body>
<a class="evitement" href="#contenu">Aller au contenu</a>

<header class="entete">
  <a class="marque" href="${base}index.html"><svg viewBox="5 4 39 40" aria-hidden="true"><path d="M13 16v12a7 7 0 0 0 7 7h8" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="13" cy="12" r="6.5"/><rect x="27" y="27" width="16" height="16" rx="3.5"/></svg>${cfg.nom}</a>
  <nav aria-label="Navigation principale">
    <a href="${base}index.html#services">Ce que j’automatise</a>
    <a href="${base}index.html#methode">Comment ça se passe</a>
    <a href="${base}veille-ia.html">Veille IA</a>
  </nav>
  <a class="bouton petit" href="${cfg.rendezvous}">Appel gratuit</a>
</header>

<main id="contenu">
${contenu}
  <section class="contact" id="contact">
    <h2>Une tâche vous prend trop de temps&nbsp;?</h2>
    <p>Décrivez-la-moi en quelques minutes. Je vous dis si elle peut être automatisée.</p>
    <div class="actions"><a class="bouton" href="${cfg.rendezvous}">Réservez un appel gratuit</a></div>
  </section>
</main>

${pied(base)}

<script src="${base}moteur.js"></script>
<script src="${base}scenes.js"></script>
</body>
</html>
`;
const pied = base => `<footer>
  <p>${cfg.nom}, automatisation et IA pour TPE et PME près d’Annecy, en Haute-Savoie</p>
  <p><a href="${cfg.rendezvous}">Prendre rendez-vous</a> <a href="${base}veille-ia.html">Veille IA</a> <a href="${base}mentions-legales.html">Mentions légales</a> <a href="${base}confidentialite.html">Confidentialité</a> <a href="${base}conditions-generales-de-vente.html">CGV</a></p>
</footer>`;
const rangee = (a, base, n = 2) => `<li><span class="theme">${a.veille ? `<time datetime="${a.date}">${jour(a.date)}</time>` : a.theme}</span><div><h${n}><a href="${base}${a.page}">${insec(html(typo(a.titre)))}</a></h${n}><p>${html(typo(a.description))}</p></div></li>`;

/* ---------- Pages de veille et guides ---------- */
for (const d of ['veille-ia', 'guides']) fs.rmSync(path.join(site, d), { recursive: true, force: true }); // dossiers entièrement générés
for (const a of articles) {
  const c = corps(a.md, '../');
  const suite = a.suite ? a.suite.split(',').map(s => trouver(s.trim())) : [...veille.filter(v => v !== a).slice(0, 2), ...guides].slice(0, 2);
  const tete = meta({ titre: a.titre_google, description: a.description, page: a.page, image: a.partage, type: 'article',
    extra: `\n<meta property="article:published_time" content="${a.date}">\n<meta property="article:modified_time" content="${a.maj}">\n<meta name="author" content="${cfg.nom}">` });
  const donnees = [
    { '@type': a.veille ? 'NewsArticle' : 'BlogPosting', headline: typo(a.titre), description: typo(a.description), datePublished: a.date, dateModified: a.maj, inLanguage: 'fr-FR', articleSection: a.theme, wordCount: a.mots,
      author: personne, publisher: { '@id': ID.pro }, mainEntityOfPage: url(a.page), image: url(a.partage),
      citation: [...a.md.split('## Sources')[1]?.matchAll(/\((https?:[^)]+)\)/g) || []].map(m => m[1]) },
    entreprise, fil([['Accueil', ''], ['Veille IA', 'veille-ia.html'], [typo(a.titre), a.page]]),
  ];
  ecrire(a.page, page({ base: '../', tete, donnees, contenu: `  <article class="article">
    <header>
      <nav class="fil" aria-label="Fil d’Ariane"><a href="../index.html">Accueil</a> / <a href="../veille-ia.html">Veille IA</a> / <span>${html(typo(a.theme))}</span></nav>
      <h1>${insec(html(typo(a.titre)))}</h1>
      <p class="signature">Par ${cfg.nom}, le <time datetime="${a.date}">${jour(a.date)}</time>${a.maj !== a.date ? `, mis à jour le <time datetime="${a.maj}">${jour(a.maj)}</time>` : ''}. Lecture&nbsp;: ${a.minutes}&nbsp;min.</p>
      ${a.veille ? '' : `<canvas data-scene="${a.scene}" aria-hidden="true"></canvas>`}
    </header>
    <nav class="sommaire" aria-label="Sommaire"><p>Dans cet article</p><ul>${c.titres.map(([i, t]) => `<li><a href="#${i}">${html(t)}</a></li>`).join('')}</ul></nav>
    <div class="texte">
${c.html}
    </div>
  </article>
  <section class="suite">
    <h2>À lire ensuite</h2>
    <ul class="liste-articles">${suite.map(s => rangee(s, '../', 3)).join('')}</ul>
  </section>` }));
}

/* ---------- Page Veille IA ---------- */
const [une, ...autres] = veille;
const descVeille = 'L’actualité de l’IA utile aux TPE et PME : agents, outils, réglementation, marché. Chaque nouvelle est sourcée et suivie d’actions concrètes.';
ecrire('veille-ia.html', page({
  base: '', tete: meta({ titre: `Veille IA pour les TPE et PME | ${cfg.nom}`, description: descVeille, page: 'veille-ia.html', image: 'partage/veille.jpg' }),
  donnees: [{ '@type': 'CollectionPage', name: 'Veille IA', description: typo(descVeille), url: url('veille-ia.html'), inLanguage: 'fr-FR', publisher: { '@id': ID.pro }, mainEntity: { '@type': 'ItemList', itemListElement: articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: typo(a.titre), url: url(a.page) })) } }, personne, entreprise, fil([['Accueil', ''], ['Veille IA', 'veille-ia.html']])],
  contenu: `  <section class="blog">
    <h1>Veille IA&nbsp;: ce qui change pour les entreprises</h1>
    <p class="intro">Les annonces, les chiffres et les règles qui comptent pour une TPE ou une PME, avec leurs sources et ce que vous pouvez en faire.</p>
    <article class="une">
      <div><p class="theme"><time datetime="${une.date}">${jour(une.date)}</time></p><h2><a href="${une.page}">${insec(html(typo(une.titre)))}</a></h2><p>${html(typo(une.description))}</p></div>
      <canvas data-scene="veille" aria-hidden="true"></canvas>
    </article>
    <ul class="liste-articles">${autres.map(a => rangee(a, '')).join('\n')}</ul>
  </section>
  <section class="suite">
    <h2>Guides pour automatiser</h2>
    <ul class="liste-articles">${guides.map(a => rangee(a, '', 3)).join('\n')}</ul>
  </section>`,
}));

/* ---------- Pages légales : pages/*.md, complétées avec "legal" de config.json ---------- */
const NOMS = { statut: 'statut juridique', adresse: 'adresse', email: 'e-mail professionnel', siret: 'SIRET', rcs: 'numéro RCS', tva: 'numéro de TVA ou mention de franchise', hebergeur: 'nom de l’hébergeur', hebergeurAdresse: 'adresse de l’hébergeur', hebergeurContact: 'contact de l’hébergeur', acompte: 'pourcentage d’acompte', delaiPaiement: 'délai de paiement', delaiValidation: 'délai de validation' };
const valeurs = { ...cfg.legal, email: cfg.legal.email && `[${cfg.legal.email}](mailto:${cfg.legal.email})`, nom: cfg.nom, telephone: cfg.telephone }, manque = new Set();
const legales = fs.readdirSync(path.join(racine, 'pages')).filter(f => f.endsWith('.md')).map(f => {
  const [, tete, md] = fs.readFileSync(path.join(racine, 'pages', f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const a = Object.fromEntries(tete.split(/\r?\n/).map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));
  const c = corps(md.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in valeurs)) throw new Error(f + ' : champ inconnu ' + k); if (valeurs[k]) return valeurs[k]; manque.add(k); return '[À COMPLÉTER : ' + NOMS[k] + ']'; }), '');
  const p = f.slice(0, -3) + '.html';
  ecrire(p, page({ base: '', tete: meta({ titre: a.titre + ' | ' + cfg.nom, description: a.description, page: p, image: 'partage/accueil.jpg' }),
    donnees: [{ '@type': 'WebPage', name: typo(a.titre), url: url(p), inLanguage: 'fr-FR', publisher: { '@id': ID.pro } }, entreprise, fil([['Accueil', ''], [typo(a.titre), p]])],
    contenu: `  <article class="article">
    <header><nav class="fil" aria-label="Fil d’Ariane"><a href="index.html">Accueil</a> / <span>${html(typo(a.titre))}</span></nav><h1>${html(typo(a.titre))}</h1></header>
    <nav class="sommaire" aria-label="Sommaire"><p>Sur cette page</p><ul>${c.titres.map(([i, t]) => `<li><a href="#${i}">${html(t)}</a></li>`).join('')}</ul></nav>
    <div class="texte legal">
${c.html.replace(/\[À COMPLÉTER[^\]]*\]/g, '<mark>$&</mark>')}
    </div>
  </article>` }));
  return p;
});

/* ---------- Accueil : balises, derniers articles, questions ---------- */
let accueil = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const bloc = (nom, t) => { const r = new RegExp(`(<!-- ${nom}:debut -->)[\\s\\S]*?(<!-- ${nom}:fin -->)`); if (!r.test(accueil)) throw new Error(`Repère ${nom} absent de index.html`); accueil = accueil.replace(r, (_, d, f) => `${d}\n${t}\n${f}`); };
const questions = [...accueil.matchAll(/<div class="question">\s*<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map(m => m.slice(1).map(x => x.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()));
bloc('seo', meta({ titre: `Automatisation et IA pour TPE et PME à Annecy | ${cfg.nom}`, description: 'J’automatise les tâches répétitives des TPE et PME près d’Annecy : prospection, e-mails, factures, reporting, pages SEO. Premier appel gratuit.', page: '', image: 'partage/accueil.jpg' })
  + '\n' + jsonld([{ '@type': 'WebSite', '@id': ID.site, name: cfg.nom, url: url(''), inLanguage: 'fr-FR', publisher: { '@id': ID.pro } }, entreprise, personne,
    { '@type': 'FAQPage', mainEntity: questions.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) }]));
bloc('articles', `    <ul class="liste-articles">${veille.slice(0, 3).map(a => rangee(a, '', 3)).join('\n')}</ul>`);
bloc('pied', pied(''));
ecrire('index.html', accueil);

/* ---------- Fichiers pour les moteurs ---------- */
if (cfg.indexnow) ecrire(`${cfg.indexnow}.txt`, cfg.indexnow); // clé publique demandée par IndexNow
const abs = p => url(p) || p, derniere = articles.map(a => a.maj).sort().at(-1);
ecrire('robots.txt', `# Moteurs de recherche et assistants IA autorisés\nUser-agent: *\nAllow: /\n${domaine ? `\nSitemap: ${url('sitemap.xml')}\n` : ''}`);
if (domaine) ecrire('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[['', derniere], ['veille-ia.html', derniere], ...articles.map(a => [a.page, a.maj]), ...legales.map(p => [p])].map(([p, d]) => `  <url><loc>${url(p)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
else fs.rmSync(path.join(site, 'sitemap.xml'), { force: true });
ecrire('flux.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Veille IA de ${cfg.nom}</title><link>${abs('veille-ia.html')}</link><description>${html(typo(descVeille))}</description><language>fr</language>\n${articles.map(a => `<item><title>${html(typo(a.titre))}</title><link>${abs(a.page)}</link><guid isPermaLink="${!!domaine}">${abs(a.page)}</guid><pubDate>${new Date(a.date + 'T08:00:00Z').toUTCString()}</pubDate><description>${html(typo(a.description))}</description></item>`).join('\n')}\n</channel></rss>\n`);
ecrire('llms.txt', `# ${cfg.nom}

> Automatisation des tâches répétitives et IA pour les TPE (moins de 10 salariés) et les PME (moins de 250 salariés), près d’Annecy, en Haute-Savoie. Rendez-vous : ${cfg.rendezvous}

## Services

${services.map(s => `- ${s}`).join('\n')}

## Pages

- [Accueil](${abs('index.html').replace(/index\.html$/, domaine ? '' : 'index.html')}) : services, méthode et contact
- [Veille IA](${abs('veille-ia.html')}) : actualités sourcées et guides

## Veille IA

${veille.map(a => `- [${typo(a.titre)}](${abs(a.page)}) : ${a.date}. ${typo(a.description)}`).join('\n')}

## Guides

${guides.map(a => `- [${typo(a.titre)}](${abs(a.page)}) : ${typo(a.description)}`).join('\n')}
`);
ecrire('404.html', `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page introuvable | ${cfg.nom}</title><link rel="stylesheet" href="/style.css"></head><body><main class="blog"><h1>Cette page n’existe pas</h1><p class="intro">L’adresse a peut-être changé. <a href="/">Revenir à l’accueil</a> ou <a href="/veille-ia.html">voir la veille IA</a>.</p></main></body></html>\n`);

console.log(`${veille.length} pages de veille, ${guides.length} guides. ` + (domaine ? `Domaine : ${domaine}` : 'Domaine non renseigné dans config.json : pas d’adresse canonique ni de plan du site.'));
if (manque.size) console.warn('Pages légales, à compléter dans config.json : ' + [...manque].join(', '));
for (const a of articles) { const t = typo(a.titre_google).length, d = a.description.length; console.log(`${a.slug} : ${a.mots} mots, titre ${t}, description ${d}${t > 60 || d > 160 ? '  (trop long)' : ''}`); }
