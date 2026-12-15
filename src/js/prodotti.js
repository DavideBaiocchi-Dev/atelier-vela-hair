/**
 * Prodotti dello shop: dati e HTML delle schede.
 *
 * Come listino.js, lo stesso file viene usato in due posti:
 *  - dalla build, che scrive la griglia nella pagina (si vede subito e Google la legge);
 *  - dal browser (shop.js), che la riscrive con i dati aggiornati della
 *    piattaforma: se la titolare segna un prodotto "esaurito" o cambia un
 *    prezzo dall'app, il sito lo mostra subito, senza rifare la build.
 *
 * Formato comune di un prodotto (dopo normalizza):
 *   { id, pid, marca, nome, tipo, prezzo, foto, descrizione, ingredienti,
 *     formato, varianti: [], esaurito, consigliato }
 *   id  = codice stabile (p01…), usato per la borsa
 *   pid = id del prodotto sulla piattaforma (serve per inviare la richiesta)
 */
(function (root) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function euro(n) { return Number(n || 0).toFixed(2).replace('.', ',') + ' €'; }

  /** Foto: percorsi della piattaforma diventano indirizzi completi. */
  function urlFoto(foto, piattaforma) {
    if (!foto) return '';
    if (/^https:\/\//.test(foto)) return foto;
    if (foto.charAt(0) === '/') return (piattaforma || '') + foto;
    return '/img/' + foto; // file locale (dati/prodotti.json): src/img/<foto>
  }

  /** Da prodotto della piattaforma (API /api/products) al formato del sito. */
  function daPiattaforma(p, piattaforma) {
    return {
      id: p.code || p.id,
      pid: p.id,
      marca: p.brand || '',
      nome: p.name,
      tipo: p.category || 'Altro',
      prezzo: p.price,
      foto: urlFoto(p.photo, piattaforma),
      descrizione: p.description || '',
      ingredienti: p.ingredients || '',
      formato: p.size || '',
      varianti: p.variants || [],
      esaurito: p.available === false,
      consigliato: Boolean(p.recommended),
    };
  }

  /** Da dati/prodotti.json (riserva) al formato del sito. */
  function daFile(p) {
    return {
      id: p.id,
      pid: '',
      marca: p.marca,
      nome: p.nome,
      tipo: p.tipo,
      prezzo: p.prezzo,
      foto: urlFoto(p.foto),
      descrizione: p.descrizione || '',
      ingredienti: p.ingredienti || '',
      formato: p.formato || '',
      varianti: p.varianti || [],
      esaurito: Boolean(p.esaurito),
      consigliato: Boolean(p.consigliato),
    };
  }

  function schedaHtml(p, etichetta) {
    var cerca = (p.nome + ' ' + p.marca + ' ' + p.tipo + ' ' + p.descrizione).toLowerCase();
    return '\n      <article class="prodotto' + (p.consigliato ? ' prodotto--consigliato' : '') + '" data-prodotto="' + esc(p.id) + '" data-marca="' + esc(p.marca) +
      '" data-tipo="' + esc(p.tipo) + '" data-consigliato="' + (p.consigliato ? '1' : '') + '" data-cerca="' + esc(cerca) + '">' +
      '<button class="prodotto__foto" type="button" data-apri="' + esc(p.id) + '" aria-label="Dettagli: ' + esc(p.nome) + '">' +
        (p.foto ? '<img src="' + esc(p.foto) + '" alt="' + esc(p.marca + ' ' + p.nome) + '" loading="lazy" width="600" height="750">' : '') +
        (p.esaurito ? '<span class="prodotto__badge">Esaurito</span>' : '') +
        (p.consigliato ? '<span class="prodotto__consigliato">' + esc(etichetta) + '</span>' : '') +
      '</button>' +
      '<div class="prodotto__testo">' +
        '<p class="prodotto__marca">' + esc(p.marca) + '</p>' +
        '<h3 class="prodotto__nome"><button type="button" data-apri="' + esc(p.id) + '">' + esc(p.nome) + '</button></h3>' +
        '<div class="prodotto__piede">' +
          '<span class="prodotto__prezzo">' + euro(p.prezzo) + '</span>' +
          (p.esaurito ? '' : '<button class="prodotto__aggiungi" type="button" ' + (p.varianti.length ? 'data-apri="' : 'data-aggiungi="') + esc(p.id) +
            '" aria-label="Aggiungi ' + esc(p.nome) + ' alla borsa">+</button>') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function grigliaHtml(prodotti, etichetta) {
    return prodotti.map(function (p) { return schedaHtml(p, etichetta); }).join('');
  }

  /** Pulsanti filtro (marche o tipi) con il numero di prodotti. */
  function filtriHtml(prodotti, campo) {
    var conta = {};
    var ordine = [];
    prodotti.forEach(function (p) {
      var v = p[campo];
      if (!v) return;
      if (!conta[v]) { conta[v] = 0; ordine.push(v); }
      conta[v] += 1;
    });
    return ordine.map(function (v) {
      return '<button type="button" data-filtro-' + campo + '="' + esc(v) + '">' + esc(v) + ' <small>' + conta[v] + '</small></button>';
    }).join('');
  }

  var api = { daPiattaforma: daPiattaforma, daFile: daFile, grigliaHtml: grigliaHtml, filtriHtml: filtriHtml, euro: euro, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Prodotti = api;
})(this);
