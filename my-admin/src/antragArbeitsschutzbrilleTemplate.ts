// Antrag des Arbeitgebers auf Versorgung eines Beschäftigten mit einer
// Arbeitsschutzbrille (Kategorie "Antrag Arbeitsschutzbrille").
// Automatisch übernommen: Name, Vorname, Geburtsdatum und Kontaktdaten der
// Kundin/des Kunden (= beschäftigte Person), Refraktionswerte samt PD aus dem
// Auftrag und das Datum. Firma, Gefährdung, Ausführung und Kosten werden in
// der Vorschau eingetippt bzw. angekreuzt; gedruckt wird der Stand der
// Vorschau. Stempel und Unterschrift des Optikers kommen aus den Einstellungen.
import dayjs from "dayjs";
import type {
  DocumentMergeEntities,
  MergeSource,
} from "./documentTemplateEngine";
import { RECHNUNG_ABSENDER, escapeHtml } from "./rechnungTemplate";
import { formatDatum, formatWert, text } from "./werkstattauftragTemplate";
import {
  type BetriebBilder,
  betriebBilder,
  bildUrl,
} from "./betriebBilderCache";
import { KAESTCHEN_STYLES, kaestchen } from "./formularVorschlaege";

export type AntragArbeitsschutzbrilleDaten = {
  entities: DocumentMergeEntities;
  // Stempel/Unterschrift; ohne Angabe die privat gespeicherten Bilder
  bilder?: BetriebBilder;
};

const e = escapeHtml;

const eingabe = (wert = "", hinweis = "") =>
  `<span class="eingabe" contenteditable="true" data-hinweis="${e(hinweis)}">${e(wert)}</span>`;

const wahl = (beschriftung: string, angekreuzt = false) =>
  `<label class="wahl">${kaestchen(angekreuzt)}${e(beschriftung)}</label>`;

const zeile = (label: string, inhalt: string) =>
  `<tr><th>${e(label)}</th><td>${inhalt}</td></tr>`;

export const GEFAEHRDUNGEN = [
  "Splitter, Späne, Partikel (mechanisch)",
  "Staub",
  "Chemikalien, Spritzer, Flüssigkeiten",
  "Schweiß-, UV- oder Laserstrahlung",
  "Hitze, Funken, Schmelzspritzer",
  "Blendung",
] as const;

export const BRILLENARTEN = [
  "Korbbrille / Vollsichtbrille",
  "Schutzbrille mit Seitenschutz",
  "Überbrille (über vorhandener Brille zu tragen)",
  "Schutzfassung nach Beratung",
] as const;

export const GLAS_AUSFUEHRUNGEN = [
  "Polycarbonat (hohe Schlagfestigkeit)",
  "Gehärtetes Glas",
  "Entspiegelung",
  "Kratzfest / Antibeschlag",
] as const;

const hatWerte = (g?: MergeSource): boolean =>
  ["Sph", "Cyl", "Add"].some((f) => {
    const v = g?.[f];
    return v !== null && v !== undefined && v !== "" && Number(v) !== 0;
  });

const glasZeile = (auge: string, g?: MergeSource) => {
  const cyl = Number(g?.Cyl);
  const pr = Number(g?.Pr);
  const zellen = [
    formatWert(g?.Sph, "dioptrie"),
    cyl ? formatWert(g?.Cyl, "dioptrie") : "",
    cyl ? formatWert(g?.A, "achse") : "",
    Number(g?.Add) ? formatWert(g?.Add, "dioptrie") : "",
    pr ? formatWert(g?.Pr, "zwei") : "",
    pr ? formatWert(g?.B, "achse") : "",
  ];
  return `<tr><th>${auge}</th>${zellen.map((z) => `<td>${e(z)}</td>`).join("")}</tr>`;
};

export const buildAntragArbeitsschutzbrilleBodyHtml = ({
  entities,
  bilder = betriebBilder(),
}: AntragArbeitsschutzbrilleDaten): string => {
  const k: Record<string, unknown> = entities.kunde ?? {};
  const name = [text(k.Nachname), text(k.Vorname)].filter(Boolean).join(", ");
  const kontakt = [text(k.Handy) || text(k.TelefonnummerPrivat), text(k.Email)]
    .filter(Boolean)
    .join(" / ");
  const korrektion =
    hatWerte(entities.glasRechts) || hatWerte(entities.glasLinks);
  const stempel = bildUrl(bilder.stempel);
  const unterschrift = bildUrl(bilder.unterschrift);
  const a = RECHNUNG_ABSENDER;

  return `
<div class="seite">
  <div class="kopfzeile">
    <b>${e(a.firma)}</b> / ${e(a.marke)} &middot; ${e(a.strasseLang)}, ${e(a.plz)} ${e(a.ort)} &middot; Tel. ${e(a.telefon)} &middot; ${e(a.email)}
  </div>

  <h1>Antrag auf Versorgung mit Arbeitsschutzbrille</h1>
  <div class="untertitel">Antrag des Arbeitgebers auf Anfertigung einer Arbeitsschutzbrille (mit oder ohne Sehstärke)</div>

  <h2>1. Antragstellender Betrieb (Arbeitgeber)</h2>
  <table class="felder">
    ${zeile("Firma", eingabe("", "Firma"))}
    ${zeile("Ansprechpartner/in", eingabe("", "Name, Telefon, E-Mail"))}
    ${zeile("Anschrift", eingabe("", "Straße, PLZ, Ort"))}
    ${zeile("Rechnungsanschrift", eingabe("", "falls abweichend"))}
    ${zeile("Kostenstelle / Bestellnr.", eingabe("", "optional"))}
  </table>

  <h2>2. Beschäftigte Person</h2>
  <table class="felder">
    ${zeile("Name, Vorname", eingabe(name, "Name, Vorname"))}
    ${zeile("Geburtsdatum", eingabe(formatDatum(k.Geburtsdatum), "TT.MM.JJJJ"))}
    ${zeile("Abteilung / Tätigkeit", eingabe("", "Arbeitsplatz, Tätigkeit"))}
    ${zeile("Telefon / E-Mail", eingabe(kontakt, "für Terminabsprache"))}
  </table>

  <h2>3. Arbeitsplatz und Gefährdung</h2>
  <div class="auswahl">
    ${GEFAEHRDUNGEN.map((g) => wahl(g)).join("")}
    <label class="wahl">${kaestchen(false)}Sonstiges: ${eingabe("", "Gefährdung")}</label>
  </div>
  <div class="auswahl zeile2">
    <span>Gefährdungsbeurteilung liegt vor:</span>
    ${wahl("ja")}${wahl("nein")}
    <span>Schutzstufe: ${eingabe("", "falls bekannt")}</span>
  </div>

  <h2>4. Sehstärke</h2>
  <div class="auswahl zeile2">
    ${wahl("Plan-Schutzbrille (ohne Sehstärke)", !korrektion)}
    ${wahl("Korrektions-Schutzbrille (mit Sehstärke)", korrektion)}
  </div>
  <table class="werte">
    <tr><th></th><th>Sph</th><th>Cyl</th><th>Achse</th><th>Add</th><th>Prisma</th><th>Basis</th></tr>
    ${glasZeile("Rechts", entities.glasRechts)}
    ${glasZeile("Links", entities.glasLinks)}
  </table>
  <div class="auswahl zeile2">
    <span>PD: ${eingabe(formatWert(entities.glasRechts?.PD, "frei"), "mm")} mm</span>
    ${wahl("Einstärken")}${wahl("Gleitsicht")}${wahl("Arbeitsplatz-/Nahkomfort")}
  </div>
  <div class="auswahl zeile2">
    ${wahl("Verordnung / Werte liegen bei")}${wahl("Sehtest durch Augenoptik Ulm gewünscht")}
  </div>

  <h2>5. Gewünschte Ausführung</h2>
  <div class="spalten">
    <div>
      <b>Brillenart</b>
      ${BRILLENARTEN.map((g) => wahl(g)).join("")}
    </div>
    <div>
      <b>Gläser / Beschichtung</b>
      ${GLAS_AUSFUEHRUNGEN.map((g) => wahl(g)).join("")}
      <label class="wahl">${kaestchen(false)}Tönung / Filter: ${eingabe("", "")}</label>
    </div>
  </div>
  <div class="klein">Kennzeichnung nach DIN EN 166 (bei Bedarf weitere Filternormen, z. B. EN 169 / EN 170 / EN 172).</div>
  <div class="zeile2">Besondere Wünsche: ${eingabe("", "Hinweise")}</div>

  <h2>6. Kostenübernahme</h2>
  <p class="klein">Der Betrieb übernimmt die Kosten der Arbeitsschutzbrille einschließlich Sehstärkenbestimmung und Anpassung (§ 3 Abs. 3 ArbSchG).</p>
  <div class="auswahl zeile2">
    ${wahl("Rechnung an den Betrieb", true)}${wahl("Kostenvoranschlag vorab")}
    <span>Obergrenze: ${eingabe("", "€")} € je Brille</span>
  </div>
  <div class="auswahl zeile2">
    <span>Anzahl Brillen: ${eingabe("1", "")}</span>
    <span>Liefertermin: ${eingabe("", "TT.MM.JJJJ")}</span>
  </div>

  <h2>7. Bestätigung</h2>
  <p class="klein">Hiermit beantragt der Betrieb die Versorgung der oben genannten Person mit einer Arbeitsschutzbrille und bestätigt die Kostenübernahme.</p>
  <div class="unterschriften">
    <div class="feld">
      <div class="leer"></div>
      <div class="linie">Ort, Datum, Unterschrift und Stempel des Betriebs</div>
    </div>
    <div class="feld">
      <div class="leer"></div>
      <div class="linie">Datum, Unterschrift der beschäftigten Person</div>
    </div>
    <div class="feld">
      <div class="stempelfeld">${
        unterschrift
          ? `<img class="unterschrift-bild" src="${unterschrift}" alt="" />`
          : ""
      }${stempel ? `<img class="stempel-bild" src="${stempel}" alt="" />` : ""}</div>
      <div class="linie">${e(dayjs().format("DD.MM.YYYY"))}, Unterschrift &amp; Stempel des Optikers</div>
    </div>
  </div>
</div>`;
};

const STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Carlito, Calibri, "Segoe UI", Arial, sans-serif; color: #222; font-size: 9.5pt; line-height: 1.25; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .seite { position: relative; width: 210mm; height: 296mm; overflow: hidden; padding: 10mm 16mm 6mm 16mm; background: #fff; }
  .kopfzeile { font-size: 8.5pt; border-bottom: 0.25mm solid #333; padding-bottom: 1.5mm; margin-bottom: 3mm; }
  h1 { font-size: 15pt; margin: 0; }
  .untertitel { font-size: 9pt; margin-bottom: 3mm; color: #444; }
  h2 { font-size: 10.5pt; margin: 2.6mm 0 1mm; padding: 0.4mm 2mm; background: #e8eef6; }
  table { width: 100%; border-collapse: collapse; }
  .felder th { width: 44mm; text-align: left; font-weight: normal; padding: 0.3mm 2mm; border: 0.2mm solid #999; }
  .felder td { padding: 0.3mm 2mm; border: 0.2mm solid #999; }
  .werte th, .werte td { border: 0.2mm solid #999; padding: 0.3mm 2mm; text-align: center; min-width: 14mm; height: 5mm; }
  .werte th:first-child { text-align: left; width: 22mm; }
  .auswahl { display: flex; flex-wrap: wrap; gap: 0.8mm 6mm; }
  .auswahl .wahl { width: 80mm; }
  .auswahl.zeile2 .wahl { width: auto; }
  .zeile2 { margin-top: 1mm; }
  .wahl { display: flex; align-items: center; gap: 1.8mm; }
  .spalten { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
  .spalten b { display: block; margin-bottom: 0.8mm; }
  .klein { font-size: 8.5pt; margin: 1mm 0; }
  .kaestchen { width: 3.6mm; height: 3.6mm; margin: 0; flex: none; border: 0.3mm solid #333; border-radius: 0.5mm; }
  .eingabe { display: inline-block; outline: none; min-width: 18mm; font-family: "Courier New", Courier, monospace; font-weight: bold; font-size: 9.5pt; color: #333; border-bottom: 0.2mm solid #777; white-space: pre-wrap; }
  .felder .eingabe { display: block; border-bottom: 0; min-height: 1.3em; }
  .unterschriften { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 7mm; margin-top: 1mm; }
  .leer, .stempelfeld { position: relative; height: 18mm; }
  .unterschrift-bild { position: absolute; left: 2mm; bottom: 0; height: 12mm; max-width: 30mm; object-fit: contain; }
  .stempel-bild { position: absolute; left: 24mm; bottom: -1mm; height: 17mm; max-width: 40mm; object-fit: contain; }
  .linie { border-top: 0.25mm solid #333; padding-top: 1mm; font-size: 8pt; }
  ${KAESTCHEN_STYLES}
`;

const PREVIEW_STYLES = `
  @media screen {
    .eingabe { background: #f3f8ff; border-radius: 2px; cursor: text; border-bottom: 0; }
    .eingabe:focus { background: #e3efff; }
    .eingabe:empty::before { content: attr(data-hinweis); color: #9aa8bb; font-style: italic; font-weight: normal; }
  }
`;

const html = (inhalt: string, extra: string) => `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8" />
<title>Antrag Arbeitsschutzbrille</title>
<style>
  ${STYLES}
  ${extra}
  @page { size: A4; margin: 0; }
</style>
</head>
<body>
${inhalt}
</body>
</html>`;

export const buildAntragArbeitsschutzbrillePrintHtml = (
  daten: AntragArbeitsschutzbrilleDaten,
): string => html(buildAntragArbeitsschutzbrilleBodyHtml(daten), "");

export const buildAntragArbeitsschutzbrillePreviewHtml = (
  daten: AntragArbeitsschutzbrilleDaten,
): string =>
  html(
    buildAntragArbeitsschutzbrilleBodyHtml(daten),
    `${PREVIEW_STYLES}
  html { background: #eee; }
  .seite { margin: 12px auto; box-shadow: 0 1px 6px rgba(0, 0, 0, 0.2); }
  @media print { html { background: none; } .seite { margin: 0; box-shadow: none; } }`,
  );
