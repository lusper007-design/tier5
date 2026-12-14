import { test, expect } from "bun:test";
import { unzipSync, strFromU8 } from "fflate";
import {
  partnerKey,
  validPoint,
  isWithinOneYear,
  buildProposalFromState,
} from "../src/lib/proposal-form-helpers";
import { submission } from "../src/lib/annual-validation";
import { wordBytes, proposalSections } from "../src/lib/export-document";
const f = {
  programmeYear: 2,
  organisation: "Test Union",
  reference: "T1",
  contactPerson: "A",
  contactPosition: "Manager",
  contactEmail: "a@example.org",
  contactPhone: "123",
  title: "A & B",
  description: "Annual work",
  objectives: "Grow",
  startDate: "2028-01-01",
  endDate: "2028-12-31",
  annualBudget: 100,
  currency: "USD",
  budgetPlanFileName: "plan.pdf",
  budgetPlanFileUrl: "example",
  budgetPlanFileSize: 20,
  locations: [
    {
      id: "a",
      community: "Village",
      country: "Malawi",
      district: "A",
      localAuthority: "B",
      traditionalAuthority: "B",
      year: 2,
      lat: 0,
      lng: -20,
    },
  ],
  generalObjective: "Test",
  targetPopulation: "Residents",
  communityAssessments: [
    {
      locationId: "a",
      povertySituation: "Drought",
      keyChallenges: "Water",
      selectionJustification: "Need",
      interventionJustification: "Water & wells",
      expectedBenefits: "Clean water",
    },
  ],
  acknowledgements: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true },
  startYear: 2028,
  endYear: 2028,
  totalCost: 0,
  year1Budget: 0,
  year2Budget: 0,
  year3Budget: 0,
  fundingRequirements: "",
};
test("full review and acknowledged sections required", () => {
  expect(submission.safeParse({ form: f, confirmed: true }).success).toBe(true);
  expect(submission.safeParse({ form: f, confirmed: false }).success).toBe(false);
  for (const change of [
    { acknowledgements: {} },
    { programmeYear: 4 },
    { contactPerson: "a".repeat(151) },
    { budgetPlanFileUrl: "" },
    { annualBudget: 0 },
    { communityAssessments: [] },
    { locations: [...f.locations, { ...f.locations[0], id: "b" }] },
    { locations: [{ ...f.locations[0], localAuthority: "" }] },
    { communityAssessments: [{ ...f.communityAssessments[0], interventionJustification: " " }] },
  ])
    expect(submission.safeParse({ form: { ...f, ...change }, confirmed: true }).success).toBe(
      false,
    );
});
test("annual boundary includes leap days and rejects invalid dates", () => {
  expect(isWithinOneYear(f.startDate, f.endDate)).toBe(true);
  expect(isWithinOneYear(f.startDate, "2029-01-01")).toBe(false);
  expect(isWithinOneYear("2026-02-29", "2026-03-01")).toBe(false);
  expect(isWithinOneYear("2026-06-01", "2027-05-31")).toBe(true);
});
test("one annual amount in only the selected year", () => {
  const p = buildProposalFromState(f);
  expect([p.year1Budget, p.year2Budget, p.year3Budget, p.totalCost]).toEqual([0, 100, 0, 100]);
});
test("normalise partner names and validate coordinates including zero", () => {
  expect(partnerKey(" Test-UNION. ")).toBe(partnerKey(f.organisation));
  expect(validPoint(0, -20)).toBe(true);
  expect(validPoint(NaN, 0)).toBe(false);
  expect(validPoint(91, 1)).toBe(false);
  expect(validPoint(1, -181)).toBe(false);
});
test("English and French Word documents contain all six sections and real responses", () => {
  const p = buildProposalFromState(f);
  for (const lang of ["en", "fr"] as const) {
    const xml = strFromU8(unzipSync(wordBytes(p, lang))["word/document.xml"]!);
    expect(xml).toContain("Water &amp; wells");
    expect(xml).toContain("USD 100");
    expect(xml).toContain("plan.pdf");
    expect(xml).not.toContain("undefined");
    expect(xml).not.toContain("wizard.");
    for (const section of proposalSections(p, lang))
      expect(xml).toContain(section.title.replaceAll("&", "&amp;"));
    if (lang === "fr") expect(xml).toContain("FORMULAIRE DE SOUSCRIPTION AU PROGRAMME FARM STEW");
  }
});
