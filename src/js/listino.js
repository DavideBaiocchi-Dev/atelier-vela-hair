/**
 * Listino servizi e orari: trasforma i dati della piattaforma in HTML.
 *
 * Lo stesso file viene usato in DUE posti:
 *  - dalla build (scripts/build.js), che scrive il listino dentro le pagine
 *    (cosi' si vede subito e Google lo legge);
 *  - dal browser (main.js), che lo riscrive con i dati aggiornati letti dalla
 *    piattaforma: se la titolare cambia un prezzo nel pannello, il sito lo
 *    mostra subito, senza rifare la build.
 */
(function (root) {
  'use strict';

  var GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  // Ordine di visualizzazione: da lunedi' a domenica
  var ORDINE_GIORNI = [1, 2, 3, 4, 5, 6, 0];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function durata(min) {
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), m = min % 60;
    return h + ' h' + (m ? ' ' + m + ' min' : '');
  }

  function prezzo(euro) {
    if (!euro) return 'Su richiesta';
    var n = Number(euro);
    return 'da ' + (n % 1 ? n.toFixed(2).replace('.', ',') : n) + ' €';
  }

  /** Raggruppa per categoria mantenendo l'ordine del listino. */
  function perCategoria(servizi) {
    var gruppi = [];
    var indice = {};
    servizi.forEach(function (s) {
      var cat = s.category || 'Altri servizi';
      if (!(cat in indice)) { indice[cat] = gruppi.length; gruppi.push({ nome: cat, servizi: [] }); }
      gruppi[indice[cat]].servizi.push(s);
    });
    return gruppi;
  }

  function voce(s) {
    var attrs = s.id ? ' data-booking-service="' + esc(s.id) + '"' : '';
    // Come in un menu: nome ······ prezzo, sotto descrizione e "Prenota"
    return '<li class="servizio">' +
      '<div class="servizio__riga">' +
        '<h4 class="servizio__nome">' + esc(s.name) + '</h4>' +
        '<span class="servizio__puntini" aria-hidden="true"></span>' +
        '<span class="servizio__prezzo">' + prezzo(s.price) + '</span>' +
      '</div>' +
      (s.description ? '<p class="servizio__desc">' + esc(s.description) + '</p>' : '') +
      '<div class="servizio__piede">' +
        // La durata non si mostra ai clienti (scelta del salone): resta solo "Prenota"
        '<span class="servizio__meta"></span>' +
        '<a class="servizio__prenota" href="/prenota/" data-booking-open' + attrs + ' aria-label="Prenota ' + esc(s.name) + '">Prenota</a>' +
      '</div>' +
    '</li>';
  }

  /**
   * HTML del listino. Opzioni:
   *  - categoria: mostra solo quella categoria (es. "Trattamenti tricologici")
   *  - titoli: false per non mostrare il nome della categoria
   */
  function listinoHtml(servizi, opzioni) {
    opzioni = opzioni || {};
    var gruppi = perCategoria(servizi).filter(function (g) {
      return !opzioni.categoria || g.nome.toLowerCase() === String(opzioni.categoria).toLowerCase();
    });
    if (!gruppi.length) return '<p class="nota">Listino in aggiornamento: chiamaci per informazioni.</p>';
    return gruppi.map(function (g) {
      var id = g.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-');
      return '<section class="listino__gruppo" id="' + id + '">' +
        (opzioni.titoli === false ? '' : '<h3 class="listino__categoria">' + esc(g.nome) + '</h3>') +
        '<ul class="listino__voci">' + g.servizi.map(voce).join('') + '</ul>' +
      '</section>';
    }).join('');
  }

  /** Tabella orari da lunedi' a domenica. */
  function orariHtml(orari) {
    return '<ul class="orari">' + ORDINE_GIORNI.map(function (d) {
      var fasce = orari[d] || orari[String(d)] || [];
      var testo = fasce.length
        ? fasce.map(function (f) { return f.start + '–' + f.end; }).join(' · ')
        : 'Chiuso';
      return '<li class="orari__riga' + (fasce.length ? '' : ' orari__riga--chiuso') + '" data-giorno="' + d + '">' +
        '<span>' + GIORNI[d] + '</span><span>' + testo + '</span></li>';
    }).join('') + '</ul>';
  }

  var api = { listinoHtml: listinoHtml, orariHtml: orariHtml, durata: durata, prezzo: prezzo, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Listino = api;
})(this);
