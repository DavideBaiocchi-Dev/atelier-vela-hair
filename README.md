# Atelier Vela Hair — sito web

Sito del salone **Atelier Vela Hair** (Via Rossini 42, Centro Storico, Pesaro).
È pensato prima di tutto per il telefono.

- **Pagine:** Home, Servizi, Tricologia, Chi siamo, Galleria, Dove siamo, Prenota
- **Prenotazioni:** gestite dalla piattaforma **Booking Platform** (repo `DavideBaiocchi-Dev/booking`, online su `booking.example.com`), negozio `atelier-vela-hair`
- **Pannello della titolare:** `https://booking.example.com/admin` (calendario giornaliero/settimanale, prenotazioni a mano, spostamenti, ferie, orari, servizi e prezzi)

---

## Come è fatto (e perché)

```
Sito (questa repo)                         Piattaforma (repo booking)
HTML + CSS + JS, nessun framework          Node.js + Express + MongoDB
───────────────────────────────            ──────────────────────────────
pagine, foto, testi, contatti   ──legge──▶  listino, prezzi, orari, recensioni
pulsanti "Prenota"              ──apre───▶  modulo di prenotazione (widget)
                                            pannello /admin della titolare
                                            email al cliente e alla titolare
                                            controllo anti doppia prenotazione
```

- **Il sito è statico**: semplici file HTML, CSS e JavaScript. Si apre subito anche col 4G, Google lo legge bene e l'hosting è gratuito.
  Non serve un framework (React, Vue…): sono poche pagine, e così ogni file si capisce aprendolo.
- **Le prenotazioni non sono duplicate qui**: usano la piattaforma già pronta e testata. Un solo sistema da mantenere per tutti i clienti.
- **Listino e orari arrivano dalla piattaforma**. Quando la titolare cambia un prezzo nel pannello, il sito lo mostra da solo:
  1. al momento della pubblicazione (build) il listino viene scritto nelle pagine;
  2. quando qualcuno apre la pagina, il browser lo aggiorna con i dati del momento.
  Se la piattaforma non risponde, il sito mostra il listino di riserva in `dati/servizi.json`.
- **Recensioni**: nessuna recensione inventata. Il riquadro è vuoto e invita a lasciarne una su Google. Quando nel pannello si collega la scheda Google del salone, le recensioni vere compaiono da sole.

## Struttura

```
atelier-vela-hair/
├── sito.config.json        ← DATI DEL SALONE: telefono, WhatsApp, indirizzo, link (si modificano qui)
├── dati/servizi.json       ← listino e orari di riserva (usati solo se la piattaforma non risponde)
├── dati/lavori.json        ← foto e titoli dello slider "I nostri lavori"
├── dati/prodotti.json      ← riserva dello shop (i prodotti veri si gestiscono dall'app del salone)
├── src/
│   ├── pages/              ← UNA PAGINA PER FILE (testi da modificare qui)
│   │   ├── index.html          Home
│   │   ├── servizi.html        Servizi e prezzi
│   │   ├── tricologia.html     Trattamenti tricologici
│   │   ├── chi-siamo.html
│   │   ├── galleria.html
│   │   ├── dove-siamo.html     Mappa, orari, telefono, WhatsApp
│   │   ├── prenota.html        Modulo di prenotazione a pagina intera (link per Instagram/Google)
│   │   ├── shop.html           Shop prodotti: scegli online, ritiro e pagamento in salone
│   │   └── 404.html
│   ├── partials/           ← parti comuni a tutte le pagine
│   │   ├── head.html           <head>: titolo, font, dati per Google
│   │   ├── header.html         logo e menu
│   │   ├── footer.html         piede, barra fissa del telefono, script
│   │   ├── recensioni.html     riquadro recensioni
│   │   └── cta.html            invito finale "Prenota ora"
│   ├── css/style.css       ← grafica (i colori sono in cima, nelle variabili)
│   ├── js/main.js          ← menu, hero a slideshow, slider dei lavori, animazioni, dati dalla piattaforma
│   ├── js/listino.js       ← come vengono disegnati listino e orari (usato da build e browser)
│   └── img/                ← foto e logo
├── scripts/
│   ├── build.js            ← crea il sito finito in dist/
│   └── dev.js              ← anteprima in locale con aggiornamento automatico
└── render.yaml             ← configurazione per la pubblicazione su Render
```

### Segnaposto nelle pagine
Nelle pagine si possono usare questi segnaposto, sostituiti durante la build:

| Scrivi | Diventa |
|---|---|
| `{{telefono}}`, `{{indirizzo}}`, `{{whatsappLink}}`… | un valore di `sito.config.json` |
| `{{> header}}` | il file `src/partials/header.html` |
| `{{listino}}` | il listino completo, diviso per categorie |
| `{{listino:Colore}}` | solo una categoria |
| `{{orari}}` | la tabella degli orari |

Qualunque link o pulsante con l'attributo `data-booking-open` apre il modulo di prenotazione.
Con `data-servizio="Nome servizio"` il modulo si apre già su quel servizio.

## Da fare prima di mostrarlo come definitivo

- [x] **Foto**: sono quelle del sito attuale del salone (lavori, interno, scaffale Davines, tricocamera). Per aggiungere un lavoro: metti la foto in `src/img/` e aggiungi una riga in `dati/lavori.json` (titolo e tipo compaiono nello slider). Prima di pubblicare, fai confermare alla titolare l'uso delle foto e dei titoli dati ai lavori.
- [ ] **Foto di Elena**: ancora nessuna; quando c'è, va in "Chi siamo" (`src/pages/chi-siamo.html`).
- [ ] **Prezzi e durate**: sono indicativi. La titolare li corregge dal pannello (Servizi).
- [ ] **WhatsApp**: il fisso non ha WhatsApp, quindi in `sito.config.json` il campo `whatsapp` è vuoto e i pulsanti WhatsApp non compaiono (al loro posto Chiama e Indicazioni; nello shop "Chiama per prenotare il ritiro"). Quando c'è un cellulare con WhatsApp, scrivilo lì (formato `393331234567`): tutti i pulsanti WhatsApp ricompaiono da soli.
- [ ] **Testo "Chi siamo"**: completalo con la storia di Elena (esperienza, formazione). Cerca `TESTO DA COMPLETARE` in `chi-siamo.html`.
- [ ] **Link recensioni Google**: da Google Business Profile → "Chiedi recensioni", incollalo in `linkRecensioniGoogle`.
- [ ] **Instagram**: se c'è, aggiungilo (campo `instagram`, poi un link nel footer).
- [ ] **Dominio**: `urlSito` in sito.config.json (oggi https://www.atelier-vela-hair.it) — si può anche impostare la variabile `SITO_URL` su Netlify.

## Shop prodotti

72 prodotti (Davines, Framesi, I.C.O.N., Nashi Argan). **Si gestiscono dall'app del salone** (piattaforma, sezione Shop): nome, marca, categoria, prezzo, descrizione, ingredienti, formato, varianti, foto dal telefono, disponibile/esaurito, badge "Consigliato da Elena". Il sito li legge dalla piattaforma sia alla build sia all'apertura della pagina, quindi le modifiche si vedono subito. `dati/prodotti.json` (con le foto in `src/img/prodotti/`) resta solo come riserva se la piattaforma non risponde.

Come funziona per il cliente: filtra per marca, tipo o "Consigliati", cerca, apre la scheda, aggiunge alla **borsa** (resta salvata sul telefono) e invia la richiesta con nome, telefono ed email facoltativa. Nessun account, **ritiro e pagamento in salone**. La titolare riceve una notifica nell'app e un'email di riserva.

Dopo una prenotazione il modulo propone 2–3 prodotti abbinati al servizio ("ritiro al mio appuntamento"): gli abbinamenti sono nel file del negozio sulla piattaforma (`shops/atelier-vela-hair.json` → `business.shop.pairings`).

## Cookie e privacy

Banner cookie in fondo alla pagina: il sito usa solo memoria locale tecnica (borsa e scelta sui cookie); la mappa di Google Maps si carica solo dopo "Accetta" o "Mostra la mappa". L'informativa privacy è quella del negozio sulla piattaforma (`{{privacyLink}}`).

## Avviarlo in locale

Serve solo **Node.js 20+** (nessun `npm install`: il sito non ha dipendenze).

```bash
npm run dev          # anteprima su http://localhost:8080, si aggiorna a ogni modifica
npm run build        # crea il sito finito in dist/
```

Listino, orari e prenotazioni usano la piattaforma online (`booking.example.com`).
Per provare con una piattaforma avviata sul tuo computer:

```bash
SITO_PIATTAFORMA=http://localhost:3000 npm run dev
```

## Metterlo online (gratis)

### Sito: Render Static Site (0 €)
1. Su [render.com](https://render.com) → **New → Blueprint** → scegli questa repo (usa `render.yaml`).
   In alternativa: **New → Static Site**, build command `node scripts/build.js`, publish directory `dist`.
2. Ogni `git push` ripubblica il sito in un minuto circa.
3. Dominio: Render → Settings → Custom Domains (es. `www.ateliervelahair.it`), poi aggiungi presso il registrar il record CNAME indicato. HTTPS è automatico.

Il sito statico **non si addormenta** (a differenza dei servizi Node gratuiti). Funzionano allo stesso modo anche Netlify o Cloudflare Pages.

> Il listino viene scritto nelle pagine al momento della build. Il browser lo aggiorna comunque a ogni visita, quindi non serve ripubblicare dopo un cambio di prezzo.

### Prenotazioni: già online
Il negozio `atelier-vela-hair` esiste già su `booking.example.com`. Per caricare listino, categorie e orari preparati per il salone, sul server della piattaforma:

```bash
cd ~/booking && git pull
node scripts/import-shop.js shops/atelier-vela-hair.json --replace-services
```

Per mostrare listino e orari **aggiornati in tempo reale** sul sito, la piattaforma deve avere la versione con il CORS di sola lettura (branch `claude/atelier-vela-hair-site-0omcdd` della repo `booking`).
Per limitare i siti autorizzati, imposta sul server `WIDGET_ALLOWED_ORIGINS=https://www.ateliervelahair.it https://atelier-vela-hair.onrender.com`.

### Costi
| Voce | Costo |
|---|---|
| Sito su Render Static | 0 € |
| Piattaforma prenotazioni | già attiva (VM esistente) |
| Database MongoDB Atlas M0 | 0 € (se si usa Atlas) |
| Email (Brevo, fino a 300 al giorno) | 0 € |
| Dominio `.it` | circa 10–15 € all'anno |
