import type { Proposal, ProjectLocation } from "@/lib/types";

export interface ProposalFormState {
  programmeYear: number;
  title: string;
  reference: string;
  organisation: string;
  contactPerson: string;
  contactPosition: string;
  contactPhone: string;
  contactEmail: string;
  description: string;
  objectives: string;
  startDate: string; // YYYY-MM-DD (full date including day & month)
  endDate: string; // YYYY-MM-DD (full date including day & month)
  startYear: number;
  endYear: number;
  currency: string;
  totalCost: number; // legacy — kept for backward compatibility
  annualBudget: number | ""; // one-year annual programme budget (empty string when unentered)
  year1Budget: number; // legacy — preserved for historical records
  year2Budget: number; // legacy — preserved for historical records
  year3Budget: number; // legacy — preserved for historical records
  fundingRequirements: string; // legacy — preserved, no longer collected
  budgetPlanFileName: string; // Budget Implementation Plan attachment
  budgetPlanFileUrl: string;
  budgetPlanFileSize: number;
  locations: ProjectLocation[];
  targetPopulation: string;
  generalObjective: string;
  // Community Needs Assessment & Financial Intervention Justification (per community)
  communityAssessments: CommunityAssessment[];
  // Section acknowledgements — applicant must check each before continuing
  acknowledgements: Record<number, boolean>;
}

export interface CommunityAssessment {
  locationId: string;
  povertySituation: string;
  keyChallenges: string;
  selectionJustification: string;
  interventionJustification: string;
  expectedBenefits: string;
}

// Maximum character limits by field category.
export const CHAR_LIMITS = {
  names: 150,
  shortDescription: 500,
  communityChallenges: 1000,
  programmeDescription: 2000,
  povertyAssessment: 2000,
  interventionJustification: 2000,
  expectedBenefits: 1500,
  additionalComments: 1000,
} as const;

// A reusable live character counter helper.
export function charCount(value: string | undefined): number {
  return (value ?? "").length;
}

export function withinLimit(value: string | undefined, limit: number): boolean {
  return charCount(value) <= limit;
}

// Sanitize numeric inputs: reject negative values, allow zero & positive.
export function sanitizeBudget(value: number): number {
  if (Number.isNaN(value) || value < 0) return 0;
  return value;
}

export function isWithinOneYear(start: string, end: string) {
  const valid = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0, 10) === v;
  if (!valid(start) || !valid(end) || start > end) return false;
  const anniversary = new Date(start);
  anniversary.setUTCFullYear(anniversary.getUTCFullYear() + 1);
  return Date.parse(end) < anniversary.getTime();
}
export function partnerKey(name: string) {
  return name
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]/gu, "");
}
export function validPoint(lat: number, lng: number) {
  return (
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  );
}
export function buildProposalFromState(state: ProposalFormState): Proposal {
  const amount = Number(state.annualBudget);
  const year = state.programmeYear;
  const target = () => ({
    registeredHouseholds: 0,
    certifiedHouseholds: 0,
    registeredCommunities: 0,
    certifiedCommunities: 0,
  });
  return {
    programmeYear: year,
    acknowledgements: state.acknowledgements,
    id: `prop_${Math.random().toString(36).slice(2, 9)}`,
    reference: state.reference,
    tier: "TIER 5 - Boots on the Ground",
    country: state.locations[0]?.country ?? "Malawi",
    implementingOrg: state.organisation,
    organisation: state.organisation,
    mainContact: state.contactPerson,
    contactPerson: state.contactPerson,
    position: state.contactPosition,
    contactPosition: state.contactPosition,
    phone: state.contactPhone,
    contactPhone: state.contactPhone,
    email: state.contactEmail,
    contactEmail: state.contactEmail,
    title: state.title,
    description: state.description,
    objectives: state.objectives,
    startDate: state.startDate || `${state.startYear || new Date().getUTCFullYear()}-01-01`,
    endDate: state.endDate || `${state.endYear || new Date().getUTCFullYear()}-12-31`,
    startYear: state.startDate
      ? new Date(state.startDate).getUTCFullYear() || state.startYear
      : state.startYear,
    endYear: state.endDate
      ? new Date(state.endDate).getUTCFullYear() || state.endYear
      : state.endYear,
    currency: state.currency,
    totalCost: Number(state.annualBudget) || 0,
    annualBudget: Number(state.annualBudget) || 0,
    year1Budget: year === 1 ? amount : 0,
    year2Budget: year === 2 ? amount : 0,
    year3Budget: year === 3 ? amount : 0,
    fundingRequirements: "",
    budgetPlanFileName: state.budgetPlanFileName,
    budgetPlanFileUrl: state.budgetPlanFileUrl,
    budgetPlanFileSize: state.budgetPlanFileSize,
    locations: state.locations.map((l) => ({ ...l, year })),
    targets: [target(), target(), target()],
    targetPopulation: state.targetPopulation,
    generalObjective: state.generalObjective,
    demographics: "",
    locationDescription: "",
    povertySituation: "",
    justification: "",
    cycleYear1: "",
    cycleYear2: "",
    cycleYear3: "",
    outcomes: [],
    outputs: [],
    activities: [],
    methodology: [],
    orgStructure: "",
    budget: [
      {
        id: "annual",
        category: "Annual budget",
        description: state.title,
        year1: year === 1 ? amount : 0,
        year2: year === 2 ? amount : 0,
        year3: year === 3 ? amount : 0,
        expenditure: 0,
      },
    ],
    appendices: [],
    status: "Submitted for review",
    approvalHistory: [
      {
        id: `apv_1`,
        status: "Submitted for review",
        by: state.contactPerson || "Applicant",
        comment: "Submitted via online proposal portal.",
        at: new Date().toISOString(),
      },
    ],
    createdBy: state.contactPerson || "Applicant",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    communityAssessments: state.communityAssessments ?? [],
    submittedAt: undefined as string | undefined,
  };
}
