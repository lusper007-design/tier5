import type { Proposal } from "./types";

export const FARM_STEW_LOGO_URL =
  "https://vibe.filesafe.space/1793728712642148316/attachments/a0c0c51e-7876-4a39-93bb-046ac67307b2.png";

import { strToU8, zipSync } from "fflate";
import { getDict, type Locale } from "./i18n";

export function proposalSections(p: Proposal, locale: Locale = "en") {
  const d = getDict(locale);
  const row = (key: string, value: unknown) =>
    [d["wizard." + key] || key, String(value ?? "—")] as const;
  const section = (key: string, rows: ReturnType<typeof row>[]) => ({
    title: d["wizard." + key + ".title"]!,
    rows,
  });
  return [
    section("s1", [
      row("s1.organisation", p.implementingOrg),
      row("s1.reference", p.reference),
      row("s1.contactPerson", p.mainContact),
      row("s1.position", p.position),
      row("s1.phone", p.phone),
      row("s1.email", p.email),
    ]),
    section("s2", [
      row("s2.projectTitle", p.title),
      row("year", p.programmeYear),
      row("s2.startDate", p.startDate),
      row("s2.endDate", p.endDate),
      row("s2.description", p.description),
      row("s2.objectives", p.objectives),
    ]),
    section("s3", [
      row("s3.annualBudget", p.currency + " " + p.totalCost),
      row("s3.budgetPlan", p.budgetPlanFileName),
    ]),
    section(
      "s4",
      p.locations.flatMap((l) => [
        row("s4.community", l.community),
        row("s4.country", l.country),
        row("s4.district", l.district),
        row("s4.ta", l.localAuthority || l.traditionalAuthority),
        row("s4.lat", l.lat),
        row("s4.lng", l.lng),
        row("s4.communityDesc", l.description || "—"),
      ]),
    ),
    section("s5", [
      row("s5.objective", p.generalObjective),
      row("s5.population", p.targetPopulation),
    ]),
    section(
      "s6a",
      (p.communityAssessments ?? []).flatMap((a) => [
        row("s4.community", p.locations.find((l) => l.id === a.locationId)?.community),
        row("s6a.poverty", a.povertySituation),
        row("s6a.challenges", a.keyChallenges),
        row("s6a.selection", a.selectionJustification),
        row("s6a.intervention", a.interventionJustification),
        row("s6a.benefits", a.expectedBenefits),
      ]),
    ),
  ];
}
const escapeText = (s: string) =>
  s
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
function lines(p: Proposal, locale: Locale) {
  return [
    { heading: true, value: "Tier 5 · " + getDict(locale)["landing.formTitle"] },
    ...proposalSections(p, locale).flatMap((s) => [
      { heading: true, value: s.title },
      ...s.rows.map(([label, v]) => ({ heading: false, value: label + " — " + v })),
    ]),
  ];
}
export function exportProposalToPdf(p: Proposal, locale: Locale = "en") {
  const w = window.open("", "_blank");
  if (!w) {
    alert(getDict(locale)["wizard.popup"]);
    return;
  }
  w.document.open();
  w.document.write(
    '<!doctype html><meta charset="utf-8"><title>' +
      escapeText(p.reference) +
      "</title><style>body{font:11pt/1.45 Arial;margin:8mm;overflow-wrap:anywhere}h2{font-size:14pt;color:#166534;break-after:avoid}p{white-space:pre-wrap}</style>" +
      lines(p, locale)
        .map(({ heading, value }) =>
          heading ? "<h2>" + escapeText(value) + "</h2>" : "<p>" + escapeText(value) + "</p>",
        )
        .join(""),
  );
  w.document.close();
  w.focus();
  w.print();
}
export function wordBytes(p: Proposal, locale: Locale = "en") {
  const body = lines(p, locale)
    .map(
      ({ heading, value }) =>
        "<w:p><w:r><w:rPr>" +
        (heading ? '<w:b/><w:color w:val="166534"/><w:sz w:val="28"/>' : '<w:sz w:val="22"/>') +
        '</w:rPr><w:t xml:space="preserve">' +
        escapeText(value).replace(/\r?\n/g, '</w:t><w:br/><w:t xml:space="preserve">') +
        "</w:t></w:r></w:p>",
    )
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        body +
        "<w:sectPr/></w:body></w:document>",
    ),
  });
}
export function exportProposalToWord(p: Proposal, locale: Locale = "en") {
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(wordBytes(p, locale))], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = p.reference + "-Tier5.docx";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
