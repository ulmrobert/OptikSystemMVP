import dayjs from "dayjs";
import { anredeGruss } from "./aufgabenRegeln";
import {
  RECHNUNG_ABSENDER,
  escapeHtml as e,
  type Absender,
} from "./rechnungTemplate";
import { formatWert } from "./werkstattauftragTemplate";

/*
 * Brillenpass fürs Handy: eine Karte im Handyformat (Bild, wird in WhatsApp
 * direkt angezeigt) mit den Werten R/L der Brille - plus dieselben Werte als
 * Text für SMS/E-Mail.
 */

type Datensatz = Record<string, unknown>;

export type BrillenpassDaten = {
  brille: Datensatz;
  kunde?: Datensatz;
  glasRechts?: Datensatz;
  glasLinks?: Datensatz;
};

// Breite der Karte in CSS-Pixeln (als PNG doppelt so groß)
export const BRILLENPASS_BREITE = 420;

const WERTE = [
  { feld: "Sph", titel: "Sph", format: "dioptrie" },
  { feld: "Cyl", titel: "Cyl", format: "dioptrie" },
  { feld: "A", titel: "Achse", format: "achse" },
  { feld: "Add", titel: "Add", format: "dioptrie" },
  { feld: "Pr", titel: "Prisma", format: "zwei" },
  { feld: "B", titel: "Basis", format: "achse" },
] as const;

const text = (wert: unknown) =>
  wert === null || wert === undefined ? "" : String(wert).trim();

type Format = Parameters<typeof formatWert>[1];

const wert = (glas: Datensatz | undefined, feld: string, format: Format) =>
  glas ? formatWert(glas[feld], format) : "";

const datum = (wert: unknown) =>
  wert ? dayjs(String(wert)).format("DD.MM.YYYY") : "";

const kundeName = (kunde?: Datensatz) =>
  [text(kunde?.Anrede), text(kunde?.Vorname), text(kunde?.Nachname)]
    .filter((t) => t && !/^keine angabe$/i.test(t))
    .join(" ");

const mitEinheit = (v: string, einheit: string) => (v ? `${v}${einheit}` : "");

export const brillenpassHtml = (
  d: BrillenpassDaten,
  absender: Absender = RECHNUNG_ABSENDER,
) => {
  const w = (glas: Datensatz | undefined, feld: string, format: Format) =>
    wert(glas, feld, format);
  const hatAdd = [d.glasRechts, d.glasLinks].some(
    (g) => w(g, "Add", "dioptrie") !== "",
  );
  const ferne = (seite: "rechts" | "links", glas?: Datensatz) => `<tr>
        <td class="s">${seite}</td>
        <td>${e(w(glas, "Sph", "dioptrie"))}</td>
        <td>${e(w(glas, "Cyl", "dioptrie"))}</td>
        <td>${e(mitEinheit(w(glas, "A", "achse"), "°"))}</td>
        <td>${e(mitEinheit(w(glas, "Pr", "zwei"), " cm/m"))}</td>
        <td>${e(mitEinheit(w(glas, "B", "achse"), "°"))}</td></tr>`;
  const addition = (seite: "rechts" | "links", glas?: Datensatz) => `<tr>
        <td class="s">${seite}</td>
        <td>${e(w(glas, "Add", "dioptrie"))}</td><td></td><td></td><td></td><td></td></tr>`;
  const pd = (glas?: Datensatz) => e(w(glas, "PD", "frei"));
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; width: ${BRILLENPASS_BREITE}px; font-family: Arial, Helvetica, sans-serif; color: #3b4d63; background: #fff; }
  .pass { margin: 12px; border-radius: 22px; overflow: hidden; border: 1px solid #d3d9e1; background: #e8ebf0; box-shadow: 0 2px 8px rgba(60,80,110,.18); }
  .kopf { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px 6px; }
  .titel { font-size: 29px; font-weight: 800; color: #5d7088; letter-spacing: 0.01em; }
  .kopf svg { width: 84px; height: 34px; }
  .strich { height: 2px; background: #6d7e93; margin: 0 16px 10px; }
  .zeile { display: flex; gap: 10px; padding: 0 16px 12px; }
  .label { background: #6d7e93; color: #fff; font-size: 12px; font-weight: 700; padding: 6px 8px; letter-spacing: 0.03em; }
  .feld { background: #fff; font-style: italic; font-size: 13px; padding: 6px 8px; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .halb { display: flex; flex: 1; min-width: 0; }
  .band { background: #6d7e93; color: #fff; font-size: 16px; font-weight: 800; padding: 6px 10px; margin: 0 16px; }
  .daten { padding: 0 16px 14px; }
  table { width: 100%; border-collapse: separate; border-spacing: 2px; font-size: 13px; }
  th { background: #aab6c4; color: #fff; font-size: 11px; font-weight: 700; padding: 5px 2px; letter-spacing: 0.03em; }
  td { background: #fff; text-align: center; padding: 5px 2px; font-weight: 600; color: #3b4d63; }
  td.s { background: #fff; font-weight: 400; font-size: 12px; }
  th.g { background: #6d7e93; font-size: 12px; width: 52px; }
  .unten { display: flex; justify-content: space-between; align-items: stretch; gap: 8px; margin-top: 8px; }
  .datum { display: flex; flex: 1; }
  .datum .feld { font-style: normal; font-weight: 600; }
  .pd { display: flex; gap: 2px; }
  .pd .feld { flex: none; width: 46px; font-style: normal; font-weight: 600; }
  .fuss { border-top: 1px solid #d3d9e1; padding: 9px 16px 11px; font-size: 11px; color: #5d7088; line-height: 1.45; background: #e8ebf0; }
</style>
</head>
<body>
<div class="pass">
  <div class="kopf">
    <div class="titel">BRILLENPASS</div>
    <svg viewBox="0 0 84 34" fill="none" stroke="#a9b6c6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="32" height="24" rx="10" /><rect x="49" y="5" width="32" height="24" rx="10" /><path d="M35 13c5-4 9-4 14 0" /></svg>
  </div>
  <div class="strich"></div>
  <div class="zeile">
    <div class="halb" style="flex:1.2"><div class="label">NAME</div><div class="feld">${e(kundeName(d.kunde))}</div></div>
    <div class="halb" style="flex:1"><div class="label">KN/NDL</div><div class="feld" style="font-size:12px">Augenoptik Ulm</div></div>
  </div>
  <div class="band">BRILLENDATEN</div>
  <div class="daten">
    <table>
      <thead><tr><th></th><th>SEITE</th><th>SPH</th><th>CYL</th><th>ACHSE</th><th>PRISMA</th><th>BASIS</th></tr></thead>
      <tbody>
        <tr><th class="g" rowspan="2">FERNE</th>${ferne("rechts", d.glasRechts).replace(/^<tr>/, "")}
        ${ferne("links", d.glasLinks)}
        ${
          hatAdd
            ? `<tr><th class="g" rowspan="2">ADDITION</th>${addition("rechts", d.glasRechts).replace(/^<tr>/, "")}
        ${addition("links", d.glasLinks)}`
            : ""
        }
      </tbody>
    </table>
    <div class="unten">
      <div class="datum"><div class="label">DATUM</div><div class="feld">${e(datum(d.brille.Datum))}</div></div>
      <div class="pd"><div class="label">PD</div><div class="feld">R ${pd(d.glasRechts)}</div><div class="feld">L ${pd(d.glasLinks)}</div></div>
    </div>
  </div>
  <div class="fuss">
    Bei Verlust oder Bruch einfach diesen Pass vorzeigen.<br />
    ${e(absender.firma)} · ${e(absender.strasseLang)} · ${e(`${absender.plz} ${absender.ort}`)}<br />
    Tel. ${e(absender.telefon)} · ${e(absender.web)}
  </div>
</div>
</body>
</html>`;
};

// Werte als Text (SMS, E-Mail, Begleittext in WhatsApp)
export const brillenpassText = (
  d: BrillenpassDaten,
  absender: Absender = RECHNUNG_ABSENDER,
) => {
  const seite = (name: string, glas?: Datensatz) =>
    `${name}: ${
      WERTE.map((w) => [w.titel, wert(glas, w.feld, w.format)])
        .filter(([, v]) => v)
        .map(([t, v]) => `${t} ${v}`)
        .join(", ") || "–"
    }`;
  const zeilen = [
    `${anredeGruss(d.kunde)},`,
    "",
    `hier Ihr Brillenpass (Brille vom ${datum(d.brille.Datum)}${text(d.brille.BrillenArt) ? `, ${text(d.brille.BrillenArt)}` : ""}):`,
    seite("Rechts", d.glasRechts),
    seite("Links", d.glasLinks),
    "",
    "Bei Verlust oder Bruch einfach diesen Pass vorzeigen.",
    "",
    `Ihr Team von ${absender.firma}`,
  ];
  return zeilen.filter((z) => z !== null).join("\n");
};
