/**
 * Build del sito: da src/ a dist/ (la cartella da pubblicare).
 *
 * Cosa fa:
 *  1. legge i dati del salone da sito.config.json;
 *  2. scarica listino e orari dalla piattaforma di prenotazione
 *     (se non risponde usa dati/servizi.json come riserva);
 *  3. per ogni pagina in src/pages/ inserisce le parti comuni
 *     (src/partials/) e i dati, e la scrive in dist/<pagina>/index.html;
 *  4. copia CSS, JavaScript e immagini.
 *
 * Segnaposto che si possono usare nelle pagine e nei partials:
 *   {{chiave}}            un valore di sito.config.json (es. {{telefono}})
 *   {{> nome}}            il contenuto di src/partials/nome.html
 *   {{?chiave}}…{{/chiave}}  il pezzo compare solo se la chiave di sito.config.json è compilata
 *   {{^chiave}}…{{/chiave}}  il pezzo compare solo se la chiave è VUOTA (es. alternativa a WhatsApp)
 *   {{listino}}           il listino completo, diviso per categorie
 *   {{listino:Categoria}} solo una categoria (es. {{listino:Colore}})
 *   {{orari}}             la tabella degli orari di apertura
 *   {{orariJson}}         gli stessi orari come dati (per il badge "Aperto ora")
 *   {{attivo:pagina}}     diventa aria-current="page" nella pagina indicata (menu)
 *   {{slider}}            slider dei lavori (foto e titoli in dati/lavori.json)
 *   {{striscia:8}}        le prime 8 foto dei lavori, in un carosello
 *   {{prodotti}}          la griglia dello shop (dalla piattaforma, riserva in dati/prodotti.json)
 *
 * Ogni pagina inizia con un commento con titolo e descrizione per Google:
 *   <!--meta {"titolo": "...", "descrizione": "..."} -->
 *
 * Nessuna dipendenza esterna: basta Node.js.
 */
const fs = require('fs');
const path = require('path');
const { listinoHtml, orariHtml, esc } = require('../src/js/listino');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'sito.config.json'), 'utf8'));
// Per le prove in locale si puo' puntare a un'altra piattaforma senza toccare il config:
//   SITO_PIATTAFORMA=http://localhost:3000 npm run dev
if (process.env.SITO_PIATTAFORMA) config.piattaforma = process.env.SITO_PIATTAFORMA.replace(/\/$/, '');
if (process.env.SITO_URL) config.urlSito = process.env.SITO_URL.replace(/\/$/, '');
const riserva = JSON.parse(fs.readFileSync(path.join(ROOT, 'dati', 'servizi.json'), 'utf8'));
const { lavori } = JSON.parse(fs.readFileSync(path.join(ROOT, 'dati', 'lavori.json'), 'utf8'));
const prodottiFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'dati', 'prodotti.json'), 'utf8')).prodotti;

/* ------------------------------- Shop ------------------------------------ */
// Prodotti: dalla piattaforma (li gestisce la titolare dall'app), oppure da
// dati/prodotti.json se la piattaforma non risponde. HTML in src/js/prodotti.js.
const Prodotti = require('../src/js/prodotti');
const ETICHETTA_RISERVA = 'Consigliato da Elena';


/* ------------------------- Slider dei lavori ----------------------------- */
/** Slider grande con contatore, frecce, barra di avanzamento e miniature. */
function sliderHtml({ miniature = true, autoplay = 5000 } = {}) {
  const tot = String(lavori.length).padStart(2, '0');
  const slides = lavori.map((l, i) => `
      <figure class="slide${i === 0 ? ' is-attiva' : ''}">
        <img src="/img/${esc(l.file)}" alt="${esc(l.titolo)} — lavoro di Atelier Vela Hair" ${i > 1 ? 'loading="lazy"' : ''} width="1000" height="1300">
        <figcaption><small>${esc(l.tipo)}</small>${esc(l.titolo)}</figcaption>
      </figure>`).join('');
  const mini = miniature ? `
    <div class="slider__miniature" aria-label="Scegli una foto">${lavori.map((l, i) => `
      <button type="button" data-vai="${i}"${i === 0 ? ' class="is-attiva"' : ''} aria-label="Foto ${i + 1}: ${esc(l.titolo)}"><img src="/img/${esc(l.file)}" alt="" loading="lazy" width="72" height="92"></button>`).join('')}
    </div>` : '';
  return `<div class="slider" data-slider data-autoplay="${autoplay}" aria-roledescription="carosello" aria-label="I nostri lavori">
    <div class="slider__palco" data-palco>${slides}
      <button class="slider__schermo" type="button" data-schermo aria-label="Guarda a schermo intero"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button>
      <div class="slider__suggerimento" aria-hidden="true">← Scorri →</div>
    </div>
    <div class="slider__barra">
      <div class="slider__contatore" aria-live="polite"><b data-numero>01</b> <span>/ ${tot}</span></div>
      <div class="slider__progresso"><i data-progresso></i></div>
      <div class="slider__frecce">
        <button class="freccia" type="button" data-prec aria-label="Foto precedente">←</button>
        <button class="freccia" type="button" data-succ aria-label="Foto successiva">→</button>
      </div>
    </div>${mini}
  </div>`;
}

/** Striscia di foto che scorre col dito (anteprima in home). */
function stripHtml(quante = 8) {
  return lavori.slice(0, quante).map((l) => `
      <a class="lavoro" href="/galleria/"><img src="/img/${esc(l.file)}" alt="${esc(l.titolo)}" loading="lazy" width="600" height="800"></a>`).join('');
}


/* ----------------------- Valori calcolati dal config ---------------------- */
const enc = encodeURIComponent;
Object.assign(config, {
  anno: String(new Date().getFullYear()),
  whatsappLink: `https://wa.me/${config.whatsapp}?text=${enc(config.whatsappMessaggio || '')}`,
  mappaEmbed: `https://www.google.com/maps?q=${enc(config.mappaQuery)}&output=embed`,
  mappaLink: `https://www.google.com/maps/search/?api=1&query=${enc(config.mappaQuery)}`,
  linkRecensioniGoogle: config.linkRecensioniGoogle || `https://www.google.com/maps/search/?api=1&query=${enc(config.mappaQuery)}`,
  privacyLink: `${config.piattaforma}/s/${config.negozio}/privacy`,
  versione: Date.now().toString(36), // evita che il browser usi CSS/JS vecchi dopo un aggiornamento
});

/* ------------------- Dati dalla piattaforma (o riserva) ------------------- */
async function scarica(percorso) {
  const url = `${config.piattaforma}/api/${percorso}${percorso.includes('?') ? '&' : '?'}shop=${enc(config.negozio)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

async function caricaProdotti() {
  if (process.env.SITO_LISTINO !== 'riserva') {
    try {
      const dati = await scarica('products');
      if (!Array.isArray(dati.products) || !dati.products.length) throw new Error('nessun prodotto');
      console.log(`✓ Prodotti letti dalla piattaforma (${dati.products.length})`);
      return { prodotti: dati.products.map((p) => Prodotti.daPiattaforma(p, config.piattaforma)), etichetta: dati.recommendedLabel || ETICHETTA_RISERVA };
    } catch (err) {
      console.warn(`! Prodotti dalla piattaforma non disponibili (${err.message}): uso dati/prodotti.json`);
    }
  }
  return { prodotti: prodottiFile.map(Prodotti.daFile), etichetta: ETICHETTA_RISERVA };
}

async function caricaDati() {
  const shop = await caricaProdotti();
  return { ...(await caricaListino()), ...shop };
}

async function caricaListino() {
  // SITO_LISTINO=riserva: usa sempre dati/servizi.json (es. finché il listino online non è pronto)
  if (process.env.SITO_LISTINO === 'riserva') {
    console.log('✓ Listino e orari da dati/servizi.json (SITO_LISTINO=riserva)');
    return { servizi: riserva.servizi, orari: riserva.orari };
  }
  try {
    const [servizi, orari] = await Promise.all([scarica('services'), scarica('opening-hours')]);
    if (!Array.isArray(servizi) || !servizi.length) throw new Error('listino vuoto');
    // Listino online ancora "vecchio" (senza categorie): meglio quello completo di riserva
    if (!servizi.some((x) => x.category)) throw new Error('listino online senza categorie');
    console.log(`✓ Listino e orari letti dalla piattaforma (${servizi.length} servizi)`);
    return { servizi, orari };
  } catch (err) {
    console.warn(`! Piattaforma non raggiungibile o negozio non ancora creato (${err.message}).`);
    console.warn('  Uso il listino di riserva in dati/servizi.json');
    return { servizi: riserva.servizi, orari: riserva.orari };
  }
}

/* ------------------------------ Template ---------------------------------- */
function leggiPartial(nome) {
  return fs.readFileSync(path.join(SRC, 'partials', `${nome}.html`), 'utf8');
}

function render(html, pagina, dati) {
  // I partials possono contenere altri segnaposto: si sostituiscono per primi
  for (let i = 0; i < 3 && html.includes('{{>'); i += 1) {
    html = html.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, nome) => leggiPartial(nome));
  }
  // Pezzi condizionali: {{?whatsapp}}…{{/whatsapp}} e {{^whatsapp}}…{{/whatsapp}}
  html = html.replace(/\{\{([?^])([\w-]+)\}\}([\s\S]*?)\{\{\/\2\}\}/g, (_, tipo, chiave, pezzo) => {
    const pieno = Boolean(String(config[chiave] || '').trim());
    return (tipo === '?') === pieno ? pezzo : '';
  });
  return html.replace(/\{\{\s*([\w-]+)(?::([^}]+))?\s*\}\}/g, (match, chiave, arg) => {
    if (chiave === 'listino') return listinoHtml(dati.servizi, arg ? { categoria: arg.trim(), titoli: false } : {});
    if (chiave === 'orari') return orariHtml(dati.orari);
    if (chiave === 'slider') return sliderHtml({ miniature: arg !== 'semplice' });
    if (chiave === 'striscia') return stripHtml(Number(arg) || 8);
    if (chiave === 'classeBody') return esc(pagina.meta.classe || '');
    if (chiave === 'prodotti') return Prodotti.grigliaHtml(dati.prodotti, dati.etichetta);
    if (chiave === 'prodottiJson') return JSON.stringify(dati.prodotti).replace(/</g, '\\u003c');
    if (chiave === 'filtriMarca') return Prodotti.filtriHtml(dati.prodotti, 'marca');
    if (chiave === 'filtriTipo') return Prodotti.filtriHtml(dati.prodotti, 'tipo');
    if (chiave === 'numeroProdotti') return String(dati.prodotti.length);
    if (chiave === 'etichettaConsigliati') return esc(dati.etichetta);
    if (chiave === 'numeroConsigliati') return String(dati.prodotti.filter((p) => p.consigliato).length);
    if (chiave === 'orariJson') return JSON.stringify(dati.orari).replace(/</g, '\\u003c');
    if (chiave === 'attivo') return arg.trim() === pagina.nome ? ' aria-current="page"' : '';
    if (chiave === 'titolo') return esc(pagina.meta.titolo);
    if (chiave === 'descrizione') return esc(pagina.meta.descrizione);
    if (chiave === 'canonical') return esc(config.urlSito + pagina.url);
    if (chiave in config && typeof config[chiave] === 'string') return esc(config[chiave]);
    console.warn(`! ${pagina.nome}: segnaposto sconosciuto ${match}`);
    return match;
  });
}

function copiaCartella(da, a) {
  fs.mkdirSync(a, { recursive: true });
  for (const voce of fs.readdirSync(da, { withFileTypes: true })) {
    const src = path.join(da, voce.name);
    const dst = path.join(a, voce.name);
    if (voce.isDirectory()) copiaCartella(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

/* -------------------------------- Build ----------------------------------- */
async function build() {
  const dati = await caricaDati();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const pagine = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html'));
  const urls = [];
  for (const file of pagine) {
    const nome = path.basename(file, '.html');
    let html = fs.readFileSync(path.join(SRC, 'pages', file), 'utf8');
    const m = html.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
    if (!m) throw new Error(`${file}: manca il commento <!--meta {...} --> in cima alla pagina`);
    const meta = JSON.parse(m[1]);
    html = html.slice(m[0].length);

    const url = nome === 'index' ? '/' : nome === '404' ? '/404.html' : `/${nome}/`;
    const out = render(html, { nome, meta, url }, dati);
    const dest = nome === 'index' ? path.join(DIST, 'index.html')
      : nome === '404' ? path.join(DIST, '404.html')
      : path.join(DIST, nome, 'index.html');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, out);
    if (nome !== '404' && !meta.noindex) urls.push(url);
  }

  for (const cartella of ['css', 'js', 'img']) copiaCartella(path.join(SRC, cartella), path.join(DIST, cartella));

  fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${config.urlSito}/sitemap.xml\n`);
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${config.urlSito}${u}</loc></url>`).join('\n') + '\n</urlset>\n');

  console.log(`✓ ${pagine.length} pagine generate in dist/`);
}

if (require.main === module) {
  build().catch((err) => { console.error('Errore nella build:', err.message); process.exit(1); });
}
module.exports = { build };
