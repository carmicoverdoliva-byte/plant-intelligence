// Sceglie la scheda più precisa disponibile per una pianta riconosciuta (D13). SOLO SERVER.
// Oggi (R1) esistono le schede per TIPO DI PIANTA e le note di famiglia; specie e genere arriveranno con i blocchi.
import indice from "@/data/tipo-per-genere.json";
import famiglieDati from "@/data/schede/famiglie.json";
import foglia from "@/data/schede/tipi/foglia-tropicale.json";
import orchidee from "@/data/schede/tipi/orchidee.json";
import rampicanti from "@/data/schede/tipi/rampicanti-tropicali.json";
import succulente from "@/data/schede/tipi/succulente.json";
import mediterranee from "@/data/schede/tipi/aromatiche-mediterranee.json";
import orto from "@/data/schede/tipi/ortaggi-aromatiche.json";
import alberi from "@/data/schede/tipi/alberi-arbusti-tropicali.json";
import arbustiMed from "@/data/schede/tipi/arbusti-mediterranei.json";
import arbustiAcid from "@/data/schede/tipi/arbusti-acidofili.json";
import arbustiGiardino from "@/data/schede/tipi/arbusti.json";
import agrumi from "@/data/schede/tipi/agrumi.json";
import alberiMed from "@/data/schede/tipi/alberi-mediterranei.json";
import alberiFrutto from "@/data/schede/tipi/alberi-frutto.json";
import alberiOrnamentali from "@/data/schede/tipi/alberi-ornamentali.json";
import rampicantiEsterno from "@/data/schede/tipi/rampicanti.json";
import annuali from "@/data/schede/tipi/annuali.json";
import bulbose from "@/data/schede/tipi/bulbose.json";
import cactus from "@/data/schede/tipi/cactus.json";
import palme from "@/data/schede/tipi/palme.json";
import felci from "@/data/schede/tipi/felci.json";
import conifere from "@/data/schede/tipi/conifere.json";
import bromelie from "@/data/schede/tipi/bromelie.json";
import graminacee from "@/data/schede/tipi/graminacee.json";
import acquatiche from "@/data/schede/tipi/acquatiche.json";
import perenni from "@/data/schede/tipi/erbacee-perenni.json";
import universale from "@/data/schede/tipi/universale.json";
import { TIPI, type IdTipo } from "@/content/tipi-di-pianta";
import type { NotaFamiglia, SchedaCura } from "./tipi";

// Schede per tipo già scritte e verificate. Le altre si aggiungono qui, gruppo dopo gruppo.
const SCHEDE_TIPO: Partial<Record<IdTipo, SchedaCura>> = {
  orchidee: orchidee as SchedaCura,
  "foglia-tropicale": foglia as SchedaCura,
  "rampicanti-tropicali": rampicanti as SchedaCura,
  succulente: succulente as SchedaCura,
  "aromatiche-mediterranee": mediterranee as SchedaCura,
  "ortaggi-aromatiche": orto as SchedaCura,
  "alberi-arbusti-tropicali": alberi as SchedaCura,
  "arbusti-mediterranei": arbustiMed as SchedaCura,
  "arbusti-acidofili": arbustiAcid as SchedaCura,
  arbusti: arbustiGiardino as SchedaCura,
  agrumi: agrumi as SchedaCura,
  "alberi-mediterranei": alberiMed as SchedaCura,
  "alberi-frutto": alberiFrutto as SchedaCura,
  "alberi-ornamentali": alberiOrnamentali as SchedaCura,
  rampicanti: rampicantiEsterno as SchedaCura,
  annuali: annuali as SchedaCura,
  bulbose: bulbose as SchedaCura,
  cactus: cactus as SchedaCura,
  palme: palme as SchedaCura,
  felci: felci as SchedaCura,
  conifere: conifere as SchedaCura,
  bromelie: bromelie as SchedaCura,
  graminacee: graminacee as SchedaCura,
  acquatiche: acquatiche as SchedaCura,
  "erbacee-perenni": perenni as SchedaCura,
  universale: universale as SchedaCura,
};
const NOTE = new Map((famiglieDati as NotaFamiglia[]).map((n) => [n.famiglia, n]));
const INDICE = indice as unknown as { specie: Record<string, string>; generi: Record<string, [string, string]> };

export type BaseTipo = "manuale" | "famiglia" | "wcvp" | "famiglia-maggioranza" | "nessun-dato" | "genere-sconosciuto" | "per-famiglia";

// Ricerca per famiglia quando il genere non è nell'indice (decisione dell'utente del 2026-12-02): SOLO un elenco chiuso di
// famiglie in cui tutti i generi dell'indice hanno lo stesso tipo (controllato con WCVP). Le famiglie con generi sparsi in
// più tipi (orchidee, aracee, gesneriacee, begonie, marante…) non ci sono: lì un genere sconosciuto resta "universale".
// Le famiglie di felci che WCVP non usa (es. Dryopteridaceae, Nephrolepidaceae) ci sono perché sono felci per definizione.
const FAMIGLIE_PER_TIPO: Record<string, IdTipo> = {
  Cactaceae: "cactus",
  Arecaceae: "palme",
  Bromeliaceae: "bromelie",
  Poaceae: "graminacee", Cyperaceae: "graminacee", Juncaceae: "graminacee",
  Crassulaceae: "succulente", Aizoaceae: "succulente",
  Pinaceae: "conifere", Cupressaceae: "conifere", Taxaceae: "conifere", Araucariaceae: "conifere", Podocarpaceae: "conifere",
  Sciadopityaceae: "conifere", Cephalotaxaceae: "conifere",
  Polypodiaceae: "felci", Pteridaceae: "felci", Aspleniaceae: "felci", Dennstaedtiaceae: "felci", Osmundaceae: "felci",
  Cyatheaceae: "felci", Lindsaeaceae: "felci", Hymenophyllaceae: "felci", Gleicheniaceae: "felci", Schizaeaceae: "felci",
  Marattiaceae: "felci", Ophioglossaceae: "felci", Equisetaceae: "felci", Psilotaceae: "felci", Hypodematiaceae: "felci",
  Saccolomataceae: "felci", Matoniaceae: "felci", Dipteridaceae: "felci",
  Nephrolepidaceae: "felci", Dryopteridaceae: "felci", Athyriaceae: "felci", Blechnaceae: "felci", Davalliaceae: "felci",
  Dicksoniaceae: "felci", Thelypteridaceae: "felci", Woodsiaceae: "felci", Onocleaceae: "felci", Lygodiaceae: "felci",
  Cystopteridaceae: "felci", Tectariaceae: "felci", Lomariopsidaceae: "felci", Cibotiaceae: "felci", Anemiaceae: "felci",
  Nymphaeaceae: "acquatiche", Pontederiaceae: "acquatiche", Typhaceae: "acquatiche", Hydrocharitaceae: "acquatiche",
  Potamogetonaceae: "acquatiche", Alismataceae: "acquatiche", Nelumbonaceae: "acquatiche", Cabombaceae: "acquatiche",
  Ceratophyllaceae: "acquatiche",
  // 2026-12-16: felci d'acqua nelle acquatiche (decisione dell'utente)
  Salviniaceae: "acquatiche", Marsileaceae: "acquatiche",
  // 2026-12-16: restionacee nelle graminacee (decisione dell'utente)
  Restionaceae: "graminacee",
};

export interface SceltaScheda {
  livello: "tipo";
  tipo: IdTipo;
  nomeTipo: string;
  base: BaseTipo; // come abbiamo deciso il tipo (lo si dice all'utente)
  scheda: SchedaCura | null; // null = scheda di questo tipo ancora in preparazione
  notaFamiglia: NotaFamiglia | null;
}

/** La scheda del tipo vale per questo genere? (una scheda scritta a blocchi vale solo per i generi già coperti) */
const perQuestoGenere = (s: SchedaCura | undefined, genere: string) => (s && (!s.soloGeneri || s.soloGeneri.includes(genere)) ? s : null);

export function scegliScheda(specie: string, genere: string, famiglia?: string): SceltaScheda {
  let tipo: IdTipo = "universale";
  let base: BaseTipo = "genere-sconosciuto";
  const perSpecie = INDICE.specie[specie];
  const perGenere = INDICE.generi[genere];
  if (perSpecie && perSpecie in TIPI) {
    tipo = perSpecie as IdTipo;
    base = "manuale";
  } else if (perGenere && perGenere[0] in TIPI) {
    tipo = perGenere[0] as IdTipo;
    base = perGenere[1] as BaseTipo;
  } else if (famiglia && FAMIGLIE_PER_TIPO[famiglia]) {
    tipo = FAMIGLIE_PER_TIPO[famiglia];
    base = "per-famiglia";
  }
  return {
    livello: "tipo",
    tipo,
    nomeTipo: TIPI[tipo].nome,
    base,
    scheda: perQuestoGenere(SCHEDE_TIPO[tipo], genere),
    notaFamiglia: (famiglia && NOTE.get(famiglia)) || null,
  };
}
