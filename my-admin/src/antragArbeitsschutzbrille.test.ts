import { describe, expect, it } from "vitest";
import {
  buildAntragArbeitsschutzbrillePreviewHtml,
  buildAntragArbeitsschutzbrillePrintHtml,
} from "./antragArbeitsschutzbrilleTemplate";

const entities = {
  kunde: { Nachname: "Mustermann", Vorname: "Max", Geburtsdatum: "1980-05-17" },
  glasRechts: { Sph: 1.25, Cyl: -0.5, A: 90 },
  glasLinks: { Sph: 1, Cyl: 0 },
} as never;

describe("Antrag Arbeitsschutzbrille", () => {
  const html = buildAntragArbeitsschutzbrillePrintHtml({
    entities,
    bilder: {},
  });

  it("übernimmt Name und Geburtsdatum", () => {
    expect(html).toContain("Mustermann, Max");
    expect(html).toContain("17.05.1980");
  });

  it("enthält die festen Texte", () => {
    expect(html).toContain("Antrag auf Versorgung mit Arbeitsschutzbrille");
    expect(html).toContain("DIN EN 166");
    expect(html).toContain("§ 3 Abs. 3 ArbSchG");
    expect(html).toContain("Rechnung an den Betrieb");
  });

  it("kreuzt bei Sehstärke die Korrektions-Schutzbrille vor", () => {
    expect(html).toMatch(
      /Korrektions-Schutzbrille|<input type="checkbox" class="kaestchen" checked \/>Korrektions/,
    );
    expect(html).toMatch(
      /checked \/>Korrektions-Schutzbrille \(mit Sehstärke\)/,
    );
  });

  it("kreuzt ohne Werte die Plan-Schutzbrille vor", () => {
    const plan = buildAntragArbeitsschutzbrillePrintHtml({
      entities: { kunde: {} } as never,
      bilder: {},
    });
    expect(plan).toMatch(/checked \/>Plan-Schutzbrille/);
  });

  it("Vorschau enthält bearbeitbare Felder", () => {
    const vorschau = buildAntragArbeitsschutzbrillePreviewHtml({
      entities,
      bilder: {},
    });
    expect(vorschau).toContain('contenteditable="true"');
  });
});
