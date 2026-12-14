// FARM STEW Program Management System — domain types

export type Role =
  | "Superadmin"
  | "System Administrator"
  | "Country Coordinator"
  | "Project Coordinator"
  | "Programme Officer"
  | "Monitoring and Evaluation Officer"
  | "Finance Officer"
  | "Field Trainer"
  | "Read-only Viewer"
  | "Applicant";

export const ALL_ROLES: Role[] = [
  "Superadmin",
  "System Administrator",
  "Country Coordinator",
  "Project Coordinator",
  "Programme Officer",
  "Monitoring and Evaluation Officer",
  "Finance Officer",
  "Field Trainer",
  "Read-only Viewer",
];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  country: string;
  phone?: string | undefined;
  position?: string | undefined;
  organization?: string | undefined;
  active: boolean;
  lastLogin?: string | undefined;
  createdAt: string;
  avatarColor?: string | undefined;
  temporaryPassword?: string | undefined;
  inviteSent?: boolean | undefined;
  invitedBy?: string | undefined;
  emailVerified?: boolean | undefined;
  verificationCode?: string | undefined;
}

export type ProposalStatus =
  | "Draft"
  | "Submitted for review"
  | "Under review"
  | "Revision requested"
  | "Approved"
  | "Rejected"
  | "Archived";

export interface ApprovalEvent {
  id: string;
  status: ProposalStatus;
  by: string;
  comment?: string;
  at: string;
}

export interface ProjectLocation {
  id: string;
  country: string;
  district: string;
  traditionalAuthority: string; // legacy field — kept for backward compat
  localAuthority?: string; // international-friendly administrative authority
  community: string;
  lat: number;
  lng: number;
  year: number; // 1, 2, or 3
  jurisdiction?: string;
  description?: string; // per-community socioeconomic context / justification
}

export interface CommunityAssessment {
  locationId: string;
  povertySituation: string;
  keyChallenges: string;
  selectionJustification: string;
  interventionJustification: string;
  expectedBenefits: string;
}

export interface AnnualTarget {
  registeredHouseholds: number;
  certifiedHouseholds: number;
  registeredCommunities: number;
  certifiedCommunities: number;
}

export interface ProgrammeOutput {
  id: string;
  name: string;
  pillar?:
    | "Fight Hunger"
    | "Prevent Disease"
    | "Alleviate Poverty"
    | "Restore Hope"
    | "Promote Self-reliance";
  description: string;
  targetBeneficiaries: number;
  annualTargets: [number, number, number];
  indicators: string;
  activities: string;
  responsible: string;
  progress: number; // 0 - 100
}

export interface ProgrammeOutcome {
  id: string;
  name: string;
  problem: string;
  intervention: string;
  expectedOutcome: string;
  indicators: string;
}

export interface Activity {
  id: string;
  title: string;
  responsible: string;
  startDate: string;
  endDate: string;
  budget: number;
  expectedResults: string;
  status: "Planned" | "In Progress" | "Completed" | "Delayed";
  year: number;
}

export interface BudgetItem {
  id: string;
  category: string;
  description: string;
  year1: number;
  year2: number;
  year3: number;
  expenditure: number;
}

export interface Appendix {
  id: string;
  label: string;
  fileName: string;
  uploadedAt: string;
}

export interface Proposal {
  programmeYear?: number;
  acknowledgements?: Record<number, boolean>;
  id: string;
  reference: string;
  tier: string; // e.g. "TIER 5 - Boots on the Ground"
  country: string;
  title: string;
  // Section 1: Organisation Information & Contacts (with backwards compatibility aliases)
  implementingOrg: string;
  organisation?: string;
  mainContact: string;
  contactPerson?: string;
  position: string;
  contactPosition?: string;
  phone: string;
  contactPhone?: string;
  email: string;
  contactEmail?: string;
  // Section 2: Project Information
  description: string;
  objectives: string;
  startYear?: number;
  endYear?: number;
  // Section 3: Summary of funds requested
  totalCost: number;
  year1Budget: number; // legacy — preserved for historical records
  year2Budget: number; // legacy — preserved for historical records
  year3Budget: number; // legacy — preserved for historical records
  annualBudget?: number; // NEW — one-year annual programme budget
  currency: string;
  fundingRequirements: string; // legacy — preserved for historical records
  budgetPlanFileName?: string; // NEW — Budget Implementation Plan attachment
  budgetPlanFileUrl?: string; // NEW — storage URL for the uploaded plan
  budgetPlanFileSize?: number; // NEW — bytes
  // Section 4: Time Period for the Project
  startDate: string;
  endDate: string;
  // Section 5: Project Location
  locations: ProjectLocation[];
  // Section 6: Summary of Estimated Communities and Households
  targets: [AnnualTarget, AnnualTarget, AnnualTarget];
  // Section 7: Context
  targetPopulation: string;
  demographics: string;
  locationDescription: string;
  povertySituation: string;
  justification: string;
  // Section 8: Program Cycle
  cycleYear1: string;
  cycleYear2: string;
  cycleYear3: string;
  // Section 9: General objective
  generalObjective: string;
  // Section 10: Program Outcomes
  outcomes: ProgrammeOutcome[];
  // Section 11: Program Outputs
  outputs: ProgrammeOutput[];
  // Community Needs Assessment & Financial Intervention Justification
  communityAssessments?: CommunityAssessment[];
  // Submitted timestamp
  submittedAt?: string | undefined;
  // Section 12: Activities & Implementation Plan
  activities: Activity[];
  implementationPlanLink?: string;
  // Section 13: Methodology
  methodology: string[];
  methodologyDetails?: {
    tot?: string;
    behaviorChange?: string;
    volunteerParticipation?: string;
    totalCommunityEngagement?: string;
    partnerOrganization?: string;
    monitoringEvaluation?: string;
    certifiedIncentives?: string;
    sketchMap?: string;
  };
  // Section 14: Organizational Structure
  orgStructure: string;
  // Section 15: Budget
  budget: BudgetItem[];
  // Section 16: Appendices
  appendices: Appendix[];
  // Workflow
  status: ProposalStatus;
  approvalHistory: ApprovalEvent[];
  createdBy: string;
  createdByUserId?: string; // authenticated applicant ownership
  // Auth & workflow metadata
  createdAt: string;
  updatedAt: string;
}

export interface Community {
  id: string;
  name: string;
  country: string;
  district: string;
  traditionalAuthority: string;
  proposalId?: string;
  proposalTitle?: string;
  registeredAt: string;
  status: "Registered" | "Engaged" | "Assessed" | "Certified";
  trainerName: string;
  trainer?: string; // alias
  householdsCount: number;
  households?: number; // alias
  certifiedHouseholdsCount: number;
  certified?: boolean;
  year?: number;
  lat: number;
  lng: number;
}

export interface Household {
  id: string;
  headName: string;
  head?: string; // alias
  communityId: string;
  communityName: string;
  district: string;
  country: string;
  membersCount: number;
  registeredAt: string;
  baselineScore: number; // 0 - 100
  currentScore: number;
  status: "Registered" | "In Training" | "Assessed" | "Certified";
  certified?: boolean;
  certifications: string[]; // e.g. ["Garden", "Sanitation", "Water"]
}

export interface Trainer {
  id: string;
  name: string;
  country: string;
  assignedCommunities: number;
  communities?: number; // alias
  activeHouseholds: number;
  performanceScore: number; // 0 - 100
  phone: string;
  email: string;
  active?: boolean;
}

export interface Notification {
  id: string;
  title: string;
  body?: string;
  message?: string;
  type: "proposal" | "activity" | "certification" | "system" | "approval" | "report";
  link?: string;
  read: boolean;
  at?: string;
  createdAt?: string;
}

export interface MEIndicator {
  id: string;
  name?: string; // alias
  outputName: string;
  indicator: string;
  baseline: number;
  target: number;
  actual: number;
  status: "On track" | "Needs attention" | "Delayed" | "Completed";
  unit: string;
}

export interface AuditLog {
  id: string;
  action: string;
  user: string;
  details?: string;
  at?: string;
  timestamp?: string;
}

export interface SystemSettings {
  organisation: string;
  tagline: string;
  currencies: string[];
  countries: string[];
}

// ---------- KoboToolbox / ODK survey sync ----------

export type SurveySourceType = "KoboToolbox" | "ODK" | "Manual";
export type SurveyStatus = "Draft" | "Active" | "Archived" | "Synced";

export interface Survey {
  id: string;
  name: string;
  source: SurveySourceType;
  sourceFormId?: string; // Kobo asset uid / ODK formId
  sourceUrl?: string; // Kobo server URL or ODK aggregate URL
  description?: string;
  programId?: string;
  programTitle?: string;
  status: SurveyStatus;
  submissionsCount: number;
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
  apiToken?: string;
  autoSyncInterval?: number; // minutes (0 = manual)
}

export type SurveySubmissionPayloadValue =
  string | number | boolean | null | SurveySubmissionPayloadValue[];

export type SurveySubmissionPayload = Record<string, SurveySubmissionPayloadValue>;

export interface SurveySubmission {
  id: string;
  surveyId: string;
  surveyName: string;
  respondentName?: string;
  communityName?: string;
  householdId?: string;
  submittedAt: string;
  formVersion?: string;
  payload: SurveySubmissionPayload;
  synced: boolean;
}

// ---------- Multi-currency conversion ----------

export interface CurrencyRate {
  code: string;
  name: string;
  rateToUSD: number; // 1 USD == rateToUSD of this currency
  lastUpdated: string;
  symbol?: string;
  isBase?: boolean;
}

// ---------- SMS / WhatsApp reminders ----------

export type ReminderChannel = "SMS" | "WhatsApp";
export type ReminderStatus = "Scheduled" | "Sent" | "Failed" | "Delivered";
export type ReminderRelatedType =
  "Coaching Visit" | "VSLA Meeting" | "Training Session" | "Certification" | "Other";

export interface Reminder {
  id: string;
  channel: ReminderChannel;
  recipientName: string;
  recipientPhone: string;
  message: string;
  relatedType: ReminderRelatedType;
  relatedId?: string;
  communityName?: string;
  scheduledAt: string;
  status: ReminderStatus;
  sentAt?: string;
  providerResponse?: string;
  createdAt: string;
}

export interface AppData {
  users: User[];
  proposals: Proposal[];
  communities: Community[];
  households: Household[];
  trainers: Trainer[];
  notifications: Notification[];
  indicators: MEIndicator[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  surveys: Survey[];
  surveySubmissions: SurveySubmission[];
  currencyRates: CurrencyRate[];
  reminders: Reminder[];
}
