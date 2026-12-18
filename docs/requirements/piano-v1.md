# Piano della versione 1 — da rivedere insieme

> Proposto il 2026-11-18 · Aggiornato il 2026-11-18 con i nuovi requisiti (schede più complete, problemi più comuni,
> "Nuova pianta") · **Stato: ✅ APPROVATO il 2026-11-18** (decisioni in fondo). Ordine di esecuzione: fasi 0 → 1 → 2 → 3 →
> 4 → 5 → 6, dopo la rinumerazione (la vecchia fase 4 "Collezione e schede" ora è la 3, l'anteprima live è la 4).
> Collegati: [visione del prodotto](visione-prodotto.md), [specifiche funzionali](specifiche-funzionali.md),
> [architettura](../architecture/architettura.md), [decisioni](../architecture/decisioni-da-prendere.md)

**Obiettivo della versione 1** (dalle specifiche, §2): chi apre l'app per la prima volta riesce a **riconoscere una pianta
di casa**, **salvarla** nella collezione e **ricevere promemoria di cura** adattati alla sua finestra e al meteo, senza
pagare e senza registrarsi.

## Nuovi requisiti del 2026-11-18: cosa entra nella v1 e cosa dopo
| Requisito | Dove | Versione | Perché |
|---|---|---|---|
| Schede più complete: acqua **quanto**, concime **tipo preciso**, temperatura **minima/ideale/massima** | F08, passo 3.3 | **v1** | Sono contenuti della scheda, non funzioni nuove: costa scriverli, non programmarli. Servono anche ai promemoria (5.3), che devono dire *quanto* annaffiare e *che* concime usare |
| Sezione **"Problemi più comuni"** (frequenza a parole, segnali, prevenzione) | F20, passo 3.3 | **v1** | Contenuto statico con fonti, come le altre sezioni: aiuta a prevenire, che è più facile che curare |
| **Avviso di rischio personalizzato** (es. poca luce + molta acqua → marciume) | V-11 | **v1.1** | Va bene solo se ogni regola "ambiente → rischio" ha una fonte. Per ora la fonte c'è per "troppa acqua → marciume", non per il ruolo della poca luce. Le abitudini di annaffiatura si conoscono solo dopo settimane d'uso. Si costruisce insieme alla diagnosi guidata (V-01), che usa lo stesso tipo di regole. Un avviso sbagliato spaventerebbe senza motivo |
| **"Nuova pianta"**: stanze e finestre salvate, posto migliore con il motivo, piano delle prime settimane con promemoria | F19, passo 5.4 | **v1** | È esattamente l'obiettivo della v1 (riconoscere, salvare, promemoria adattati alla finestra). Riusa pezzi già nel piano (riconoscimento, ricerca, stima del sole, promemoria): il lavoro nuovo è soprattutto collegarli |

### Nuovi requisiti del 2026-11-18 (sera)
| Requisito | Dove | Versione | Perché |
|---|---|---|---|
| Sezione **"Falsi miti"** in ogni scheda (mito, verdetto, cosa dicono le fonti, cosa fare) | F21, passo 3.3 | **v1** | Contenuto statico con fonti, come le altre sezioni: costa ricerca, non programmazione. I miti generali (es. la ghiaia sul fondo) si scrivono una volta per tutte le schede |
| Sezione **"Approfondimenti"**: articoli scelti a mano, solo titolo, sito, riga nostra e link | F22, passo 3.3 | **v1** | Un elenco statico nella scheda: nessun servizio esterno. Solo link, quindi consentiti; il lavoro è controllare che ogni articolo sia coerente con le fonti |
| **"Ultimi articoli su questa pianta"** dal feed RSS | V-13 | **v1.1** | I feed esistono (Le Georgiche, Gardenia), ma nessun sito concede esplicitamente di usarli in un'app: servono un **permesso scritto** e il **controllo umano** di ogni articolo ([fonti editoriali](../api-documentation/fonti-editoriali.md), [email](../api-documentation/email-permesso-feed.md)) |
| **Community** con consigli e voti | V-14, D12 | **da rivalutare nella v2** | Richiede account, server, moderazione quotidiana e obblighi privacy: tutto ciò che la v1 evita (D3). **D12 decisa: A**, solo link a community esistenti |

### Correzione fondamentale del 2026-11-18 (priorità massima)
| Requisito | Dove | Versione | Perché |
|---|---|---|---|
| **Scheda completa per QUALSIASI pianta riconosciuta**: specie → genere → tipo di pianta, tutte con tutte le sezioni; l'app dice quale livello usa | F07, F08, [D13](../architecture/decisioni-da-prendere.md#d13--schede-complete-per-qualsiasi-pianta-riconosciuta) (decisa), [progetto](../architecture/schede-su-larga-scala.md) | **v1 a rilasci progressivi** (decisione del 2026-11-18): R1 con tipi, note di famiglia e 30 specie di casa; R2 con le schede generate; poi schede nuove ogni settimana fino a T1, T2, T3 | Le "22 schede" erano un errore di pianificazione: un'app che riconosce migliaia di piante deve dare una scheda vera a ognuna. Il livello del tipo di pianta garantisce il 100% subito; specie e generi crescono a blocchi, partendo da ciò che la gente fotografa davvero (dati Pl@ntNet su GBIF) |

### Rilascio progressivo (decisioni dell'utente del 2026-11-18)
L'app deve diventare **utile il prima possibile, a pezzi**. Ogni rilascio si pubblica **appena è pronto e verificato**
(push su `main` → Vercel lo mette online da solo). Le date sono **stime** con circa 5 sessioni di lavoro a settimana e
dipendono da quando arrivano chiavi e account; si ricalcolano dopo R0 e dopo il primo blocco di schede. Dettagli in
[schede su larga scala §5](../architecture/schede-su-larga-scala.md#5-rilascio-progressivo-e-tempi-ricalcolati-il-2026-11-18).

| Rilascio | Cosa contiene | Passi del piano | Condizione | Quando (stima) |
|---|---|---|---|---|
| **R0** | Riconoscimento Pl@ntNet da foto per **qualsiasi pianta**: nome, specie simili, affidabilità a parole, "Non riesco a riconoscerla" con consigli di scatto | 2.1, 2.2, 2.3 e i messaggi d'errore di 2.4 | chiave Pl@ntNet su Vercel | **~1 settimana dopo la chiave: circa 26-27 novembre 2026** |
| **R1** | **18 schede per tipo di pianta** e **60 note di famiglia**: ogni foto ha subito una scheda completa | 3.3a (motore e schermata della scheda) + blocchi dei tipi e delle note (3.3b) | — | **circa 4-5 dicembre 2026** |
| **R2** | **Schede generate al momento** con l'AI gratuita, da dati reali, salvate per tutti | prova su 10 specie + 3.3c | account Cloudflare e Upstash (li crei tu) | **circa 11-14 dicembre 2026** |
| **Poi, ogni settimana** | 3-4 blocchi di **schede verificate** (30-40), che sostituiscono quelle generate: prima le 30 specie di casa più comuni (entro fine dicembre), poi generi di casa, generi all'aperto, balcone, orto | 3.3b | elenco casa e orto approvato | dal **15 dicembre 2026**; traguardo T1 **circa fine gennaio 2027** |
| Resto della v1 | Collezione, ricerca per nome, backup, anteprima live, ambiente e promemoria, rifiniture | fasi 3-6 | — | alternando codice e blocchi, come da piano |

**Contatori (quota per dispositivo, D5):** servono l'account Upstash. Se a R0 non è ancora pronto, R0 esce lo stesso con
il solo limite giornaliero di Pl@ntNet (messaggio chiaro quando finisce); la quota per dispositivo arriva appena
l'account c'è.

Revisione del piano: mancavano due funzioni già previste per la v1, ora aggiunte:
- **ricerca per nome (F06)**, che serve a "Nuova pianta" per chi non vuole fotografare;
- **riconoscimento guidato (F05)**.

## Regole che valgono per ogni passo
- Un passo alla volta. Prima di iniziarlo spiego cosa farò; alla fine riassumo cosa è cambiato (CLAUDE.md §2).
- Un passo è **"fatto" solo dopo la verifica** indicata. Se una verifica fallisce lo dico e mostro l'errore (§3).
- Ogni passo si chiude con un **commit** in italiano e con il controllo che non ci siano chiavi o dati personali (§7).
- Ogni funzione visibile all'utente ha la sua **voce nella Guida** e la sua spiegazione al primo ingresso (§6).
- Niente viene pubblicato online senza la tua conferma esplicita.
- Le prove sull'iPhone le fai tu. Io ti preparo i passi da seguire e una scheda da compilare o un testo da copiare.

Legenda della colonna "Tu": **—** = non serve niente da parte tua, oltre a leggere il riepilogo.

---

## Fase 0 — Basi

### 0.1 Pulizia della cronologia git
- **Cosa si costruisce:** si toglie dalla cronologia dei commit il percorso personale di Windows rimasto nel commit
  `f6b0700`, prima che il codice venga pubblicato. Nella versione attuale dei file non c'è più: resta solo nella storia.
- **Come si verifica:** una ricerca su tutta la cronologia (`git log -S`) non trova più il percorso; i file del progetto
  restano identici a prima. Prima della pulizia faccio una copia di sicurezza della cartella `.git`, fuori dal progetto.
- **Tu:** confermi la pulizia. Riscrive la cronologia, ma non è ancora stato pubblicato nulla, quindi non crea
  problemi ad altri.
- **✅ Fatto il 2026-11-18.**
  - Copia di sicurezza: `backup-git/plant-intelligence-prima-della-pulizia-2026-11-18.bundle`, nella cartella utente,
    fuori dal progetto e dalle cartelle sincronizzate nel cloud, verificata con `git bundle verify`.
  - Il percorso è stato sostituito con `<cartella-utente>` nell'unico commit che lo conteneva, "Pagina di prova D11"
    (prima `f6b0700`): 5 righe in 3 file.
  - Verifiche:
    - l'impronta dei file attuali (albero dell'ultimo commit) è identica a prima della pulizia;
    - nessun altro commit è cambiato nel contenuto;
    - nessun oggetto del repository contiene più il percorso.
  - Gli identificativi dei commit da quello in poi sono cambiati.
  - Nota: i commit riportano l'email dell'autore, che diventerà pubblica con il codice. Si può sostituire con l'indirizzo
    anonimo di GitHub (`…@users.noreply.github.com`), ma solo se lo decidi tu.

### 0.2 Verifica dei termini di Vercel e Upstash
- **Cosa si costruisce:** due schede in `docs/api-documentation/` (Vercel Hobby per D2, Upstash Redis per D4). Ognuna
  riporta i limiti gratuiti, l'uso non commerciale e se serve una carta di credito, con fonti ufficiali e data.
- **Come si verifica:** ogni dato ha una fonte ufficiale con data; quello che non si trova è marcato "(da verificare)".
  Se i termini non vanno bene, si torna a D2 o D4 con le alternative (es. Cloudflare).
- **Tu:** leggi il riassunto e confermi, oppure scegli l'alternativa.
- **✅ Fatto il 2026-11-18.**
  - Schede [vercel.md](../api-documentation/vercel.md) e [upstash.md](../api-documentation/upstash.md), fonti ufficiali
    con data.
  - Esito: entrambi vanno bene per il nostro uso.
  - Resta un dubbio, le donazioni su Vercel Hobby: per ora nessuna richiesta di donazioni nell'app; non blocca il passo 0.5.

### 0.3 Scheletro dell'app
- **Cosa si costruisce:** il progetto Next.js + React + TypeScript + Tailwind CSS in `src/`, con una pagina vuota
  "Mandragola" e il file `.env.example` (solo nomi delle variabili, valori finti). Prima di installare controllo
  licenze e versioni dei pacchetti.
- **Come si verifica:** compilazione (`npm run build`) e controllo del codice (`npm run lint`) senza errori; la pagina si
  apre sul PC all'indirizzo `localhost` (solo dal PC, non da altri dispositivi).
- **Tu:** —
- **✅ Fatto il 2026-11-18.**
  - Next.js 16.4.6, React 19.3, Tailwind CSS 4.3, TypeScript 5 ed ESLint 9 (scheda
    [dipendenze.md](../api-documentation/dipendenze.md)).
  - Verifiche: `npm run lint` e `npm run build` senza errori; pagina in italiano che risponde su `127.0.0.1:3000`, in
    ascolto solo sul PC.
  - Statistiche anonime di Next.js disattivate sul PC; README aggiornato, con la frase "progetto non commerciale" (D1).

### 0.4 App installabile (PWA)
- **Cosa si costruisce:** il "manifest" (nome, icona, colori), un'icona provvisoria nostra e un service worker minimo,
  cioè il pezzo che lavora in sottofondo e conserva i file per l'uso offline.
- **Come si verifica:** Edge sul PC riconosce l'app come installabile e la pagina si riapre anche offline (prova
  automatica su localhost).
- **Tu:** —
- **✅ Fatto il 2026-11-18.** Costruito:
  - icona nostra (foglia, SVG + PNG 180/192/512) e manifest (`src/app/manifest.ts`);
  - impostazioni per iPhone (`appleWebApp`, colore della barra);
  - service worker scritto a mano (`public/sw.js`): pagine prima dalla rete, file dell'app dalla copia salvata, **mai**
    `/api/` né altri siti;
  - intestazioni di sicurezza consigliate dalla guida PWA di Next.js.

  Verifica automatica in Edge su 127.0.0.1, 15 controlli superati: manifest letto senza errori, app installabile,
  service worker attivo, pagina riaperta con testi e stili **a server spento**, nessun errore. Sull'iPhone si verifica
  dopo il passo 0.5; la spiegazione dell'installazione arriva con l'onboarding (1.2).

### 0.5 Primo indirizzo online (Vercel)
- **Cosa si costruisce:** il collegamento del progetto a Vercel (D2), così l'app ha un indirizzo `https` da aprire
  sull'iPhone. Prima ti spiego i passi e aspetto la tua conferma.
- **Come si verifica:** l'indirizzo risponde. Lo controllo da qui: la pagina c'è e non contiene chiavi.
- **Tu:** crei l'account Vercel (se serve, collegato a GitHub), carichi il codice seguendo i passi e apri l'indirizzo in
  Safari sull'iPhone. Mai password o token in chat.
- **✅ Fatto il 2026-11-18.** App online su **https://mandragola-app.vercel.app** (il primo indirizzo,
  `plant-intelligence-six.vercel.app`, resta attivo), collegata al repository GitHub:
  Vercel la aggiorna da solo a ogni push sul ramo `main`.
  - Controllo da qui: pagina, manifest e service worker rispondono (200), `.env.local` non esiste online (404), nessuna
    chiave nella pagina.
  - Regola per i push (decisa dall'utente): alla fine di ogni passo verificato si può fare il push su `origin/main`,
    **solo dopo** aver controllato che non ci siano chiavi, file `.env`, dati personali o percorsi del PC. Ogni altra
    pubblicazione (nuovi servizi, account, repository, impostazioni di Vercel) si chiede prima.

### 0.6 Nome, stile grafico e icona
- **Cosa si costruisce:** il nome **Mandragola** (repository, app, documenti), lo stile "Serra di vetro"
  ([stile-grafico.md](../design/stile-grafico.md)) applicato allo scheletro, la skill `plant-ui` e le icone
  dall'icona master.
- **Come si verifica:** `npm run lint` e `npm run build` senza errori; pagina iniziale confrontata con il riferimento Home;
  anteprima dell'icona a 60 px; contrasto dei colori calcolato.
- **Tu:** rinomini il repository su GitHub e l'indirizzo su Vercel (`mandragola-app.vercel.app`); approvi l'icona.
- **✅ Fatto il 2026-11-18** (commit "Passo 0.6"). Icona approvata dall'utente; nuovo indirizzo verificato (risponde, titolo
  "Mandragola"). Il repository su GitHub risulta ancora `plant-intelligence` (il push funziona lo stesso).

---

## Fase 1 — Guscio e Guida

### 1.1 Menu e Guida (F02)
- **Cosa si costruisce:** la navigazione principale (Home, Fotocamera, Collezione, Guida) e la sezione **Guida** con FAQ,
  tutorial singoli e "Ripeti il tutorial". I testi stanno anche in `docs/user-guide/`.
- **Come si verifica:** una prova automatica apre ogni schermata e controlla che la Guida sia raggiungibile da tutte.
  Controllo anche la larghezza del telefono (niente scorrimento laterale).
- **Tu:** dai un'occhiata sull'iPhone e mi dici se i testi sono chiari.
- **✅ Fatto il 2026-11-18.** Costruito, seguendo la skill `plant-ui` e il riferimento Home:
  - Home come nel riferimento; barra in basso in vetro (Home, Le mie piante, Fotocamera al centro, Promemoria, Guida);
  - Guida con 3 tutorial e 5 domande frequenti; testi in `src/content/guida.ts`, copiati in
    [docs/user-guide/guida.md](../user-guide/guida.md) con `npm run guida` (una sola fonte);
  - spiegazione alla prima visita in ogni sezione, chiudibile e richiamabile con "?";
  - sezioni non ancora pronte con un avviso onesto ("arriva nella fase N"), senza pulsanti finti.
  - Differenze volute dal riferimento: niente campo di ricerca finché la ricerca non funziona (3.2); "Da fare oggi"
    vuoto finché non ci sono promemoria; il Falso mito cita la sua fonte.
  - Verifica: `tests/app/prova-app.mjs` in Edge a 390 px, 54/54 controlli (Guida raggiungibile da ogni schermata,
    niente scorrimento laterale, tocchi ≥ 44 px, Nunito, spiegazioni, domande frequenti, console senza errori);
    lint, controllo dei tipi e build senza errori.

### 1.2 Onboarding al primo avvio (F01)
- **Cosa si costruisce:** benvenuto, tutorial "come fotografare una pianta", come leggere i risultati, spiegazione dei
  permessi **prima** della richiesta di iOS, guida all'installazione sulla schermata Home (D3), proposta del backup.
  Si può saltare e ripetere dalla Guida.
- **Come si verifica:** una prova automatica percorre l'onboarding fino in fondo, lo salta, lo ripete dalla Guida, e
  controlla che al secondo avvio non ricompaia.
- **Tu:** lo provi sull'iPhone, anche aggiungendo l'app alla schermata Home, e mi dici cosa non è chiaro.
- **✅ Fatto il 2026-11-18.** Costruito con la skill `plant-ui`:
  - 6 schermate (`/benvenuto`): benvenuto · come fotografare · come leggere i risultati (con esempio "Pothos, genere
    Epipremnum · probabilmente E. aureum" e il "Forse…" dell'anteprima live) · fotocamera e posizione · installazione
    sulla Home (D3) · copia di sicurezza (F14);
  - "Salta" su ogni schermata, "Indietro"/"Avanti"; al primo avvio la Home porta qui; "Ripeti il tutorial iniziale"
    nella Guida; invito discreto e chiudibile a installare l'app quando è aperta da Safari;
  - testi nella stessa fonte della Guida (`src/content/guida.ts` → [guida.md](../user-guide/guida.md)), con 2 tutorial
    nuovi: "Installare l'app sulla schermata Home" e "Ripetere il tutorial iniziale".
  - **Scelta da confermare:** i permessi di iOS **non** si chiedono nell'onboarding. Lì si spiega a cosa servono; la
    richiesta vera arriva quando servono: la fotocamera al primo scatto (fase 2), la posizione con le finestre (fase 5).
    Motivo: chiedere un permesso per una funzione che non c'è ancora confonde, e sull'iPhone la scelta si ricorda meglio
    se è legata a un gesto. La spiegazione verrà ripetuta un attimo prima della richiesta.
  - **Da verificare sull'iPhone:** i passi di installazione in Safari su iOS 26 (pulsante Condividi dentro i "···") e il
    percorso per riattivare i permessi (Impostazioni → App → Safari → Fotocamera / Posizione).
  - Verifica: `tests/app/prova-app.mjs` 104/104 (con `prova-onboarding.mjs`: primo avvio, percorso completo, "Indietro",
    "Salta", secondo avvio, ripetizione dalla Guida anche senza ricaricare, invito all'installazione); lint, tipi, build.

---

## Fase 2 — Riconoscimento completo (Pl@ntNet)

### 2.1 Collegamento a Pl@ntNet (F03)
- **Cosa si costruisce:** l'adattatore `PlantRecognitionProvider` e la richiesta al server `/api/identify` (flora
  `k-world-flora`, D9). La chiave resta **solo sul server**, letta da `.env.local` sul PC e dalle impostazioni segrete di
  Vercel online.
- **Come si verifica:** 3 foto del test D9 danno gli stessi risultati di allora. Controllo che la chiave non compaia
  in nessun file inviato al telefono.
- **Tu:** quando andiamo online, inserisci la chiave Pl@ntNet nelle impostazioni segrete di Vercel (ti spiego dove).
  Non va mai scritta in chat.

### 2.2 Foto dal telefono
- **Cosa si costruisce:** scatto o scelta dalla galleria, da 1 a 5 foto, scelta della parte (foglia, fiore, frutto,
  corteccia, "non so"); riduzione della foto sul telefono (lato corto 1280 pixel, JPEG al 90%).
- **Come si verifica:** prova automatica con le foto di prova (peso prima e dopo la riduzione), più un riconoscimento
  vero dal PC.
- **Tu:** fai 2-3 riconoscimenti dall'iPhone con piante di casa.

### 2.3 Risultati onesti (F04)
- **Cosa si costruisce:** la schermata del risultato con le regole di CLAUDE.md §8:
  - titolo con nome comune + genere, la specie introdotta da "probabilmente";
  - nessuna percentuale; alternative;
  - "Non riesco a riconoscerla" con consigli di scatto;
  - sinonimi dalla tabella GBIF (stessa scheda di cura);
  - **riconoscimento guidato (F05)**: se il risultato è incerto, l'app propone una seconda foto di un'altra parte della
    pianta.
- **Come si verifica:** test automatici sulle **risposte di Pl@ntNet già salvate** nel test D9 (nessuna richiesta nuova,
  nessun consumo della quota): ogni foto deve finire nel livello previsto dalle soglie D9, e le trappole in
  "Non riesco a riconoscerla".
- **Tu:** —

### 2.4 Limiti e messaggi d'errore (F13)
- **Cosa si costruisce:** contatore delle identificazioni con Upstash (D4); limite di **10 al giorno per dispositivo**
  (D5, configurabile); messaggi chiari quando la quota è finita, quando non c'è rete o quando Pl@ntNet non risponde.
- **Come si verifica:** test automatici: l'11ª richiesta del giorno riceve il messaggio giusto; Pl@ntNet simulato "spento"
  non fa rompere l'app.
- **Tu:** crei l'account gratuito Upstash e inserisci le sue chiavi nelle impostazioni segrete (ti spiego dove).

### ✅ Rilascio R0 fatto il 2026-11-18 (passi 2.1-2.3 e messaggi di 2.4)
- **Server:** `/api/identify` → Pl@ntNet `k-world-flora`, `lang=it`, 5 risultati con foto di esempio; la chiave si
  legge solo lì e non compare mai nelle risposte. I nomi passano da GBIF (sinonimi uniti: *Aloe officinalis* = *Aloe
  vera*), con ripiego sui nomi di Pl@ntNet se GBIF non risponde in 2,5 s. Adattatori `PlantRecognitionProvider`
  (`PlantNetProvider`) e `TaxonomyProvider` (`GbifTaxonomy`).
- **Telefono:** "Scatta" o "Galleria" (fino a 5 foto), parte della pianta, foto ridotte sul telefono (lato corto 1280,
  JPEG 90%, senza dati sul luogo). Risultato:
  - nome comune + genere e "probabilmente" + specie;
  - affidabilità a parole (alta, buona, bassa), nessuna percentuale;
  - fino a 3 specie simili con foto di esempio e autore;
  - link a Wikipedia e la scritta "Scheda di cura in arrivo";
  - "Non riesco a riconoscerla" con consigli di scatto; "Aggiungi una foto di un'altra parte" (F05).
- **Limiti, in attesa di Upstash:**
  - sul telefono 10 riconoscimenti al giorno (D5), contati in memoria locale;
  - sul server un tetto prudente: 15 al giorno per indirizzo di rete, per copia del server;
  - una riserva: stop quando Pl@ntNet dice che ne restano 25 o meno;
  - tutti i valori si cambiano con variabili d'ambiente non segrete.
  - **Rischio:** il limite del telefono si azzera cancellando i dati del browser, e i tetti del server non sono precisi
    (Vercel può avere più copie del server, che ripartono da zero). Una sola persona potrebbe quindi consumare gran parte
    delle 500 identificazioni del giorno. Con Upstash diventa una quota vera per dispositivo.
- **Messaggi chiari** per: limite giornaliero, troppe richieste dalla stessa rete, servizio che non risponde (tempo
  massimo 20 s), senza rete, foto non valida, quota del telefono finita.
- **Verifiche:**
  - `tests/app/prova-classifica.mjs`: 16/16, sulle 46 risposte salvate di D9; le 3 trappole finiscono in "Non riesco
    a riconoscerla";
  - `tests/app/prova-identify.mjs`: 15/15, con un Pl@ntNet finto (risposta normale, 404, 500, tempo scaduto, foto non
    valida, tetto per indirizzo, riserva, nessun punteggio e nessuna chiave nelle risposte);
  - `tests/app/prova-app.mjs`: 138/138 in Edge a 390 px, con le richieste intercettate;
  - un riconoscimento vero dal PC con la foto del pothos dell'utente: "Pothos, probabilmente *Epipremnum aureum*",
    affidabilità buona, in 3 secondi;
  - lint, controllo dei tipi e build.
- **Aggiunta del 2026-11-18 (richiesta dell'utente dopo la prova su iPhone):** riquadro **"Cos'è"** sotto il nome.
  - Contiene il riassunto della voce di Wikipedia, cercata nell'ordine: specie in italiano, in inglese, poi genere.
  - Mostra titolo, link, autori e licenza **CC BY-SA 4.0**, con l'etichetta "Descrizione da Wikipedia · non è una
    scheda di cura".
  - Route `/api/descrizione`, con User-Agent dell'app.
  - Risposte conservate un giorno dalla rete di Vercel; se Wikipedia è lenta non si conserva nulla.
  - Prove: identify 22/22, app 141/141.
- **Non ancora fatto:**
  - tabella statica dei sinonimi (per ora GBIF al momento);
  - quota vera per dispositivo con Upstash;
  - ricerca per nome come ripiego (F06, passo 3.2).

---

## Fase 3 — Collezione e schede

### 3.1 Collezione personale (F09)
- **Cosa si costruisce:** salvataggio delle piante **solo sul telefono** (D3), tramite l'adattatore `StorageProvider`:
  nome, foto ridotta, data, posizione in casa. Si salva il risultato completo o la scelta manuale, **mai** l'anteprima.
- **Come si verifica:** prova automatica: salva, riapri la pagina, la pianta c'è ancora; modifica ed elimina funzionano.
- **Tu:** salvi 2-3 piante sull'iPhone e controlli che restino dopo aver chiuso l'app.
- **Stato (2026-11-23): costruito come "Vivaio" sul ramo anteprima-r2** (sostituisce "Le mie piante"): salva foto
  ridotta, nomi, data e la scheda di cura mostrata (specie generata o tipo, con fonti e tossicità); bacheca, scheda
  salvata senza internet, soprannome, elimina con conferma, "Già nel tuo Vivaio", backup su file (esporta/importa).
  Archivio: IndexedDB tramite l'adattatore `ArchivioVivaio` (`src/lib/vivaio/archivio.ts`). Prova: `tests/app/prova-vivaio.mjs`.
  Non ancora: posizione in casa, promemoria del backup.

### 3.2 Ricerca per nome (F06)
- **Cosa si costruisce:** ricerca di una pianta per nome comune o scientifico nel catalogo dell'app, passando dalla
  tabella dei sinonimi (stesso nome per la stessa pianta).
- **Come si verifica:** test automatici: "pothos", "potos" ed *Epipremnum aureum* portano alla stessa scheda; un nome
  sconosciuto dà un messaggio chiaro, non una pagina vuota.
- **Tu:** —

### 3.3 Schede botaniche e di cura (F07, F08, F18, F20, F21, F22)
- **⚠️ Cambiato il 2026-11-18 (D13, decisa):** il ripiego per famiglia è sostituito dai livelli specie verificata →
  specie generata → genere → tipo di pianta ([progetto](../architecture/schede-su-larga-scala.md)). Ogni sezione ha
  **"Linee guida"** (fonti A o due B concordi) e **"Consigli dal pollice verde"** (fonti B e C, "non ufficiale", mai in
  contraddizione: altrimenti "Falsi miti"). Il passo diventa:
  - **3.3a — Motore delle schede:** formato `CareSheet`, `CareSheetProvider` (sceglie il livello più preciso e lo
    dichiara), schermata della scheda secondo il riferimento [scheda.html](../design/riferimenti/scheda.html), file
    statici scaricati quando servono e conservati per le piante salvate;
  - **3.3b — Produzione a blocchi** (passo nuovo, **in parallelo dalla fase 2**): elenco di priorità da GBIF e WCVP,
    blocchi di 10 schede scritti con la skill `plant-schede` (più fonti A/B/C, riassunto e "cose da fare" con parole
    nostre, ogni fonte citata, contraddizioni dichiarate e valutate per "Falsi miti", siti che vietano l'AI letti da te),
    test `npm run schede:controlla`, verifica indipendente e **tua tabella della tossicità** (5 minuti per blocco),
    pubblicati man mano: tipi di pianta e note di famiglia per R1, poi 3-4 blocchi a settimana da metà dicembre fino a T1
    (circa fine gennaio 2027);
  - **R1, gruppo 1 pubblicato il 2026-11-18:**
    - 4 schede per tipo: orchidee da appartamento, piante verdi da foglia tropicali, rampicanti e ricadenti tropicali,
      succulente;
    - 4 note di famiglia: aracee, crassulacee, euforbiacee, orchidee.
    - Indice dei tipi per tutti i 14.138 generi WCVP (Kew, CC BY 4.0): `scripts/genera-tipi.mjs` →
      `src/data/tipo-per-genere.json`. I tipi sono 19 più la scheda universale: `src/content/tipi-di-pianta.ts`.
    - Ogni riconoscimento mostra "Scheda per il tipo: …" con il motivo. Se la scheda del tipo non c'è ancora, la
      sezione è dichiarata "in preparazione".
    - Verifiche: `npm run schede:controlla -- --rete` (0 errori, 24 fonti raggiungibili, nessuna copia); verifica
      indipendente in due giri (circa 30 correzioni applicate); prove identify 27/27 e app 143/143.
    - Tabella della tossicità del gruppo 1 approvata dall'utente (2026-11-18). Orchidee: per la sola Phalaenopsis due
      fonti A concordi (NC State e gli elenchi ASPCA "Non-Toxic to Cats/Dogs") la indicano non tossica per cani e gatti;
      la scheda del tipo resta "dipende dalla specie" per gli animali e "non verificata" per le persone.
  - **Gruppo 2, scritto il 2026-11-26 (in attesa della tabella della tossicità):**
    - 2 schede per tipo: **aromatiche mediterranee** (nuovo tipo, 20 tipi più la scheda universale) e **ortaggi e
      aromatiche dell'orto**; 4 note di famiglia: lamiacee, solanacee, apiacee, amarillidacee.
    - Indice: *Lavandula*, *Thymus*, *Origanum*, *Satureja* e le specie *Salvia rosmarinus* e *S. officinalis* nelle
      mediterranee; *Brassica*, *Cichorium*, *Valerianella*, *Citrullus*, *Cynara*, *Foeniculum* (e la specie
      *Allium ampeloprasum*, il porro) nell'orto. Restano fuori alloro, elicriso, santolina, artemisia e melissa.
    - Fonti A: RHS, NC State Extension, Clemson HGIC, University of Maryland Extension, ASPCA. Missouri Botanical
      Garden e Oregon State Extension vietano l'AI (da leggere all'utente); UMN Extension non leggibile (verifica
      Cloudflare).
    - Verifiche: `npm run schede:controlla -- --rete` (0 errori, nessuna copia); verifica indipendente (14 correzioni
      applicate, tutte frasi che dicevano più delle fonti).
  - **Blocco alberi, scritto il 2026-11-27 (tabella della tossicità approvata lo stesso giorno):**
    - Il tipo "alberi" diviso in quattro (decisione dell'utente): agrumi, alberi mediterranei, alberi da frutto, alberi
      ornamentali (riserva). Correzioni all'indice: *Ziziphus*, *Mespilus* e le specie *Diospyros kaki* e *Ficus carica*
      negli alberi da frutto; *Magnolia* e le specie *Albizia julibrissin* e *Melia azedarach* negli ornamentali.
    - Scheda del tipo **agrumi** (eccezioni per lime, calamondino, kumquat, arancio trifogliato; gelo, vaso e piena terra,
      microelementi) e nota di famiglia delle **rutacee** (solo tossicità: ruta, dittamo, arancio trifogliato).
    - Fonti A: RHS, Clemson HGIC, UF/IFAS Gardening Solutions, UC IPM, NC State Extension, ASPCA. UF/IFAS EDIS non
      leggibile (rimandi all'infinito).
    - Verifiche: `npm run schede:controlla -- --rete` (0 errori); verifica indipendente (18 correzioni applicate).
    - Decisioni dell'utente: arancio trifogliato "Tossica (una fonte)" anche per gli animali, come gli altri agrumi;
      *Yucca* (da giardino) negli arbusti mediterranei; lauroceraso e *Prunus lusitanica* negli arbusti da giardino, con
      la tossicità (fonti NC State e ASPCA); ciliegi da fiore (*Prunus serrulata* e simili) negli alberi ornamentali.
  - **Blocco alberi mediterranei sempreverdi, scritto il 2026-11-30 (tabella della tossicità approvata lo stesso giorno):**
    - Scheda del tipo **alberi mediterranei** (olivo, alloro, carrubo, lentisco, corbezzolo, fillirea): olivo in vaso e
      in piena terra, gelo e freddo per la fioritura, potatura; problemi: mosca delle olive, occhio di pavone, rogna,
      cocciniglia, verticillium, Xylella. Tossicità: alloro tossico per gli animali (due fonti, avviso sul lauroceraso),
      carrubo non tossico (due fonti), corbezzolo "Tossica (una fonte)" per gli animali, olivo, lentisco e fillirea non
      verificati; per le persone tutti "non verificata" (piante commestibili, decisione dell'utente).
    - Fonti A: RHS, NC State Extension, UC IPM, UC Master Gardener, UF/IFAS Gardening Solutions, EFSA, ASPCA. NC State
      non ha pagine su lentisco e fillirea: il lentisco resta con una fonte sola (RHS), dichiarata.
    - Verifiche: `npm run schede:controlla -- --rete` (0 errori); verifica indipendente (17 correzioni applicate).
    - Altre decisioni dell'utente: *Yucca* da giardino "Tossica (una fonte)" per gli animali (NC State) negli arbusti
      mediterranei; specie *Pistacia vera* (pistacchio) negli alberi da frutto.
  - **Blocco alberi da frutto, prima parte (drupacee e pomacee), scritto il 2026-11-30 (tabella della tossicità approvata
    lo stesso giorno):**
    - Scheda del tipo **alberi da frutto** per pesco, nettarina, albicocco, susino, ciliegio, melo, pero, cotogno, nespolo
      comune e nespolo del Giappone: potatura di formazione e di produzione (pomacee d'inverno, drupacee in primavera o
      d'estate), impollinazione (autofertili o no), diradamento dei frutti; problemi: bolla del pesco, monilia,
      ticchiolatura, colpo di fuoco, carpocapsa, afidi, piombo, cancro batterico. Trattamenti solo come indicazioni generali.
    - Tossicità: *Prunus* tossici per gli animali (due fonti: foglie, rametti, semi), melo e cotogno "Tossica (una fonte)"
      per gli animali, nespolo del Giappone, pero e nespolo comune non verificati; per le persone tutti "non verificata"
      (piante commestibili, decisione dell'utente), con l'avviso sui semi nella nota.
    - Fonti A: RHS, UC IPM, NC State Extension, UF/IFAS, ASPCA. Verifiche: `npm run schede:controlla -- --rete` (0 errori);
      verifica indipendente (12 osservazioni applicate).
    - La scheda vale solo per questi generi (campo `soloGeneri`) finché non è scritto il secondo blocco; fino ad allora
      fico, kaki e gli altri restano "in preparazione". Alloro aggiunto all'elenco delle priorità (122 voci).
  - **Blocco alberi da frutto, seconda parte, scritto il 2026-11-30 (tabella della tossicità approvata lo stesso giorno):**
    - La stessa scheda del tipo copre ora anche fico, melograno, kaki, feijoa, giuggiolo, noce, castagno, pistacchio e
      gelso (anche il gelso è nel tipo); tolto il limite `soloGeneri`. Potatura, impollinazione (fico e kaki senza
      impollinazione, pistacchio con piante maschio e femmina, castagno con un secondo albero), freddo, vaso, problemi
      (cocciniglie, macchie del melograno, mosca del mallo del noce, cancro del castagno, verticillium del pistacchio).
    - Fonti A nuove: RHS, NC State, UF/IFAS, Missouri Botanical Garden, Purdue (J. Morton), Texas A&M, UC IPM, NMSU,
      Utah State, ASPCA. Le pagine RHS di melograno, kaki e feijoa non esistono più; UC Home Orchard non si apre in
      modo automatico.
    - Tossicità: fico "Tossica (una fonte)" per gli animali; gelso non tossico per gli animali (due fonti); noce nero
      tossico per cani e cavalli (due fonti), noce comune non verificato con l'avviso; gli altri non verificati. Per le
      persone tutti "non verificata" (piante commestibili, decisione dell'utente), con l'avviso su lattice e frutti acerbi.
  - **Blocco alberi ornamentali (clima temperato), scritto il 2026-11-30 (tabella della tossicità approvata lo stesso giorno):**
    - Scheda del tipo **alberi ornamentali**, che è anche il tipo di riserva per gli altri alberi (circa 390 generi):
      scelta del posto e dello spazio, messa a dimora (profondità del colletto, buca, tutore), acqua nei primi anni,
      pacciamatura, potatura leggera e niente capitozzatura; eccezioni per acero, magnolia, ciliegi da fiore,
      lagerstroemia, tiglio, betulla, albero di Giuda, albizia, melia e ginkgo. Non diviso (consiglio in ULTIMA.md).
    - Fonti A: RHS, Penn State Extension, Clemson HGIC, NC State Extension, Missouri Botanical Garden, ASPCA.
    - Tossicità: melia tossica per gli animali (due fonti) e per le persone "Tossica (una fonte)"; ciliegi da fiore tossici
      per gli animali (due fonti); albizia e acero rosso (cavalli) "Tossica (una fonte)"; lagerstroemia non tossica (due
      fonti); ginkgo "Tossica (una fonte)" per le persone; gli altri non verificati.
    - Decisioni dell'utente: tipo non diviso; Liquidambar, Styphnolobium, Ailanthus, Firmiana, Toona e Nyssa dai tropicali
      agli alberi ornamentali (Jacaranda, Brachychiton ed Erythrina restano tropicali).
  - **Blocco rampicanti da esterno, scritto il 2026-11-30 (tabella della tossicità approvata il 2026-12-01):**
    - Un solo tipo (decisione dell'utente), organizzato per modo di arrampicarsi: sostegni, messa a dimora, acqua,
      potatura per gruppi (glicine due volte l'anno, clematidi gruppi 1-3, bignonia a fine inverno), danni a grondaie,
      tegole e muri e piante che si diffondono (solo dove lo dicono le fonti A); eccezioni per glicine, gelsomino, falso
      gelsomino, edera, vite americana, mandevilla, caprifoglio, passiflora, bignonia, clematide e ortensia rampicante.
    - Indice (decisione dell'utente): caprifogli rampicanti e ortensia rampicante nei rampicanti come specie; Bignonia
      dai rampicanti tropicali ai rampicanti; Rubus negli arbusti; Glycine (soia) negli ortaggi dell'orto.
    - Fonti A: RHS, NC State Extension, UF/IFAS, ASPCA.
    - Tossicità: glicine, clematide, edera e ortensia rampicante tossici per gli animali (due fonti); gelsomino e falso
      gelsomino non tossici per gli animali (due fonti); per le persone "Tossica (una fonte)" glicine, clematide, edera,
      ortensia rampicante, vite americana, bignonia, passiflora, caprifoglio giapponese e mandevilla (lattice, UF/IFAS).
    - Nota di famiglia delle Apocinacee aggiornata (decisione dell'utente): falso gelsomino e mandevilla come nella scheda,
      oleandro invariato.
  - **Blocco annuali e fiori da balcone, scritto il 2026-12-01 (tabella della tossicità approvata lo stesso giorno):**
    - Scheda del tipo **annuali** (nome mostrato "annuali e fiori da balcone") in quattro gruppi: annuali rustiche,
      annuali delicate, perenni delicate coltivate da annuali, biennali e fiori d'inverno. Per le perenni delicate le
      temperature minime delle fonti A (zone USDA di NC State, RHS), senza la regola fissa di buttarle a fine stagione.
    - Indice (decisione dell'utente): 14 generi da balcone nelle annuali (tra cui calibrachoa, celosia, agerato,
      pervinca del Madagascar, alisso, bocca di leone, coleus, bacopa, gazania, gerbera, dimorfoteca, margherita
      arbustiva); eccezioni per specie (salvie da aiuola, lobelia, verbena da balcone, scevola, portulaca da fiore, viola
      del pensiero, garofanini, pratolina, begonie da aiuola, nasturzio, girasole, rampicanti annuali); begonie a tubero
      nelle bulbose; geranio negli arbusti mediterranei, primule nelle perenni.
    - Fonti A: RHS, NC State Extension, ASPCA.
    - Tossicità: ipomea e garofanini tossici per gli animali (due fonti); petunia, zinnia, celosia e gerbera non tossiche
      (due fonti), calendula per cani e gatti; nasturzio "Tossica (una fonte)" con il disaccordo tra le fonti dichiarato;
      piante che si mangiano (nasturzio, girasole, calendula, viola del pensiero) "non verificata" per le persone.
    - Regola dell'utente: fonti su un'altra specie dello stesso genere valgono per gli avvisi di pericolo (dichiarate
      nella nota), non per dire "non tossica".
  - **Blocco bulbose, scritto il 2026-12-01 (tabella della tossicità approvata il 2026-12-02):**
    - Scheda del tipo **bulbose** in cinque gruppi (bulbi di primavera rustici, fiori di primavera meno rustici, tuberi
      d'estate delicati, bulbose rustiche d'estate e d'autunno, bulbose da casa); inverno senza l'obbligo di tirarle
      fuori, con le minime delle fonti A e il pacciame RHS per le zone miti e i terreni leggeri.
    - Indice (decisione dell'utente): anemone, ranuncolo e iris da bulbo nelle bulbose come specie; canna e sandersonia
      nelle bulbose; collana di cuori (Ceropegia woodii) nelle succulente; orchidee spontanee di terra nelle bulbose con
      l'avviso "piante selvatiche, lasciale dove sono" (nessuna fonte A per dire che sono protette per legge).
    - Fonti A: RHS, NC State Extension, ASPCA, Regione Piemonte.
    - Tossicità: gigli ed emerocallidi molto pericolosi per i gatti (due fonti, ogni parte compreso il polline); colchico,
      narciso, tulipano, giacinto, ciclamino, gladiolo, iris, calla, dalia, amarillide belladonna e aglio ornamentale
      tossici per gli animali (due fonti); alstroemeria e Muscari armeniacum non tossici; per le persone "Tossica (una
      fonte)" dove c'è la sezione NC State, anche quando i sintomi sono quelli degli animali (regola del 2026-11-27).
    - Orchidee spontanee: avviso dell'utente, con la legge del Piemonte solo come esempio.
  - **Blocco cactus, scritto il 2026-12-02 (tabella della tossicità approvata lo stesso giorno):**
    - Scheda del tipo **cactus** in tre gruppi: cactus del deserto (riposo invernale fresco e asciutto per fiorire), opunzie
      da esterno (umido d'inverno, glochidi), cactus della foresta (luce filtrata, più acqua, mai sotto 10 °C), con la
      pitaya come eccezione. Niente di specifico sul fico d'India: nessuna fonte A leggibile.
    - Indice: 21 nomi vecchi o sinonimi di cactus (Hylocereus, Trichocereus, Lobivia, Notocactus, Zygocactus…).
    - Codice: ricerca per famiglia quando il genere non è nell'indice, solo con un elenco chiuso di famiglie a tipo unico
      (controllate con WCVP); la scheda dice "scelta per famiglia". Elenco approvato e attivato il 2026-12-02.
    - Tossicità: pitaya non tossica per gli animali (due fonti sulla stessa specie); cactus di Natale, opunzie e gli altri
      "non verificata". San Pedro (Echinopsis pachanoi): nessuna fonte A ne parla, nessuna riga.
    - Da ricordare per le graminacee: mais (Zea) e cereali dell'orto da valutare come eccezione verso gli ortaggi.
  - **Blocco palme, scritto il 2026-12-14 (tabella della tossicità approvata lo stesso giorno):**
    - Scheda del tipo **palme** in due gruppi (da appartamento e da esterno): minime RHS per ogni palma, un solo punto di
      crescita (niente potatura, solo foglie secche), spine dei Phoenix e della palma nana. False palme (cicas, yucca,
      beaucarnea, dracena, cordyline, palma del Madagascar, palma del viaggiatore) con il rimando alla loro scheda e
      l'avviso che la cicas è molto tossica. Punteruolo rosso solo come indicazione del servizio fitosanitario della Regione
      Toscana (2018), senza dire che la lotta è obbligatoria.
    - Indice: Pachypodium (palma del Madagascar) dagli arbusti alle succulente (fonte RHS, decisione dell'utente).
    - Fonti A: RHS, NC State Extension, ASPCA, Regione Toscana.
    - Tossicità: kenzia, palmetta, areca, Rhapis e palma cinese non tossiche per cani e gatti (due fonti); palmetta e areca
      "Tossica (una fonte)" per le persone (regola del 27/11, gravità bassa); Phoenix, palma nana e le altre "non verificata".
  - **Blocco felci, 2026-12-14 (tabella della tossicità approvata dall'utente):**
    - Scheda del tipo **felci** in tre gruppi: da appartamento (mai sotto 10 °C, con le epifite come il corno d'alce sopra
      16 °C), da giardino rustiche (ombra leggera, terreno fresco, fronde secche tolte in primavera), felci arboree come
      eccezione (minima −5 °C). Felci spontanee: solo l'esempio del Friuli Venezia Giulia (pagina letta), con "informati
      sulle regole della tua regione". Lazio e Valle d'Aosta non citati (testi non leggibili).
    - Indice: nomi vecchi Pellaea, Matteuccia, Ceterach, Phyllitis nelle felci; "felce" asparago (Asparagus setaceus,
      A. densiflorus) nelle piante tropicali da foglia, con il suo caso di tossicità in quella scheda.
    - Succulente: caso Pachypodium (palma del Madagascar) "non verificata" con l'avviso sulle spine (RHS).
    - Da fare al push: spostare le chiavi delle schede di specie salvate di succulente e piante tropicali da foglia
      (nuove fonti nelle schede del tipo).
    - Fonti A: RHS, NC State Extension, ASPCA, Regione Friuli Venezia Giulia, Università del Maine
      (germogli di Matteuccia: solo cotti, mai crudi).
  - **Blocco conifere, 2026-12-14 (tabella della tossicità approvata dall'utente):**
    - Scheda del tipo **conifere** in quattro gruppi: da giardino (sole, acqua i primi due anni, potatura da aprile ad
      agosto mai nel legno vecchio), da siepe (Leyland, tuia, Lawson; tasso come eccezione: ributta dal legno vecchio,
      soffre i ristagni), nane e in vaso (albero di Natale in casa non più di 12 giorni), araucaria da appartamento.
    - Processionaria: lotta obbligatoria nazionale abrogata (DM 6 dicembre 2021), esempio della Regione Piemonte,
      avviso sui peli urticanti; cocciniglia tartaruga come notizia datata della Regione Toscana; cancro del cipresso
      solo come causa possibile (RHS), con il rinvio al servizio fitosanitario regionale.
    - Indice: nomi del cipresso di Leyland (Cuprocyparis, Cupressocyparis, Hesperotropsis) nelle conifere.
    - Fonti A: RHS, NC State Extension, ASPCA, Regione Piemonte, Regione Toscana.
  - **Blocco bromelie, 2026-12-14 (tabella della tossicità uguale alla proposta: approvata dall'utente in anticipo):**
    - Scheda del tipo **bromelie** in tre gruppi: con la coppa centrale (coppa piena, meglio acqua piovana, minimo
      10 °C), senza coppa (con l'ananas come eccezione: dal ciuffo del frutto, almeno 24 mesi per fiorire), tillandsie
      come eccezione (niente terra, immersione e asciugatura, mai sotto 12 °C). Pianta madre che muore dopo la
      fioritura e polloni a un terzo della madre. Quattro disaccordi dichiarati (frutta matura, acqua alle tillandsie,
      acqua del rubinetto, asciugatura del terriccio).
    - Indice: nomi vecchi Pseudananas, Ursulaea, Streptocalyx nelle bromelie.
    - Fonti A: RHS, NC State Extension, ASPCA, Clemson HGIC, University of Wisconsin Extension.
  - **Blocco graminacee, 2026-12-16 (tabella della tossicità uguale alla proposta: approvata dall'utente in anticipo):**
    - Scheda del tipo **graminacee, bambù e carici** in tre gruppi: erbe ornamentali (pulizia di fine inverno: taglio
      basso per quelle che seccano, pettinatura per le sempreverdi; poco o niente concime), bambù ("che corrono" con
      barriera antiradice di almeno 60 cm, "a cespo"), carici e giunchi (papiro e cipero ombrello come eccezione, da
      ridecidere con le acquatiche). Eccezioni: prato, pampas tagliente, semina spontanea, forasacchi, specie vietate
      dall'UE (Cenchrus setaceus, Cortaderia jubata) e invasive (esempi regionali: Lombardia, Piemonte). Cinque
      disaccordi dichiarati. La scheda non copre i cereali da granella.
    - Indice: nomi vecchi Pennisetum, Uncinia, Rhynchelytrum, Vetiveria, Sinarundinaria, Ammophila, Spartina nelle
      graminacee; mais (Zea) e citronella (Cymbopogon) negli ortaggi, con le righe nelle eccezioni e il caso di
      tossicità della citronella.
    - Fonti A: RHS, Missouri Botanical Garden, Clemson HGIC, NC State Extension, ASPCA, Purdue University, UC Davis,
      FSANZ, Centre for Food Safety di Hong Kong, ISPRA, Regione Lombardia, Regione Piemonte, Galasso et al. 2024.
    - Aggiornamento dello stesso giorno: tra i divieti UE anche "tenere" (art. 7 del Reg. 1143/2014); l'eccezione
      dell'art. 31 non si scrive perché riguarda solo gli animali da compagnia.
  - **Blocco acquatiche, 2026-12-16 (tabella della tossicità approvata dall'utente in anticipo):**
    - Scheda del tipo **piante acquatiche e palustri** in quattro gruppi: ninfee e fior di loto, palustri e di bordo
      stagno (con giunchi, papiro e ciperi), ossigenanti sommerse, galleggianti. Sette disaccordi dichiarati
      (profondità di ninfee, loto e iris; superficie da coprire; terriccio; concime; cambi d'acqua contro le alghe).
      Eccezioni: ninfee tropicali e loto, giunchi e ciperi, calla nel laghetto, carici di palude, mini-laghetto in vaso,
      zanzare (gambusia vietata dall'UE dal 2022), piante velenose di riva, specie vietate dall'UE con le date
      (lattuga d'acqua dal 2 agosto 2024, Crassula helmsii dal 2025), invasive in Italia (Galasso et al. 2024), esempio
      della Lombardia (divieto di introdurle o liberarle in natura, non di coltivarle in un laghetto), come liberarsene.
      La scheda non copre la cura in acquario né le piante marine.
    - Indice: nelle acquatiche Calla, Caltha, Lythrum, Ludwigia, Lysichiton, Gymnocoronis, Hydrocotyle, Acorus,
      Thalia, Peltandra, Saururus, Cicuta, le felci d'acqua (con le famiglie Salviniaceae e Marsileaceae nella ricerca
      per famiglia), giunchi e ciperi (Juncus, Cyperus, Schoenoplectus, Scirpus, Bolboschoenus, Eleocharis, Isolepis),
      piante d'acquario (Anubias, Hygrophila, Rotala); nomi vecchi Eichhornia, Jussiaea, Anacharis, Egeria, Limnobium,
      Peplis; eccezioni per specie (iris, ranuncoli, menta, nontiscordardimé e veronica d'acqua, Alternanthera
      philoxeroides, Microsorum pteropus).
    - Graminacee: restano i carici, con la riga sui carici di palude e il rimando alle acquatiche; tolte le tre fonti
      del Missouri Botanical Garden su giunchi e ciperi.
    - Fonti A: RHS, NC State Extension, ASPCA, Cornell, Università della California, Penn State, Utah State, Texas
      A&M, University of Florida, Clemson HGIC, CDC, Food Standards Agency, Agenzia europea dei medicinali, Alberta
      Agriculture, nidirect, ISPRA, regolamenti UE, Regione Lombardia, Regione Piemonte, Galasso et al. 2024.
      Il Missouri Botanical Garden si tratta come Gardenia (lo legge solo l'utente): le sue 10 fonti rimaste si
      sostituiscono in un passo a parte.
  - **Fonti del Missouri Botanical Garden tolte, 2026-12-16:** le 10 fonti rimaste (graminacee 5, alberi da frutto 3,
    alberi ornamentali 2) sono state sostituite con altre fonti A già lette (NC State, RHS, University of Florida, Morton)
    o con fonti nuove (NC State per miscanto, hakonechloa, pennisetum e stipa; Connecticut Agricultural Experiment
    Station per il castagno, che ha bisogno di un secondo albero). Tolta la riga sulla cocciniglia del miscanto, che
    nessun'altra fonte A leggibile descrive. Pampas: il limite prudente passa da −12 °C a −15 °C (RHS), con il
    disaccordo NC State (fino a −23 °C). Hakonechloa: regge anche l'ombra (NC State). Nessun cambiamento di tossicità.
    - Felci: equiseto (*Equisetum*) tossico per gli animali, soprattutto i cavalli (ASPCA, Cornell, NC State),
      persone non verificata, con la riga antiveleni.
    - Bulbose: la calla (*Zantedeschia aethiopica*) è invasiva in Italia (Galasso et al. 2024): meglio non piantarla
      vicino a fossi e stagni naturali.
  - **Erbacee perenni, blocco 1 (indice), 2026-12-16 (decisioni dell'utente):**
    - Nelle piante tropicali da foglia: violetta africana (Streptocarpus, nome vecchio Saintpaulia), Primulina, Petrocosmea,
      aspidistra e clivia. Casi di tossicità nuovi: violetta africana e streptocarpi, aspidistra (animali non tossica, due
      fonti: ASPCA e NC State); genere Dracaena, compresa la sansevieria (persone tossica, una fonte NC State sul bambù della
      fortuna; animali tossica, ASPCA e NC State).
    - Nelle erbacee perenni: acanto, Heliopsis, Helenium, Coreopsis, Oenothera (con la gaura), Lamium, Persicaria, lobelia,
      sassifraga, aubrezia, Cerastium, Soleirolia, garofani, aconito, orchidee di terra da giardino (Bletilla, Cypripedium,
      Pleione); nomi vecchi Gaura, Lychnis, Centranthus, Pratia; specie papavero orientale, salvie perenni, tradescanzie ed
      euforbie da giardino. Restano nelle annuali Lobelia erinus, Coreopsis tinctoria, Dianthus chinensis e D. barbatus.
    - Altri spostamenti: Nolina, Hesperaloe, Hesperoyucca, Beschorneria nelle succulente; pungitopo negli arbusti
      mediterranei; borragine nelle annuali; restionacee nelle graminacee (anche nella ricerca per famiglia, con una riga
      nella frase iniziale della scheda); 85 generi di piante parassite, senza clorofilla e orchidee selvatiche di terra
      nella scheda universale. Asparago e rabarbaro restano nelle perenni.
  - **Erbacee perenni, blocco 2 (scheda), 2026-12-17 (tabella della tossicità approvata dall'utente):**
    - Scheda del tipo in quattro gruppi (bordura al sole, ombra, roccia e coprisuolo, spontanee), cinque disaccordi, due falsi
      miti, specie vietate dall'UE con le date, invasive in Italia (Galasso et al. 2024), esempio della Lombardia.
    - Piante che si mangiano: rabarbaro "non verificata" con l'avviso sulle foglie; ortica "tossica" perché punge (regola
      del contatto, poi limitata alle piante non alimentari il 2026-12-18). Regola aggiunta alla skill plant-schede.
    - Mandragola tossica per le persone (ATS Val Padana; casi clinici di Siviglia e Catania).
    - Tropicali da foglia: clivia tossica; nome vecchio Sansevieria. Annuali: garofanino cinese e garofano dei poeti
      tossici anche per le persone, come il genere Dianthus.
  - **Scheda universale, 2026-12-17 (approvata dall'utente):** consigli generali e prudenti per piante sconosciute, stella di
    Natale, altre euforbie, solani ornamentali, parassite e orchidee selvatiche. Quattro disaccordi, due falsi miti. Gli
    avvisi di tossicità per famiglia sono copiati dalle note di famiglia (una prova controlla che restino uguali).
    Tutti i 26 tipi hanno la loro scheda.
    - Euforbie grasse (E. trigona, tirucalli, ingens, lactea, obesa, oltre a E. milii) nelle succulente con il caso di
      tossicità delle euforbie; solani rampicanti (S. laxum, S. crispum) nei rampicanti con il caso dei solani.
  - **Controllo finale di coerenza sui 26 tipi, 2026-12-17 (autonomia data dall'utente):**
    - Tossicità: i casi "una fonte" diventano "tossica" quando una seconda fonte A nomina lo stesso genere o la stessa specie
      (per le persone contano anche la lista dell'Università della California e l'elenco RHS). Circa 70 casi aggiornati,
      per esempio dittamo, ortensie, rododendri, narciso, tulipano, edera, glicine, lauroceraso, dracene.
    - Indirizzi nuovi di RHS e ASPCA; date della verifica in tutte le schede; nomi vecchi Poncirus e Schedonorus.
    - Nessuna delle fonti citate sta su un sito che vieta Claude (robots.txt controllati il 2026-12-17).
    - Prove automatiche nuove: fonti vietate, "tossica" con almeno due fonti, note coerenti con il valore, piante raggiungibili.
    - Dubbi (circa 220 generi "non verificata" con fonti di pericolo già disponibili): risolti con il blocco qui sotto.
  - **Blocco sulla tossicità dei generi "non verificata", 2026-12-17 (decisioni dell'utente):**
    - Ogni pianta letta alla fonte (NC State, ASPCA, Cornell, Università della California, RHS): 240 casi nuovi o aggiornati.
    - Piante che si mangiano: persone "non verificata" con l'avviso su parti verdi, semi o cottura. Nasturzio e viola:
      "non verificata" per decisione dell'utente.
    - Disaccordi: vale l'avviso (pampas, pittosporo, pini).
    - Verifica indipendente fatta; prove automatiche con una tabella di circa 60 piante.
  - **Correzione della regola del contatto, 2026-12-18 (decisione dell'utente):**
    - Piante coltivate per mangiarle (ortaggi, frutti, aromatiche, erbe da tisana): persone "non verificata" anche per i
      pericoli da contatto, che restano nella nota con le loro fonti. 22 piante corrette, tra cui fico, agrumi (anche
      Poncirus), ananas, opunzia, carota, aglio, porro, sedano, peperone, rosmarino, camomilla, noci, luppolo e senape
      bianca. La regola del contatto resta solo per le piante non alimentari come l'ortica (e la ruta).
    - Albero di giada e Ficus benjamina: persone "tossica" (due o più fonti concordi). Carissa, opunzia ed edera velenosa:
      animali "non tossica" (ASPCA e NC State), con la nota sulle spine e sul pericolo dell'edera per le persone.
  - **Elenco casa e orto approvato** (2026-11-18), con Phalaenopsis (gruppo di ibridi commerciali) nel rilascio 1 e
    oleandro, olivo, buganvillea, cetriolo, cipolla nel rilascio 2: 67 specie e 42 generi, nomi controllati con GBIF.
  - **Aggiornamento dell'app sull'iPhone:** l'app confronta la sua versione con quella pubblicata (`/api/versione`)
    quando torna in primo piano e ogni 30 minuti; se è cambiata mostra "Nuova versione disponibile · Aggiorna".
    "Aggiorna" ricarica la pagina e i dati salvati restano (prova automatica 148/148).
  - **3.3c — Schede generate al momento** (per R2): `/api/scheda`, `CardWriter` con Cloudflare Workers AI (piano
    gratuito), `GeneratedCardStore` con Upstash; dati reali in ingresso, controlli automatici, "Scheda generata
    automaticamente", ripiego sul genere o sul tipo ([scheda del servizio](../api-documentation/ai-schede-generate.md)).
    **Prima:** prova su 10 specie per scegliere il modello. **Tu:** crei l'account Cloudflare e inserisci le chiavi
    su Vercel (ti spiego come).
- **Cosa si costruisce (prima di D13):** la scheda del pothos (dall'[esempio](esempio-scheda-pothos.md)) con fonti per
  ogni sezione, più il **ripiego per famiglia o tipo di pianta**, dichiarato come tale (D8). Sezioni:
  - **acqua**: quando, **quanto**, come cambia con stagione e vaso;
  - **concime**: tipo, NPK indicativo, diluizione, frequenza, periodo;
  - **temperatura**: minima, ideale, massima;
  - **"Coltivarla da zero"** e **"Travaso"**;
  - **"Problemi più comuni"**, con la frequenza solo a parole;
  - **"Falsi miti"** (F21), con i miti generali condivisi da tutte le schede;
  - **"Approfondimenti"** (F22), con il testo "Come scegliamo gli articoli".
- **Come si verifica:** test automatici:
  - ogni sezione e ogni problema ha almeno una fonte;
  - ogni scheda ha almeno un falso mito con verdetto e fonte scientifica o istituzionale;
  - ogni articolo degli Approfondimenti ha titolo, sito, riga nostra, link e data del controllo, e il link risponde;
  - nessuna percentuale nei problemi;
  - un valore senza fonte compare come "non indicata dalle fonti";
  - una pianta senza scheda mostra il ripiego con l'avviso *(con D13: ogni genere della flora di Pl@ntNet porta almeno
    alla scheda del suo tipo di pianta, controllato su tutto l'elenco; il livello è sempre scritto in cima)*;
  - i sinonimi aprono la stessa scheda.
- **Tu:** rileggi la scheda del pothos, soprattutto i punti segnati "(da verificare)", e gli articoli degli
  Approfondimenti di Le Georgiche (li ho controllati su sintesi automatiche). **Gli articoli di Gardenia li leggi e li
  scegli tu** (regola del 2026-11-18): io non apro le loro pagine.

### 3.4 Backup su file (F14)
- **Cosa si costruisce:** esportazione della collezione in un file (es. da salvare su iCloud Drive) e importazione.
- **Come si verifica:** prova automatica: esporta, cancella tutto, importa, i dati sono identici.
- **Tu:** fai un backup dall'iPhone e lo ripristini.

---

## Fase 4 — Anteprima live (dalla pagina D11 all'app)
> Viene **dopo** collezione e schede (decisione del 2026-11-18): il tocco sul popup deve aprire una scheda già esistente.

### 4.1 Anteprima nel mirino (F17)
- **Cosa si costruisce:** l'adattatore `LivePreviewClassifier`, con il modello BioCLIP compresso (D10, versione bloccata e
  controllo SHA-256) che gira in un Web Worker, e `NoopClassifier` come ripiego (solo consigli di inquadratura). Più:
  - il download alla prima apertura della fotocamera, con il peso indicato e il consiglio del Wi-Fi;
  - il popup con le regole di [architettura §1b](../architecture/architettura.md#1b-riconoscimento-a-due-livelli),
    comprese le piante gemelle;
  - il tocco sul popup, che equivale a scattare;
  - i valori in un solo file di configurazione.
- **Come si verifica:** la stessa prova automatica usata per la pagina D11 (ritmo, pause, popup "X o Y", nessun
  blocco), più un controllo: se il modello non è scaricato, l'app funziona lo stesso.
- **Tu:** —

### 4.2 Prova lunga sull'iPhone (completa D11)
- **Cosa si costruisce:** niente di nuovo: la scheda di prova, con i passi da seguire e cosa annotare.
- **Come si verifica:** **5 minuti continui** di mirino (calore e rallentamento), le 3 trappole (nessun nome deve
  comparire), almeno 10 piante di casa annotate. Criteri di D11: nome giusto in almeno 6 casi su 10 e nessun nome
  sbagliato mostrato con sicurezza.
- **Tu:** fai la prova e incolli i risultati. Se il telefono scalda troppo, riduciamo il ritmo prima di andare avanti.

---

## Fase 5 — Ambiente e promemoria

### 5.1 Posizione e meteo (F11)
- **Cosa si costruisce:** posizione facoltativa (oppure il nome del comune) e meteo da Open-Meteo, tramite l'adattatore
  `WeatherProvider`, con un messaggio chiaro se il servizio non risponde.
- **Come si verifica:** test automatici con risposte salvate; una richiesta vera dal PC.
- **Tu:** —

### 5.2 Stanze, finestre e stima del sole (F10)
- **Cosa si costruisce:** stanze e finestre di casa salvate **una volta** e riusabili (orientamento, piano, ostacoli;
  distanza di ogni posto dalla finestra); stima delle ore di sole con SunCalc, **presentata come stima** e con
  calibrazione manuale.
- **Come si verifica:** test con casi noti (finestra a sud d'inverno e d'estate); il testo dice sempre che è una stima.
- **Tu:** inserisci una tua finestra vera e mi dici se il risultato è credibile.

### 5.3 Promemoria (F12)
- **Cosa si costruisce:** promemoria di cura nell'app, adattati a stagione, meteo e finestra, ed esportazione nel
  Calendario (file `.ics`) (D7). Niente notifiche push nella v1.
- **Come si verifica:** test automatici: un periodo caldo anticipa l'annaffiatura, l'inverno la ritarda; il file `.ics`
  si apre in un calendario.
- **Tu:** aggiungi un promemoria al Calendario dell'iPhone.

### 5.4 Nuova pianta (F19)
- **Cosa si costruisce:** il percorso per una pianta appena comprata:
  1. fotografia o ricerca della pianta;
  2. scelta fra le stanze e finestre salvate (5.2);
  3. **posto consigliato con il motivo**, confrontando la stima del sole con il bisogno della pianta;
  4. **piano delle prime settimane** con promemoria (isolamento e controlli, niente travaso subito, prima annaffiatura,
     prima concimazione solo se una fonte dice quando). Ogni passo ha la sua fonte.
- **Come si verifica:** test automatici:
  - stanze e finestre inserite per una pianta ricompaiono per la successiva;
  - con due finestre l'app sceglie il posto giusto e la frase contiene "stima";
  - una correzione manuale del sole cambia il consiglio;
  - ogni promemoria del piano ha una fonte, e senza fonte non nasce.
- **Tu:** provi il percorso sull'iPhone con una pianta vera (anche una che hai già) e mi dici se il consiglio del posto
  ti sembra sensato.

---

## Fase 6 — Rifiniture

### 6.1 Informazioni e privacy (F15)
- **Cosa si costruisce:** pagina con cosa resta sul telefono e cosa esce (solo le foto inviate a Pl@ntNet allo scatto), i
  servizi usati, le licenze e i crediti (BioCLIP, foto iNaturalist, GBIF, Open-Meteo).
- **Come si verifica:** ogni servizio usato nel codice compare nella pagina, con il suo link.
- **Tu:** rileggi.

### 6.2 Controllo finale della v1
- **Cosa si costruisce:** completamento della Guida (una voce per ogni funzione), accessibilità di base (testi leggibili,
  VoiceOver sul popup), correzioni emerse dalle prove.
- **Come si verifica:** l'elenco delle funzioni v1 è spuntato tutto; compilazione, test e prova automatica completa passano.
- **Tu:** prova completa sull'iPhone, dall'installazione al primo promemoria, seguendo una scheda di prova che ti preparo.

---

## Decisioni della revisione (2026-11-18)
1. **Ordine delle fasi:** collezione e schede **prima** dell'anteprima live, perché il tocco sul popup deve aprire una
   scheda già esistente. Le fasi sono state rinumerate di conseguenza (3 = Collezione e schede, 4 = Anteprima live).
2. **Online subito:** passo 0.5 appena dopo la verifica dei termini (0.2), così ogni passo si prova sull'iPhone.
3. **Fuori dalla v1:** avviso di rischio personalizzato (V-11) e diagnosi guidata (V-01) in v1.1; notifiche push (D7) e
   botanico AI con Ollama (D6) in v2.
4. ~~**Schede:** nella v1, **22 schede complete** (le piante del catalogo dell'anteprima live) più il **ripiego per gruppo**
   per tutte le altre; circa 50 nelle versioni successive. Aggiornata D8.~~ **Superata il 2026-11-18** dalla correzione
   dell'utente: scheda completa per qualsiasi pianta riconosciuta (D13, proposta in attesa di approvazione).
5. **Pulizia della cronologia git (0.1):** confermata, con copia di sicurezza.
6. **Nuovi requisiti della sera (confermati il 2026-11-18):** "Falsi miti" e "Approfondimenti" nella v1, dentro il
   passo 3.3; siti confermati: Le Georgiche, Gardenia, Vita in Campagna, Georgofili, CREA (escluso Il Floricultore);
   articoli di Gardenia scelti dall'utente; "Ultimi articoli" dal feed in v1.1 con permesso scritto e controllo umano;
   community: **D12 decisa A** (solo link a community esistenti nella v1 e v1.x, da rivalutare nella v2).

## Rischi
| Rischio | Probabilità | Come lo gestiamo |
|---|---|---|
| I termini di Vercel o Upstash non vanno bene | Bassa-media | Passo 0.2 prima di tutto; alternative già indicate in D2/D4 |
| Installare i pacchetti sul PC di sviluppo crea problemi | Bassa | Solo pacchetti open source verificati, niente programmi di sistema; se serve ci fermiamo e valutiamo |
| Il telefono scalda con l'anteprima su 5 minuti | Media | Ritmo adattivo già pronto; prova 4.2 prima di proseguire; ripiego senza nomi |
| Safari cancella i dati di chi non installa l'app | Media | Guida all'installazione sulla Home (1.2) e backup (3.4) |
| La quota di Pl@ntNet finisce durante le prove | Bassa | Test sulle risposte salvate; prove vere solo quando servono |
| Le schede complete per qualsiasi pianta richiedono molto lavoro di ricerca (D13) | Alta | Tre livelli: il tipo di pianta copre il 100% da subito; produzione a blocchi **in parallelo** allo sviluppo dalla fase 2; stime ricalcolate dopo il blocco 1; si riducono i generi all'aperto del T1, mai i controlli; i valori senza fonte restano "non indicati" |
| Un errore in una scheda prodotta in serie (es. tossicità) | Media | Verifica indipendente frase per frase, 2 fonti concordi per dire "non tossica" (una fonte A basta per segnalare un pericolo: "Tossica (una fonte)"), tua tabella della tossicità per ogni blocco |
| Una scheda generata dall'AI contiene un errore | Media | Solo dati reali in ingresso, controlli automatici, etichetta "generata automaticamente", tossicità mai "innocua" senza fonte verificata, sostituzione con schede verificate ogni settimana |
| Le fonti non indicano alcuni valori (es. temperatura minima del pothos, prima concimazione) | Alta | La scheda lo dice; nessun promemoria senza fonte; si cercano fonti migliori prima della pubblicazione |
| Il consiglio del posto sembra preciso ma si basa su una stima | Media | Parola "stima" sempre visibile, motivo spiegato, correzione manuale (F10) |
| Trovare articoli coerenti con le fonti per tutte le schede richiede tempo | Alta | La sezione Approfondimenti può restare vuota, con un messaggio onesto; i falsi miti generali coprono ogni scheda |
