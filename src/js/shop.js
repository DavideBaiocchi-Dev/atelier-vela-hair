/**
 * Shop "scegli online, ritira in salone".
 *
 *  - prodotti aggiornati dalla piattaforma (disponibile/esaurito, prezzi, nuovi
 *    prodotti decisi dalla titolare nell'app); la pagina parte con quelli
 *    scritti dalla build, così si vede subito anche senza connessione
 *  - filtri per marca, tipo e "Consigliati" + ricerca
 *  - scheda del prodotto (foto, descrizione, formato, ingredienti, varianti)
 *  - borsa salvata nel telefono (localStorage): resta anche se chiudi la pagina
 *  - invio della richiesta al salone (nome, telefono, email facoltativa):
 *    la titolare riceve una notifica nell'app e un'email
 *
 * Nessun pagamento online e nessun account cliente: si paga al ritiro.
 */
(function () {
  'use strict';

  var SHOP = window.SHOP || {};
  var P = window.Prodotti;
  var PRODOTTI = window.PRODOTTI || [];
  var perId = {};
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var euro = P.euro;
  var esc = P.esc;
  var CHIAVE = 'ateliervela-borsa';

  function indicizza() {
    perId = {};
    PRODOTTI.forEach(function (p) { perId[p.id] = p; });
  }
  indicizza();

  /* ------------------------- Filtri e ricerca ------------------------- */
  var stato = { marca: '', tipo: '', testo: '', consigliati: false };

  function filtra() {
    var visibili = 0;
    var parole = stato.testo.toLowerCase().split(/\s+/).filter(Boolean);
    $$('[data-prodotto]').forEach(function (el) {
      var ok = (!stato.marca || el.getAttribute('data-marca') === stato.marca) &&
        (!stato.tipo || el.getAttribute('data-tipo') === stato.tipo) &&
        (!stato.consigliati || el.getAttribute('data-consigliato') === '1') &&
        parole.every(function (w) { return el.getAttribute('data-cerca').indexOf(w) >= 0; });
      el.hidden = !ok;
      if (ok) visibili += 1;
    });
    $('[data-conteggio]').textContent = visibili + (visibili === 1 ? ' prodotto' : ' prodotti');
    $('[data-vuoto]').hidden = visibili > 0;
  }

  function aggiornaFiltri() {
    $$('[data-filtro-marca]').forEach(function (x) { x.classList.toggle('is-attivo', x.getAttribute('data-filtro-marca') === stato.marca && !stato.consigliati); });
    $$('[data-filtro-tipo]').forEach(function (x) { x.classList.toggle('is-attivo', x.getAttribute('data-filtro-tipo') === stato.tipo); });
    var c = $('[data-filtro-consigliati]');
    c.classList.toggle('is-attivo', stato.consigliati);
    c.setAttribute('aria-pressed', stato.consigliati ? 'true' : 'false');
    c.hidden = !PRODOTTI.some(function (p) { return p.consigliato; });
  }

  document.addEventListener('click', function (e) {
    var f = e.target.closest('[data-filtro-marca],[data-filtro-tipo],[data-filtro-consigliati]');
    if (!f) return;
    if (f.hasAttribute('data-filtro-consigliati')) { stato.consigliati = !stato.consigliati; if (stato.consigliati) stato.marca = ''; }
    else if (f.hasAttribute('data-filtro-marca')) { stato.marca = f.getAttribute('data-filtro-marca'); stato.consigliati = false; }
    else stato.tipo = f.getAttribute('data-filtro-tipo');
    aggiornaFiltri();
    filtra();
  });
  var cerca = $('[data-cerca]');
  cerca.addEventListener('input', function () { stato.testo = cerca.value.trim(); filtra(); });

  /** Ridisegna griglia e filtri con i prodotti aggiornati. */
  function ridisegna() {
    $('[data-griglia]').innerHTML = P.grigliaHtml(PRODOTTI, SHOP.etichetta);
    $$('[data-filtro-marca]').forEach(function (b) { if (b.getAttribute('data-filtro-marca')) b.remove(); });
    $('[data-filtri-marca]').insertAdjacentHTML('beforeend', P.filtriHtml(PRODOTTI, 'marca'));
    $('[data-filtri-tipo]').innerHTML = P.filtriHtml(PRODOTTI, 'tipo');
    var esiste = function (attr, v) { return $$('[' + attr + ']').some(function (b) { return b.getAttribute(attr) === v; }); };
    if (stato.marca && !esiste('data-filtro-marca', stato.marca)) stato.marca = '';
    if (stato.tipo && !esiste('data-filtro-tipo', stato.tipo)) stato.tipo = '';
    aggiornaFiltri();
    filtra();
  }
  aggiornaFiltri();
  filtra();

  /* ------------------------------ Borsa ------------------------------- */
  // Voce della borsa: "<id>" oppure "<id>|<variante>" → quantità
  var borsa = {};
  try { borsa = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { borsa = {}; }
  var idDi = function (k) { return k.split('|')[0]; };
  var varianteDi = function (k) { return k.split('|').slice(1).join('|'); };
  function pulisciBorsa() {
    Object.keys(borsa).forEach(function (k) {
      var p = perId[idDi(k)];
      if (!p || p.esaurito || (varianteDi(k) && p.varianti.indexOf(varianteDi(k)) < 0)) delete borsa[k];
    });
  }
  pulisciBorsa();

  function salva() {
    try { localStorage.setItem(CHIAVE, JSON.stringify(borsa)); } catch (e) { /* storage non disponibile */ }
    aggiornaBorsa();
  }
  function numeroPezzi() { return Object.keys(borsa).reduce(function (t, k) { return t + borsa[k]; }, 0); }
  function totale() { return Object.keys(borsa).reduce(function (t, k) { return t + borsa[k] * perId[idDi(k)].prezzo; }, 0); }

  function aggiungi(id, quanti, variante) {
    var k = id + (variante ? '|' + variante : '');
    borsa[k] = Math.min(20, (borsa[k] || 0) + (quanti || 1));
    salva();
    var btn = $('[data-apri-borsa]');
    btn.classList.remove('is-saltella');
    void btn.offsetWidth;
    btn.classList.add('is-saltella');
    avviso(perId[id].nome + ' aggiunto alla borsa');
  }

  function aggiornaBorsa() {
    var n = numeroPezzi();
    var btn = $('[data-apri-borsa]');
    btn.hidden = n === 0;
    $('[data-borsa-numero]').textContent = n;
    var elenco = $('[data-borsa-elenco]');
    var chiavi = Object.keys(borsa);
    if ($('[data-borsa-ok]').hidden) $('[data-borsa-form]').hidden = !chiavi.length;
    $('[data-borsa-totale]').textContent = euro(totale());
    elenco.innerHTML = chiavi.length ? '<ul class="borsa-elenco">' + chiavi.map(function (k) {
      var p = perId[idDi(k)];
      var v = varianteDi(k);
      return '<li>' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="" width="60" height="75">' : '<span></span>') +
        '<div><small>' + esc(p.marca) + '</small><strong>' + esc(p.nome) + '</strong>' + (v ? '<em>' + esc(v) + '</em>' : '') + '<span>' + euro(p.prezzo) + '</span></div>' +
        '<div class="quantita"><button type="button" data-meno="' + esc(k) + '" aria-label="Uno in meno">−</button><b>' + borsa[k] + '</b>' +
        '<button type="button" data-piu="' + esc(k) + '" aria-label="Uno in più">+</button></div></li>';
    }).join('') + '</ul>' : '<p class="borsa-vuota">La borsa è vuota. Tocca <b>+</b> su un prodotto per aggiungerlo.</p>';
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-aggiungi],[data-apri],[data-piu],[data-meno],[data-apri-borsa],[data-chiudi],[data-scheda-aggiungi]');
    if (!t) return;
    if (t.hasAttribute('data-aggiungi')) aggiungi(t.getAttribute('data-aggiungi'));
    else if (t.hasAttribute('data-apri')) apriScheda(t.getAttribute('data-apri'));
    else if (t.hasAttribute('data-piu')) { borsa[t.getAttribute('data-piu')] = Math.min(20, borsa[t.getAttribute('data-piu')] + 1); salva(); }
    else if (t.hasAttribute('data-meno')) {
      var k = t.getAttribute('data-meno');
      borsa[k] -= 1;
      if (borsa[k] <= 0) delete borsa[k];
      salva();
    } else if (t.hasAttribute('data-apri-borsa')) { mostraForm(); apri('borsa'); }
    else if (t.hasAttribute('data-chiudi')) chiudi();
    else if (t.hasAttribute('data-scheda-aggiungi')) {
      var sel = $('[data-scheda-variante]');
      if (sel && !sel.value) { sel.focus(); avviso('Scegli prima la variante'); return; }
      aggiungi(t.getAttribute('data-scheda-aggiungi'), Number($('[data-scheda-quantita]').textContent), sel ? sel.value : '');
      chiudi();
    }
  });

  /* ------------------------ Fogli (scheda, borsa) ---------------------- */
  var aperto = null;
  var focusPrima = null;
  function apri(nome) {
    chiudi(true);
    aperto = $('[data-foglio="' + nome + '"]');
    focusPrima = document.activeElement;
    aperto.hidden = false;
    void aperto.offsetWidth;
    aperto.classList.add('is-aperto');
    document.body.classList.add('foglio-aperto');
    var x = $('.foglio__x', aperto);
    if (x) x.focus();
  }
  function chiudi(subito) {
    if (!aperto) return;
    var f = aperto;
    aperto = null;
    f.classList.remove('is-aperto');
    document.body.classList.remove('foglio-aperto');
    setTimeout(function () { f.hidden = true; }, subito === true ? 0 : 400);
    if (focusPrima && focusPrima.focus) focusPrima.focus();
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudi(); });

  function apriScheda(id) {
    var p = perId[id];
    if (!p) return;
    var varianti = p.varianti.length
      ? '<label class="scheda__variante"><span>Scegli</span><select data-scheda-variante><option value="">—</option>' +
        p.varianti.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('') + '</select></label>'
      : '';
    $('[data-scheda]').innerHTML =
      '<div class="scheda__foto">' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="' + esc(p.marca + ' ' + p.nome) + '">' : '') +
        (p.consigliato ? '<span class="prodotto__consigliato">' + esc(SHOP.etichetta) + '</span>' : '') + '</div>' +
      '<div class="scheda__testo">' +
        '<p class="prodotto__marca">' + esc(p.marca) + ' · ' + esc(p.tipo) + (p.formato ? ' · ' + esc(p.formato) : '') + '</p>' +
        '<h2 id="scheda-nome">' + esc(p.nome) + '</h2>' +
        '<p class="scheda__prezzo">' + euro(p.prezzo) + '</p>' +
        '<p class="scheda__desc">' + esc(p.descrizione) + '</p>' +
        (p.ingredienti ? '<details class="scheda__ingredienti"><summary>Ingredienti</summary><p>' + esc(p.ingredienti) + '</p></details>' : '') +
        (p.esaurito
          ? '<p class="scheda__esaurito">Al momento esaurito: chiedici quando torna disponibile.</p>'
          : varianti + '<div class="scheda__azioni"><div class="quantita quantita--grande"><button type="button" data-scheda-meno aria-label="Uno in meno">−</button><b data-scheda-quantita>1</b><button type="button" data-scheda-piu aria-label="Uno in più">+</button></div>' +
            '<button class="btn btn--pieno" type="button" data-scheda-aggiungi="' + esc(p.id) + '">Aggiungi alla borsa</button></div>') +
        '<p class="nota">Ritiro e pagamento in salone.</p>' +
      '</div>';
    var q = $('[data-scheda-quantita]');
    if (q) {
      $('[data-scheda-piu]').addEventListener('click', function () { q.textContent = Math.min(20, Number(q.textContent) + 1); });
      $('[data-scheda-meno]').addEventListener('click', function () { q.textContent = Math.max(1, Number(q.textContent) - 1); });
    }
    apri('prodotto');
  }

  /* --------------------- Invio della richiesta ------------------------ */
  var form = $('[data-borsa-form]');
  function mostraForm() {
    $('[data-borsa-ok]').hidden = true;
    $('[data-borsa-elenco]').hidden = false;
    $('[data-borsa-errore]').hidden = true;
    aggiornaBorsa();
  }
  function errore(testo) {
    var e = $('[data-borsa-errore]');
    e.innerHTML = testo;
    e.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var nome = f.nome.value.trim();
    var telefono = f.telefono.value.trim();
    var email = f.email.value.trim();
    if (nome.length < 2) { f.nome.focus(); return errore('Scrivi nome e cognome.'); }
    if (!/^\+?[0-9\s().-]{6,20}$/.test(telefono)) { f.telefono.focus(); return errore('Scrivi un numero di telefono valido: ti avvisiamo lì quando i prodotti sono pronti.'); }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { f.email.focus(); return errore("Controlla l'email (oppure lasciala vuota)."); }
    var chiavi = Object.keys(borsa);
    if (chiavi.some(function (k) { return !perId[idDi(k)].pid; })) {
      return errore('Lo shop online non è raggiungibile in questo momento. Chiamaci al <a href="tel:' + esc(SHOP.telefono) + '">telefono</a>: la tua lista resta salvata qui.');
    }
    var btn = $('[data-borsa-invia]');
    btn.disabled = true;
    btn.textContent = 'Invio in corso…';
    $('[data-borsa-errore]').hidden = true;
    fetch(SHOP.piattaforma + '/api/orders?shop=' + encodeURIComponent(SHOP.negozio), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        customer: { name: nome, phone: telefono, email: email },
        items: chiavi.map(function (k) { return { id: perId[idDi(k)].pid, qty: borsa[k], variant: varianteDi(k) }; }),
        notes: f.quando.value.trim() ? 'Ritiro: ' + f.quando.value.trim() : '',
        website: f.website.value,
      }),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) {
        if (!res.ok) throw new Error((d.error && d.error.message) || 'Invio non riuscito, riprova.');
        return d;
      });
    }).then(function (ordine) {
      borsa = {};
      form.reset();
      form.hidden = true;
      $('[data-borsa-elenco]').hidden = true;
      $('[data-borsa-ok-numero]').textContent = 'Numero richiesta: ' + ordine.number + ' · Totale ' + euro(ordine.total) + ', da pagare in salone.';
      $('[data-borsa-ok]').hidden = false;
      salva();
      aggiorna(); // disponibilità aggiornate
    }).catch(function (err) {
      var rete = err instanceof TypeError;
      errore(rete
        ? 'Connessione assente: riprova tra poco oppure chiamaci al <a href="tel:' + esc(SHOP.telefono) + '">telefono</a>.'
        : esc(err.message));
    }).then(function () {
      btn.disabled = false;
      btn.textContent = 'Invia la richiesta';
    });
  });

  /* --------------------- Prodotti aggiornati dal salone --------------- */
  function aggiorna() {
    if (!SHOP.piattaforma || !window.fetch) return;
    fetch(SHOP.piattaforma + '/api/products?shop=' + encodeURIComponent(SHOP.negozio), { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (!d.products || !d.products.length) return;
        PRODOTTI = d.products.map(function (p) { return P.daPiattaforma(p, SHOP.piattaforma); });
        if (d.recommendedLabel) SHOP.etichetta = d.recommendedLabel;
        $$('[data-filtro-consigliati]').forEach(function (b) { b.textContent = '★ ' + SHOP.etichetta; });
        indicizza();
        pulisciBorsa();
        ridisegna();
        aggiornaBorsa();
      })
      .catch(function () { /* restano i prodotti della pagina */ });
  }

  /* ------------------------------ Avviso ------------------------------ */
  var toast = document.createElement('div');
  toast.className = 'shop-avviso';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  var timerAvviso;
  function avviso(t) {
    toast.textContent = t;
    toast.classList.add('is-visibile');
    clearTimeout(timerAvviso);
    timerAvviso = setTimeout(function () { toast.classList.remove('is-visibile'); }, 2200);
  }

  aggiornaBorsa();
  aggiorna();
})();
