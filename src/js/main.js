/**
 * Atelier Vela Hair — comportamento delle pagine.
 *
 *  1. Testata (trasparente sopra le foto, si nasconde scorrendo in giù) e menu
 *  2. Hero a slideshow con barre di avanzamento
 *  3. Slider dei lavori: swipe, frecce, tastiera, autoplay, miniature, schermo intero
 *  4. Caroselli (servizi, lavori) con le frecce su computer
 *  5. Comparsa degli elementi allo scorrimento + leggero parallasse
 *  6. Listino, orari e recensioni aggiornati dalla piattaforma
 *  7. Badge "Aperto ora / Chiuso"
 *  8. Barra flottante del telefono e pagina Prenota
 *
 * Tutto funziona anche se la piattaforma non risponde: restano listino e
 * orari scritti nella pagina al momento della build.
 */
(function () {
  'use strict';

  var SITO = window.SITO || {};
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var movimentoRidotto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------ 1. Testata e menu ------------------------ */
  var testata = $('[data-testata]');
  var barra = $('[data-barra]');
  var ultimoY = window.scrollY;
  function alloScroll() {
    var y = window.scrollY;
    if (testata) {
      testata.classList.toggle('is-scrollata', y > 40);
      // Scorrendo in giù la testata si nasconde, risalendo ricompare
      if (Math.abs(y - ultimoY) > 4) { // ignora i micro-movimenti del dito
        var nascondi = y > 400 && y > ultimoY && !document.body.classList.contains('menu-aperto');
        testata.classList.toggle('is-nascosta', nascondi);
        // La barra delle categorie del listino sale quando la testata sparisce
        document.body.classList.toggle('testata-nascosta', nascondi);
      }
    }
    if (barra) barra.classList.toggle('is-visibile', y > 280 || !$('[data-hero]'));
    ultimoY = y;
  }
  window.addEventListener('scroll', alloScroll, { passive: true });
  alloScroll();

  var menuBtn = $('[data-menu-btn]');
  var menu = $('#menu');
  function apriMenu(aperto) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', String(aperto));
    $('[data-menu-testo]').textContent = aperto ? 'Chiudi' : 'Menu';
    menu.classList.toggle('is-aperto', aperto);
    document.body.classList.toggle('menu-aperto', aperto);
    if (aperto) testata.classList.remove('is-nascosta');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { apriMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) apriMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') apriMenu(false); });
  }

  /* ------------- Swipe col dito: orizzontale o verticale? ------------- */
  /**
   * Su telefono, se il dito va anche un po' in diagonale, il browser tende a
   * scorrere la pagina invece della slide. Qui decidiamo noi: dopo i primi
   * 8px, se il movimento è più di lato che in giù la slide "si aggancia" e la
   * pagina resta ferma; altrimenti lasciamo scorrere la pagina normalmente.
   *
   * opzioni: inizio(), muovi(dx), fine(dx, velocità px/ms)
   */
  function swipe(el, opzioni) {
    var x0, y0, t0, verso, dx;
    el.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { verso = 'no'; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); verso = null; dx = 0;
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (verso === 'no' || verso === 'y') return;
      var mx = e.touches[0].clientX - x0;
      var my = e.touches[0].clientY - y0;
      if (!verso) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        // Basta che il dito vada di lato poco più che in verticale (angolo ~55°)
        verso = Math.abs(mx) > Math.abs(my) * 0.7 ? 'x' : 'y';
        if (verso === 'x' && opzioni.inizio) opzioni.inizio();
        if (verso === 'y') return;
      }
      e.preventDefault(); // la pagina non scende mentre si sfoglia la slide
      dx = mx;
      if (opzioni.muovi) opzioni.muovi(dx);
    }, { passive: false });
    function fine() {
      if (verso === 'x' && opzioni.fine) opzioni.fine(dx, Math.abs(dx) / Math.max(1, Date.now() - t0));
      verso = 'no';
    }
    el.addEventListener('touchend', fine);
    el.addEventListener('touchcancel', fine);
  }

  /* ---------------------- 2. Hero a slideshow ---------------------- */
  var hero = $('[data-hero]');
  if (hero) {
    var slides = $$('.hero__slide', hero);
    var indicatori = $('[data-indicatori]', hero);
    var durata = Number(hero.getAttribute('data-durata')) || 6000;
    var attuale = 0;
    var timer = null;
    hero.style.setProperty('--durata', durata + 'ms');

    slides.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Foto ' + (i + 1));
      b.addEventListener('click', function () { mostraHero(i); });
      indicatori.appendChild(b);
    });
    var bottoni = $$('button', indicatori);

    function mostraHero(i) {
      attuale = (i + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-attiva', k === attuale); });
      bottoni.forEach(function (b, k) {
        b.classList.remove('is-attivo');
        b.classList.toggle('is-fatto', k < attuale);
      });
      void bottoni[attuale].offsetWidth; // riavvia l'animazione della barra
      bottoni[attuale].classList.add('is-attivo');
      clearTimeout(timer);
      if (!movimentoRidotto) timer = setTimeout(function () { mostraHero(attuale + 1); }, durata);
    }
    mostraHero(0);

    // Swipe a destra/sinistra sulla hero: foto precedente/successiva
    swipe(hero, {
      fine: function (dx, v) { if (Math.abs(dx) > 40 || v > 0.4) mostraHero(attuale + (dx < 0 ? 1 : -1)); },
    });
  }

  /* ---------------------- 3. Slider dei lavori ---------------------- */
  $$('[data-slider]').forEach(function (slider) {
    var palco = $('[data-palco]', slider);
    var slides = $$('.slide', slider);
    var mini = $$('[data-vai]', slider);
    var numero = $('[data-numero]', slider);
    var progresso = $('[data-progresso]', slider);
    var durata = Number(slider.getAttribute('data-autoplay')) || 0;
    var attuale = 0;
    var timer = null;
    var inVista = false;
    var inPausa = false;
    slider.style.setProperty('--durata', durata + 'ms');

    function vai(i, verso) {
      var prossimo = (i + slides.length) % slides.length;
      if (prossimo === attuale) return;
      var dir = verso || (prossimo > attuale ? 1 : -1);
      slides.forEach(function (s) { s.classList.remove('is-uscente'); });
      slides[attuale].classList.remove('is-attiva');
      slides[attuale].classList.add('is-uscente');
      var nuova = slides[prossimo];
      nuova.classList.toggle('verso-sinistra', dir < 0);
      void nuova.offsetWidth; // fa partire la transizione da capo
      nuova.classList.add('is-attiva');
      attuale = prossimo;
      numero.textContent = String(attuale + 1).padStart(2, '0');
      mini.forEach(function (m, k) { m.classList.toggle('is-attiva', k === attuale); });
      if (mini[attuale]) {
        var box = mini[attuale].parentNode;
        box.scrollTo({ left: mini[attuale].offsetLeft - box.clientWidth / 2 + mini[attuale].clientWidth / 2, behavior: 'smooth' });
      }
      // Precarica la foto successiva
      var dopo = slides[(attuale + 1) % slides.length].querySelector('img');
      if (dopo && dopo.loading === 'lazy') dopo.loading = 'eager';
      riparti();
    }

    function riparti() {
      clearTimeout(timer);
      slider.classList.remove('is-in-corso');
      if (!durata || movimentoRidotto || !inVista || inPausa) return;
      void progresso.offsetWidth;
      slider.classList.add('is-in-corso');
      timer = setTimeout(function () { vai(attuale + 1, 1); }, durata);
    }

    $('[data-prec]', slider).addEventListener('click', function () { vai(attuale - 1, -1); });
    $('[data-succ]', slider).addEventListener('click', function () { vai(attuale + 1, 1); });
    mini.forEach(function (m) { m.addEventListener('click', function () { vai(Number(m.getAttribute('data-vai'))); }); });

    // Swipe col dito: la foto segue il dito, poi cambia (o torna al suo posto)
    function fotoAttiva() { return slides[attuale].querySelector('img'); }
    swipe(palco, {
      inizio: function () { inPausa = true; riparti(); fotoAttiva().style.transition = 'none'; },
      muovi: function (dx) { fotoAttiva().style.transform = 'translateX(' + (dx * 0.35).toFixed(1) + 'px) scale(1.02)'; },
      fine: function (dx, v) {
        var img = fotoAttiva();
        img.style.transition = '';
        img.style.transform = '';
        inPausa = false;
        if (Math.abs(dx) > 40 || v > 0.4) vai(attuale + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        else riparti();
      },
    });

    // Trascinamento col mouse (computer)
    var x0 = null;
    palco.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { x0 = e.clientX; inPausa = true; riparti(); } });
    window.addEventListener('pointerup', function (e) {
      if (x0 === null || e.pointerType !== 'mouse') return;
      var dx = e.clientX - x0;
      x0 = null;
      inPausa = false;
      if (Math.abs(dx) > 40) vai(attuale + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else riparti();
    });
    palco.addEventListener('mouseenter', function () { inPausa = true; riparti(); });
    palco.addEventListener('mouseleave', function () { inPausa = false; riparti(); });

    // Frecce della tastiera quando lo slider è sullo schermo
    document.addEventListener('keydown', function (e) {
      if (!inVista && !slider.classList.contains('is-intero')) return;
      if (e.key === 'ArrowRight') vai(attuale + 1, 1);
      if (e.key === 'ArrowLeft') vai(attuale - 1, -1);
      if (e.key === 'Escape' && slider.classList.contains('is-intero')) schermoIntero(false);
    });

    // Schermo intero
    function schermoIntero(on) {
      slider.classList.toggle('is-intero', on);
      document.body.classList.toggle('slider-intero', on);
    }
    $('[data-schermo]', slider).addEventListener('click', function () { schermoIntero(!slider.classList.contains('is-intero')); });

    // L'autoplay va solo quando lo slider si vede
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (voci) {
        inVista = voci[0].isIntersecting;
        riparti();
      }, { threshold: 0.35 }).observe(palco);
    }
  });

  /* ---------------- 4. Caroselli (servizi, lavori) ---------------- */
  // Col dito: il carosello segue il dito e poi si ferma sulla scheda giusta
  $$('.carosello').forEach(function (box) {
    var partenza = 0;
    var schede = function () { return Array.prototype.slice.call(box.children); };
    var padding = function () { return parseFloat(getComputedStyle(box).scrollPaddingLeft) || 0; };
    // Posizione di scorrimento a cui la scheda è allineata a sinistra
    var posizione = function (s) { return s.getBoundingClientRect().left - box.getBoundingClientRect().left + box.scrollLeft - padding(); };
    function vicina(x) {
      var migliore = 0;
      schede().forEach(function (s, i) { if (Math.abs(posizione(s) - x) < Math.abs(posizione(schede()[migliore]) - x)) migliore = i; });
      return migliore;
    }
    swipe(box, {
      inizio: function () { partenza = box.scrollLeft; box.classList.add('is-trascinato'); },
      muovi: function (dx) { box.scrollLeft = partenza - dx; },
      fine: function (dx, v) {
        var i = vicina(partenza);
        if (Math.abs(dx) > 40 || v > 0.4) i += dx < 0 ? 1 : -1;
        var arrivo = schede()[Math.max(0, Math.min(schede().length - 1, i))];
        var sinistra = posizione(arrivo);
        box.classList.remove('is-trascinato');
        box.scrollTo({ left: sinistra, behavior: movimentoRidotto ? 'auto' : 'smooth' });
      },
    });
  });
  $$('[data-scorri]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = document.getElementById(btn.getAttribute('data-scorri'));
      var passo = box.firstElementChild ? box.firstElementChild.getBoundingClientRect().width + 14 : 300;
      box.scrollBy({ left: passo * Number(btn.getAttribute('data-dir')), behavior: 'smooth' });
    });
  });

  /* ---------- 5. Comparsa allo scorrimento e parallasse ---------- */
  function osservaRivela() {
    var elementi = $$('.rivela:not(.is-visibile), .rivela-foto:not(.is-visibile)');
    if (!('IntersectionObserver' in window)) { elementi.forEach(function (el) { el.classList.add('is-visibile'); }); return; }
    var osservatore = new IntersectionObserver(function (voci) {
      voci.forEach(function (v) {
        if (!v.isIntersecting) return;
        var fratelli = $$('.rivela', v.target.parentNode);
        var k = fratelli.indexOf(v.target);
        if (k > 0) v.target.style.transitionDelay = Math.min(k, 5) * 90 + 'ms';
        v.target.classList.add('is-visibile');
        osservatore.unobserve(v.target);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    elementi.forEach(function (el) { osservatore.observe(el); });
  }
  osservaRivela();

  var parallasse = $$('[data-parallasse]');
  if (parallasse.length && !movimentoRidotto) {
    var muovi = function () {
      parallasse.forEach(function (el) {
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        var p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight;
        el.style.transform = 'translate3d(0,' + (p * -60).toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () { window.requestAnimationFrame(muovi); }, { passive: true });
    muovi();
  }

  /* ------------- 6. Dati aggiornati dalla piattaforma ------------- */
  function api(percorso) {
    if (!SITO.piattaforma) return Promise.reject(new Error('piattaforma non configurata'));
    var url = SITO.piattaforma + '/api/' + percorso + (percorso.indexOf('?') < 0 ? '?' : '&') + 'shop=' + encodeURIComponent(SITO.negozio);
    return fetch(url, { headers: { Accept: 'application/json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  // Pulsanti con data-servizio="Nome servizio": aprono il widget già su quel servizio
  function collegaServizi(servizi) {
    $$('[data-servizio]').forEach(function (el) {
      var nome = el.getAttribute('data-servizio').toLowerCase();
      var s = servizi.find(function (x) { return x.name.toLowerCase() === nome; });
      if (s) el.setAttribute('data-booking-service', s.id);
    });
  }

  if (window.Listino) {
    api('services').then(function (servizi) {
      // Il listino online sostituisce quello della build solo se è completo (con le categorie)
      if (!Array.isArray(servizi) || !servizi.length || !servizi.some(function (s) { return s.category; })) return;
      $$('[data-listino]').forEach(function (box) {
        var categoria = box.getAttribute('data-categoria');
        box.innerHTML = window.Listino.listinoHtml(servizi, categoria ? { categoria: categoria, titoli: false } : {});
      });
      collegaServizi(servizi);
    }).catch(function () { /* resta il listino della build */ });

    api('opening-hours').then(function (orari) {
      SITO.orari = orari;
      $$('[data-orari]').forEach(function (box) { box.innerHTML = window.Listino.orariHtml(orari); });
      aggiornaAperto();
    }).catch(function () { /* restano gli orari della build */ });
  }

  // Recensioni vere da Google (se la scheda è collegata nel pannello). Mai inventate.
  var boxRecensioni = $('[data-recensioni]');
  if (boxRecensioni && window.Listino) {
    api('reviews').then(function (r) {
      var elenco = (r && r.reviews || []).filter(function (x) { return x.text; }).slice(0, 6);
      if (!elenco.length) return;
      var esc = window.Listino.esc;
      boxRecensioni.innerHTML = elenco.map(function (x) {
        var stelle = new Array(Math.round(x.rating || 5) + 1).join('★');
        return '<figure class="recensione rivela"><div class="recensione__stelle" aria-label="' + x.rating + ' stelle su 5">' + stelle + '</div>' +
          '<blockquote>' + esc(x.text) + '</blockquote>' +
          '<figcaption class="recensione__autore">' + esc(x.author) + (x.when ? ' · <span class="nota">' + esc(x.when) + '</span>' : '') + '</figcaption></figure>';
      }).join('');
      osservaRivela();
    }).catch(function () { /* resta l'invito a lasciare una recensione */ });
  }

  /* ------------------- 7. Badge "Aperto ora" ------------------- */
  function adessoInItalia() {
    var parti = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (p) { parti[p.type] = p.value; });
    var giorni = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { giorno: giorni[parti.weekday], minuti: Number(parti.hour) * 60 + Number(parti.minute) };
  }
  function minuti(hhmm) { var p = hhmm.split(':'); return Number(p[0]) * 60 + Number(p[1]); }

  function aggiornaAperto() {
    if (!SITO.orari) return;
    var ora = adessoInItalia();
    var fasce = SITO.orari[ora.giorno] || SITO.orari[String(ora.giorno)] || [];
    var aperta = fasce.find(function (f) { return ora.minuti >= minuti(f.start) && ora.minuti < minuti(f.end); });
    var prossima = fasce.find(function (f) { return ora.minuti < minuti(f.start); });
    var testo = aperta ? 'Aperto ora · fino alle ' + aperta.end : prossima ? 'Chiuso · apre alle ' + prossima.start : 'Chiuso ora';
    $$('[data-aperto]').forEach(function (el) {
      el.textContent = testo;
      el.classList.toggle('aperto--chiuso', !aperta);
      el.hidden = false;
    });
    $$('.orari__riga').forEach(function (riga) { riga.classList.toggle('is-oggi', Number(riga.getAttribute('data-giorno')) === ora.giorno); });
  }
  aggiornaAperto();

  /* -------- Listino: evidenzia la categoria che si sta guardando -------- */
  var filtri = $('[data-filtri]');
  if (filtri && 'IntersectionObserver' in window) {
    var osservaCategorie = function () {
      var link = $$('a', filtri);
      var obs = new IntersectionObserver(function (voci) {
        voci.forEach(function (v) {
          if (!v.isIntersecting) return;
          link.forEach(function (a) {
            var attivo = a.getAttribute('href') === '#' + v.target.id;
            a.classList.toggle('is-attivo', attivo);
            if (attivo) filtri.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' });
          });
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      $$('.listino__gruppo').forEach(function (g) { obs.observe(g); });
    };
    osservaCategorie();
  }

  /* ------------------- 8. Pagina Prenota ------------------- */
  // Sulla pagina /prenota/ il modulo è già aperto: i pulsanti "Prenota" portano al modulo
  // invece di aprire un popup, e "Chiudi" dentro il modulo riporta alla home.
  var iframePrenota = $('[data-prenota-iframe]');
  if (iframePrenota) {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-booking-open]');
      if (!el) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      iframePrenota.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, true);
    window.addEventListener('message', function (e) {
      if (e.origin === SITO.piattaforma && e.data && e.data.source === 'booking-widget' && e.data.type === 'close') {
        window.location.href = '/';
      }
    });
  }

  /* ------------------- 9. Cookie e mappa ------------------- */
  // Nessun cookie di profilazione. La mappa di Google (che usa cookie di Google)
  // si carica solo con il consenso: "Accetta" nel banner o "Mostra la mappa".
  var CONSENSO = 'ateliervela-cookie';
  var leggiConsenso = function () { try { return localStorage.getItem(CONSENSO); } catch (e) { return null; } };
  var scriviConsenso = function (v) { try { localStorage.setItem(CONSENSO, v); } catch (e) { /* storage non disponibile */ } };
  var banner = $('[data-cookie]');

  function caricaMappe() {
    $$('[data-mappa-src]').forEach(function (f) {
      if (!f.src) f.src = f.getAttribute('data-mappa-src');
      f.hidden = false;
    });
    $$('[data-mappa-consenso]').forEach(function (c) { c.hidden = true; });
  }
  function scegli(v) {
    scriviConsenso(v);
    if (banner) banner.hidden = true;
    if (v === 'tutti') caricaMappe();
  }
  if (leggiConsenso() === 'tutti') caricaMappe();
  else if (!leggiConsenso() && banner) banner.hidden = false;
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-si]')) scegli('tutti');
    else if (e.target.closest('[data-cookie-no]')) scegli('necessari');
    else if (e.target.closest('[data-mappa-mostra]')) scegli('tutti');
    else if (e.target.closest('[data-cookie-preferenze]') && banner) banner.hidden = false;
  });
})();
