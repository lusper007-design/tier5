import { useState, useEffect, useRef } from "react";
import React from "react";
import { useServerFn } from "@tanstack/react-start";
import { useNavigate } from "@tanstack/react-router";
import { saveProposal, uploadBudgetPlan } from "@/lib/store.functions";
import { postTrackingEvent, buildTrackingPayload } from "@/lib/tracking";
import type { Proposal } from "@/lib/types";
import {
  buildProposalFromState,
  validPoint,
  isWithinOneYear,
  CHAR_LIMITS,
  charCount,
  withinLimit,
  type ProposalFormState,
  type CommunityAssessment,
} from "@/lib/proposal-form-helpers";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Building2,
  FileText,
  DollarSign,
  MapPin,
  Target,
  Download,
  ShieldCheck,
  Upload,
  X,
  LogIn,
  CheckCircle2,
  ClipboardList,
  Send,
  AlertTriangle,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n-provider";
import { StepOrganisation, StepProjectInfo } from "./proposal-steps-1-2";
import { StepFunding, StepLocations } from "./proposal-steps-3-4";
import { StepTargets } from "./proposal-steps-5-6";
import { StepCommunityAssessment } from "./proposal-steps-7";
import { StepFinalReview } from "./proposal-steps-8";

import { AcknowledgementCheck } from "./proposal-steps-7";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export function LandingProposalForm() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [verified, setVerified] = useState("");
  useEffect(() => {
    let active = true;
    setVerified("");
    if (user?.emailVerified)
      void supabase.auth.getUser().then(({ data }) => {
        if (
          active &&
          data.user?.email_confirmed_at &&
          data.user.email?.toLowerCase() === user.email.toLowerCase()
        )
          setVerified(data.user.id);
      });
    return () => {
      active = false;
    };
  }, [user?.email, user?.emailVerified]);
  if (!verified || !user?.emailVerified)
    return (
      <div className="p-6">
        <p>{t("wizard.authRequiredDesc")}</p>
        <a className="underline" href="/login">
          {t("wizard.loginOrCreate")}
        </a>
      </div>
    );
  return <Application key={verified} account={verified} />;
}
function Application({ account }: { account: string }) {
  const DRAFT_STORAGE_KEY = "tier5.draft.v4." + account;
  const queries = useQueryClient();
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const saveFn = useServerFn(saveProposal);
  const uploadFn = useServerFn(uploadBudgetPlan);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [saving, setSaving] = useState(false);
  const [activeStep, setActiveStep] = useState(1);
  const [autoSaveNotice, setAutoSaveNotice] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState<ProposalFormState>({
    programmeYear: 0,
    title: "",
    reference: `FS-${new Date().getFullYear()}-${Math.floor(Math.random() * 900 + 100)}`,
    organisation: user?.role === "Applicant" ? (user.organization ?? "") : "",
    contactPerson: user?.name ?? "",
    contactPosition: "",
    contactPhone: "",
    contactEmail: user?.email ?? "",
    description: "",
    objectives: "",
    startDate: `${new Date().getFullYear()}-01-01`,
    endDate: `${new Date().getFullYear()}-12-31`,
    startYear: new Date().getFullYear(),
    endYear: new Date().getFullYear(),
    currency: "USD",
    totalCost: 0,
    annualBudget: "" as unknown as number,
    year1Budget: 0,
    year2Budget: 0,
    year3Budget: 0,
    fundingRequirements: "",
    budgetPlanFileName: "",
    budgetPlanFileUrl: "",
    budgetPlanFileSize: 0,
    locations: [
      {
        id: "loc_1",
        country: "",
        district: "",
        traditionalAuthority: "",
        localAuthority: "",
        community: "",
        lat: NaN,
        lng: NaN,
        year: 1,
        description: "",
      },
    ],
    targetPopulation: "",
    generalObjective: "",
    communityAssessments: [
      {
        locationId: "loc_1",
        povertySituation: "",
        keyChallenges: "",
        selectionJustification: "",
        interventionJustification: "",
        expectedBenefits: "",
      },
    ],
    acknowledgements: {} as Record<number, boolean>,
  });

  const [submittedProposal, setSubmittedProposal] = useState<Proposal | null>(null);

  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) {
        setForm((prev) => ({
          ...prev,
          ...JSON.parse(saved, (k, v) => (v === null && (k === "lat" || k === "lng") ? NaN : v)),
        }));
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, [DRAFT_STORAGE_KEY]);

  useEffect(() => {
    if (!ready || submittedProposal) return;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      setAutoSaveNotice(
        `${t("wizard.saved")} ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      );
    } catch {
      setAutoSaveNotice(null);
    }
  }, [form, ready, submittedProposal, DRAFT_STORAGE_KEY]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !file.size ||
      !/[.](pdf|docx?|xlsx?)$/i.test(file.name) ||
      (file.type && !ALLOWED_FILE_TYPES.includes(file.type))
    ) {
      toast.error(t("wizard.budget.invalidType"));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error(t("wizard.budget.tooLarge"));
      return;
    }

    setUploading(true);
    try {
      const data = new FormData();
      data.append("plan", file);
      const result = await uploadFn({ data });
      setForm((p) => ({
        ...p,
        budgetPlanFileName: file.name,
        budgetPlanFileSize: file.size,
        budgetPlanFileUrl: result.url,
      }));
      toast.success(t("wizard.budget.uploadSuccess"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("wizard.budget.uploadFailed"));
    } finally {
      setUploading(false);
    }
  };

  const removeBudgetFile = () => {
    setForm((p) => ({
      ...p,
      budgetPlanFileName: "",
      budgetPlanFileUrl: "",
      budgetPlanFileSize: 0,
    }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeStep !== 7 || saving || submittedProposal || uploading) return;
    for (let i = 1; i <= 6; i++)
      if (!isStepValid(i)) {
        setActiveStep(i);
        return;
      }

    if (!form.title || !form.reference || !form.contactEmail) {
      toast.error(t("wizard.submitError"));
      return;
    }
    if (form.annualBudget === "" || Number(form.annualBudget) <= 0) {
      toast.error(
        t("wizard.budget.requiredAmount") || "Please enter your annual programme budget.",
      );
      return;
    }
    if (!isWithinOneYear(form.startDate, form.endDate)) {
      toast.error(t("wizard.dateRangeError"));
      return;
    }
    if (!form.budgetPlanFileName || !form.budgetPlanFileUrl) {
      toast.error(t("wizard.budget.required"));
      return;
    }
    setSaving(true);
    try {
      const result = await saveFn({ data: { form, confirmed: true } });
      if (result.duplicate) {
        toast.error(t("wizard.duplicate"));
        return;
      }
      const newProp = result.proposal;
      setSubmittedProposal(newProp);
      void queries.invalidateQueries({ queryKey: ["appData"] });
      void queries.invalidateQueries({ queryKey: ["dashboardStats"] });
      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {}
      const nameParts = form.contactPerson.trim().split(/\s+/);
      const trackingPayload = buildTrackingPayload(
        "landing-proposal-form",
        "Landing Page Proposal Submission",
      );
      trackingPayload.formData = {
        email: form.contactEmail,
        phone: form.contactPhone,
        first_name: nameParts[0] || "",
        last_name: nameParts.slice(1).join(" ") || "",
        company_name: form.organisation,
        title: form.title,
      };
      trackingPayload.formLabels = {
        email: "Email Address",
        phone: "Phone Number",
        first_name: "First Name",
        last_name: "Last Name",
        company_name: "Organisation",
        title: "Project Title",
      };
      try {
        postTrackingEvent(trackingPayload);
      } catch {
        /* Submission is already saved. */
      }

      toast.success(t("wizard.submitSuccess"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("wizard.submitFailed"));
    } finally {
      setSaving(false);
    }
  }

  const isStepValid = (step: number): boolean => {
    switch (step) {
      case 1:
        return Boolean(
          form.organisation?.trim() &&
          form.reference?.trim() &&
          form.contactPerson?.trim() &&
          form.contactPosition?.trim() &&
          form.contactPhone?.trim() &&
          /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.contactEmail) &&
          !!form.acknowledgements[1],
        );
      case 2:
        return Boolean(
          [1, 2, 3].includes(form.programmeYear) &&
          isWithinOneYear(form.startDate, form.endDate) &&
          form.title?.trim() &&
          form.description?.trim() &&
          form.objectives?.trim() &&
          withinLimit(form.title, CHAR_LIMITS.names) &&
          withinLimit(form.description, CHAR_LIMITS.programmeDescription) &&
          withinLimit(form.objectives, CHAR_LIMITS.programmeDescription) &&
          !!form.acknowledgements[2],
        );
      case 3:
        return Boolean(
          /^[A-Z]{3}$/.test(form.currency) &&
          !uploading &&
          form.annualBudget !== "" &&
          Number(form.annualBudget) > 0 &&
          form.budgetPlanFileName?.trim() &&
          form.budgetPlanFileUrl?.trim() &&
          !!form.acknowledgements[3],
        );
      case 4:
        return Boolean(
          form.locations &&
          form.locations.length > 0 &&
          form.locations.every(
            (loc) =>
              loc.country?.trim() &&
              loc.district?.trim() &&
              loc.community?.trim() &&
              loc.localAuthority?.trim() &&
              validPoint(loc.lat, loc.lng),
          ) &&
          !!form.acknowledgements[4],
        );
      case 5:
        return Boolean(
          form.generalObjective?.trim() &&
          form.targetPopulation?.trim() &&
          withinLimit(form.generalObjective, CHAR_LIMITS.shortDescription) &&
          withinLimit(form.targetPopulation, CHAR_LIMITS.programmeDescription) &&
          !!form.acknowledgements[5],
        );
      case 6:
        // Community needs assessment — all communities must have justification
        return Boolean(
          form.locations.length === form.communityAssessments.length &&
          form.locations.every((l) =>
            form.communityAssessments.some((a) => a.locationId === l.id),
          ) &&
          form.communityAssessments.every(
            (a) =>
              a.povertySituation?.trim() &&
              a.keyChallenges?.trim() &&
              a.selectionJustification?.trim() &&
              a.interventionJustification?.trim() &&
              a.expectedBenefits?.trim() &&
              withinLimit(a.povertySituation, CHAR_LIMITS.povertyAssessment) &&
              withinLimit(a.keyChallenges, CHAR_LIMITS.communityChallenges) &&
              withinLimit(a.selectionJustification, CHAR_LIMITS.additionalComments) &&
              withinLimit(a.interventionJustification, CHAR_LIMITS.interventionJustification) &&
              withinLimit(a.expectedBenefits, CHAR_LIMITS.expectedBenefits),
          ) &&
          !!form.acknowledgements[6],
        );
      case 7:
        return true; // final review
      default:
        return true;
    }
  };

  const handleStepClick = (targetStep: number) => {
    if (submittedProposal || saving || uploading) return;
    if (targetStep <= activeStep) {
      setActiveStep(targetStep);
      return;
    }
    for (let s = 1; s < targetStep; s++) {
      if (!isStepValid(s)) {
        toast.error(t("wizard.completeStep").replace("{step}", String(s)));
        setActiveStep(s);
        return;
      }
    }
    setActiveStep(targetStep);
  };

  const steps = [
    { num: 1, label: t("wizard.s1.title"), icon: Building2 },
    { num: 2, label: t("wizard.s2.title"), icon: FileText },
    { num: 3, label: t("wizard.s3.title"), icon: DollarSign },
    { num: 4, label: t("wizard.s4.title"), icon: MapPin },
    { num: 5, label: t("wizard.s5.title"), icon: Target },
    { num: 6, label: t("wizard.s6a.title") || "Community Needs", icon: ClipboardList },
    { num: 7, label: t("wizard.s7.title") || "Review & Submit", icon: Download },
  ];

  // Auth-first gate: if not signed in, prompt to create account or log in.
  if (!user) {
    return (
      <div className="rounded-2xl border-2 border-primary/30 bg-card p-6 sm:p-10 shadow-xl space-y-6 text-center max-w-xl mx-auto">
        <div className="h-14 w-14 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-xl sm:text-2xl font-black text-foreground">
            {t("wizard.authRequired")}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("wizard.authRequiredDesc")}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Button onClick={() => navigate({ to: "/login" })} className="gap-2 font-bold">
            <LogIn className="h-4 w-4" /> {t("wizard.loginOrCreate")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs sm:text-sm font-medium text-muted-foreground">
          <span>
            {t("wizard.step")} {activeStep} {t("wizard.of")} 7:{" "}
            <strong className="text-foreground">{steps[activeStep - 1]?.label}</strong>
          </span>
          {autoSaveNotice && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> {autoSaveNotice}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
          {steps.map((s) => {
            const Icon = s.icon;
            const isCurrent = activeStep === s.num;
            const isPassed = activeStep > s.num;
            return (
              <button
                type="button"
                key={s.num}
                onClick={() => handleStepClick(s.num)}
                className={`flex items-center gap-2 p-2.5 rounded-lg text-left text-xs font-semibold border transition-all ${
                  isCurrent
                    ? "bg-primary text-primary-foreground border-primary shadow"
                    : isPassed
                      ? "bg-primary/10 text-primary border-primary/30"
                      : "bg-muted/40 text-muted-foreground border-border hover:bg-muted"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeStep <= 6 && (
        <div className="space-y-2">
          <p className="text-sm">
            {t(activeStep === 6 ? "wizard.s6a.desc" : "wizard.s" + activeStep + ".desc")}
          </p>
          <AcknowledgementCheck
            step={activeStep}
            form={form}
            setForm={setForm}
            label={t("wizard.ack")}
          />
        </div>
      )}
      <fieldset
        className="min-w-0"
        disabled={activeStep <= 6 && !form.acknowledgements[activeStep]}
      >
        {activeStep === 1 && (
          <StepOrganisation
            form={form}
            setForm={setForm}
            onNext={() => {
              if (!isStepValid(1)) {
                toast.error(t("wizard.s1.required"));
                return;
              }
              setActiveStep(2);
            }}
          />
        )}

        {activeStep === 2 && (
          <StepProjectInfo
            form={form}
            setForm={setForm}
            onPrev={() => setActiveStep(1)}
            onNext={() => {
              if (!isStepValid(2)) {
                toast.error(t("wizard.s2.required"));
                return;
              }
              if (!isWithinOneYear(form.startDate, form.endDate)) {
                toast.error(t("wizard.dateRangeError"));
                return;
              }
              setActiveStep(3);
            }}
          />
        )}

        {activeStep === 3 && (
          <StepFunding
            form={form}
            setForm={setForm}
            uploading={uploading}
            fileInputRef={fileInputRef}
            onFileSelect={handleFileSelect}
            onRemoveFile={removeBudgetFile}
            onPrev={() => setActiveStep(2)}
            onNext={() => {
              if (!isStepValid(3)) {
                toast.error(t("wizard.s3.required"));
                return;
              }
              if (!form.budgetPlanFileName) {
                toast.error(t("wizard.budget.required"));
                return;
              }
              setActiveStep(4);
            }}
          />
        )}

        {activeStep === 4 && (
          <StepLocations
            form={form}
            setForm={setForm}
            onPrev={() => setActiveStep(3)}
            onNext={() => {
              if (!isStepValid(4)) {
                toast.error(t("wizard.s4.required"));
                return;
              }
              // Sync community assessments array with current locations
              setForm((p) => {
                const existing = p.communityAssessments ?? [];
                const synced = p.locations.map((loc) => {
                  const found = existing.find((a) => a.locationId === loc.id);
                  return (
                    found ?? {
                      locationId: loc.id,
                      povertySituation: "",
                      keyChallenges: "",
                      selectionJustification: "",
                      interventionJustification: "",
                      expectedBenefits: "",
                    }
                  );
                });
                return { ...p, communityAssessments: synced };
              });
              setActiveStep(5);
            }}
          />
        )}

        {activeStep === 5 && (
          <StepTargets
            form={form}
            setForm={setForm}
            saving={saving}
            onPrev={() => setActiveStep(4)}
            onNext={() => {
              if (!isStepValid(5)) {
                toast.error(t("wizard.s5.required") || "Please complete this section.");
                return;
              }
              setActiveStep(6);
            }}
          />
        )}

        {activeStep === 6 && (
          <StepCommunityAssessment
            form={form}
            setForm={setForm}
            onPrev={() => setActiveStep(5)}
            onNext={() => {
              if (!isStepValid(6)) {
                toast.error(
                  t("wizard.s6a.required") || "Please complete all community assessments.",
                );
                return;
              }
              setActiveStep(7);
            }}
          />
        )}

        {activeStep === 7 && (
          <StepFinalReview
            form={form}
            submittedProposal={submittedProposal}
            onEdit={(step: number) => setActiveStep(step)}
            onSubmit={handleSubmit}
            saving={saving}
          />
        )}
      </fieldset>
    </form>
  );
}
