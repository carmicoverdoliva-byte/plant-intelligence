// Calcola il TIPO DI PIANTA di ogni genere (D13, livello 3) dai dati aperti di Kew, WCVP (licenza CC BY 4.0).
// Uso: node scripts/genera-tipi.mjs <percorso di wcvp_names.csv>
// Il file WCVP (300 MB) resta fuori dal repository; qui si salva solo l'indice risultante.
//
// Criteri, in ordine (il campo "base" dice quale ha deciso):
//   1. eccezioni scritte a mano per specie e generi (ortaggi, aromatiche, alcune piante da esterno note)  → "manuale"
//   2. famiglie botaniche con un tipo chiaro (cactus, palme, felci, conifere, graminacee, bromelie)       → "famiglia"
//   3. forma di vita + clima d'origine delle specie accettate del genere (la più frequente)                → "wcvp"
//   4. se nel genere mancano le forme di vita: quella più frequente nella famiglia                          → "famiglia-maggioranza"
//   5. altrimenti la scheda universale                                                                      → "nessun-dato"
import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = process.argv[2];
if (!FILE) throw new Error("Indica il percorso di wcvp_names.csv");

const FELCI = new Set(["Polypodiaceae", "Nephrolepidaceae", "Pteridaceae", "Aspleniaceae", "Dryopteridaceae", "Athyriaceae", "Blechnaceae", "Davalliaceae", "Dennstaedtiaceae", "Lygodiaceae", "Osmundaceae", "Cyatheaceae", "Dicksoniaceae", "Thelypteridaceae", "Woodsiaceae", "Onocleaceae", "Lindsaeaceae", "Hymenophyllaceae", "Gleicheniaceae", "Schizaeaceae", "Marattiaceae", "Ophioglossaceae", "Equisetaceae", "Psilotaceae", "Cystopteridaceae", "Diplaziopsidaceae", "Tectariaceae", "Oleandraceae", "Lomariopsidaceae", "Hypodematiaceae", "Didymochlaenaceae", "Saccolomataceae", "Cibotiaceae", "Plagiogyriaceae", "Thyrsopteridaceae", "Loxsomataceae", "Metaxyaceae", "Culcitaceae", "Matoniaceae", "Dipteridaceae", "Anemiaceae", "Rhachidosoraceae", "Desmophlebiaceae", "Hemidictyaceae"]);
const CONIFERE = new Set(["Pinaceae", "Cupressaceae", "Taxaceae", "Araucariaceae", "Podocarpaceae", "Sciadopityaceae", "Cephalotaxaceae"]);
const FAMIGLIE = {
  Cactaceae: "cactus",
  Arecaceae: "palme",
  Bromeliaceae: "bromelie",
  Poaceae: "graminacee",
  Cyperaceae: "graminacee",
  Juncaceae: "graminacee",
  Crassulaceae: "succulente",
  Aizoaceae: "succulente",
  Nymphaeaceae: "acquatiche",
  Pontederiaceae: "acquatiche",
  Hydrocharitaceae: "acquatiche",
  Potamogetonaceae: "acquatiche",
  Lemnaceae: "acquatiche",
  Typhaceae: "acquatiche",
  Alismataceae: "acquatiche",
  Nelumbonaceae: "acquatiche",
  // 2026-12-16: felci d'acqua nelle acquatiche (decisione dell'utente)
  Salviniaceae: "acquatiche",
  Marsileaceae: "acquatiche",
  // 2026-12-16: restionacee (simili alle erbe) nelle graminacee (decisione dell'utente)
  Restionaceae: "graminacee",
};
// Generi succulenti in famiglie miste
const GENERI = {
  Aloe: "succulente", Haworthia: "succulente", Haworthiopsis: "succulente", Gasteria: "succulente", Aloiampelos: "succulente",
  Sansevieria: "foglia-tropicale", Zamioculcas: "foglia-tropicale",
  Ocimum: "ortaggi-aromatiche", Petroselinum: "ortaggi-aromatiche", Mentha: "ortaggi-aromatiche", Thymus: "ortaggi-aromatiche",
  Origanum: "ortaggi-aromatiche", Lactuca: "ortaggi-aromatiche", Capsicum: "ortaggi-aromatiche", Cucurbita: "ortaggi-aromatiche",
  Cucumis: "ortaggi-aromatiche", Phaseolus: "ortaggi-aromatiche", Pisum: "ortaggi-aromatiche", Fragaria: "ortaggi-aromatiche",
  Daucus: "ortaggi-aromatiche", Spinacia: "ortaggi-aromatiche", Beta: "ortaggi-aromatiche", Anethum: "ortaggi-aromatiche",
  Coriandrum: "ortaggi-aromatiche", Raphanus: "ortaggi-aromatiche", Eruca: "ortaggi-aromatiche", Apium: "ortaggi-aromatiche",
  Citrus: "agrumi",
  // Generi che in Italia si coltivano diversamente da quanto direbbe il clima d'origine prevalente
  Pittosporum: "arbusti", Olea: "alberi-mediterranei", Pelargonium: "arbusti", Strelitzia: "foglia-tropicale", Begonia: "foglia-tropicale",
  Hibiscus: "arbusti", Tradescantia: "foglia-tropicale", Pilea: "foglia-tropicale", Solanum: "universale", Nerium: "arbusti",
  Bougainvillea: "rampicanti", Jasminum: "rampicanti", Trachelospermum: "rampicanti", Gardenia: "arbusti", Lantana: "arbusti",
  // Dal 2026-11-27 (alberi divisi in 4 tipi): le altre correzioni a mano sono scritte nella "nota" di tipo-per-genere.json
  Euphorbia: "universale", Passiflora: "rampicanti", Smilax: "rampicanti", Capparis: "arbusti", Celtis: "alberi-ornamentali",
  // 2026-11-30: alberi di clima temperato tolti dai tropicali (decisione dell'utente)
  Liquidambar: "alberi-ornamentali", Styphnolobium: "alberi-ornamentali", Ailanthus: "alberi-ornamentali", Firmiana: "alberi-ornamentali", Toona: "alberi-ornamentali", Nyssa: "alberi-ornamentali",
  // 2026-11-30: Bignonia (rustica) nei rampicanti; Rubus negli arbusti; Glycine (soia) nell'orto (decisione dell'utente)
  Bignonia: "rampicanti", Rubus: "arbusti", Glycine: "ortaggi-aromatiche",
  // 2026-12-01: piante da balcone e da aiuola nelle annuali (decisione dell'utente)
  Calibrachoa: "annuali", Celosia: "annuali", Ageratum: "annuali", Catharanthus: "annuali", Lobularia: "annuali", Antirrhinum: "annuali", Coleus: "annuali", Chaenostoma: "annuali", Angelonia: "annuali", Pentas: "annuali", Gazania: "annuali", Gerbera: "annuali", Osteospermum: "annuali", Argyranthemum: "annuali",
  // 2026-12-01: canna e sandersonia (tuberi e rizomi delicati) nelle bulbose (decisione dell'utente)
  Canna: "bulbose", Sandersonia: "bulbose",
  // 2026-12-14: palma del Madagascar nelle succulente (RHS: arbusto succulento), decisione dell'utente
  Pachypodium: "succulente",
  // 2026-12-16: mais e citronella nell'orto (decisione dell'utente)
  Zea: "ortaggi-aromatiche", Cymbopogon: "ortaggi-aromatiche",
  // 2026-12-16: piante acquatiche e palustri, giunchi e ciperi, felci d'acqua e piante d'acquario (decisione dell'utente)
  Calla: "acquatiche", Caltha: "acquatiche", Lythrum: "acquatiche", Ludwigia: "acquatiche", Lysichiton: "acquatiche", Gymnocoronis: "acquatiche", Hydrocotyle: "acquatiche", Acorus: "acquatiche", Thalia: "acquatiche", Peltandra: "acquatiche", Saururus: "acquatiche", Cicuta: "acquatiche", Salvinia: "acquatiche", Azolla: "acquatiche", Marsilea: "acquatiche", Pilularia: "acquatiche", Regnellidium: "acquatiche", Ceratopteris: "acquatiche", Juncus: "acquatiche", Cyperus: "acquatiche", Schoenoplectus: "acquatiche", Scirpus: "acquatiche", Bolboschoenus: "acquatiche", Eleocharis: "acquatiche", Isolepis: "acquatiche", Anubias: "acquatiche", Hygrophila: "acquatiche", Rotala: "acquatiche",
  // 2026-12-16: erbacee perenni, blocco 1 (decisione dell'utente)
  Streptocarpus: "foglia-tropicale", Primulina: "foglia-tropicale", Petrocosmea: "foglia-tropicale", Aspidistra: "foglia-tropicale", Clivia: "foglia-tropicale",
  Acanthus: "erbacee-perenni", Heliopsis: "erbacee-perenni", Helenium: "erbacee-perenni", Coreopsis: "erbacee-perenni", Oenothera: "erbacee-perenni", Lamium: "erbacee-perenni", Persicaria: "erbacee-perenni", Lobelia: "erbacee-perenni", Saxifraga: "erbacee-perenni", Aubrieta: "erbacee-perenni", Cerastium: "erbacee-perenni", Soleirolia: "erbacee-perenni", Dianthus: "erbacee-perenni", Aconitum: "erbacee-perenni", Bletilla: "erbacee-perenni", Cypripedium: "erbacee-perenni", Pleione: "erbacee-perenni",
  Nolina: "succulente", Hesperaloe: "succulente", Hesperoyucca: "succulente", Beschorneria: "succulente", Ruscus: "arbusti-mediterranei", Borago: "annuali",
  // piante parassite, senza clorofilla e orchidee selvatiche di terra: non si coltivano
  Loranthus: "universale", Ligaria: "universale", Lysiana: "universale", Muellerina: "universale", Moquiniella: "universale", Taxillus: "universale", Tripodanthus: "universale", Plicosepalus: "universale", Peraxilla: "universale", Pedistylis: "universale", Septulina: "universale", Alepis: "universale", Ileostylus: "universale", Kopsiopsis: "universale", Nothobartsia: "universale", Orobanche: "universale", Vellosiella: "universale", Lathraea: "universale", Melasma: "universale", Micrargeriella: "universale", Monochasma: "universale", Triaenophora: "universale", Rhynchocorys: "universale", Pedicularis: "universale", Castilleja: "universale", Tozzia: "universale", Schwalbea: "universale", Aureolaria: "universale", Bartsia: "universale", Cistanche: "universale", Bungea: "universale", Conopholis: "universale", Cymbaria: "universale", Boschniakia: "universale", Sapria: "universale", Sarcophyte: "universale", Rhopalocnemis: "universale", Cytinus: "universale", Bdallophytum: "universale", Cynomorium: "universale", Arceuthobium: "universale", Nanodea: "universale", Geocaulon: "universale", Cassytha: "universale", Arjona: "universale", Quinchamalium: "universale", Oxygyne: "universale", Arachnitis: "universale", Monotropa: "universale", Monotropastrum: "universale", Monotropsis: "universale", Pleuricospora: "universale", Pterospora: "universale", Pityopus: "universale", Eremotropa: "universale", Sarcodes: "universale", Allotropa: "universale", Hemitomes: "universale", Lecanorchis: "universale", Gastrodia: "universale", Neottia: "universale", Epipactis: "universale", Yoania: "universale", Danhatchia: "universale", Corallorhiza: "universale", Pogonia: "universale", Cyrtosia: "universale", Thuniopsis: "universale", Cephalanthera: "universale", Ceratandra: "universale", Rhizanthella: "universale", Dactylostalix: "universale", Epipogium: "universale", Gavilea: "universale", Limodorum: "universale", Isotria: "universale", Mengzia: "universale", Adenochilus: "universale", Arundina: "universale", Cephalopactis: "universale", Ephippianthus: "universale", Evotella: "universale", Risleya: "universale", Cephalorchis: "universale",
};
// Specie con un tipo diverso da quello del loro genere
const SPECIE = {
  "Ficus carica": "alberi-frutto",
  "Solanum lycopersicum": "ortaggi-aromatiche", "Solanum melongena": "ortaggi-aromatiche", "Solanum tuberosum": "ortaggi-aromatiche",
  "Salvia rosmarinus": "ortaggi-aromatiche", "Salvia officinalis": "ortaggi-aromatiche",
  "Allium cepa": "ortaggi-aromatiche", "Allium sativum": "ortaggi-aromatiche", "Allium porrum": "ortaggi-aromatiche",
  "Allium schoenoprasum": "ortaggi-aromatiche", "Brassica oleracea": "ortaggi-aromatiche", "Laurus nobilis": "alberi-mediterranei",
  "Olea europaea": "alberi-mediterranei", "Pistacia vera": "alberi-frutto",
  "Rhaphiolepis bibas": "alberi-frutto",
  // 2026-11-30: caprifogli rampicanti e ortensia rampicante nei rampicanti da esterno (decisione dell'utente)
  "Lonicera periclymenum": "rampicanti",
  "Lonicera caprifolium": "rampicanti",
  "Lonicera japonica": "rampicanti",
  "Lonicera × heckrottii": "rampicanti",
  "Lonicera henryi": "rampicanti",
  "Lonicera sempervirens": "rampicanti",
  "Lonicera etrusca": "rampicanti",
  "Lonicera implexa": "rampicanti",
  "Hydrangea anomala": "rampicanti",
  "Hydrangea petiolaris": "rampicanti",
  // 2026-12-01: annuali e fiori da balcone (decisione dell'utente); begonie a tubero nelle bulbose
  "Salvia splendens": "annuali",
  "Salvia farinacea": "annuali",
  "Salvia coccinea": "annuali",
  "Lobelia erinus": "annuali",
  "Verbena × hybrida": "annuali",
  "Glandularia × hybrida": "annuali",
  "Scaevola aemula": "annuali",
  "Portulaca grandiflora": "annuali",
  "Portulaca umbraticola": "annuali",
  "Viola × wittrockiana": "annuali",
  "Dianthus chinensis": "annuali",
  "Dianthus barbatus": "annuali",
  "Bellis perennis": "annuali",
  "Begonia × semperflorens-cultorum": "annuali",
  "Begonia cucullata": "annuali",
  "Tropaeolum majus": "annuali",
  "Helianthus annuus": "annuali",
  "Ipomoea purpurea": "annuali",
  "Ipomoea tricolor": "annuali",
  "Thunbergia alata": "annuali",
  "Cobaea scandens": "annuali",
  "Lathyrus odoratus": "annuali",
  "Begonia × tuberhybrida": "bulbose",
  "Begonia boliviensis": "bulbose",
  // 2026-12-01: bulbose (decisione dell'utente): anemone, ranuncolo e iris da bulbo; collana di cuori nelle succulente
  "Anemone coronaria": "bulbose",
  "Anemone blanda": "bulbose",
  "Ranunculus asiaticus": "bulbose",
  "Iris reticulata": "bulbose",
  "Iris × hollandica": "bulbose",
  "Iris xiphium": "bulbose",
  "Ceropegia woodii": "succulente",
  // 2026-12-14: "felce" asparago (non è una felce) nelle piante tropicali da foglia, decisione dell'utente
  "Asparagus setaceus": "foglia-tropicale", "Asparagus densiflorus": "foglia-tropicale",
  // 2026-12-16: iris, ranuncoli, menta, nontiscordardimé e veronica d'acqua, Alternanthera vietata dall'UE, felce di Giava (decisione dell'utente)
  "Iris pseudacorus": "acquatiche", "Iris laevigata": "acquatiche", "Iris versicolor": "acquatiche", "Alternanthera philoxeroides": "acquatiche", "Ranunculus flammula": "acquatiche", "Ranunculus lingua": "acquatiche", "Ranunculus aquatilis": "acquatiche", "Mentha aquatica": "acquatiche", "Myosotis scorpioides": "acquatiche", "Veronica beccabunga": "acquatiche", "Microsorum pteropus": "acquatiche",
  // 2026-12-16: erbacee perenni, blocco 1: papavero orientale, salvie, tradescanzie ed euforbie da giardino; Coreopsis tinctoria nelle annuali (decisione dell'utente)
  "Papaver orientale": "erbacee-perenni", "Salvia nemorosa": "erbacee-perenni", "Salvia pratensis": "erbacee-perenni", "Salvia × sylvestris": "erbacee-perenni", "Salvia × superba": "erbacee-perenni", "Salvia verticillata": "erbacee-perenni", "Tradescantia virginiana": "erbacee-perenni", "Tradescantia × andersoniana": "erbacee-perenni", "Euphorbia characias": "erbacee-perenni", "Euphorbia polychroma": "erbacee-perenni", "Euphorbia epithymoides": "erbacee-perenni", "Euphorbia amygdaloides": "erbacee-perenni", "Euphorbia griffithii": "erbacee-perenni", "Coreopsis tinctoria": "annuali",
  // 2026-12-17: euforbie grasse nelle succulente, solani rampicanti nei rampicanti (decisioni dell'utente)
  "Euphorbia trigona": "succulente", "Euphorbia tirucalli": "succulente", "Euphorbia ingens": "succulente", "Euphorbia lactea": "succulente", "Euphorbia obesa": "succulente", "Solanum laxum": "rampicanti", "Solanum jasminoides": "rampicanti", "Solanum crispum": "rampicanti",
};

const tropicale = (clima) => /tropical/.test(clima) && clima !== "subtropical";

/** Forma di vita + clima → tipo (null se la forma di vita manca). */
function daFormaDiVita(forma, clima) {
  const f = forma.toLowerCase();
  if (!f) return null;
  const trop = tropicale(clima);
  if (/hydro|helophyte/.test(f)) return "acquatiche";
  if (/succulent/.test(f)) return "succulente";
  if (/bamboo/.test(f)) return "graminacee";
  if (/climb|liana|scrambling/.test(f)) return trop ? "rampicanti-tropicali" : "rampicanti";
  if (/epiphyt|lithophyte/.test(f)) return trop ? "foglia-tropicale" : "erbacee-perenni";
  if (/bulbous|tuberous|pseudobulbous|corm/.test(f)) return "bulbose";
  if (/tree/.test(f)) return trop ? "alberi-arbusti-tropicali" : "alberi-ornamentali"; // dal 2026-11-27 "alberi" è diviso in 4 tipi
  // Sottoarbusti tropicali (begonie, tradescantie, pilee…): in casa si curano come piante da foglia
  if (/^subshrub|perennial or subshrub/.test(f) && !/shrub or tree/.test(f)) return trop ? "foglia-tropicale" : "arbusti";
  if (/shrub/.test(f)) return trop ? "alberi-arbusti-tropicali" : "arbusti";
  if (/annual|biennial/.test(f)) return "annuali";
  if (/perennial|geophyte|rhizomatous/.test(f)) return trop ? "foglia-tropicale" : "erbacee-perenni";
  return null;
}

const generi = new Map(); // genere → { famiglia, tipi: Map, climi: Map, epifite: n, totali: n }
const famiglie = new Map(); // famiglia → Map tipo → n
const rl = createInterface({ input: createReadStream(FILE, "utf8") });
let h = null;
for await (const line of rl) {
  const c = line.split("|");
  if (!h) { h = Object.fromEntries(c.map((x, i) => [x, i])); continue; }
  if (c[h.taxon_rank] !== "Species" || c[h.taxon_status] !== "Accepted") continue;
  const genere = c[h.genus], famiglia = c[h.family];
  const forma = c[h.lifeform_description] ?? "", clima = c[h.climate_description] ?? "";
  if (!generi.has(genere)) generi.set(genere, { famiglia, tipi: new Map(), epifite: 0, totali: 0 });
  const g = generi.get(genere);
  g.totali++;
  if (/epiphyt/.test(forma)) g.epifite++;
  const t = daFormaDiVita(forma, clima);
  if (t) {
    g.tipi.set(t, (g.tipi.get(t) ?? 0) + 1);
    if (!famiglie.has(famiglia)) famiglie.set(famiglia, new Map());
    famiglie.get(famiglia).set(t, (famiglie.get(famiglia).get(t) ?? 0) + 1);
  }
}
const piuFrequente = (m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];

const indice = {}; // genere → [tipo, base]
const conteggio = {};
for (const [genere, g] of generi) {
  let tipo, base;
  if (GENERI[genere]) { tipo = GENERI[genere]; base = "manuale"; }
  else if (g.famiglia === "Orchidaceae") { tipo = g.epifite * 2 >= g.totali ? "orchidee" : (piuFrequente(g.tipi) ?? "bulbose"); base = "famiglia"; }
  else if (FELCI.has(g.famiglia)) { tipo = "felci"; base = "famiglia"; }
  else if (CONIFERE.has(g.famiglia)) { tipo = "conifere"; base = "famiglia"; }
  else if (FAMIGLIE[g.famiglia]) { tipo = FAMIGLIE[g.famiglia]; base = "famiglia"; }
  else if (g.tipi.size) { tipo = piuFrequente(g.tipi); base = "wcvp"; }
  else if (famiglie.has(g.famiglia)) { tipo = piuFrequente(famiglie.get(g.famiglia)); base = "famiglia-maggioranza"; }
  else { tipo = "universale"; base = "nessun-dato"; }
  indice[genere] = [tipo, base];
  conteggio[base] = (conteggio[base] ?? 0) + 1;
}
// Nomi vecchi o sinonimi ancora molto usati, che WCVP non ha tra i generi accettati (decisione dell'utente del 2026-12-02)
const SINONIMI = { Hylocereus: "cactus", Trichocereus: "cactus", Lobivia: "cactus", Notocactus: "cactus", Sulcorebutia: "cactus", Zygocactus: "cactus", Chamaecereus: "cactus", Echinofossulocactus: "cactus", Neoporteria: "cactus", Hamatocactus: "cactus", Wilcoxia: "cactus", Heliocereus: "cactus", Nopalxochia: "cactus", Dolichothele: "cactus", Ancistrocactus: "cactus", Neochilenia: "cactus", Pilocereus: "cactus", Brasilicactus: "cactus", Eriocactus: "cactus", Wigginsia: "cactus", Seticereus: "cactus", Pellaea: "felci", Matteuccia: "felci", Ceterach: "felci", Phyllitis: "felci", Cuprocyparis: "conifere", Cupressocyparis: "conifere", Hesperotropsis: "conifere", Pseudananas: "bromelie", Ursulaea: "bromelie", Streptocalyx: "bromelie", Pennisetum: "graminacee", Uncinia: "graminacee", Rhynchelytrum: "graminacee", Vetiveria: "graminacee", Sinarundinaria: "graminacee", Ammophila: "graminacee", Spartina: "graminacee", Eichhornia: "acquatiche", Jussiaea: "acquatiche", Anacharis: "acquatiche", Egeria: "acquatiche", Limnobium: "acquatiche", Peplis: "acquatiche", Saintpaulia: "foglia-tropicale", Sansevieria: "foglia-tropicale", Poncirus: "agrumi", Schedonorus: "graminacee", Gaura: "erbacee-perenni", Lychnis: "erbacee-perenni", Centranthus: "erbacee-perenni", Pratia: "erbacee-perenni" };
for (const [g, tipo] of Object.entries(SINONIMI)) if (!indice[g]) { indice[g] = [tipo, "manuale"]; conteggio.manuale = (conteggio.manuale ?? 0) + 1; }

const uscita = {
  fonte: "WCVP — World Checklist of Vascular Plants, Royal Botanic Gardens, Kew (CC BY 4.0), versione del 2026-06-04",
  generato: new Date().toISOString().slice(0, 10),
  nota: "genere → [tipo, base]; base: manuale | famiglia | wcvp | famiglia-maggioranza | nessun-dato. Eccezioni per specie in 'specie'.",
  specie: SPECIE,
  generi: indice,
};
const dest = path.join(root, "src/data/tipo-per-genere.json");
writeFileSync(dest, JSON.stringify(uscita));
console.log("generi:", Object.keys(indice).length, "· basi:", JSON.stringify(conteggio));
