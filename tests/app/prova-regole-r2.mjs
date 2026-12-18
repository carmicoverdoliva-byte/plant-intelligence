// Prova delle regole delle schede generate (R2) su casi costruiti: nessuna rete, nessun consumo.
// Uso: node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON tests/app/prova-regole-r2.mjs
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { altraPianta, applicaRegole, contrasta, diceCosaFare, frequenze, senzaVuoto, NON_INDICATA, PARLA_DELL_APP, PER_MOLTE, PROMESSE, SEZIONI, significatoOk } from "../../src/lib/schede/genera/regole.ts";
import { altrePiante } from "../../src/lib/schede/genera/altre-piante.ts";
import { NOTA_PRUDENTE, tossicitaPerPianta } from "../../src/lib/schede/tossicita.ts";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
// fonti.ts e servizio.ts usano l'alias "@/" e import senza estensione: si caricano con jiti, come in prova-identify.mjs
const jiti = createRequire(import.meta.url)("jiti").createJiti(import.meta.url, { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } });
const { tossicitaNostra } = await jiti.import("../../src/lib/schede/genera/fonti.ts");
const { improntaFontiA, contenutoPerImpronta } = await jiti.import("../../src/lib/schede/genera/servizio.ts");
import { leggiJson } from "../../src/lib/schede/genera/json.ts";
import { testoPerRegistro, valoriSegreti } from "../../src/lib/schede/genera/registro.ts";
import { chiaveScheda, FILE_REGOLE, IMPRONTA_REGOLE, VERSIONE_REGOLE } from "../../src/lib/schede/genera/versione-regole.ts";
import { giornoItaliano, prossimaMezzanotteItaliana } from "../../src/lib/giorno-italiano.ts";

let fatti = 0, errori = 0;
const ok = (c, d) => { fatti++; if (!c) errori++; console.log(`${c ? "✓" : "✗"} ${d}`); };

const wiki = "Il basilico è una pianta erbacea annuale della famiglia delle Lamiaceae originaria dell'India e coltivata in tutto il mondo per le foglie aromatiche. " +
  "Ama il sole pieno e cresce bene tra 20 e 25 °C. Teme il freddo e va riparato dal vento; d'estate sopporta il pieno sole. " +
  "Si moltiplica per talea apicale o per margotta; può soffrire di antracnosi.";
const fontiConA = {
  S1: { livello: "A", titolo: "tipo", testo: "Minima 10 °C. Annaffia quando il terriccio è asciutto. Concime ogni 2 mesi." },
  S3: { livello: "C", titolo: "Wikipedia", testo: wiki },
};
const fontiSoloC = { S3: fontiConA.S3 };
const sez = (lg, pollice = []) => ({ lineeGuida: lg, pollice });
const base = (extra = {}) => ({
  riassunto: "Pianta facile da coltivare con molta luce.",
  coseDaFare: ["Annaffia con regolarità."],
  sezioni: Object.fromEntries(SEZIONI.map((k) => [k, sez({ riassunto: "Annaffia quando il terriccio è asciutto.", coseDaFare: ["Controlla il terriccio."], fonti: ["S1"] })])),
  tossicita: { persone: "non verificata", animali: "non verificata", nota: "Non abbiamo dati verificati.", fonti: [] },
  ...extra,
});

// Regola 2: fonte C nelle linee guida → spostata nel pollice verde
let s = base();
s.sezioni.luce = sez({ riassunto: "Mettilo in sole pieno.", coseDaFare: [], fonti: ["S3"] });
let e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.luce.lineeGuida.riassunto === NON_INDICATA && e.scheda.sezioni.luce.pollice.some((p) => p.consiglio.includes("sole pieno") && p.fonti.includes("S3")),
  "Regola 2: contenuto con fonte C spostato nei consigli dal pollice verde");

// Regola 1: nessuna fonte A → non verificata, linee guida "non indicata dalle fonti"
e = applicaRegole(base(), fontiSoloC);
ok(!e.verificata && SEZIONI.every((k) => e.scheda.sezioni[k].lineeGuida.riassunto === NON_INDICATA), "Regola 1: senza fonti A la scheda è non verificata e le linee guida dicono 'non indicata dalle fonti'");
ok(/non abbiamo ancora fonti verificate/.test(e.scheda.riassunto) && e.scheda.coseDaFare.length === 0, "Regola 1: senza fonti A, in cima nessun consiglio presentato come ufficiale");

// Numeri non presenti nelle fonti A → frase tolta
s = base();
s.sezioni.temperatura = sez({ riassunto: "La minima è 10 °C. Sta bene fino a 35 °C.", coseDaFare: [], fonti: ["S1"] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.temperatura.lineeGuida.riassunto === "La minima è 10 °C.", "Numeri: tolta la frase con un numero (35) assente dalle fonti A");

// Regola 4a: tossicità nel testo libero → tolta
s = base({ riassunto: "Pianta tropicale da appartamento. Non è tossica in modo definitivo, ma può irritare.", coseDaFare: ["Tienila lontana dai gatti perché è velenosa.", "Annaffia poco."] });
e = applicaRegole(s, fontiConA);
ok(!/tossic|irrit/i.test(e.scheda.riassunto) && e.scheda.riassunto === "Pianta tropicale da appartamento.", "Regola 4: tolta dal riassunto la frase 'non è tossica in modo definitivo'");
ok(!e.scheda.coseDaFare.some((c) => /velenos|tossic/i.test(c)), "Regola 4: nelle cose da fare nessuna voce sulla tossicità");

// Regola 4b (2026-11-19): la tossicità si copia dalle nostre fonti A, qualunque cosa scriva il modello
const nostra = { persone: "non verificata", animali: "non tossica", nota: "La Phalaenopsis non è tossica per cani e gatti (due fonti).", fonti: ["S1"] };
s = base({ tossicita: { persone: "tossica", animali: "tossica", nota: "Velenosa!", fonti: ["S3"] } });
e = applicaRegole(s, fontiConA, nostra);
ok(e.scheda.tossicita.animali === "non tossica" && e.scheda.tossicita.nota === nostra.nota, "Regola 4: tossicità copiata dalle nostre fonti A (anche 'non tossica' verificata), ignorando il modello");
e = applicaRegole(base(), fontiSoloC, nostra);
ok(e.scheda.tossicita.persone === "non verificata" && e.scheda.tossicita.animali === "non verificata" && /prudenza/.test(e.scheda.tossicita.nota), "Regola 4: senza fonti A → 'non verificata' con la nota prudente");

// Cose da fare in cima: dal codice, solo dalle linee guida con fonte A, max 7, senza doppioni
s = base({ coseDaFare: ["Mantieni 16-30 °C (da Wikipedia)."] });
s.sezioni.acqua = sez({ riassunto: "Annaffia quando il terriccio è asciutto.", coseDaFare: ["Controlla il terriccio con un dito.", "Svuota il sottovaso."], fonti: ["S1"] });
s.sezioni.luce = sez({ riassunto: "Luce viva.", coseDaFare: ["Mettila vicino a una finestra luminosa."], fonti: ["S3"] });
e = applicaRegole(s, fontiConA);
ok(!e.scheda.coseDaFare.some((c) => /16-30|finestra luminosa/.test(c)), "Cose da fare: niente testo libero del modello né voci con fonte C");
ok(e.scheda.coseDaFare.includes("Controlla il terriccio con un dito.") && e.scheda.coseDaFare.length <= 7, "Cose da fare: prese dalle linee guida con fonte A, al massimo 7");
ok(new Set(e.scheda.coseDaFare).size === e.scheda.coseDaFare.length && e.scheda.coseDaFare.filter((c) => /terriccio/.test(c)).length === 1, "Cose da fare: senza doppioni");
e = applicaRegole(base(), fontiSoloC);
ok(e.scheda.coseDaFare.length === 0, "Cose da fare: vuote se la scheda è non verificata");

// Pollice verde: doppioni e frasi quasi uguali tolti, max 3 per sezione
s = base();
s.sezioni.temperatura = sez({ riassunto: NON_INDICATA, coseDaFare: [], fonti: [] }, [
  { consiglio: "Coltivalo al sole: cresce bene tra 20 e 25 °C.", fonti: ["S3"] },
  { consiglio: "Mantieni temperature tra 20 e 25 °C.", fonti: ["S3"] },
  { consiglio: "Teme il freddo: proteggilo d'inverno.", fonti: ["S3"] },
  { consiglio: "Tienilo in un posto riparato dal vento.", fonti: ["S3"] },
  { consiglio: "D'estate può stare in pieno sole.", fonti: ["S3"] },
]);
e = applicaRegole(s, fontiConA);
const pt = e.scheda.sezioni.temperatura.pollice.map((p) => p.consiglio);
ok(pt.length <= 3 && pt.filter((c) => /20 e 25/.test(c)).length === 1, `Pollice verde: senza frasi quasi uguali e al massimo 3 (${pt.length})`);

// Regola 6a: consigli dal pollice verde ancorati alla fonte (almeno 2 parole importanti presenti nella fonte citata)
s = base();
s.sezioni.coltivarla = sez({ riassunto: NON_INDICATA, coseDaFare: [], fonti: [] }, [
  { consiglio: "Moltiplicalo con una talea apicale o con la margotta.", fonti: ["S3"] },
  { consiglio: "Usa una lampada per piante e un insetticida biologico.", fonti: ["S3"] },
  { consiglio: "Scegli una pianta madre sana.", fonti: ["S3"] },
]);
e = applicaRegole(s, fontiConA, undefined, ["Ocimum basilicum", "Ocimum"]);
const pc = e.scheda.sezioni.coltivarla.pollice.map((p) => p.consiglio);
ok(pc.length === 1 && /talea apicale/.test(pc[0]), "Regola 6a: tenuto il consiglio vero (talea apicale, margotta), tolti quelli inventati");
ok(e.consigliTolti === 2, `Regola 6a: conteggio dei consigli tolti (${e.consigliTolti})`);

// Regola 6b: un consiglio che cita una fonte A va nelle linee guida, non nel pollice verde
s = base();
s.sezioni.concime = sez({ riassunto: "Concima nella stagione di crescita.", coseDaFare: [], fonti: ["S1"] }, [
  { consiglio: "Concime ogni 2 mesi, con il terriccio asciutto annaffiato prima.", fonti: ["S1"] },
]);
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.concime.pollice.length === 0 && e.scheda.sezioni.concime.lineeGuida.coseDaFare.some((c) => /ogni 2 mesi/.test(c)),
  "Regola 6b: consiglio con fonte A spostato nelle cose da fare delle linee guida");

// Numeri per intervalli interi: "16-30" deve comparire così nella fonte
s = base();
s.sezioni.temperatura = sez({ riassunto: "Sta bene tra 16-30 °C. La minima è 10 °C.", coseDaFare: [], fonti: ["S1"] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.temperatura.lineeGuida.riassunto === "La minima è 10 °C.", "Numeri: l'intervallo 16-30 non presente nella fonte A viene tolto");

// 1a (2026-11-19): consiglio che ripete una parte di un altro → tolto (Ficus: margotta / talea apicale)
s = base();
s.sezioni.coltivarla = sez({ riassunto: NON_INDICATA, coseDaFare: [], fonti: [] }, [
  { consiglio: "Moltiplicalo per margotta o talea apicale.", fonti: ["S3"] },
  { consiglio: "Moltiplicare con la margotta.", fonti: ["S3"] },
  { consiglio: "Usare la talea apicale per la propagazione.", fonti: ["S3"] },
]);
e = applicaRegole(s, fontiConA, undefined, ["Ocimum basilicum", "Ocimum"]);
ok(e.scheda.sezioni.coltivarla.pollice.length === 1 && /margotta o talea apicale/.test(e.scheda.sezioni.coltivarla.pollice[0].consiglio),
  "Doppioni: tenuto solo il consiglio più completo (margotta o talea apicale)");

// 1b: niente "non è indicata…" quando il testo dà già il dato
s = base();
s.sezioni.temperatura = sez({ riassunto: "La minima è 10 °C. Non è indicata la temperatura massima.", coseDaFare: [], fonti: ["S1"] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.temperatura.lineeGuida.riassunto === "La minima è 10 °C.", "Linee guida: tolta 'Non è indicata la temperatura massima' dopo il dato");

// Riassunto generale senza numeri (Monstera: "tra 10 e 30 °C" mescolava minima e ideale)
s = base({ riassunto: "Pianta rampicante da casa. Sta bene a temperature tra 10 e 30 °C." });
e = applicaRegole(s, fontiConA);
ok(e.scheda.riassunto === "Pianta rampicante da casa.", "Riassunto generale: tolte le frasi con numeri");
// …anche le misure scritte in lettere (albero di giada: "un metro e mezzo", da Wikipedia), ma non "una volta" o "una gradevole"
s = base({ riassunto: "Succulenta facile da casa. In vaso arriva a un metro e mezzo. Riposa per due settimane dopo il travaso. Annaffiala una volta che il terriccio è asciutto. Ha una gradevole forma ad alberello." });
e = applicaRegole(s, fontiConA);
ok(e.scheda.riassunto === "Succulenta facile da casa. Annaffiala una volta che il terriccio è asciutto. Ha una gradevole forma ad alberello.",
  "Riassunto generale: tolte le misure in lettere ('un metro e mezzo', 'due settimane'), tenute 'una volta' e 'una gradevole'");

// Numeri nel pollice verde: devono stare nella fonte, in una frase che parla della stessa cosa
const wikiFiori = "Le foglie sono ovali. L'infiorescenza può sembrare composta da 6 fiori, il petalo è lungo 4–6 mm. Cresce a pieno sole.";
const fontiFiori = { S1: fontiConA.S1, S3: { livello: "C", titolo: "Wikipedia", testo: wikiFiori } };
s = base();
s.sezioni.luce = sez({ riassunto: NON_INDICATA, coseDaFare: [], fonti: [] }, [
  { consiglio: "Esponi la pianta a pieno sole per almeno 6 ore al giorno.", fonti: ["S3"] },
  { consiglio: "Mettila a pieno sole, dove cresce bene.", fonti: ["S3"] },
]);
e = applicaRegole(s, fontiFiori);
const pl = e.scheda.sezioni.luce.pollice.map((p) => p.consiglio);
ok(pl.length === 1 && !pl[0].includes("6 ore"), "Pollice: '6 ore di sole' tolto (nella fonte il 6 parla di fiori e mm)");
s = base();
s.sezioni.temperatura = sez({ riassunto: "Minima 10 °C.", coseDaFare: [], fonti: ["S1"] });
s.sezioni.temperatura.lineeGuida.riassunto = "Sopporta 1 °C.";
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.temperatura.lineeGuida.riassunto === NON_INDICATA, "Numeri: '1' non vale dentro '10' (numero a sé)");

// Regola 3: anti-copia (8 parole uguali a Wikipedia)
s = base();
s.sezioni.coltivarla = sez({ riassunto: NON_INDICATA, coseDaFare: [], fonti: [] }, [{ consiglio: "Coltivalo: è una pianta erbacea annuale della famiglia delle Lamiaceae originaria dell'India.", fonti: ["S3"] }]);
e = applicaRegole(s, fontiConA);
ok(e.bloccanti.some((b) => b.startsWith("copia")), "Regola 3: una sequenza di 8 parole uguale a Wikipedia blocca la scheda (si rigenera)");

// --- Versione 2 delle regole (2026-11-25): difetti trovati rileggendo le prime 24 schede ---
// 7a. Il significato dei numeri, con la fonte VERA della Monstera (scheda del tipo "rampicanti")
const righeTipo = (f) => {
  const j = JSON.parse(readFileSync(new URL(`../../src/data/schede/tipi/${f}.json`, import.meta.url), "utf8"));
  return Object.values(j.sezioni).map((x) => `${x.lineeGuida.riassunto} Cose da fare: ${x.lineeGuida.coseDaFare.join("; ")}.\n${(x.lineeGuida.valori ?? []).map((v) => `  - ${v.etichetta}: ${v.valore}`).join("\n")}`).join("\n");
};
const ramp = righeTipo("rampicanti-tropicali"), foglia = righeTipo("foglia-tropicale"), grasse = righeTipo("succulente"), orch = righeTipo("orchidee");
const MONSTERA = "Mantieni la temperatura tra i 10 e i 13 °C per evitare che la crescita si blocchi o la pianta si rovini.";
ok(!significatoOk(MONSTERA, ramp), "7a: frase sbagliata della Monstera ('mantieni tra i 10 e i 13 °C') rifiutata: nella fonte è la minima");
ok(!significatoOk("Tienila tra 10 e 13 °C.", foglia), "7a: rifiutata anche con la fonte delle piante da foglia, dove 10-13 è la minima");
for (const t of ["La minima è 10-13 °C.", "Non farla scendere sotto i 10 °C.", "Tienila sopra i 10 °C.", "Non lasciarla a temperature inferiori ai 10 °C."])
  ok(significatoOk(t, ramp), `7a: accettata "${t}"`);
ok(significatoOk("Tienila tra 16 e 30 °C.", ramp), "7a: l'intervallo ideale non è una minima e resta");
ok(!significatoOk("La minima è 16 °C.", ramp), "7a: un numero 'ideale' non può diventare una minima");
ok(significatoOk("Riportala in casa quando di notte si scende verso i 13 °C.", foglia) && significatoOk("I danni possono arrivare già tra i 4 e i 10 °C.", foglia), "7a: soglie di freddo e di danno dette bene restano");
ok(!significatoOk("Mantieni tra 4 e 10 °C per evitare danni.", foglia), "7a: una soglia di danno non può diventare un consiglio");
ok(!significatoOk("Dalle 4 ore di sole.", grasse) && significatoOk("Dalle almeno 4 ore di sole.", grasse), "7a: 'almeno 4 ore' deve restare 'almeno'");
ok(significatoOk("Di notte non deve scendere sotto i 16 °C, di giorno va bene tra 19 e 30 °C.", orch) && significatoOk("La massima è circa 30 °C.", orch), "7a: orchidea, minima e massima giuste");
ok(!significatoOk("Tienila in un vaso 10 °C più largo.", ramp.replace(/.*10.*°C.*\n?/g, "")), "7a: stesso numero con un'altra unità (cm invece di °C) non vale");
s = base();
s.sezioni.temperatura = sez({ riassunto: "Teme il freddo.", coseDaFare: [MONSTERA, "Tienila lontana dagli spifferi."], fonti: ["S1"] });
e = applicaRegole(s, { S1: { livello: "A", titolo: "tipo", testo: ramp } });
ok(e.scheda.sezioni.temperatura.lineeGuida.coseDaFare.join() === "Tienila lontana dagli spifferi." && !JSON.stringify(e.scheda).includes("10 e i 13"), "7a: nella scheda la frase della Monstera sparisce, le altre restano");

// 7b. Moltiplicazione nota solo per il tipo di pianta
const fontiTipo = { S1: { ...fontiConA.S1, generale: true }, S3: fontiConA.S3 };
s = base({ riassunto: "Pianta da casa. Si moltiplica facilmente per talea." });
s.sezioni.coltivarla = sez({ riassunto: "La propagazione avviene tramite talea.", coseDaFare: ["Taglia una talea con un nodo."], fonti: ["S1"] });
e = applicaRegole(s, fontiTipo);
const colt = e.scheda.sezioni.coltivarla.lineeGuida;
ok(colt.riassunto.startsWith(PER_MOLTE + "la propagazione") && /Non è detto/.test(colt.riassunto) && colt.coseDaFare[0] === "In generale: taglia una talea con un nodo.", "7b: moltiplicazione del solo tipo → 'Per molte piante di questo tipo: …'");
ok(!e.scheda.coseDaFare.some((c) => /talea/.test(c)) && e.scheda.riassunto === "Pianta da casa.", "7b: non compare tra le cose da fare in cima né nel riassunto");
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.coltivarla.lineeGuida.riassunto === "La propagazione avviene tramite talea.", "7b: con una fonte della specie la frase resta com'è");

// 7c. Promesse e frasi sull'app
for (const t of ["Può purificare l'aria degli ambienti chiusi.", "Migliora la qualità dell'aria.", "Si dice che porti fortuna.", "Il gel ha proprietà lenitive.", "È usata come pianta medicinale."]) ok(PROMESSE.test(t), `7c: promessa riconosciuta "${t}"`);
for (const t of ["I problemi dipendono dall'acqua e dalla qualità dell'aria.", "Usa acqua depurata.", "Preferisce la luce filtrata.", "Il sole diretto causa scottature sulle foglie."]) ok(!PROMESSE.test(t), `7c: frase normale lasciata "${t}"`);
ok(PARLA_DELL_APP.test("Per la moltiplicazione, consulta la scheda specifica della specie quando sarà pronta."), "7c: frase sulle schede riconosciuta (falangio)");
s = base({ riassunto: "Pianta facile. Può purificare l'aria." });
s.sezioni.luce = sez({ riassunto: "Luce viva con terriccio asciutto. Porta fortuna in casa.", coseDaFare: ["Consulta la scheda della specie.", "Mettila alla luce."], fonti: ["S1"] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.riassunto === "Pianta facile." && e.scheda.sezioni.luce.lineeGuida.riassunto === "Luce viva con terriccio asciutto." && e.scheda.sezioni.luce.lineeGuida.coseDaFare.join() === "Mettila alla luce.", "7c: tolte da riassunto, linee guida e cose da fare");

// 7d. Fonte A e Wikipedia citate insieme
s = base();
s.sezioni.acqua = sez({ riassunto: "Annaffia quando il terriccio è asciutto. Riparalo dal vento e dal freddo.", coseDaFare: ["Annaffia con il terriccio asciutto.", "Tienilo a 25 °C in pieno sole."], fonti: ["S1", "S3"] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.acqua.lineeGuida.riassunto === "Annaffia quando il terriccio è asciutto." && e.scheda.sezioni.acqua.lineeGuida.fonti.join() === "S1" && !/vento|25/.test(JSON.stringify(e.scheda.sezioni.acqua.lineeGuida)), "7d: nelle linee guida resta solo ciò che dice la fonte A");
ok(e.scheda.sezioni.acqua.pollice.some((p) => /vento/.test(p.consiglio) && p.fonti.join() === "S3"), "7d: il resto va nel pollice verde con la sua fonte");

// 7e. Un consiglio deve dire cosa fare
for (const t of ["Annaffia ogni settimana.", "In inverno riduci le annaffiature.", "Puoi riprodurla usando gli stoloni.", "Tienila lontana dai vetri.", "Va spostata in casa.", "È possibile propagarla per talea.", "Evitare i ristagni.", "Se l'aria è secca, vaporizza le foglie.", "Con il caldo, esponila di meno."]) ok(diceCosaFare(t), `7e: azione riconosciuta "${t}"`);
for (const t of ["La pianta ha un portamento lianoso con fusticini lunghi.", "La pianta tollera l'ombra.", "La fioritura avviene tra febbraio e marzo.", "Si propaga facilmente.", "Non indicata dalle fonti.", "Annaffiature frequenti, suolo ben drenato.", "La pianta evita il sole diretto.", "La temperatura ideale è 20 °C."]) ok(!diceCosaFare(t), `7e: descrizione rifiutata "${t}"`);

// --- Versione 3 delle regole (2026-11-25) ---
// 8a. Pollice verde in contrasto con le linee guida della stessa sezione
const DITO = ["L'irrigazione va fatta quando il terreno è asciutto in superficie.", "Controlla con un dito: annaffia se i primi 2-3 cm di terriccio sono asciutti."];
ok(JSON.stringify(frequenze("Annaffia due volte a settimana, concima ogni 2-3 mesi.")) === "[[3.5,3.5],[60,90]]", "8a: frequenze lette (volte a settimana, ogni N mesi)");
ok(frequenze("Lasciala riposare un giorno e aspetta due settimane.").length === 0, "8a: una durata non è una frequenza");
ok(contrasta("Annaffia due volte a settimana in estate.", DITO, "acqua"), "8a: Dracaena, 'due volte a settimana' contro 'controlla con il dito' → tolto");
ok(contrasta("Annaffia una volta a settimana in inverno.", DITO, "acqua") && contrasta("Annaffia settimanalmente.", DITO, "acqua"), "8a: tolte anche 'una volta a settimana' e 'settimanalmente'");
ok(!contrasta("Evita la presenza di acqua stagnante.", DITO, "acqua"), "8a: un consiglio senza numeri resta");
const CONCIME = ["Usa un concime liquido una o due volte al mese."];
ok(!contrasta("Usa un concime circa ogni 3 settimane.", CONCIME, "concime") && contrasta("Concima ogni settimana.", CONCIME, "concime"), "8a: ogni 3 settimane sta in '1-2 volte al mese', ogni settimana no");
ok(!contrasta("Concima ogni 2-3 mesi.", CONCIME, "concime"), "9b: concimare meno spesso (ogni 2-3 mesi contro 1-2 volte al mese) è più prudente → resta");
ok(contrasta("Rinvasa ogni 1-2 anni.", ["Travasa ogni 2-3 anni."], "travaso") && !contrasta("Rinvasa ogni 2 anni.", ["Travasa ogni 2-3 anni."], "travaso"), "8a: travaso ogni 1-2 anni contro 2-3 → tolto; ogni 2 anni resta");
ok(!contrasta("Concima ogni 2 mesi.", ["Concima dalla primavera all'autunno."], "concime"), "8a: se la linea guida non dà il dato, non c'è contrasto");
const TEMP = ["Non scendere sotto i 10 °C."];
ok(!contrasta("Mantieni una temperatura minima di 15 °C.", TEMP, "temperatura") && !contrasta("Non scendere mai sotto i 10 °C in casa.", TEMP, "temperatura"), "9b: minima 15 contro minima 10 è più prudente → resta; la stessa minima resta");
ok(contrasta("Mantieni una temperatura minima di 5 °C.", TEMP, "temperatura"), "9b: minima 5 contro minima 10 è meno prudente → tolto");
ok(!contrasta("Non superare i 28 °C.", ["Non superare i 32 °C."], "temperatura") && contrasta("Non superare i 35 °C.", ["Non superare i 32 °C."], "temperatura"), "9b: massima più bassa resta, massima più alta tolta");
ok(!contrasta("Annaffia una volta ogni due settimane.", ["Annaffia una volta a settimana."], "acqua") && contrasta("Annaffia ogni giorno.", ["Annaffia una volta a settimana."], "acqua"), "9b: annaffiare meno spesso resta, più spesso no");
ok(!contrasta("Usa metà dose di concime.", ["Usa la dose intera dell'etichetta."], "concime") && contrasta("Usa la dose intera.", ["Usa metà dose di concime."], "concime"), "9b: metà dose contro dose intera resta; dose intera contro metà dose no");
ok(contrasta("Rinvasa ogni 4-5 anni.", ["Travasa ogni 2-3 anni."], "travaso"), "9b: nel travaso 'meno spesso' resta un contrasto");
ok(contrasta("Tienila tra 5 e 8 °C.", TEMP, "temperatura") && !contrasta("Tienila intorno ai 20 °C.", TEMP, "temperatura"), "8a: sotto la minima → tolto; 20 °C resta");
ok(contrasta("Tienila tra 20 e 35 °C.", ["Sta bene tra 16 e 30 °C."], "temperatura"), "8a: fuori dall'intervallo ideale → tolto");
ok(contrasta("Scegli un vaso 15 cm più largo.", ["Scegli un vaso 5-10 cm più largo."], "travaso"), "8a: quantità diversa (15 cm contro 5-10) → tolto");
s = base();
s.sezioni.temperatura = sez({ riassunto: "La minima è 10 °C.", coseDaFare: [], fonti: ["S1"] }, [
  { consiglio: "Tienilo al sole: cresce bene tra 20 e 25 °C.", fonti: ["S3"] },
  { consiglio: "Riparalo dal freddo e dal vento.", fonti: ["S3"] },
]);
s.sezioni.acqua = sez({ riassunto: "Annaffia quando il terriccio è asciutto.", coseDaFare: [], fonti: ["S1"] }, [{ consiglio: "Annaffialo ogni giorno in pieno sole d'estate.", fonti: ["S3"] }]);
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.acqua.pollice.length === 0 && e.scheda.sezioni.temperatura.pollice.length === 2 && e.interventi.some((i) => /in contrasto/.test(i)), "8a: nella scheda sparisce solo il consiglio in contrasto");

// 8b. Frasi senza contenuto pratico
for (const [prima, dopo] of [
  ["La moltiplicazione può avvenire tramite talea, ma è importante seguire le indicazioni specifiche per la specie.", "La moltiplicazione può avvenire tramite talea."],
  ["Predilige la luce filtrata e richiede un'attenzione particolare alla gestione dell'acqua per evitare danni.", "Predilige la luce filtrata."],
  ["Predilige la luce indiretta e richiede cure moderate per l'acqua e il nutrimento.", "Predilige la luce indiretta."],
  ["La propagazione può avvenire con diverse tecniche.", ""],
  ["Segui le indicazioni specifiche per la specie.", ""],
  ["La riproduzione avviene tramite strutture specifiche della pianta.", ""],
  ["Il metodo di moltiplicazione dipende dalla specie specifica.", ""],
  ["Usa la dose giusta seguendo l'etichetta.", "Usa la dose giusta seguendo l'etichetta."],
  ["Annaffia quando il terriccio è asciutto.", "Annaffia quando il terriccio è asciutto."],
]) ok(senzaVuoto(prima) === dopo, `8b: "${prima.slice(0, 60)}…" → "${dopo || "tolta"}"${senzaVuoto(prima) === dopo ? "" : " MA: " + senzaVuoto(prima)}`);
s = base({ riassunto: "Pianta da casa. Richiede un'attenzione particolare." });
s.sezioni.coltivarla = sez({ riassunto: "La moltiplicazione avviene con diverse tecniche.", coseDaFare: ["Taglia una talea con un nodo.", "Segui le indicazioni specifiche per la specie."], fonti: ["S1"] });
e = applicaRegole(s, fontiTipo);
ok(e.scheda.riassunto === "Pianta da casa." && e.scheda.sezioni.coltivarla.lineeGuida.riassunto === PER_MOLTE + "taglia una talea con un nodo. Non è detto che valga per questa specie." && !JSON.stringify(e.scheda).includes("specifiche"), "8b: tolte da riassunto e linee guida; resta ciò che si può fare");

for (const t of ["Esistono diversi metodi per riprodurre la pianta.", "La pianta può essere riprodotta con tecniche specifiche."]) ok(senzaVuoto(t) === "", `8b: "${t}" tolta`);

// 8c. Scheda quasi vuota (gemma a volte dimentica le fonti delle linee guida)
const fontiPiene = { S1: { ...fontiConA.S1, copreTutto: true }, S3: fontiConA.S3 };
const senzaFonti = (n) => { const x = base(); for (const k of SEZIONI.slice(0, n)) x.sezioni[k] = sez({ riassunto: "Pulisci le foglie con un panno umido.", coseDaFare: [], fonti: [] }); return x; };
ok(applicaRegole(senzaFonti(8), fontiPiene).bloccanti.some((b) => /quasi vuota: 8/.test(b)), "8c: scheda tutta senza fonti → non passa");
ok(applicaRegole(senzaFonti(3), fontiPiene).bloccanti.length === 1 && applicaRegole(senzaFonti(2), fontiPiene).bloccanti.length === 0, "8c: si blocca da 3 sezioni vuote su 8");
ok(applicaRegole(senzaFonti(8), fontiConA).bloccanti.length === 0 && applicaRegole(base(), fontiSoloC).bloccanti.length === 0, "8c: senza scheda del tipo le sezioni vuote sono normali");

// Moltiplicazione specifica da Wikipedia (fonti vere di zamioculcas e sansevieria): l'azione passa le regole
const moltiplicazione = (wikiVera, consiglio, nomi) => {
  const x = base();
  x.sezioni.coltivarla = sez({ riassunto: "La propagazione avviene tramite talea.", coseDaFare: [], fonti: ["S1"] }, [{ consiglio, fonti: ["S3"] }]);
  return applicaRegole(x, { S1: { ...fontiConA.S1, generale: true }, S3: { livello: "C", titolo: "Wikipedia", testo: wikiVera } }, undefined, nomi).scheda.sezioni.coltivarla.pollice.length === 1;
};
ok(moltiplicazione("La propagazione avviene sia per seme che per talea di foglia (molto facile in acqua).", "Preleva una talea di foglia e mettila in acqua.", ["Zamioculcas zamiifolia", "Zamioculcas"]), "Moltiplicazione: talea di foglia della zamioculcas tenuta nel pollice verde");
ok(moltiplicazione("Il rizoma funziona come mezzo di propagazione vegetativa, producendo nuove rosette lateralmente.", "Separa le nuove rosette laterali che nascono dal rizoma.", ["Dracaena trifasciata", "Dracaena"]), "Moltiplicazione: rosette dal rizoma della sansevieria tenute nel pollice verde");
ok(!moltiplicazione("La pianta è costituita da rizomi, le foglie sono ispide.", "Dividi i cespi in primavera e ripianta subito.", ["Strelitzia reginae", "Strelitzia"]), "Moltiplicazione: un metodo che Wikipedia non cita viene tolto (Strelitzia)");

// --- Versione 4 delle regole (2026-11-26) ---
// 9a. Fonte dimenticata: si attribuisce alla fonte A solo ciò che lei dice davvero
s = base();
s.sezioni.acqua = sez({ riassunto: "Annaffia quando il terriccio è asciutto. Pulisci le foglie con un panno umido.", coseDaFare: ["Concima ogni 2 mesi.", "Concima ogni settimana."], fonti: [] });
s.sezioni.luce = sez({ riassunto: "Ama il sole pieno: riparalo dal vento.", coseDaFare: [], fonti: [] });
e = applicaRegole(s, fontiConA);
ok(e.scheda.sezioni.acqua.lineeGuida.riassunto === "Annaffia quando il terriccio è asciutto." && e.scheda.sezioni.acqua.lineeGuida.fonti.join() === "S1", "9a: la frase che la fonte A dice resta nelle linee guida, attribuita a S1");
ok(JSON.stringify(e.scheda.sezioni.acqua.lineeGuida.coseDaFare) === JSON.stringify(["Concima ogni 2 mesi."]), "9a: 'ogni 2 mesi' (nella fonte) resta, 'ogni settimana' (non nella fonte) no");
ok(!JSON.stringify(e.scheda).includes("panno umido"), "9a: una frase che non dice né la fonte A né Wikipedia sparisce");
ok(e.scheda.sezioni.luce.lineeGuida.riassunto === NON_INDICATA && e.scheda.sezioni.luce.pollice.some((p) => /sole pieno/.test(p.consiglio) && p.fonti.join() === "S3"), "9a: una frase che dice solo Wikipedia va nel pollice verde");
ok(e.interventi.some((i) => /fonte dimenticata/.test(i)), "9a: l'intervento è registrato");
const fontiPieneA = { S1: { ...fontiConA.S1, copreTutto: true, testo: fontiConA.S1.testo + " Tienila in piena luce, ma non al sole diretto. Usa terriccio universale drenante. Travasa ogni 2-3 anni. Moltiplica per talea. Controlla la cocciniglia." } };
const dimenticate = base();
for (const k of SEZIONI) dimenticate.sezioni[k].lineeGuida.fonti = [];
ok(applicaRegole(dimenticate, fontiPieneA).bloccanti.length === 0 && SEZIONI.every((k) => applicaRegole(dimenticate, fontiPieneA).scheda.sezioni[k].lineeGuida.riassunto !== NON_INDICATA), "9a: con tutte le fonti dimenticate la scheda non si svuota più (8c non scatta)");
ok(applicaRegole(dimenticate, fontiSoloC).scheda.sezioni.acqua.lineeGuida.riassunto === NON_INDICATA, "9a: senza fonti A non si attribuisce nulla");

// 9c. Frasi che nominano un'altra pianta
const altreM = altrePiante("Monstera deliciosa", "Monstera");
ok(altreM.includes("Pothos") && altreM.includes("Filodendro") && !altreM.includes("Monstera") && !altreM.includes("Rosa"), "9c: nomi delle altre piante per la Monstera (pothos sì, monstera e 'rosa' no)");
ok(!altrePiante("Dracaena trifasciata", "Dracaena").some((n) => /sansevieria|dracena/i.test(n)), "9c: per la sansevieria 'sansevieria' e 'dracena' non sono altre piante");
ok(altraPianta("Le talee del pothos radicano anche in acqua.", altreM) === "Pothos" && altraPianta("Come i filodendri, ama l'umidità.", altreM) === "Filodendro", "9c: nome trovato anche al plurale");
ok(altraPianta("Tienilo a mente: una pianta rosa.", altrePiante("Monstera deliciosa", "Monstera")) === "", "9c: 'mente' e 'rosa' non sono piante");
const tipoMonstera = { S1: { livello: "A", titolo: "tipo", generale: true, testo: "Le talee di fusto radicano facilmente, e quelle del pothos anche in acqua. Per la monstera si taglia la punta sotto una radice aerea." },
  S3: { livello: "C", titolo: "Wikipedia", testo: "La monstera è spesso confusa con il Philodendron, da cui si distingue per le foglie bucate. Le radici aeree vanno lasciate crescere." } };
s = base();
s.sezioni.coltivarla = sez({ riassunto: "Le talee di fusto radicano facilmente, e quelle del pothos anche in acqua. Per la monstera taglia la punta sotto una radice aerea.", coseDaFare: [], fonti: ["S1"] },
  [{ consiglio: "Controlla le foglie: se sono bucate è una monstera, non un Philodendron.", fonti: ["S3"] }]);
e = applicaRegole(s, tipoMonstera, undefined, ["Monstera deliciosa", "Monstera"], altreM);
ok(!/pothos/i.test(JSON.stringify(e.scheda)) && e.scheda.sezioni.coltivarla.lineeGuida.riassunto.includes("le talee di fusto radicano facilmente. Per la monstera taglia la punta sotto una radice aerea."), "9c: Monstera, tolto solo il pezzo sul pothos (la scheda del tipo lo cita come esempio); restano talee di fusto e monstera");
ok(altraPianta("Usa un concime ricco di potassio, come quello per i pomodori, diluito.", altrePiante("Crassula ovata", "Crassula")) === "" && altraPianta("Annaffiala come il pomodoro.", altrePiante("Crassula ovata", "Crassula")) === "Pomodoro", "9c: 'concime come quello per i pomodori' è un prodotto e resta; 'come il pomodoro' no");
ok(e.scheda.sezioni.coltivarla.pollice.some((p) => /Philodendron/.test(p.consiglio)), "9c: resta il confronto con il Philodendron, che Wikipedia fa proprio sulla monstera");

// 9d. Sezioni con le cose da fare ma senza riassunto (falangio, 2026-11-26): non si perdono più
const soloCose = base();
for (const k of SEZIONI) soloCose.sezioni[k].lineeGuida = { coseDaFare: ["Annaffia quando il terriccio è asciutto.", "Concime ogni 2 mesi."], fonti: ["S1"] };
e = applicaRegole(soloCose, fontiPieneA);
ok(e.bloccanti.length === 0 && SEZIONI.every((k) => e.scheda.sezioni[k].lineeGuida.riassunto === "Annaffia quando il terriccio è asciutto." && e.scheda.sezioni[k].lineeGuida.coseDaFare.length === 1), "9d: senza riassunto la prima cosa da fare fa da riassunto, la scheda non è quasi vuota");
// Formato non valido
e = applicaRegole("testo qualsiasi", fontiConA);
ok(e.bloccanti.includes("formato non valido"), "Formato non valido → bloccante");

// Tossicità per la pianta riconosciuta: il caso del suo genere, se le nostre fonti A lo nominano
const t = (f) => JSON.parse(readFileSync(new URL(`../../src/data/schede/tipi/${f}.json`, import.meta.url), "utf8")).tossicita;
const succ = t("succulente");
ok(tossicitaPerPianta(succ, "Crassula ovata", "Crassula").animali === "tossica", "Tossicità: albero di giada (Crassula) → Animali: Tossica");
ok(tossicitaPerPianta(succ, "Kalanchoe blossfeldiana", "Kalanchoe").animali === "tossica", "Tossicità: kalanchoe → Animali: Tossica");
ok(tossicitaPerPianta(succ, "Echeveria elegans", "Echeveria", "Crassulaceae").animali === "non verificata" && /stessa famiglia/.test(tossicitaPerPianta(succ, "Echeveria elegans", "Echeveria", "Crassulaceae").nota), "Tossicità: echeveria (non nominata, Crassulaceae) → 'Non verificata' con le frasi della sua famiglia");
ok(tossicitaPerPianta(t("rampicanti-tropicali"), "Epipremnum aureum", "Epipremnum").persone === "tossica", "Tossicità: pothos → Persone: Tossica");
ok(tossicitaPerPianta(t("orchidee"), "Phalaenopsis amabilis", "Phalaenopsis").animali === "non tossica", "Tossicità: Phalaenopsis → Animali: Non tossica");

// Tossicità solo per la pianta riconosciuta (2026-11-26): frasi per genere o famiglia, valore coerente con la nota
const tossDi = (tipo, specie, famiglia) => tossicitaPerPianta(t(tipo), specie, specie.split(" ")[0], famiglia);
const coerente = (x) => (x.nota === NOTA_PRUDENTE) === (x.fonti.length === 0) && (x.persone !== "varia" && x.animali !== "varia");
for (const [specie, famiglia] of [["Chlorophytum comosum", "Asparagaceae"], ["Calathea orbifolia", "Marantaceae"], ["Maranta leuconeura", "Marantaceae"]]) {
  const x = tossDi("foglia-tropicale", specie, famiglia);
  ok(!/arace|monstera|filodendro/i.test(x.nota) && x.persone === "non verificata" && x.animali === "non verificata" && x.nota === NOTA_PRUDENTE, `Tossicità: ${specie} → "Non verificata" con la nota prudente, niente aracee`);
}
const spati = tossDi("foglia-tropicale", "Spathiphyllum wallisii", "Araceae");
ok(/aracea/.test(spati.nota) && spati.persone === "tossica" && spati.animali === "tossica" && coerente(spati), "Tossicità: spatifillo (aracea) → tossico per persone e animali (2026-12-17)");
for (const [specie, nome] of [["Epipremnum aureum", "pothos"], ["Monstera deliciosa", "monstera"], ["Philodendron hederaceum", "filodendro"]]) {
  const x = tossDi("rampicanti-tropicali", specie, "Araceae");
  ok(x.persone === "tossica" && x.animali === "tossica" && /aracee/.test(x.nota), `Tossicità: ${nome} → Tossica, parla delle aracee`);
}
const scind = tossDi("rampicanti-tropicali", "Scindapsus pictus", "Araceae");
ok(scind.persone === "tossica (una fonte)" && scind.animali === "tossica" && /Scindapsus treubii/.test(scind.nota), "Tossicità: scindapsus → persone una fonte (su un'altra specie, detta nella nota), animali tossica");
const senzaCaso = tossDi("foglia-tropicale", "Homalomena rubescens", "Araceae");
ok(senzaCaso.persone === "non verificata" && /aracea/.test(senzaCaso.nota) && /non abbiamo ancora dati verificati/.test(senzaCaso.nota) && coerente(senzaCaso), "Tossicità: homalomena (aracea senza caso) → 'Non verificata', frasi sulle aracee");
ok(tossDi("rampicanti-tropicali", "Hoya carnosa", "Apocynaceae").nota === NOTA_PRUDENTE, "Tossicità: hoya (non aracea) → nota prudente");
ok(tossDi("succulente", "Haworthia cooperi", "Asphodelaceae").nota === NOTA_PRUDENTE && tossDi("succulente", "Aloe vera", "Asphodelaceae").animali === "tossica" && tossDi("orchidee", "Dendrobium nobile", "Orchidaceae").animali === "non verificata", "Tossicità: haworthia → nota prudente; aloe tossica; altra orchidea → 'Non verificata'");
ok(!/arace/i.test(tossDi("foglia-tropicale", "Chlorophytum comosum").nota), "Tossicità: senza famiglia (Vivaio vecchio) nessuna frase di altri gruppi");
// Schede generate: la stessa tossicità, ricalcolata anche per quelle salvate
ok(applicaRegole(base(), fontiSoloC).scheda.tossicita.nota === NOTA_PRUDENTE, "Nota prudente: la stessa nella scheda del tipo e in quella generata");
ok(tossicitaNostra("Chlorophytum comosum", "Chlorophytum", "Asparagaceae").nota === NOTA_PRUDENTE && tossicitaNostra("Chlorophytum comosum", "Chlorophytum", "Asparagaceae").fonti.length === 0, "Schede generate: falangio → nota prudente, senza fonti");
ok(tossicitaNostra("Monstera deliciosa", "Monstera", "Araceae").persone === "tossica" && tossicitaNostra("Strelitzia reginae", "Strelitzia", "Strelitziaceae").animali === "tossica", "Schede generate: monstera e Strelitzia tossiche");
const tipoFoglia = JSON.parse(readFileSync(new URL("../../src/data/schede/tipi/foglia-tropicale.json", import.meta.url), "utf8"));
ok(improntaFontiA("Chlorophytum comosum", "Chlorophytum", "Asparagaceae") === improntaFontiA("Chlorophytum comosum", "Chlorophytum", "Asparagaceae") && tipoFoglia.tossicita.frasi.length === 2, "Impronta delle fonti A: stabile (la tossicità non ne fa parte, si ricalcola a ogni lettura)");
{
  // 2026-11-26: cambiare versione, date, verifiche o tossicità (anche nella nota di famiglia) NON deve far rigenerare le schede
  const sc = (await jiti.import("../../src/lib/schede/scegli.ts")).scegliScheda("Allium cepa", "Allium", "Amaryllidaceae");
  const prima = JSON.stringify(contenutoPerImpronta(sc.tipo, sc.nomeTipo, sc.scheda, sc.notaFamiglia));
  const scheda2 = { ...sc.scheda, versione: 99, aggiornata: "2030-01-01", verifica: {}, tossicita: { ...sc.scheda.tossicita, nota: "altro" } };
  const nota2 = { ...sc.notaFamiglia, aggiornata: "2030-01-01", verifica: {}, note: sc.notaFamiglia.note.map((n) => (n.tema === "tossicità" ? { ...n, testo: "altro" } : n)) };
  ok(JSON.stringify(contenutoPerImpronta(sc.tipo, sc.nomeTipo, scheda2, nota2)) === prima, "Impronta: versione, date, verifiche e tossicità non la cambiano");
  const scheda3 = { ...sc.scheda, riassunto: sc.scheda.riassunto + " Altro." };
  ok(JSON.stringify(contenutoPerImpronta(sc.tipo, sc.nomeTipo, scheda3, sc.notaFamiglia)) !== prima, "Impronta: un contenuto diverso la cambia (la scheda si rigenera)");
}

// Gruppo 2 delle schede (2026-11-26): aromatiche mediterranee separate dagli ortaggi dell'orto
const { scegliScheda } = await jiti.import("../../src/lib/schede/scegli.ts");
const tipoDi = (specie, famiglia) => scegliScheda(specie, specie.split(" ")[0], famiglia).tipo;
ok(["Lavandula angustifolia", "Salvia rosmarinus", "Salvia officinalis", "Thymus vulgaris", "Origanum vulgare"].every((x) => tipoDi(x) === "aromatiche-mediterranee"), "Gruppo 2: lavanda, rosmarino, salvia, timo e origano → aromatiche mediterranee");
ok(["Ocimum basilicum", "Solanum lycopersicum", "Mentha spicata", "Brassica oleracea", "Allium porrum", "Allium ampeloprasum", "Cynara cardunculus"].every((x) => tipoDi(x) === "ortaggi-aromatiche"), "Gruppo 2: basilico, pomodoro, menta, cavolo, porro, carciofo → orto");
ok(tipoDi("Salvia microphylla") === "arbusti" && tipoDi("Allium giganteum") === "bulbose" && tipoDi("Solanum pseudocapsicum") === "universale", "Gruppo 2: salvie ornamentali, Allium ornamentali e altri Solanum restano dov'erano");
ok(scegliScheda("Ocimum basilicum", "Ocimum").scheda !== null && scegliScheda("Lavandula angustifolia", "Lavandula").scheda !== null, "Gruppo 2: le due schede del tipo esistono (non più 'in preparazione')");
const med = t("aromatiche-mediterranee"), orto = t("ortaggi-aromatiche");
ok(tossicitaPerPianta(med, "Lavandula angustifolia", "Lavandula", "Lamiaceae").animali === "tossica" && tossicitaPerPianta(med, "Salvia rosmarinus", "Salvia", "Lamiaceae").animali === "non tossica" && tossicitaPerPianta(med, "Origanum vulgare", "Origanum", "Lamiaceae").animali === "tossica (una fonte)", "Gruppo 2: lavanda tossica, rosmarino non tossico, origano tossico secondo una fonte (animali)");
ok(tossicitaPerPianta(orto, "Allium cepa", "Allium", "Amaryllidaceae").animali === "tossica" && tossicitaPerPianta(orto, "Allium porrum", "Allium", "Amaryllidaceae").animali === "tossica" && tossicitaPerPianta(orto, "Solanum lycopersicum", "Solanum", "Solanaceae").animali === "tossica", "Gruppo 2: cipolla, porro e pomodoro tossici per gli animali");
// Regola del 2026-11-26: per segnalare un pericolo basta una fonte A, e la nota lo dice; per "non tossica" ne servono due
for (const [sch, specie, genere, fam, chi] of [[t("succulente"), "Kalanchoe blossfeldiana", "Kalanchoe", "Crassulaceae", "persone"]]) {
  const x = tossicitaPerPianta(sch, specie, genere, fam);
  ok(x[chi] === "tossica (una fonte)" && /fonte sola|una fonte/.test(x.nota), `Una fonte: ${specie} → ${chi} "Tossica (una fonte)" e la nota lo spiega`);
}
ok(tossicitaPerPianta(orto, "Ocimum basilicum", "Ocimum", "Lamiaceae").animali === "non verificata", "Una fonte che dice 'non tossica' non basta: basilico 'Non verificata'");
{
  const lam = JSON.parse(readFileSync(new URL("../../src/data/schede/famiglie.json", import.meta.url), "utf8")).find((n) => n.famiglia === "Lamiaceae");
  const nota = lam.note.find((n) => n.tema === "tossicità");
  const nonTossici = nota.testo.match(/[^.]*non tossic[^.]*./g) ?? [];
  const nc = (slug) => lam.fonti.some((f) => nota.fonti.includes(f.id) && f.url.includes("ncsu.edu/plants/" + slug));
  ok(nonTossici.every((f) => !/basilico/i.test(f) || /non basta|non è verificato/.test(f)) && /basilico[^.]*non è verificato/i.test(nota.testo), "Lamiacee: il basilico non è tra i non tossici (una fonte sola)");
  ok(["salvia-rosmarinus", "salvia-officinalis", "thymus-vulgaris"].every(nc), "Lamiacee: rosmarino, salvia e timo 'non tossici' con due fonti A citate nella nota");
}
ok(tossicitaPerPianta(orto, "Lactuca sativa", "Lactuca", "Asteraceae").nota === NOTA_PRUDENTE && tossicitaPerPianta(orto, "Capsicum annuum", "Capsicum", "Solanaceae").persone === "non verificata" && /bruciano bocca, pelle e occhi/.test(tossicitaPerPianta(orto, "Capsicum annuum", "Capsicum", "Solanaceae").nota), "Gruppo 2: lattuga → nota prudente; peperone → si mangia: persone non verificata, avviso di contatto nella nota (2026-12-18)");
// Gruppo 3 (2026-11-26): alberi e arbusti tropicali da appartamento
ok(tipoDi("Heptapleurum arboricola") === "alberi-arbusti-tropicali" && tipoDi("Schefflera arboricola") === "alberi-arbusti-tropicali" && tipoDi("Yucca gigantea") === "alberi-arbusti-tropicali" && tipoDi("Cycas revoluta") === "alberi-arbusti-tropicali" && tipoDi("Musa acuminata") === "alberi-arbusti-tropicali", "Gruppo 3: schefflera (anche col nome nuovo), yucca d'appartamento, Cycas e banano → alberi e arbusti tropicali");
ok(tipoDi("Beaucarnea recurvata") === "succulente" && tipoDi("Brugmansia suaveolens") === "arbusti" && tipoDi("Ficus pumila") === "rampicanti-tropicali" && tipoDi("Ficus carica") === "alberi-frutto" && tipoDi("Yucca filamentosa") === "arbusti-mediterranei", "Gruppo 3: beaucarnea, brugmansia, ficus rampicante, fico e altre yucche fuori dal tipo");
// Gruppo 4 (2026-11-26): arbusti divisi in tre tipi
ok(["Nerium oleander", "Bougainvillea glabra", "Pelargonium zonale", "Hibiscus rosa-sinensis", "Pittosporum tobira", "Callistemon citrinus"].every((sp) => tipoDi(sp) === "arbusti-mediterranei") && ["Hydrangea macrophylla", "Camellia japonica", "Rhododendron simsii", "Gardenia jasminoides", "Erica carnea"].every((sp) => tipoDi(sp) === "arbusti-acidofili") && tipoDi("Hibiscus syriacus") === "arbusti" && tipoDi("Rosa canina") === "arbusti" && tipoDi("Trachelospermum jasminoides") === "rampicanti", "Gruppo 4: arbusti mediterranei da sole, da mezz'ombra e terreno acido, da giardino; falso gelsomino resta nei rampicanti");
{
  const med = t("arbusti-mediterranei"), acid = t("arbusti-acidofili");
  const x = (tt, sp, fam) => tossicitaPerPianta(tt, sp, sp.split(" ")[0], fam);
  const ole = x(med, "Nerium oleander", "Apocynaceae");
  ok(ole.persone === "tossica" && ole.animali === "tossica" && /fumo/.test(ole.nota) && !/vaso/.test(ole.nota), "Gruppo 4: oleandro tossico per persone e animali, con il fumo (due fonti A), niente acqua del vaso (nessuna fonte A)");
  ok(x(med, "Pelargonium zonale", "Geraniaceae").animali === "tossica" && x(med, "Pittosporum tobira").animali === "non tossica" && x(med, "Pittosporum tobira").persone === "tossica (una fonte)" && x(med, "Bougainvillea glabra", "Nyctaginaceae").persone === "tossica (una fonte)" && /irritazione della pelle/.test(x(med, "Bougainvillea glabra", "Nyctaginaceae").nota), "Gruppo 4: geranio tossico per gli animali (due fonti dal 2026-12-17), pittosporo non tossico per loro e una fonte per le persone, buganvillea una fonte (pelle)");
  ok(x(acid, "Rhododendron simsii", "Ericaceae").animali === "tossica" && x(acid, "Hydrangea macrophylla", "Hydrangeaceae").persone === "tossica" && x(acid, "Camellia japonica", "Theaceae").animali === "non tossica" && x(acid, "Kalmia latifolia", "Ericaceae").animali === "tossica" && /azalee/.test(x(acid, "Erica carnea", "Ericaceae").nota), "Gruppo 4: azalea e ortensia tossiche, camelia non tossica, kalmia tossica, erica → frase sulle ericacee");
}
// Gruppo 5 (2026-11-27): arbusti da giardino e da balcone (tipo "arbusti"), nota delle rosacee
ok(["Viburnum tinus", "Photinia x fraseri", "Syringa vulgaris", "Osmanthus fragrans", "Rosa chinensis", "Buxus sempervirens"].every((sp) => tipoDi(sp) === "arbusti") && tipoDi("Laurus nobilis") === "alberi-mediterranei" && tipoDi("Olea europaea") === "alberi-mediterranei", "Gruppo 5: viburno, fotinia, lillà e osmanto passano agli arbusti; alloro e olivo restano tra gli alberi (dal 2026-11-27 mediterranei)");
{
  const giar = t("arbusti");
  const x = (sp, fam) => tossicitaPerPianta(giar, sp, sp.split(" ")[0], fam);
  ok(!!giar && x("Buxus sempervirens").animali === "tossica" && x("Buxus sempervirens").persone === "tossica" && x("Nandina domestica").animali === "tossica" && x("Nandina domestica").persone === "tossica" && x("Ilex aquifolium").persone === "tossica", "Gruppo 5: bosso tossico per gli animali; bosso, nandina e agrifoglio tossici anche per le persone (due fonti dal 2026-12-17)");
  // Regola dell'utente del 2026-11-27: la sezione 'Poisonous to Humans' di NC State vale come fonte A per le persone (piante ornamentali)
  ok(["Ligustrum japonicum", "Euonymus japonicus", "Aucuba japonica", "Hypericum calycinum", "Hypericum perforatum"].every((sp) => /Università della California/.test(x(sp).nota) && x(sp).persone === "tossica") && x("Euonymus japonicus").animali === "tossica (una fonte)" && x("Hypericum androsaemum").persone === "tossica" && /Hypericum prolificum/.test(x("Hypericum androsaemum").nota) && tossicitaPerPianta(t("arbusti-mediterranei"), "Pelargonium zonale", "Pelargonium", "Geraniaceae").persone === "tossica (una fonte)", "Persone: ligustro, evonimo, aucuba e iperici tossici (NC State e Università della California); geranio una fonte; altri iperici tossici, con le specie delle fonti");
  ok(x("Hibiscus syriacus").animali === "non tossica" && x("Fatsia japonica").animali === "non tossica" && x("Rosa chinensis").animali === "non verificata" && /non basta/.test(x("Rosa chinensis").nota), "Gruppo 5: ibisco da giardino e fatsia non tossici (due fonti); rosa 'non verificata' (una fonte sola)");
  ok(x("Brugmansia suaveolens").persone === "tossica" && x("Viburnum tinus").nota === NOTA_PRUDENTE && /spine/.test(x("Pyracantha coccinea").nota), "Gruppo 5: brugmansia tossica per le persone (più fonti); viburno senza dati → nota prudente; piracanta → frase sulle spine");
  const ros = JSON.parse(readFileSync(new URL("../../src/data/schede/famiglie.json", import.meta.url), "utf8")).find((n) => n.famiglia === "Rosaceae");
  ok(!!ros && !ros.note.some((n) => n.tema === "tossicità"), "Rosacee: nota solo sulle malattie (sulla tossicità le fonti non bastano)");
}
// Correzione dell'indice del 2026-11-27 (decisioni dell'utente)
{
  const atteso = { "Lathyrus oleraceus": "ortaggi-aromatiche", "Pisum sativum": "ortaggi-aromatiche", "Vicia faba": "ortaggi-aromatiche", "Melissa officinalis": "ortaggi-aromatiche", "Santolina chamaecyparissus": "arbusti-mediterranei", "Helichrysum italicum": "arbusti-mediterranei", "Ludisia discolor": "orchidee", "Euphorbia milii": "succulente", "Euphorbia pulcherrima": "universale", "Colocasia esculenta": "foglia-tropicale", "Caladium bicolor": "foglia-tropicale", "Allium ampeloprasum": "ortaggi-aromatiche", "Lathyrus odoratus": "annuali", "Vicia sativa": "erbacee-perenni" };
  const sbagliati = Object.entries(atteso).filter(([sp, tipo]) => tipoDi(sp) !== tipo);
  ok(!sbagliati.length, "Indice 2026-11-27: pisello, fava, melissa, santolina, elicriso, Ludisia, Euphorbia milii, Colocasia, Caladium e porro nel tipo giusto; veccia resta dov'è; pisello odoroso nelle annuali dal 2026-12-01" + (sbagliati.length ? " — sbagliati: " + sbagliati.map(([s]) => s).join(", ") : ""));
  const fo = t("foglia-tropicale"), orto = t("ortaggi-aromatiche");
  const cal = tossicitaPerPianta(fo, "Caladium bicolor", "Caladium", "Araceae");
  ok(cal.persone === "tossica" && cal.animali === "tossica" && tossicitaPerPianta(fo, "Monstera deliciosa", "Monstera", "Araceae").persone === "non verificata", "Caladium tossico per persone e animali; le altre aracee del tipo restano con le frasi di famiglia");
  ok(["Petroselinum crispum", "Mentha spicata"].every((sp) => { const x = tossicitaPerPianta(orto, sp, sp.split(" ")[0]); return x.persone === "non verificata" && /in grande quantità/.test(x.nota); }), "Prezzemolo e menta: persone 'non verificata' con la nota 'in grande quantità' (scelta dell'utente)");
}
// Correzione dell'indice del 2026-11-26 (sera): generi da giardino o da balcone finiti per errore tra le piante tropicali
{
  const atteso = { "Buxus sempervirens": "arbusti", "Ilex aquifolium": "arbusti", "Lagerstroemia indica": "alberi-ornamentali", "Acca sellowiana": "alberi-frutto", "Plumbago auriculata": "arbusti-mediterranei", "Fuchsia magellanica": "arbusti", "Petunia hybrida": "annuali", "Cuphea hyssopifolia": "annuali", "Mandevilla sanderi": "rampicanti" };
  const sbagliati = Object.entries(atteso).filter(([sp, tipo]) => tipoDi(sp) !== tipo);
  ok(!sbagliati.length, "Indice corretto: bosso, agrifoglio, lagerstroemia, feijoa, plumbago, fucsia, petunia, cuphea e mandevilla nel tipo giusto" + (sbagliati.length ? " — sbagliati: " + sbagliati.map(([s]) => s).join(", ") : ""));
}
{
  const alb = t("alberi-arbusti-tropicali");
  const x = (sp, fam) => tossicitaPerPianta(alb, sp, sp.split(" ")[0], fam);
  ok(x("Cycas revoluta").animali === "tossica" && x("Cycas revoluta").persone === "tossica" && /semi/.test(x("Cycas revoluta").nota), "Gruppo 3: Cycas tossica per persone e animali, semi compresi");
  ok(x("Musa acuminata").animali === "non tossica" && x("Ficus benjamina", "Moraceae").animali === "tossica" && x("Ficus elastica", "Moraceae").persone === "tossica" && x("Ficus benjamina", "Moraceae").persone === "tossica" && /irritazione della pelle/.test(x("Ficus benjamina", "Moraceae").nota), "Gruppo 3: banano non tossico; ficus tossici per gli animali; albero della gomma e benjamina tossici per le persone (pelle, più fonti concordi; 2026-12-18)");
  ok(x("Pachira aquatica").animali === "tossica (una fonte)" && /semi/.test(x("Pachira aquatica").nota) && /ASPCA/.test(x("Pachira aquatica").nota) && x("Pachira aquatica").persone === "tossica (una fonte)" && x("Radermachera sinica").nota === NOTA_PRUDENTE, "Gruppo 3: pachira 'Tossica (una fonte)' per persone e animali, nota sui semi e su ASPCA; Radermachera senza dati → nota prudente");
}

// Blocco alberi (2026-11-27): "alberi" diviso in quattro tipi; scheda verificata degli agrumi e nota delle rutacee
{
  const atteso = { "Citrus limon": "agrumi", "Citrus japonica": "agrumi", "Citrus trifoliata": "agrumi", "Olea europaea": "alberi-mediterranei", "Laurus nobilis": "alberi-mediterranei", "Ceratonia siliqua": "alberi-mediterranei", "Arbutus unedo": "alberi-mediterranei", "Pistacia lentiscus": "alberi-mediterranei", "Phillyrea latifolia": "alberi-mediterranei",
    "Prunus persica": "alberi-frutto", "Malus domestica": "alberi-frutto", "Punica granatum": "alberi-frutto", "Ficus carica": "alberi-frutto", "Diospyros kaki": "alberi-frutto", "Ziziphus jujuba": "alberi-frutto", "Mespilus germanica": "alberi-frutto", "Acca sellowiana": "alberi-frutto", "Eriobotrya japonica": "alberi-frutto",
    "Yucca filamentosa": "arbusti-mediterranei", "Yucca gloriosa": "arbusti-mediterranei", "Prunus laurocerasus": "arbusti", "Prunus lusitanica": "arbusti", "Prunus serrulata": "alberi-ornamentali", "Prunus yedoensis": "alberi-ornamentali", "Prunus avium": "alberi-frutto",
    "Lagerstroemia indica": "alberi-ornamentali", "Acer palmatum": "alberi-ornamentali", "Quercus ilex": "alberi-ornamentali", "Magnolia grandiflora": "alberi-ornamentali", "Albizia julibrissin": "alberi-ornamentali", "Melia azedarach": "alberi-ornamentali",
    "Yucca gigantea": "alberi-arbusti-tropicali", "Ficus benjamina": "alberi-arbusti-tropicali", "Diospyros ebenum": "alberi-arbusti-tropicali", "Persea americana": "alberi-arbusti-tropicali" };
  const sbagliati = Object.entries(atteso).filter(([sp, tipo]) => tipoDi(sp) !== tipo);
  ok(!sbagliati.length, "Alberi divisi: agrumi, mediterranei, frutto e ornamentali; kaki, giuggiolo, magnolia, albizia e melia spostati; yucca d'appartamento, ficus e avocado restano tropicali" + (sbagliati.length ? " — sbagliati: " + sbagliati.map(([s]) => s + " (" + tipoDi(s) + ")").join(", ") : ""));
  const ind = JSON.parse(readFileSync(new URL("../../src/data/tipo-per-genere.json", import.meta.url), "utf8"));
  ok(!Object.values(ind.generi).some((v) => v[0] === "alberi") && !Object.values(ind.specie).includes("alberi"), "Alberi divisi: nell'indice non resta nessun genere nel vecchio tipo \"alberi\"");
  ok(scegliScheda("Citrus limon", "Citrus", "Rutaceae").scheda?.id === "tipo/agrumi" && scegliScheda("Olea europaea", "Olea", "Oleaceae").scheda?.id === "tipo/alberi-mediterranei", "Agrumi: il limone ha la scheda verificata; l'olivo quella degli alberi mediterranei (2026-11-30)");
  ok(tipoDi("Pistacia vera") === "alberi-frutto" && tipoDi("Pistacia lentiscus") === "alberi-mediterranei", "Pistacchio negli alberi da frutto, lentisco negli alberi mediterranei (2026-11-30)");
  const am = t("alberi-mediterranei");
  const z = (sp, fam) => tossicitaPerPianta(am, sp, sp.split(" ")[0], fam);
  ok(z("Laurus nobilis", "Lauraceae").animali === "tossica" && /lauroceraso/.test(z("Laurus nobilis", "Lauraceae").nota) && z("Ceratonia siliqua", "Fabaceae").animali === "non tossica" && z("Olea europaea", "Oleaceae").animali === "non verificata" && z("Arbutus unedo", "Ericaceae").animali === "tossica (una fonte)" && z("Pistacia lentiscus", "Anacardiaceae").animali === "non verificata" && z("Phillyrea latifolia", "Oleaceae").animali === "non verificata", "Alberi mediterranei (2026-11-30): alloro tossico per gli animali (avviso lauroceraso), carrubo non tossico, olivo, lentisco e fillirea non verificati, corbezzolo una fonte");
  const scm = JSON.parse(readFileSync(new URL("../../src/data/schede/tipi/alberi-mediterranei.json", import.meta.url), "utf8"));
  ok(scm.sezioni.problemi.elenco.some((p) => /mosca/i.test(p.nome)) && scm.sezioni.problemi.elenco.some((p) => /pavone/i.test(p.nome)) && scm.falsiMiti.length >= 2 && ["luce", "acqua", "temperatura", "terriccio", "concime", "travaso", "coltivarla"].every((k) => scm.sezioni[k].lineeGuida.fonti.length >= 2), "Alberi mediterranei: mosca delle olive e occhio di pavone tra i problemi; ogni sezione con almeno due fonti");
  const ag = t("agrumi");
  const x = (sp) => tossicitaPerPianta(ag, sp, sp.split(" ")[0], "Rutaceae");
  ok(x("Citrus limon").animali === "tossica" && x("Citrus limon").persone === "non verificata" && x("Citrus sinensis").persone === "non verificata" && /si mangiano/.test(x("Citrus limon").nota) && /al sole/.test(x("Citrus limon").nota) && /ASPCA/.test(x("Citrus limon").nota), "Agrumi: tossici per gli animali (due fonti); per le persone si mangiano: non verificata, con l'avviso della pelle al sole nella nota (2026-12-18)");
  ok(x("Citrus trifoliata").persone === "non verificata" && x("Citrus trifoliata").animali === "tossica" && /altri agrumi/.test(x("Citrus trifoliata").nota) && /mal di pancia/.test(x("Citrus trifoliata").nota), "Agrumi: arancio trifogliato per le persone non verificata con gli avvisi nella nota (2026-12-18) e, come gli altri agrumi, tossico per gli animali (due fonti)");
  const sc = JSON.parse(readFileSync(new URL("../../src/data/schede/tipi/agrumi.json", import.meta.url), "utf8"));
  ok(["luce", "acqua", "temperatura", "terriccio", "concime", "travaso", "coltivarla"].every((k) => sc.sezioni[k].lineeGuida.fonti.length >= 2) && sc.eccezioni.some((e) => /trifogliato/.test(e)), "Agrumi: ogni sezione con almeno due fonti; eccezione per l'arancio trifogliato");
  const arb = t("arbusti");
  const y = (sp) => tossicitaPerPianta(arb, sp, "Prunus", "Rosaceae");
  ok(y("Prunus laurocerasus").animali === "tossica" && y("Prunus laurocerasus").persone === "tossica" && /cianuro/.test(y("Prunus laurocerasus").nota) && /gravità alta/.test(y("Prunus laurocerasus").nota), "Lauroceraso: tossico per gli animali (due fonti) e per le persone (due fonti, gravità alta), cianuro in foglie e semi");
  ok(y("Prunus lusitanica").animali === "tossica" && y("Prunus lusitanica").persone === "tossica" && /amari/.test(y("Prunus lusitanica").nota), "Lauro portoghese: tossico per gli animali (due fonti) e per le persone (due fonti); frutti solo ben maturi");
  const med = t("arbusti-mediterranei");
  const yu = tossicitaPerPianta(med, "Yucca filamentosa", "Yucca", "Asparagaceae");
  ok(yu.animali === "tossica" && yu.persone === "tossica (una fonte)" && /due fonti/.test(yu.nota) && /aloifolia/.test(yu.nota), "Yucche da giardino (2026-11-30): tossiche per gli animali (due fonti dal 2026-12-17), per le persone una fonte (NC State, su Yucca gigantea)");
  const ru = scegliScheda("Ruta graveolens", "Ruta", "Rutaceae").notaFamiglia;
  ok(ru?.famiglia === "Rutaceae" && ru.note.every((n) => n.tema === "tossicità") && /una fonte sola/i.test(ru.note[0].testo), "Rutacee: nota di famiglia solo sulla tossicità (non cambia il testo dato all'AI), con una fonte sola dichiarata");
}

// Alberi da frutto (2026-11-30): primo blocco drupacee e pomacee, secondo blocco gli altri; niente più limite soloGeneri
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok(["Prunus persica", "Prunus avium", "Malus domestica", "Pyrus communis", "Cydonia oblonga", "Mespilus germanica", "Eriobotrya japonica"].every((s) => sc(s, "Rosaceae") === "tipo/alberi-frutto"), "Alberi da frutto: pesco, ciliegio, melo, pero, cotogno e i due nespoli hanno la scheda verificata");
  ok([["Ficus carica","Moraceae"],["Diospyros kaki","Ebenaceae"],["Punica granatum","Lythraceae"],["Pistacia vera","Anacardiaceae"],["Acca sellowiana","Myrtaceae"],["Ziziphus jujuba","Rhamnaceae"],["Juglans regia","Juglandaceae"],["Castanea sativa","Fagaceae"],["Morus nigra","Moraceae"]].every(([s, f]) => sc(s, f) === "tipo/alberi-frutto"), "Alberi da frutto, secondo blocco: fico, kaki, melograno, pistacchio, feijoa, giuggiolo, noce, castagno e gelso hanno la scheda verificata");
  ok(sc("Ficus benjamina", "Moraceae") !== "tipo/alberi-frutto" && sc("Pistacia lentiscus", "Anacardiaceae") === "tipo/alberi-mediterranei", "Alberi da frutto: il ficus da appartamento e il lentisco restano nel loro tipo");
  const fr = t("alberi-frutto");
  const w = (sp, fam) => tossicitaPerPianta(fr, sp, sp.split(" ")[0], fam);
  ok(["Prunus persica", "Prunus armeniaca", "Prunus domestica", "Prunus avium"].every((s) => w(s, "Rosaceae").animali === "tossica" && w(s, "Rosaceae").persone === "non verificata") && /cianuro/.test(w("Prunus persica", "Rosaceae").nota), "Alberi da frutto: Prunus tossici per gli animali (due fonti: foglie, rametti e semi, cianuro); persone non verificate");
  ok(w("Malus domestica", "Rosaceae").animali === "tossica" && /NON masticare i semi/.test(w("Pyrus communis", "Rosaceae").nota) && /NON masticare i semi/.test(w("Malus domestica", "Rosaceae").nota) && w("Pyrus communis", "Rosaceae").animali === "non verificata", "Alberi da frutto: melo tossico per gli animali (due fonti), pero non verificato, avviso sui semi");
  const fi = w("Ficus carica", "Moraceae");
  ok(fi.animali === "tossica" && fi.persone === "non verificata" && /si mangiano/.test(fi.nota) && /lattice/.test(fi.nota), "Fico: due fonti per gli animali; per le persone si mangia: non verificata, con l'avviso del lattice nella nota (2026-12-18)");
  ok(sc("Rhaphiolepis bibas", "Rosaceae") === "tipo/alberi-frutto" && w("Rhaphiolepis bibas", "Rosaceae").animali === "non verificata" && sc("Rhaphiolepis indica", "Rosaceae") !== "tipo/alberi-frutto", "Nespolo del Giappone col nome GBIF (Rhaphiolepis bibas): alberi da frutto e stesso caso di tossicità; le altre Rhaphiolepis restano arbusti");
  ok(w("Juglans nigra", "Juglandaceae").animali === "tossica" && w("Juglans regia", "Juglandaceae").animali === "tossica" && /noce nero/.test(w("Juglans regia", "Juglandaceae").nota), "Noce: il noce nero è tossico per gli animali (due fonti), il noce comune per analogia, detto nella nota");
  ok(w("Morus alba", "Moraceae").animali === "non tossica" && w("Morus alba", "Moraceae").persone === "non verificata", "Gelso: non tossico per gli animali (due fonti A), persone non verificata");
  ok(["Punica granatum", "Diospyros kaki", "Acca sellowiana", "Ziziphus jujuba", "Castanea sativa", "Pistacia vera"].every((s) => { const x = w(s, ""); return x.persone === "non verificata" && x.animali === "non verificata"; }), "Melograno, kaki, feijoa, giuggiolo, castagno e pistacchio: non verificati (nessun 'varia' generico)");
}

// Alberi ornamentali (2026-11-30): tipo di riserva per gli alberi di clima temperato
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Acer campestre","Sapindaceae"],["Magnolia grandiflora","Magnoliaceae"],["Prunus serrulata","Rosaceae"],["Lagerstroemia indica","Lythraceae"],["Tilia cordata","Malvaceae"],["Betula pendula","Betulaceae"],["Cercis siliquastrum","Fabaceae"],["Albizia julibrissin","Fabaceae"],["Melia azedarach","Meliaceae"],["Ginkgo biloba","Ginkgoaceae"],["Quercus robur","Fagaceae"]].every(([s, f]) => sc(s, f) === "tipo/alberi-ornamentali"), "Alberi ornamentali: le dieci piante delle eccezioni e una quercia hanno la scheda verificata");
  ok(["Liquidambar styraciflua", "Styphnolobium japonicum", "Ailanthus altissima", "Firmiana simplex", "Toona sinensis", "Nyssa sylvatica"].every((x) => tipoDi(x) === "alberi-ornamentali") && ["Jacaranda mimosifolia", "Brachychiton populneus", "Erythrina crista-galli"].every((x) => tipoDi(x) === "alberi-arbusti-tropicali"), "Alberi temperati tolti dai tropicali (2026-11-30); jacaranda, brachichiton ed eritrina restano tropicali");
  ok(sc("Prunus persica", "Rosaceae") === "tipo/alberi-frutto" && sc("Pinus pinea", "Pinaceae") !== "tipo/alberi-ornamentali", "Alberi ornamentali: pesco e pino restano nei loro tipi");
  const or = t("alberi-ornamentali");
  const w = (sp, fam) => tossicitaPerPianta(or, sp, sp.split(" ")[0], fam);
  ok(w("Melia azedarach", "Meliaceae").animali === "tossica" && w("Melia azedarach", "Meliaceae").persone === "tossica", "Melia: tossica per gli animali (due fonti), e per le persone (due fonti)");
  ok(w("Prunus serrulata", "Rosaceae").animali === "tossica" && w("Lagerstroemia indica", "Lythraceae").animali === "non tossica", "Ciliegi da fiore tossici per gli animali; lagerstroemia non tossica (due fonti)");
  ok(w("Acer rubrum", "Sapindaceae").animali === "tossica" && w("Acer palmatum", "Sapindaceae").animali === "tossica" && w("Acer palmatum", "Sapindaceae").persone === "tossica (una fonte)" && /acero rosso/.test(w("Acer palmatum", "Sapindaceae").nota), "Acero rosso: due fonti per i cavalli; gli altri aceri per analogia, detto nella nota");
  ok(w("Ginkgo biloba", "Ginkgoaceae").persone === "tossica" && w("Tilia cordata", "Malvaceae").animali === "non verificata" && w("Quercus robur", "Fagaceae").animali === "tossica", "Ginkgo: più fonti per le persone; gli alberi senza caso restano non verificati");
}

// Rampicanti da esterno (2026-11-30): indice sistemato (decisione dell'utente)
ok(["Lonicera periclymenum", "Lonicera japonica", "Lonicera caprifolium", "Hydrangea anomala", "Hydrangea petiolaris", "Bignonia capreolata", "Wisteria sinensis", "Campsis radicans", "Clematis montana"].every((x) => tipoDi(x) === "rampicanti"), "Rampicanti: caprifogli rampicanti, ortensia rampicante e bignonia nei rampicanti da esterno");
ok(tipoDi("Lonicera nitida") === "arbusti" && tipoDi("Hydrangea macrophylla") === "arbusti-acidofili" && tipoDi("Rubus idaeus") === "arbusti" && tipoDi("Glycine max") === "ortaggi-aromatiche", "Rampicanti: caprifogli da siepe e ortensie restano nei loro tipi; lampone negli arbusti, soia nell'orto");

// Rampicanti da esterno (2026-11-30): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Wisteria sinensis","Fabaceae"],["Jasminum officinale","Oleaceae"],["Trachelospermum jasminoides","Apocynaceae"],["Hedera helix","Araliaceae"],["Parthenocissus tricuspidata","Vitaceae"],["Mandevilla sanderi","Apocynaceae"],["Lonicera periclymenum","Caprifoliaceae"],["Passiflora caerulea","Passifloraceae"],["Campsis radicans","Bignoniaceae"],["Clematis montana","Ranunculaceae"],["Hydrangea anomala","Hydrangeaceae"]].every(([s, f]) => sc(s, f) === "tipo/rampicanti"), "Rampicanti da esterno: le undici piante delle eccezioni hanno la scheda verificata");
  ok(sc("Epipremnum aureum", "Araceae") === "tipo/rampicanti-tropicali", "Rampicanti: il pothos resta nei rampicanti tropicali");
  const ra = t("rampicanti");
  const w = (sp, fam) => tossicitaPerPianta(ra, sp, sp.split(" ")[0], fam);
  ok(["Wisteria sinensis", "Clematis montana", "Hedera helix"].every((x) => w(x, "").animali === "tossica" && w(x, "").persone === "tossica"), "Glicine, clematide, edera: tossici per gli animali (due fonti), e per le persone (più fonti)");
  ok(w("Jasminum officinale", "Oleaceae").animali === "non tossica" && w("Trachelospermum jasminoides", "Apocynaceae").animali === "non tossica", "Gelsomino e falso gelsomino non tossici per gli animali (due fonti)");
  ok(w("Parthenocissus quinquefolia", "Vitaceae").animali === "non verificata" && w("Parthenocissus tricuspidata", "Vitaceae").animali === "tossica (una fonte)", "Vite americana: casi per specie (prima la vite del Canada)");
  ok(w("Lonicera japonica", "Caprifoliaceae").persone === "tossica (una fonte)" && w("Lonicera periclymenum", "Caprifoliaceae").persone === "non verificata", "Caprifoglio giapponese: una fonte per le persone; gli altri non verificati");
  ok(w("Hydrangea anomala", "Hydrangeaceae").animali === "tossica" && /due fonti/.test(w("Hydrangea anomala", "Hydrangeaceae").nota), "Ortensia rampicante tossica per gli animali come le altre ortensie; la pelle con due fonti");
  const md = w("Mandevilla sanderi", "Apocynaceae");
  ok(md.persone === "tossica (una fonte)" && md.animali === "non verificata" && /una fonte sola/i.test(md.nota), "Mandevilla (2026-12-01): lattice che irrita la pelle, una fonte per le persone; animali non verificati");
  const apo = scegliScheda("Mandevilla sanderi", "Mandevilla", "Apocynaceae").notaFamiglia?.note.find((n) => n.tema === "tossicità")?.testo ?? "";
  ok(/falso gelsomino non è tossico per gli animali/.test(apo) && /mandevilla può irritare la pelle/.test(apo) && /oleandro è molto tossico/.test(apo), "Nota delle Apocinacee aggiornata (2026-12-01): falso gelsomino e mandevilla come nella scheda, oleandro invariato");
}

// Annuali e fiori da balcone (2026-12-01): indice sistemato (decisione dell'utente)
ok(["Calibrachoa × hybrida", "Celosia argentea", "Ageratum houstonianum", "Catharanthus roseus", "Lobularia maritima", "Antirrhinum majus", "Coleus scutellarioides", "Chaenostoma cordatum", "Gazania rigens", "Gerbera jamesonii", "Osteospermum ecklonis", "Argyranthemum frutescens", "Petunia × atkinsiana"].every((x) => tipoDi(x) === "annuali"), "Annuali: i generi da balcone spostati (lista A) e la surfinia");
ok(["Salvia splendens", "Lobelia erinus", "Verbena × hybrida", "Portulaca grandiflora", "Viola × wittrockiana", "Dianthus chinensis", "Begonia × semperflorens-cultorum", "Tropaeolum majus", "Helianthus annuus", "Ipomoea tricolor", "Lathyrus odoratus"].every((x) => tipoDi(x) === "annuali"), "Annuali: eccezioni per specie (lista B e rampicanti annuali)");
ok(tipoDi("Salvia officinalis") === "aromatiche-mediterranee" &&tipoDi("Begonia rex") === "foglia-tropicale" && tipoDi("Begonia × tuberhybrida") === "bulbose" && tipoDi("Pelargonium × hortorum") === "arbusti-mediterranei" && tipoDi("Tropaeolum speciosum") === "rampicanti" && tipoDi("Dianthus caryophyllus") === "erbacee-perenni", "Annuali: salvia da cucina, begonie da appartamento, geranio e garofano (nelle perenni dal 2026-12-16) restano nei loro tipi; begonie a tubero nelle bulbose");

// Annuali e fiori da balcone (2026-12-01): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Petunia × atkinsiana","Solanaceae"],["Calibrachoa × hybrida","Solanaceae"],["Tagetes erecta","Asteraceae"],["Begonia cucullata","Begoniaceae"],["Viola × wittrockiana","Violaceae"],["Ipomoea tricolor","Convolvulaceae"],["Helianthus annuus","Asteraceae"]].every(([s, f]) => sc(s, f) === "tipo/annuali"), "Annuali e fiori da balcone: scheda verificata per petunia, calibrachoa, tagete, begonia da aiuola, viola, ipomea e girasole");
  ok(sc("Pelargonium × hortorum", "Geraniaceae") === "tipo/arbusti-mediterranei" && sc("Begonia × tuberhybrida", "Begoniaceae") === "tipo/bulbose", "Annuali: il geranio resta negli arbusti mediterranei; le begonie a tubero nelle bulbose");
  const an = t("annuali");
  const w = (sp, fam) => tossicitaPerPianta(an, sp, sp.split(" ")[0], fam);
  ok(["Petunia × atkinsiana", "Calendula officinalis", "Zinnia elegans", "Celosia argentea", "Gerbera jamesonii"].every((x) => w(x, "").animali === "non tossica"), "Petunia, calendula, zinnia, celosia e gerbera non tossiche per gli animali (due fonti)");
  ok(w("Ipomoea tricolor", "").animali === "tossica" && w("Dianthus chinensis", "").animali === "tossica" && w("Catharanthus roseus", "").persone === "tossica (una fonte)", "Ipomea e garofanini tossici per gli animali (due fonti); pervinca del Madagascar una fonte per le persone");
  ok(["Tropaeolum majus", "Helianthus annuus", "Calendula officinalis", "Viola × wittrockiana"].every((x) => w(x, "").persone === "non verificata"), "Piante che si mangiano (nasturzio, girasole, calendula, viola del pensiero): persone non verificata (decisione dell'utente)");
  ok(w("Cosmos bipinnatus", "").animali === "non verificata" && w("Begonia cucullata", "").animali === "tossica", "Cosmos senza dati: non verificata; begonia da aiuola tossica per gli animali");
}

// Bulbose (2026-12-01): indice sistemato (decisione dell'utente)
ok(["Anemone coronaria", "Anemone blanda", "Ranunculus asiaticus", "Iris reticulata", "Iris × hollandica", "Canna indica", "Sandersonia aurantiaca", "Dahlia pinnata", "Cyclamen persicum", "Begonia × tuberhybrida", "Ophrys apifera"].every((x) => tipoDi(x) === "bulbose"), "Bulbose: anemone, ranuncolo, iris da bulbo, canna, sandersonia, dalia, ciclamino, begonia a tubero e orchidee spontanee");
ok(tipoDi("Ceropegia woodii") === "succulente" && tipoDi("Iris germanica") !== "bulbose" && tipoDi("Anemone hupehensis") !== "bulbose" && tipoDi("Ranunculus acris") !== "bulbose", "Bulbose: collana di cuori nelle succulente; iris barbato, anemone giapponese e ranuncolo dei prati restano dove sono");

// Bulbose (2026-12-01): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Tulipa gesneriana","Liliaceae"],["Narcissus pseudonarcissus","Amaryllidaceae"],["Dahlia pinnata","Asteraceae"],["Cyclamen persicum","Primulaceae"],["Begonia × tuberhybrida","Begoniaceae"],["Lilium candidum","Liliaceae"],["Canna indica","Cannaceae"]].every(([s, f]) => sc(s, f) === "tipo/bulbose"), "Bulbose: scheda verificata per tulipano, narciso, dalia, ciclamino, begonia a tubero, giglio e canna");
  ok(sc("Ceropegia woodii", "Apocynaceae") === "tipo/succulente", "Bulbose: la collana di cuori prende la scheda delle succulente");
  const bu = t("bulbose");
  const w = (sp, fam) => tossicitaPerPianta(bu, sp, sp.split(" ")[0], fam);
  const gi = w("Lilium candidum", "Liliaceae"), em = w("Hemerocallis fulva", "Asphodelaceae");
  ok(gi.animali === "tossica" && /GATTI/.test(gi.nota) && /polline/.test(gi.nota) && em.animali === "tossica" && /GATTI/.test(em.nota), "Gigli ed emerocallidi: tossici per i gatti (due fonti), avviso chiaro con il polline");
  ok(!/acqua del vaso|scambiw* per (una |le )?cipoll|confondw* con (la |le )?cipoll/i.test(JSON.stringify(bu)), "Bulbose: niente avvisi senza fonte (acqua del vaso, bulbi scambiati per cipolle)");
  ok(["Narcissus pseudonarcissus", "Tulipa gesneriana", "Colchicum autumnale", "Cyclamen persicum", "Amaryllis belladonna", "Dahlia pinnata"].every((x) => w(x, "").animali === "tossica") && w("Hippeastrum hybridum", "").animali === "tossica" && w("Muscari botryoides", "").animali === "non verificata", "Narciso, tulipano, colchico, ciclamino, amarillide belladonna e dalia tossici per gli animali (due fonti); anche l'amarillide da casa; altri muscari non verificati");
  ok(w("Alstroemeria aurea", "").animali === "non tossica" && w("Muscari armeniacum", "").animali === "non tossica" && w("Canna indica", "").animali === "non verificata", "Alstroemeria e muscari non tossici (due fonti); canna non verificata (una fonte sola)");
  const ecc = scegliScheda("Ophrys apifera", "Ophrys", "Orchidaceae").scheda.eccezioni.join(" ");
  ok(/selvatiche/.test(ecc) && /informati sulle regole della tua regione/.test(ecc) && !/protett[ae] (per legge|dalla legge|in tutta)/.test(ecc), "Orchidee spontanee: avviso 'piante selvatiche', senza dire 'protette per legge' (nessuna fonte A)");
}

// Cactus (2026-12-02): nomi vecchi e ricerca per famiglia con un elenco chiuso (decisione dell'utente)
ok(["Hylocereus undatus", "Trichocereus pachanoi", "Lobivia jajoiana", "Notocactus leninghausii", "Zygocactus truncatus"].every((x) => tipoDi(x) === "cactus"), "Cactus: i nomi vecchi (Hylocereus, Trichocereus, Lobivia, Notocactus, Zygocactus) sono nel tipo cactus");
{
  const fam = (genere, famiglia) => scegliScheda(genere + " ignota", genere, famiglia);
  const c = fam("Cactusinventato", "Cactaceae"), pa = fam("Palmainventata", "Arecaceae"), fe = fam("Felceinventata", "Dryopteridaceae");
  ok(c.tipo === "cactus" && c.base === "per-famiglia" && pa.tipo === "palme" && pa.base === "per-famiglia" && fe.tipo === "felci", "Genere sconosciuto: cactus, palme e felci scelti per famiglia, con la base 'per-famiglia'");
  const or = fam("Orchideainventata", "Orchidaceae"), ar = fam("Araceainventata", "Araceae"), ge = fam("Gesneriainventata", "Gesneriaceae");
  ok([or, ar, ge].every((x) => x.tipo === "universale" && x.base === "genere-sconosciuto"), "Famiglie con generi sparsi (orchidee, aracee, gesneriacee): il genere sconosciuto resta 'universale'");
  ok(scegliScheda("Mammillaria elongata", "Mammillaria", "Cactaceae").base === "famiglia", "Un genere noto usa sempre l'indice, non la ricerca per famiglia");
}

// Cactus (2026-12-02): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Mammillaria elongata","Cactaceae"],["Schlumbergera truncata","Cactaceae"],["Opuntia ficus-indica","Cactaceae"],["Hylocereus undatus","Cactaceae"],["Epiphyllum oxypetalum","Cactaceae"],["Cactusinventato ignota","Cactaceae"]].every(([s, f]) => sc(s, f) === "tipo/cactus"), "Cactus: scheda verificata per mammillaria, cactus di Natale, fico d'India, pitaya (anche col nome vecchio), Epiphyllum e generi sconosciuti della famiglia");
  const ca = t("cactus");
  const w = (sp) => tossicitaPerPianta(ca, sp, sp.split(" ")[0], "Cactaceae");
  ok(w("Hylocereus undatus").animali === "non tossica" && w("Selenicereus undatus").animali === "non tossica" && w("Schlumbergera truncata").animali === "non verificata" && w("Opuntia ficus-indica").persone === "non verificata" && w("Opuntia ficus-indica").animali === "non tossica" && /si mangiano/.test(w("Opuntia ficus-indica").nota) && /spine/.test(w("Opuntia ficus-indica").nota), "Cactus: pitaya non tossica (due fonti, stessa specie); cactus di Natale non verificato (specie diverse, decisione dell'utente); opunzia commestibile: persone non verificata con l'avviso dei glochidi, animali non tossica con la nota sulle spine (2026-12-18)");
  ok(!/fico d.india/i.test(JSON.stringify(scegliScheda("Opuntia ficus-indica", "Opuntia", "Cactaceae").scheda)), "Cactus: niente di specifico sul fico d'India (nessuna fonte A leggibile)");
}

// Palme (2026-12-14): le false palme restano nei loro tipi; palma del Madagascar nelle succulente (decisione dell'utente)
ok(tipoDi("Pachypodium lamerei") === "succulente" && tipoDi("Cycas revoluta") === "alberi-arbusti-tropicali" && tipoDi("Beaucarnea recurvata") === "succulente" && tipoDi("Dracaena marginata") === "foglia-tropicale" && tipoDi("Howea forsteriana") === "palme" && tipoDi("Trachycarpus fortunei") === "palme", "Palme: le vere palme nelle palme; cicas, beaucarnea e dracena nei loro tipi; palma del Madagascar nelle succulente");

// Palme (2026-12-14): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Howea forsteriana","Arecaceae"],["Chamaedorea elegans","Arecaceae"],["Dypsis lutescens","Arecaceae"],["Trachycarpus fortunei","Arecaceae"],["Phoenix canariensis","Arecaceae"],["Neodypsis decaryi","Arecaceae"]].every(([s, f]) => sc(s, f) === "tipo/palme"), "Palme: scheda verificata per kenzia, palmetta, areca, palma cinese, palma delle Canarie e un nome vecchio (per famiglia)");
  ok(sc("Cycas revoluta", "Cycadaceae") === "tipo/alberi-arbusti-tropicali" && sc("Pachypodium lamerei", "Apocynaceae") === "tipo/succulente", "Palme: la cicas resta nelle tropicali, la palma del Madagascar prende la scheda delle succulente");
  const pa = t("palme");
  const w = (sp) => tossicitaPerPianta(pa, sp, sp.split(" ")[0], "Arecaceae");
  ok(["Howea forsteriana", "Chamaedorea elegans", "Dypsis lutescens", "Rhapis excelsa", "Trachycarpus fortunei"].every((x) => w(x).animali === "non tossica") && w("Phoenix canariensis").animali === "non verificata" && w("Washingtonia robusta").animali === "non verificata", "Palme: kenzia, palmetta, areca, Rhapis e palma cinese non tossiche (due fonti); Phoenix e Washingtonia non verificate");
  const ecc = scegliScheda("Phoenix canariensis", "Phoenix", "Arecaceae").scheda.eccezioni.join(" ");
  ok(/Regione Toscana/.test(ecc) && /servizio fitosanitario della tua regione/.test(ecc) && !/obbligatori/i.test(ecc) && /cicas/i.test(ecc), "Palme: punteruolo rosso come indicazione della Regione Toscana, senza 'obbligatoria'; avviso sulla cicas");
}

// Succulente (2026-12-14): caso della palma del Madagascar (decisione dell'utente)
{ const pm = tossicitaPerPianta(t("succulente"), "Pachypodium lamerei", "Pachypodium", "Apocynaceae");
  ok(pm.persone === "non verificata" && pm.animali === "non verificata" && /spinosi/.test(pm.nota), "Palma del Madagascar: non verificata, con l'avviso sulle spine (fonte RHS)"); }

// Felci (2026-12-14): nomi vecchi e "felce" asparago (decisione dell'utente)
ok(["Pellaea rotundifolia", "Matteuccia struthiopteris", "Ceterach officinarum", "Phyllitis scolopendrium", "Nephrolepis exaltata"].every((x) => tipoDi(x) === "felci") && tipoDi("Asparagus setaceus") === "foglia-tropicale" && tipoDi("Asparagus densiflorus") === "foglia-tropicale" && tipoDi("Asparagus officinalis") !== "foglia-tropicale", "Felci: nomi vecchi nelle felci; 'felce' asparago nelle tropicali da foglia, l'asparago dell'orto no");
{ const fa = tossicitaPerPianta(t("foglia-tropicale"), "Asparagus setaceus", "Asparagus", "Asparagaceae");
  ok(fa.persone === "tossica" && fa.animali === "tossica" && /un.altra|due specie/.test(fa.nota), "'Felce' asparago: tossica per gli animali (due fonti, specie dichiarate), più fonti per le persone"); }

// Felci (2026-12-14): scheda del tipo verificata
{
  const sc = (sp, fam) => scegliScheda(sp, sp.split(" ")[0], fam).scheda?.id ?? null;
  ok([["Nephrolepis exaltata","Nephrolepidaceae"],["Asplenium nidus","Aspleniaceae"],["Platycerium bifurcatum","Polypodiaceae"],["Dryopteris filix-mas","Dryopteridaceae"],["Matteuccia struthiopteris","Onocleaceae"],["Felceinventata ignota","Dryopteridaceae"]].every(([s, f]) => sc(s, f) === "tipo/felci"), "Felci: scheda verificata per felce di Boston, nido d'uccello, corno d'alce, Dryopteris, Matteuccia e generi sconosciuti della famiglia");
  const fe = t("felci");
  const w = (sp) => tossicitaPerPianta(fe, sp, sp.split(" ")[0], "");
  ok(w("Nephrolepis exaltata").animali === "non tossica" && w("Nephrolepis biserrata").animali === "non verificata" && w("Pteridium aquilinum").animali === "tossica" && w("Pteridium aquilinum").persone === "tossica", "Felci: felce di Boston non tossica (due fonti); altre Nephrolepis non verificate; felce aquilina tossica per gli animali e per le persone");
  const mt = w("Matteuccia struthiopteris");
  ok(mt.persone === "non verificata" && /solo cotti, mai crudi/.test(mt.nota) && /Università del Maine/.test(mt.nota), "Matteuccia: germogli solo cotti, mai crudi (seconda fonte A: Università del Maine), persone non verificata (pianta commestibile)");
  const ecc = scegliScheda("Osmunda regalis", "Osmunda", "Osmundaceae").scheda.eccezioni.join(" ");
  ok(/Friuli Venezia Giulia/.test(ecc) && /informati sulle regole della tua regione/.test(ecc) && !/Lazio|Valle d.Aosta|in tutta Italia/.test(ecc), "Felci spontanee: solo l'esempio letto (Friuli Venezia Giulia), con 'informati sulle regole della tua regione'");
}

// Conifere (2026-12-14): scheda del tipo verificata (decisioni dell'utente)
{
  const sc = (sp, g, fam) => scegliScheda(sp, g, fam).scheda?.id ?? null;
  ok([["Pinus pinea","Pinus","Pinaceae"],["Cupressus sempervirens","Cupressus","Cupressaceae"],["Taxus baccata","Taxus","Taxaceae"],["Araucaria heterophylla","Araucaria","Araucariaceae"],["Cuprocyparis leylandii","Cuprocyparis",""],["Hesperotropsis leylandii","Hesperotropsis",""],["Coniferainventata ignota","Coniferainventata","Pinaceae"]].every(([s, g, f]) => sc(s, g, f) === "tipo/conifere") && sc("Ginkgo biloba", "Ginkgo", "Ginkgoaceae") !== "tipo/conifere", "Conifere: scheda verificata per pino, cipresso, tasso, araucaria, nomi del cipresso di Leyland e generi sconosciuti della famiglia; il ginkgo no");
  const co = t("conifere");
  const w = (sp) => tossicitaPerPianta(co, sp, sp.split(" ")[0], "");
  const ta = w("Taxus baccata");
  ok(ta.persone === "tossica" && ta.animali === "tossica" && /Non mangiare le bacche/.test(ta.nota) && !/si può mangiare|commestibil/.test(ta.nota), "Tasso: tossico per persone e animali, 'non mangiare le bacche', mai 'la polpa si può mangiare'");
  ok(w("Araucaria heterophylla").animali === "non tossica" && w("Araucaria araucana").animali === "non verificata", "Araucaria da appartamento non tossica per gli animali (due fonti); le altre araucarie non verificate");
  const gi = w("Juniperus communis"), pi = w("Pinus pinea");
  ok(gi.persone === "tossica" && /virginiana/.test(gi.nota) && /bassa/.test(gi.nota) && pi.animali === "tossica" && /cavalli e bovini/.test(pi.nota) && /ponderosa/.test(pi.nota) && pi.persone === "non verificata", "Ginepro: più fonti per le persone (J. virginiana, gravità bassa); pini: due fonti per cavalli e bovini (P. ponderosa)");
  ok(/irrita/.test(tossicitaPerPianta(co, "Cupressus × leylandii", "Cupressus", "Cupressaceae").nota) && w("Thuja plicata").persone === "tossica" && w("Cryptomeria japonica").persone === "non verificata", "Cipresso di Leyland: avviso sulla pelle; tuia tossica (due fonti); criptomeria non verificata");
  const ecc = scegliScheda("Pinus pinea", "Pinus", "Pinaceae").scheda.eccezioni.join(" ");
  ok(/6 dicembre 2021/.test(ecc) && /Piemonte/.test(ecc) && /informati presso il tuo Comune o il servizio fitosanitario della tua regione/i.test(ecc) && /cani/.test(ecc) && /3 giugno 2021/.test(ecc) && /segnala al servizio fitosanitario della tua regione/.test(ecc) && /cancro del cipresso/i.test(ecc) && !/Wildlife|legge inglese|lotta obbligatoria nazionale è in vigore/.test(JSON.stringify(co) + ecc), "Conifere: processionaria (abrogazione 2021, esempio del Piemonte, cani), cocciniglia con la data, cancro con il rinvio; niente legge inglese sui nidi");
}

// Bromelie (2026-12-14): scheda del tipo verificata (decisioni dell'utente)
{
  const sc = (sp, g, fam) => scegliScheda(sp, g, fam).scheda?.id ?? null;
  ok([["Guzmania lingulata","Guzmania","Bromeliaceae"],["Vriesea splendens","Vriesea","Bromeliaceae"],["Tillandsia ionantha","Tillandsia","Bromeliaceae"],["Ananas comosus","Ananas","Bromeliaceae"],["Pseudananas sagenarius","Pseudananas",""],["Ursulaea macvaughii","Ursulaea",""],["Streptocalyx poeppigii","Streptocalyx",""],["Bromeliainventata ignota","Bromeliainventata","Bromeliaceae"]].every(([s, g, f]) => sc(s, g, f) === "tipo/bromelie"), "Bromelie: scheda verificata per guzmania, vriesea, tillandsia, ananas, nomi vecchi e generi sconosciuti della famiglia");
  const br = t("bromelie");
  const w = (sp) => tossicitaPerPianta(br, sp, sp.split(" ")[0], "Bromeliaceae");
  ok(w("Neoregelia carolinae").animali === "non tossica" && w("Cryptanthus bivittatus").animali === "non tossica" && w("Cryptanthus zonatus").animali === "non verificata" && w("Guzmania lingulata").animali === "non verificata" && w("Tillandsia ionantha").animali === "non verificata", "Bromelie: neoregelia e Cryptanthus bivittatus non tossiche per gli animali (due fonti); guzmania e tillandsia non verificate");
  const an = w("Ananas comosus");
  ok(an.persone === "non verificata" && an.animali === "non verificata" && /spine/.test(an.nota) && /bocca/.test(an.nota) && /pelle/.test(an.nota), "Ananas: il frutto si mangia: persone non verificata, con gli avvisi su succo, spine e bocca nella nota (2026-12-18)");
  const sch = scegliScheda("Guzmania lingulata", "Guzmania", "Bromeliaceae").scheda;
  const dis = Object.values(sch.sezioni).flatMap((z) => z.lineeGuida.disaccordi ?? []);
  ok(dis.length >= 3 && dis.every((d) => d.sceltaPrudente) && ["frutta", "tillandsie", "rubinetto"].every((x) => dis.some((d) => d.tema.toLowerCase().includes(x))) && /muore/.test(sch.eccezioni.join(" ")) && /12 °C/.test(sch.eccezioni.join(" ")), "Bromelie: i disaccordi (frutta matura, acqua alle tillandsie, rubinetto e altri) dichiarati con la via prudente; pianta madre che muore dopo la fioritura; tillandsie mai sotto i 12 °C");
}

// Graminacee (2026-12-16): scheda del tipo verificata; mais e citronella nell'orto (decisioni dell'utente)
{
  const sc = (sp, g, fam) => scegliScheda(sp, g, fam).scheda?.id ?? null;
  ok([["Miscanthus sinensis","Miscanthus","Poaceae"],["Phyllostachys aurea","Phyllostachys","Poaceae"],["Carex morrowii","Carex","Cyperaceae"],["Pennisetum alopecuroides","Pennisetum",""],["Uncinia rubra","Uncinia",""],["Rhynchelytrum repens","Rhynchelytrum",""],["Vetiveria zizanioides","Vetiveria",""],["Sinarundinaria nitida","Sinarundinaria",""],["Ammophila arenaria","Ammophila",""],["Spartina alterniflora","Spartina",""],["Triticum aestivum","Triticum","Poaceae"],["Erbainventata ignota","Erbainventata","Poaceae"]].every(([s, g, f]) => sc(s, g, f) === "tipo/graminacee"), "Graminacee: scheda verificata per erbe, bambù, carici, nomi vecchi, cereali e generi sconosciuti della famiglia");
  ok(sc("Zea mays", "Zea", "Poaceae") === "tipo/ortaggi-aromatiche" && sc("Cymbopogon citratus", "Cymbopogon", "Poaceae") === "tipo/ortaggi-aromatiche", "Mais e citronella: scheda degli ortaggi e aromatiche dell'orto");
  const or = t("ortaggi-aromatiche"), orE = scegliScheda("Zea mays", "Zea", "Poaceae").scheda.eccezioni.join(" ");
  const ci = tossicitaPerPianta(or, "Cymbopogon citratus", "Cymbopogon", "Poaceae");
  ok(ci.animali === "tossica" && ci.persone === "non verificata" && /Mais dolce/.test(orE) && /Citronella/.test(orE), "Ortaggi: citronella tossica per gli animali (due fonti), non verificata per le persone; righe di mais e citronella nelle eccezioni");
  const gr = t("graminacee");
  const w = (sp) => tossicitaPerPianta(gr, sp, sp.split(" ")[0], "Poaceae");
  ok(w("Phyllostachys aurea").animali === "non tossica" && /mai crudi/.test(w("Phyllostachys aurea").nota) && w("Phyllostachys nigra").animali === "non verificata" && /mai crudi/.test(w("Fargesia murielae").nota) && w("Cortaderia selloana").animali === "non tossica" && /taglienti/.test(w("Cortaderia selloana").nota), "Graminacee: bambù dorato e pampas non tossici per gli animali (due fonti); germogli solo cotti; pampas tagliente");
  ok(w("Sorghum bicolor").persone === "tossica (una fonte)" && w("Sorghum halepense").animali === "tossica" && w("Festuca arundinacea").animali === "tossica" && w("Lolium arundinaceum").animali === "tossica" && w("Festuca glauca").animali === "non verificata" && w("Carex morrowii").animali === "non verificata" && /forasacchi/.test(w("Hordeum murinum").nota), "Graminacee: sorgo, festuca da prato (solo la specie, non la festuca blu), carici non verificate, forasacchi");
  const sch = scegliScheda("Miscanthus sinensis", "Miscanthus", "Poaceae").scheda;
  const dis = Object.values(sch.sezioni).flatMap((z) => z.lineeGuida.disaccordi ?? []);
  const ecc = sch.eccezioni.join(" ");
  ok(dis.length === 5 && dis.every((d) => d.sceltaPrudente) && /Cenchrus setaceus/.test(ecc) && /non si possono tenere, coltivare/.test(ecc) && /Cortaderia jubata/.test(ecc) && /tua regione/.test(ecc) && /in natura/.test(ecc) && /cereali da granella/.test(sch.siApplicaA), "Graminacee: cinque disaccordi con la via prudente (anche la rusticità della pampas); specie vietate dall'UE; regole della tua regione; cereali da granella non coperti");
}

// Piante acquatiche e palustri (2026-12-16): scheda del tipo verificata; giunchi e ciperi qui (decisioni dell'utente)
{
  const sc = (sp, g, fam) => scegliScheda(sp, g, fam).scheda?.id ?? null;
  const QUI = [["Nymphaea alba","Nymphaea","Nymphaeaceae"],["Nelumbo nucifera","Nelumbo","Nelumbonaceae"],["Calla palustris","Calla","Araceae"],["Caltha palustris","Caltha","Ranunculaceae"],["Lythrum salicaria","Lythrum","Lythraceae"],["Ludwigia peploides","Ludwigia","Onagraceae"],["Cicuta virosa","Cicuta","Apiaceae"],["Juncus effusus","Juncus","Juncaceae"],["Cyperus papyrus","Cyperus","Cyperaceae"],["Cyperus alternifolius","Cyperus","Cyperaceae"],["Schoenoplectus lacustris","Schoenoplectus","Cyperaceae"],["Isolepis cernua","Isolepis","Cyperaceae"],["Eichhornia crassipes","Eichhornia",""],["Jussiaea repens","Jussiaea",""],["Anacharis densa","Anacharis",""],["Egeria densa","Egeria",""],["Salvinia natans","Salvinia","Salviniaceae"],["Azolla filiculoides","Azolla","Salviniaceae"],["Felceignota acquatica","Felceignota","Marsileaceae"],["Anubias barteri","Anubias","Araceae"],["Hygrophila polysperma","Hygrophila","Acanthaceae"],["Rotala rotundifolia","Rotala","Lythraceae"],["Iris pseudacorus","Iris","Iridaceae"],["Mentha aquatica","Mentha","Lamiaceae"],["Myosotis scorpioides","Myosotis","Boraginaceae"],["Veronica beccabunga","Veronica","Plantaginaceae"],["Microsorum pteropus","Microsorum","Polypodiaceae"],["Ranunculus flammula","Ranunculus","Ranunculaceae"],["Alternanthera philoxeroides","Alternanthera","Amaranthaceae"]];
  const fuori = QUI.filter(([s, g, f]) => sc(s, g, f) !== "tipo/acquatiche").map(([s]) => s);
  ok(fuori.length === 0, "Acquatiche: scheda verificata per ninfee, loto, palustri, giunchi, ciperi, nomi vecchi, felci d'acqua, piante d'acquario ed eccezioni per specie" + (fuori.length ? " — fuori: " + fuori.join(", ") : ""));
  ok(sc("Iris germanica","Iris","Iridaceae") !== "tipo/acquatiche" && sc("Mentha spicata","Mentha","Lamiaceae") === "tipo/ortaggi-aromatiche" && sc("Carex pendula","Carex","Cyperaceae") === "tipo/graminacee" && sc("Zantedeschia aethiopica","Zantedeschia","Araceae") !== "tipo/acquatiche" && sc("Microsorum musifolium","Microsorum","Polypodiaceae") !== "tipo/acquatiche", "Acquatiche: le eccezioni per specie non spostano il resto del genere; carici e calla restano dove sono");
  const aq = t("acquatiche");
  const w = (sp, fam = "") => tossicitaPerPianta(aq, sp, sp.split(" ")[0], fam);
  ok(w("Cicuta virosa").persone === "tossica" && w("Cicuta virosa").animali === "tossica" && w("Calla palustris").persone === "tossica" && w("Iris pseudacorus").animali === "tossica" && w("Caltha palustris").persone === "tossica" && w("Caltha palustris").animali === "tossica (una fonte)" && w("Pistia stratiotes").persone === "tossica" && w("Acorus calamus").persone === "tossica" && w("Cyperus alternifolius").persone === "tossica (una fonte)", "Acquatiche: cicuta, calla palustre, iris d'acqua, calta, lattuga d'acqua, calamo e cipero ombrello tossici come da tabella");
  ok(w("Pontederia crassipes").animali === "non tossica" && w("Eichhornia crassipes").animali === "non tossica" && w("Pontederia cordata").animali === "non verificata" && w("Nymphaea alba").persone === "non verificata" && w("Typha latifolia").animali === "tossica (una fonte)" && w("Nasturtium officinale").animali === "tossica (una fonte)" && /mai mangiato crudo/.test(w("Nasturtium officinale").nota) && w("Cyperus papyrus").persone === "tossica (una fonte)" && /cipero ombrello/.test(w("Cyperus papyrus").nota), "Acquatiche: giacinto d'acqua non tossico per gli animali (due fonti); ninfee non verificate; papiro una fonte su un'altra specie; tifa e crescione una fonte");
  const sch = scegliScheda("Nymphaea alba", "Nymphaea", "Nymphaeaceae").scheda;
  const dis = Object.values(sch.sezioni).flatMap((z) => z.lineeGuida.disaccordi ?? []);
  const ecc = sch.eccezioni.join(" ");
  ok(dis.length === 7 && dis.every((d) => d.sceltaPrudente) && /Pistia stratiotes\) dal 2 agosto 2024/.test(ecc) && /Non si possono tenere, coltivare/.test(ecc) && /marliacea/.test(ecc) && /non coltivarle in un laghetto/.test(ecc) && /gambusia/.test(ecc) && /tua regione/.test(ecc) && /non copre la cura in acquario/.test(sch.siApplicaA), "Acquatiche: sette disaccordi con la via prudente; specie vietate dall'UE con le date; Lombardia; gambusia; acquari non coperti");
  const gm = scegliScheda("Carex pendula", "Carex", "Cyperaceae").scheda;
  ok(/Carici di palude/.test(gm.eccezioni.join(" ")) && /acquatiche e palustri/.test(gm.siApplicaA) && !gm.fonti.some((x) => /mobot/.test(x.url) && /Juncus|Cyperus/.test(x.titolo)), "Graminacee: restano i carici, con i carici di palude e il rimando alle acquatiche");
}

// Missouri Botanical Garden come Gardenia (2026-12-16): nessuna sua fonte; equiseto nelle felci; calla invasiva
{
  const tipi = readdirSync(new URL("../../src/data/schede/tipi/", import.meta.url)).filter((f) => f.endsWith(".json"));
  const conMbg = tipi.filter((f) => /mobot\.org|missouribotanicalgarden\.org/.test(readFileSync(new URL(`../../src/data/schede/tipi/${f}`, import.meta.url), "utf8")));
  ok(conMbg.length === 0, "Nessuna scheda del tipo usa il Missouri Botanical Garden come fonte" + (conMbg.length ? " — " + conMbg.join(", ") : ""));
  const gr = scegliScheda("Cortaderia selloana", "Cortaderia", "Poaceae").scheda;
  const temp = gr.sezioni.temperatura.lineeGuida;
  ok(/−15 °C come limite/.test(temp.disaccordi[0].sceltaPrudente) && !JSON.stringify(gr).includes("Cocciniglia del miscanto"), "Graminacee: pampas con limite prudente −15 °C (RHS); tolta la cocciniglia del miscanto (nessuna altra fonte A)");
  const eq = scegliScheda("Equisetum arvense", "Equisetum", "Equisetaceae");
  const te = tossicitaPerPianta(t("felci"), "Equisetum arvense", "Equisetum", "Equisetaceae");
  ok(eq.scheda?.id === "tipo/felci" && te.animali === "tossica" && te.persone === "non verificata" && /cavalli/.test(te.nota), "Equiseto: nelle felci, tossico per gli animali (cavalli, tre fonti), persone non verificata, con la riga antiveleni");
  const bu = scegliScheda("Zantedeschia aethiopica", "Zantedeschia", "Araceae").scheda;
  ok(bu.id === "tipo/bulbose" && bu.sezioni.coltivarla.lineeGuida.valori.some((v) => /invasiva in Italia secondo lo studio del 2024 \(Galasso et al\.\): ti consigliamo di non piantarla vicino a fossi e stagni naturali/.test(v.valore)), "Calla: riga 'invasiva in Italia' con lo studio del 2024");
}

// Erbacee perenni, blocco 1 (2026-12-16): indice e casi nelle tropicali da foglia (decisioni dell'utente)
{
  const tipi = (lista) => lista.filter(([s, f]) => true).map(([s, f, atteso]) => [s, tipoDi(s, f), atteso]).filter(([, t, a]) => t !== a).map(([s, t, a]) => `${s}=${t} (atteso ${a})`);
  const tropicali = tipi([["Streptocarpus ionanthus", "Gesneriaceae", "foglia-tropicale"], ["Saintpaulia ionantha", "Gesneriaceae", "foglia-tropicale"], ["Primulina dryas", "Gesneriaceae", "foglia-tropicale"], ["Petrocosmea kerrii", "Gesneriaceae", "foglia-tropicale"], ["Aspidistra elatior", "Asparagaceae", "foglia-tropicale"], ["Clivia miniata", "Amaryllidaceae", "foglia-tropicale"]]);
  ok(tropicali.length === 0, "Perenni blocco 1: violetta africana (anche col nome vecchio Saintpaulia), Primulina, Petrocosmea, aspidistra e clivia nelle tropicali da foglia" + (tropicali.length ? " — " + tropicali.join(", ") : ""));
  const perenni = tipi(["Acanthus mollis", "Heliopsis helianthoides", "Helenium autumnale", "Coreopsis verticillata", "Oenothera lindheimeri", "Gaura lindheimeri", "Lamium maculatum", "Persicaria amplexicaulis", "Lobelia cardinalis", "Pratia pedunculata", "Saxifraga × arendsii", "Aubrieta deltoidea", "Cerastium tomentosum", "Soleirolia soleirolii", "Dianthus caryophyllus", "Dianthus deltoides", "Aconitum napellus", "Lychnis coronaria", "Centranthus ruber", "Bletilla striata", "Cypripedium calceolus", "Pleione formosana", "Papaver orientale", "Salvia nemorosa", "Salvia pratensis", "Salvia × sylvestris", "Salvia × superba", "Salvia verticillata", "Tradescantia virginiana", "Tradescantia × andersoniana", "Euphorbia characias", "Euphorbia polychroma", "Euphorbia epithymoides", "Euphorbia amygdaloides", "Euphorbia griffithii", "Liriope muscari", "Hosta plantaginea"].map((s) => [s, "", "erbacee-perenni"]));
  ok(perenni.length === 0, "Perenni blocco 1: piante da giardino, nomi vecchi (Gaura, Lychnis, Centranthus, Pratia), orchidee di terra da giardino e specie (papavero orientale, salvie, tradescanzie, euforbie) nelle erbacee perenni" + (perenni.length ? " — " + perenni.join(", ") : ""));
  const fuori = tipi([["Lobelia erinus", "", "annuali"], ["Coreopsis tinctoria", "", "annuali"], ["Dianthus chinensis", "", "annuali"], ["Dianthus barbatus", "", "annuali"], ["Salvia splendens", "", "annuali"], ["Salvia microphylla", "", "arbusti"], ["Salvia officinalis", "", "aromatiche-mediterranee"], ["Tradescantia zebrina", "", "foglia-tropicale"], ["Euphorbia pulcherrima", "", "universale"], ["Papaver rhoeas", "", "annuali"], ["Borago officinalis", "", "annuali"], ["Nolina longifolia", "", "succulente"], ["Hesperaloe parviflora", "", "succulente"], ["Beschorneria yuccoides", "", "succulente"], ["Ruscus aculeatus", "", "arbusti-mediterranei"], ["Restio quadratus", "", "graminacee"], ["Elegia capensis", "", "graminacee"], ["Orobanche minor", "", "universale"], ["Monotropa uniflora", "", "universale"], ["Limodorum abortivum", "", "universale"], ["Cephalanthera longifolia", "", "universale"], ["Rehmannia elata", "", "erbacee-perenni"], ["Asparagus officinalis", "", "erbacee-perenni"], ["Rheum rhabarbarum", "", "erbacee-perenni"]]);
  ok(fuori.length === 0, "Perenni blocco 1: le specie annuali restano nelle annuali; euforbie e salvie non da giardino restano dov'erano; Nolina & co. nelle succulente; pungitopo negli arbusti mediterranei; borragine nelle annuali; restionacee nelle graminacee; parassite e orchidee selvatiche nella universale; asparago e rabarbaro nelle perenni" + (fuori.length ? " — " + fuori.join(", ") : ""));
  ok(scegliScheda("Genereignoto ignotus", "Genereignoto", "Restionaceae").tipo === "graminacee" && /restionacee/.test(scegliScheda("Restio quadratus", "Restio", "Restionaceae").scheda.siApplicaA), "Restionacee: anche un genere sconosciuto della famiglia va nelle graminacee, con la riga nella frase iniziale");
  const ft = t("foglia-tropicale");
  const w = (sp) => tossicitaPerPianta(ft, sp, sp.split(" ")[0], "");
  const vi = w("Streptocarpus ionanthus"), vs = w("Saintpaulia ionantha"), as = w("Aspidistra elatior"), dr = w("Dracaena sanderiana"), dt = w("Dracaena trifasciata"), ds = w("Sansevieria trifasciata"), pr = w("Primulina dryas");
  ok(vi.animali === "non tossica" && vs.animali === "non tossica" && vi.persone === "non verificata" && as.animali === "non tossica" && as.persone === "non verificata" && pr.animali === "non verificata" && pr.persone === "non verificata", "Tropicali: violetta africana e aspidistra non tossiche per gli animali (due fonti), persone non verificata; Primulina resta col valore generale");
  ok(dr.persone === "tossica" && dr.animali === "tossica" && dt.animali === "tossica" && ds.animali === "tossica" && ds.persone === "tossica" && /Dracaena sanderiana/.test(dr.nota), "Dracene (anche la sansevieria, col nome nuovo e con quello vecchio): persone tossica (NC State e Università della California), animali tossica (due fonti), con la riga antiveleni");
}

// Erbacee perenni, blocco 2 (2026-12-16): scheda del tipo verificata
{
  const sc = (sp) => scegliScheda(sp, sp.split(" ")[0], "").scheda?.id ?? null;
  const fuori = ["Hosta plantaginea", "Helleborus × hybridus", "Paeonia lactiflora", "Iris germanica", "Echinacea purpurea", "Aconitum napellus", "Dianthus caryophyllus", "Acanthus mollis", "Liriope muscari", "Salvia nemorosa", "Euphorbia characias", "Saxifraga × arendsii", "Urtica dioica", "Rheum rhabarbarum", "Heracleum mantegazzianum", "Reynoutria japonica"].filter((s) => sc(s) !== "tipo/erbacee-perenni");
  ok(fuori.length === 0, "Perenni: scheda verificata per i quattro gruppi, le specie spostate e le invasive" + (fuori.length ? " — fuori: " + fuori.join(", ") : ""));
  const pe = t("erbacee-perenni");
  const w = (sp) => tossicitaPerPianta(pe, sp, sp.split(" ")[0], "");
  const tab = [
    ["Aconitum napellus", "tossica", "tossica (una fonte)"], ["Digitalis purpurea", "tossica", "tossica"], ["Convallaria majalis", "tossica", "tossica"],
    ["Helleborus niger", "tossica", "tossica"], ["Delphinium elatum", "tossica", "tossica"], ["Iris germanica", "tossica", "tossica"],
    ["Dianthus caryophyllus", "tossica", "tossica"], ["Hosta plantaginea", "non verificata", "tossica"], ["Paeonia lactiflora", "non verificata", "tossica (una fonte)"],
    ["Liriope muscari", "tossica (una fonte)", "non tossica"], ["Heuchera sanguinea", "non verificata", "non tossica"], ["Rheum rhabarbarum", "non verificata", "tossica"],
    ["Urtica dioica", "tossica", "tossica (una fonte)"], ["Heracleum mantegazzianum", "tossica", "tossica"], ["Euphorbia characias", "tossica", "tossica"],
    ["Salvia nemorosa", "non verificata", "non verificata"], ["Echinacea purpurea", "non verificata", "non verificata"], ["Phlox subulata", "non verificata", "non tossica"],
    ["Phlox paniculata", "non verificata", "non verificata"], ["Nepeta cataria", "non verificata", "tossica"], ["Asparagus officinalis", "non verificata", "tossica"], ["Mandragora autumnalis", "tossica", "non verificata"],
  ].filter(([s, p, a]) => w(s).persone !== p || w(s).animali !== a).map(([s, p, a]) => `${s}: ${w(s).persone}/${w(s).animali} (attesi ${p}/${a})`);
  ok(tab.length === 0, "Perenni: tabella della tossicità (aconito, digitale, mughetto, elleboro, delfinio, iris, garofano, hosta, peonia, liriope, heuchera, rabarbaro, ortica, panace, euforbie, valori generali)" + (tab.length ? " — " + tab.join("; ") : ""));
  ok(/una fonte sola/.test(w("Liriope muscari").nota) && /nessun|senza casi/.test(w("Liriope muscari").nota) && /solo i gambi/.test(w("Rheum rhabarbarum").nota), "Perenni: liriope 'una fonte, gravità bassa, è prudenza'; rabarbaro 'si mangiano solo i gambi'");
  ok(/guanti/.test(w("Urtica dioica").nota) && /foglie giovani, ben cotte, si mangiano/.test(w("Urtica dioica").nota) && /borragine/.test(w("Mandragora officinarum").nota), "Perenni: ortica pericolosa al contatto, foglie giovani cotte commestibili; mandragola scambiata per borragine");
  const cl = tossicitaPerPianta(t("foglia-tropicale"), "Clivia miniata", "Clivia", ""), dc = ["Dianthus chinensis", "Dianthus barbatus"].map((s) => tossicitaPerPianta(t("annuali"), s, "Dianthus", ""));
  ok(cl.persone === "tossica" && cl.animali === "tossica" && dc.every((x) => x.persone === "tossica" && x.animali === "tossica") && tipoDi("Sansevieria trifasciata") === "foglia-tropicale", "Clivia tossica; garofanino cinese e garofano dei poeti tossici come il genere Dianthus; nome vecchio Sansevieria nelle tropicali da foglia");
  const sch = scegliScheda("Hosta plantaginea", "Hosta", "").scheda;
  const dis = Object.values(sch.sezioni).flatMap((z) => z.lineeGuida.disaccordi ?? []);
  const ecc = sch.eccezioni.join(" ");
  ok(dis.length === 5 && dis.every((d) => d.sceltaPrudente) && /Reynoutria japonica, R\. sachalinensis e l'ibrido R\. × bohemica\) dal 2025/.test(ecc) && /Heracleum mantegazzianum\) e Asclepias syriaca dal 2017/.test(ecc) && /Non si possono tenere, coltivare/.test(ecc) && /Lombardia/.test(ecc) && /introdurle o liberarle negli ambienti naturali/.test(ecc) && /tua regione/.test(ecc) && /non copre la coltivazione dell'orto/.test(sch.siApplicaA), "Perenni: cinque disaccordi con la via prudente; specie vietate dall'UE con le date; Lombardia; regole della tua regione; orto non coperto");
  ok(sch.falsiMiti.length === 2 && !sch.fonti.some((x) => /mobot|missouribotanicalgarden/.test(x.url)), "Perenni: due falsi miti; nessuna fonte del Missouri Botanical Garden");
}

// Scheda universale (2026-12-17)
{
  const u = (s, f) => scegliScheda(s, s.split(" ")[0], f);
  const casi = [["Genereignoto ignotus", ""], ["Euphorbia pulcherrima", "Euphorbiaceae"], ["Solanum pseudocapsicum", "Solanaceae"], ["Neottia ovata", "Orchidaceae"], ["Orobanche minor", "Orobanchaceae"], ["Araceaignota ignota", "Araceae"]].filter(([s, f]) => u(s, f).scheda?.id !== "tipo/universale");
  ok(casi.length === 0, "Universale: scheda per genere sconosciuto, stella di Natale, solani ornamentali, orchidee selvatiche e parassite" + (casi.length ? " — " + casi.join("; ") : ""));
  const tu = t("universale"), w = (s, f = "") => tossicitaPerPianta(tu, s, s.split(" ")[0], f);
  ok(["Euphorbia pulcherrima", "Euphorbia tirucalli", "Solanum pseudocapsicum", "Solanum laxum"].every((s) => w(s).persone === "tossica" && w(s).animali === "tossica") && /esagerata/.test(w("Euphorbia pulcherrima").nota) && !/esagerata/.test(w("Euphorbia tirucalli").nota), "Universale: euforbie e solani tossici; stella di Natale lieve e spesso esagerata");
  ok(w("Genereignoto ignotus", "Famigliaignota").persone === "non verificata" && w("Genereignoto ignotus", "Famigliaignota").nota === NOTA_PRUDENTE, "Universale: pianta sconosciuta → non verificata con la nota prudente");
  const fam = JSON.parse(readFileSync(new URL("../../src/data/schede/famiglie.json", import.meta.url), "utf8"));
  const attese = fam.filter((n) => n.famiglia !== "Crassulaceae" && n.note.some((x) => x.tema === "tossicità"));
  ok(attese.length === tu.frasi.length && attese.every((n) => w("Genereignoto ignotus", n.famiglia).nota === n.note.find((x) => x.tema === "tossicità").testo), "Universale: gli avvisi di tossicità per famiglia restano uguali alle note di famiglia (aracee, solanacee, apocinacee…)");
  const tutti = readFileSync(new URL("../../src/content/tipi-di-pianta.ts", import.meta.url), "utf8").match(/^  "?[a-z-]+"?: \{ nome:/gm).length;
  const sp = [["Euphorbia trigona", "succulente"], ["Euphorbia tirucalli", "succulente"], ["Euphorbia ingens", "succulente"], ["Euphorbia lactea", "succulente"], ["Euphorbia obesa", "succulente"], ["Euphorbia milii", "succulente"], ["Solanum laxum", "rampicanti"], ["Solanum jasminoides", "rampicanti"], ["Solanum crispum", "rampicanti"], ["Euphorbia pulcherrima", "universale"], ["Solanum pseudocapsicum", "universale"], ["Euphorbia characias", "erbacee-perenni"], ].filter(([s, a]) => { const x = u(s, "").scheda, y = tossicitaPerPianta(x.tossicita, s, s.split(" ")[0], ""); return x.id !== "tipo/" + a || !/^tossica/.test(y.persone) || y.animali !== "tossica"; });
  ok(sp.length === 0, "Euforbie grasse nelle succulente, solani rampicanti nei rampicanti, con i casi di tossicità" + (sp.length ? " — " + JSON.stringify(sp) : ""));
  ok(tutti === 26 && readdirSync(new URL("../../src/data/schede/tipi/", import.meta.url)).filter((f) => f.endsWith(".json")).length === 26, "Tutti i 26 tipi hanno la loro scheda");
}

// Blocco tossicità dei generi "non verificata" (2026-12-17): ogni pianta letta alla fonte
{
  const w = (sp) => tossicitaPerPianta(scegliScheda(sp, sp.split(" ")[0], "").scheda.tossicita, sp, sp.split(" ")[0], "");
  const T = "tossica", U = "tossica (una fonte)", V = "non verificata", O = "non tossica";
  const male = [
    ["Dieffenbachia seguine", T, T], ["Spathiphyllum wallisii", T, T], ["Anthurium andraeanum", T, T],
    ["Aglaonema commutatum", T, T], ["Alocasia amazonica", T, T], ["Zamioculcas zamiifolia", T, U],
    ["Syngonium podophyllum", T, T], ["Scindapsus pictus", U, T], ["Abrus precatorius", T, T],
    ["Ipomoea batatas", V, O], ["Cucurbita pepo", V, O], ["Cissus alata", U, O],
    ["Ipomoea indica", T, T], ["Aloe vera", T, T], ["Agave americana", T, V],
    ["Crassula ovata", T, T], ["Adenium obesum", T, T], ["Arum italicum", T, T],
    ["Lilium candidum", T, T], ["Begonia rex", T, T], ["Begonia × tuberhybrida", T, T],
    ["Begonia cucullata", T, T], ["Conium maculatum", T, T], ["Datura stramonium", T, T],
    ["Ricinus communis", T, T], ["Cascabela thevetia", T, T], ["Ficus benjamina", T, T],
    ["Ficus microcarpa", T, T], ["Ficus pumila", T, T], ["Gelsemium sempervirens", T, T],
    ["Aesculus hippocastanum", T, T], ["Laburnum anagyroides", T, T], ["Xanthium strumarium", T, T],
    ["Robinia pseudoacacia", T, T], ["Eucalyptus gunnii", T, T], ["Acer palmatum", U, T],
    ["Daphne odora", T, T], ["Sambucus nigra", T, T], ["Pinus pinea", V, T],
    ["Cortaderia selloana", U, O], ["Pittosporum tobira", U, O], ["Festuca glauca", U, V],
    ["Festuca arundinacea", V, T], ["Bougainvillea glabra", U, V], ["Yucca gloriosa", U, T],
    ["Salvia rosmarinus", V, O], ["Viola odorata", V, V], ["Viola × wittrockiana", V, V],
    ["Tropaeolum majus", V, U], ["Solanum tuberosum", V, T], ["Solanum melongena", V, T],
    ["Solanum lycopersicum", V, T], ["Malus domestica", V, T], ["Pyrus communis", V, V],
    ["Eriobotrya japonica", V, V], ["Prunus persica", V, T], ["Allium schoenoprasum", V, T],
    ["Allium porrum", V, T], ["Physalis peruviana", V, U], ["Centaurea cyanus", V, V],
    ["Centaurea solstitialis", V, T],
  ].filter(([s, p, a]) => w(s).persone !== p || w(s).animali !== a).map(([s, p, a]) => `${s}: ${w(s).persone}/${w(s).animali} (attesi ${p}/${a})`);
  ok(male.length === 0, "Blocco tossicità: valori delle piante velenose, di casa, di giardino e commestibili" + (male.length ? " — " + male.join("; ") : ""));
  ok(["Solanum tuberosum", "Solanum melongena", "Solanum lycopersicum", "Malus domestica", "Pyrus communis", "Prunus persica", "Eriobotrya japonica", "Phaseolus vulgaris", "Viola odorata"].every((s) => /\b(NON|SOLO)\b/.test(w(s).nota)), "Piante che si mangiano: la nota dice quali parti NON mangiare (parti verdi, semi, crudi)");
  ok(/cani e gatti l'ASPCA lo dice non tossico/.test(w("Pinus pinea").nota) && /FAVISMO/.test(w("Vicia faba").nota) && /GATTI/.test(w("Lilium candidum").nota), "Note richieste: pini, fave e favismo, gigli e gatti");
  // Correzione del 2026-12-18: per le piante coltivate per mangiarle l'eccezione vale anche per il contatto
  const mangiate = ["Ficus carica", "Citrus limon", "Citrus sinensis", "Citrus trifoliata", "Ananas comosus", "Opuntia ficus-indica", "Daucus carota", "Allium sativum", "Allium porrum",
    "Apium graveolens", "Capsicum annuum", "Asparagus officinalis", "Brassica nigra", "Brassica juncea", "Sinapis alba", "Artemisia dracunculus", "Salvia rosmarinus",
    "Chamaemelum nobile", "Pastinaca sativa", "Juglans regia", "Juglans nigra", "Humulus lupulus"];
  const contatto = mangiate.filter((s) => w(s).persone !== V || !/pelle/.test(w(s).nota));
  ok(contatto.length === 0, "Piante coltivate per mangiarle: persone non verificata anche per il contatto, con l'avviso della pelle nella nota" + (contatto.length ? " — " + contatto.join(", ") : ""));
  ok(w("Urtica dioica").persone === T && w("Ruta graveolens").persone === T, "Regola del contatto solo per le piante non alimentari: ortica e ruta restano tossiche");
  ok(w("Carissa macrocarpa").animali === O && /spine/.test(w("Carissa macrocarpa").nota) && w("Toxicodendron radicans").animali === O && /anche toccarla provoca forti irritazioni/.test(w("Toxicodendron radicans").nota) && w("Toxicodendron radicans").persone === T, "Carissa, opunzia ed edera velenosa: non tossiche per gli animali (due fonti), con la nota sulle spine e sul pericolo per le persone");
  ok(w("Crassula ovata").persone === T && w("Ficus benjamina").persone === T, "Albero di giada e benjamina: tossici per le persone (due fonti concordi)");
}

// Controllo finale di coerenza sui 26 tipi (2026-12-17)
{
  const dir = new URL("../../src/data/schede/tipi/", import.meta.url), idx = JSON.parse(readFileSync(new URL("../../src/data/tipo-per-genere.json", import.meta.url), "utf8"));
  const tutte = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")));
  const fam = JSON.parse(readFileSync(new URL("../../src/data/schede/famiglie.json", import.meta.url), "utf8"));
  const casi = tutte.flatMap((s) => (s.tossicita.casi ?? []).map((c) => ({ ...c, scheda: s.id })));
  const vietati = [...tutte, ...fam].flatMap((s) => s.fonti).filter((f) => /mobot\.org|missouribotanicalgarden|kew\.org|oregonstate\.edu|iastate\.edu|biomedcentral|gardenia\./.test(f.url) && f.lettaDa !== "utente");
  ok(vietati.length === 0, "Coerenza: nessuna fonte da siti che bloccano l'AI" + (vietati.length ? " — " + vietati.map((f) => f.url).join(", ") : ""));
  const poche = casi.filter((c) => [c.persone, c.animali].includes("tossica") && c.fonti.length < 2);
  ok(poche.length === 0, "Coerenza: 'tossica' sempre con almeno due fonti" + (poche.length ? " — " + poche.map((c) => c.scheda + " " + c.taxa[0]).join(", ") : ""));
  const vecchie = casi.filter((c) => !/una fonte/.test(c.persone + c.animali) && /ancora confermat/.test(c.nota));
  ok(vecchie.length === 0, "Coerenza: nessuna nota dice 'non ancora confermato' se il valore non è 'una fonte'" + (vecchie.length ? " — " + vecchie.map((c) => c.scheda + " " + c.taxa[0]).join(", ") : ""));
  const persi = casi.flatMap((c) => c.taxa).filter((x) => !idx.specie[x] && !idx.generi[x.split(" ")[0]]);
  ok(persi.length === 0, "Coerenza: ogni pianta con un caso di tossicità è nell'indice" + (persi.length ? " — " + persi.join(", ") : ""));
  ok(tutte.length === 26 && tutte.every((s) => s.verifica.verificaIndipendente), "Coerenza: tutte le 26 schede hanno la data della verifica indipendente");
  ok(tossicitaPerPianta(t("erbacee-perenni"), "Dictamnus albus", "Dictamnus", "Rutaceae").persone === "tossica" && tossicitaPerPianta(t("rampicanti"), "Hydrangea petiolaris", "Hydrangea", "Hydrangeaceae").persone === "tossica", "Coerenza: dittamo e ortensie tossici per le persone (due fonti)");
}

// Lettura del JSON del modello (gpt-oss-20b chiudeva con una graffa in meno)
ok(JSON.stringify(leggiJson('{"a":{"b":[1,2]}')) === '{"a":{"b":[1,2]}}', "JSON: aggiunta la graffa finale mancante (caso gpt-oss)");
ok(JSON.stringify(leggiJson('Ecco: {"a":"testo con } e ]"}')) === '{"a":"testo con } e ]"}', "JSON: le parentesi dentro i testi non si contano");
ok(leggiJson('{"a":[1}, "b":2}') === null, "JSON: rotto in mezzo → non si ripara (formato non valido)");

// Testo grezzo nel registro del server (2026-11-25): una riga sola, senza chiavi, completo se non è lunghissimo
const segreti = valoriSegreti({ FINTA_TOKEN: "valore-finto-1234", FINTO_ACCOUNT_ID: "conto-finto-5678", NODE_ENV: "production", VUOTA_KEY: "" });
ok(segreti.length === 2 && !segreti.includes("production"), "Registro: si oscurano solo le variabili segrete non vuote");
const riga = testoPerRegistro('{"a":\n"valore-finto-1234 e conto-finto-5678"', segreti);
ok(!/valore-finto|conto-finto/.test(riga) && riga.includes("[oscurato]") && !riga.includes("\n"), "Registro: chiavi oscurate e testo su una riga sola");
ok(JSON.parse(testoPerRegistro('{"a":1', [])) === '{"a":1', "Registro: il testo grezzo si recupera identico");
ok(testoPerRegistro("x".repeat(30000), []).length < 20100, "Registro: un testo lunghissimo si accorcia tenendo inizio e fine");

// Versione delle regole nella chiave delle schede salvate (2026-11-25): se cambiano regole o fonti, deve cambiare
const radice = new URL("../../", import.meta.url);
const elencoFile = FILE_REGOLE.flatMap((f) => {
  const u = new URL(f, radice);
  return statSync(u).isDirectory() ? readdirSync(u).sort().map((n) => `${f}/${n}`) : [f];
});
const impronta = createHash("sha256");
for (const f of elencoFile) impronta.update(f).update(readFileSync(new URL(f, radice), "utf8").replace(/\r\n/g, "\n"));
const improntaOra = impronta.digest("hex").slice(0, 16);
ok(improntaOra === IMPRONTA_REGOLE,
  `Schede salvate: regole e fonti sono quelle della versione ${VERSIONE_REGOLE}` +
    (improntaOra === IMPRONTA_REGOLE ? "" : ` → CAMBIATE: in versione-regole.ts aumenta VERSIONE_REGOLE e scrivi IMPRONTA_REGOLE = "${improntaOra}"`));
ok(chiaveScheda("Monstera deliciosa", "Monstera", "Araceae", "abc") === `scheda:r${VERSIONE_REGOLE}:Monstera deliciosa|Monstera|Araceae:abc`, "Schede salvate: chiave con versione, nome scientifico, genere, famiglia e impronta delle fonti");
ok(chiaveScheda("Monstera deliciosa", "monstera", "Araceae") !== chiaveScheda("Monstera deliciosa", "Monstera", "Araceae"), "Schede salvate: un genere scritto male non finisce sotto la chiave giusta");

// Quota per telefono: il giorno cambia a mezzanotte ITALIANA, ora legale compresa
const mezzanotte = (d) => prossimaMezzanotteItaliana(new Date(d)).toISOString();
ok(mezzanotte("2026-11-25T14:00:00Z") === "2026-11-25T23:00:00.000Z", "Quota: d'inverno riparte alle 23:00 UTC (mezzanotte italiana)");
ok(mezzanotte("2026-07-10T21:59:00Z") === "2026-07-10T22:00:00.000Z" && mezzanotte("2026-07-10T22:00:00Z") === "2026-07-11T22:00:00.000Z", "Quota: d'estate riparte alle 22:00 UTC");
ok(mezzanotte("2026-10-25T10:00:00Z") === "2026-10-25T23:00:00.000Z" && mezzanotte("2026-03-29T10:00:00Z") === "2026-03-29T22:00:00.000Z", "Quota: giusta anche nei giorni del cambio d'ora");
ok(giornoItaliano(new Date("2026-11-25T23:30:00Z")) === "2026-11-26" && giornoItaliano(new Date("2026-12-31T23:30:00Z")) === "2027-01-01", "Quota: dopo mezzanotte italiana è già domani, anche a Capodanno");

console.log(`\n${fatti - errori}/${fatti} controlli superati.`);
process.exit(errori ? 1 : 0);
