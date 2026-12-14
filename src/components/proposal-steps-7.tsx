import React from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ClipboardList, ArrowRight, ArrowLeft, AlertTriangle } from "lucide-react";
import { useTranslation } from "@/lib/i18n-provider";
import {
  CHAR_LIMITS,
  charCount,
  withinLimit,
  type ProposalFormState,
} from "@/lib/proposal-form-helpers";

export function StepCommunityAssessment({
  form,
  setForm,
  onPrev,
  onNext,
}: {
  form: ProposalFormState;
  setForm: React.Dispatch<React.SetStateAction<ProposalFormState>>;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();

  const updateAssessment = (locationId: string, field: string, value: string) => {
    setForm((p) => ({
      ...p,
      communityAssessments: (p.communityAssessments ?? []).map((a) =>
        a.locationId === locationId ? { ...a, [field]: value } : a,
      ),
    }));
  };

  const communities = form.locations ?? [];
  const assessments = form.communityAssessments ?? [];

  // Ensure each location has an assessment entry
  React.useEffect(() => {
    const missing = communities.some((loc) => !assessments.find((a) => a.locationId === loc.id));
    if (missing && communities.length > 0) {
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
    }
  }, [communities.length]);

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20">
        <CardTitle className="text-xl flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" />{" "}
          {t("wizard.s6a.title") ||
            "Community Needs Assessment & Financial Intervention Justification"}
        </CardTitle>
        <CardDescription>
          {t("wizard.s6a.desc") ||
            "Explain the socioeconomic conditions of each proposed community and justify why FARM STEW financial support is necessary."}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 p-3 flex gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {t("wizard.s6a.hint") ||
              "All fields below are mandatory. This information supports sponsorship, fundraising and resource mobilization for the proposed communities."}
          </p>
        </div>

        {assessments.map((assess, idx) => {
          const community = communities.find((c) => c.id === assess.locationId);
          const communityName = community?.community || `Community #${idx + 1}`;
          return (
            <div
              key={assess.locationId}
              className="p-4 rounded-xl border border-border bg-muted/10 space-y-4"
            >
              <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <ClipboardList className="h-4 w-4 text-primary" /> {communityName}
              </h4>

              <CharTextarea
                label={t("wizard.s6a.poverty") || "Community Poverty Situation"}
                placeholder={
                  t("wizard.s6a.poverty.ph") ||
                  "Describe the current socioeconomic conditions and level of poverty in this community..."
                }
                value={assess.povertySituation}
                onChange={(v) => updateAssessment(assess.locationId, "povertySituation", v)}
                limit={CHAR_LIMITS.povertyAssessment}
              />

              <CharTextarea
                label={t("wizard.s6a.challenges") || "Key Community Challenges"}
                placeholder={
                  t("wizard.s6a.challenges.ph") ||
                  "Explain the major challenges affecting households and community development..."
                }
                value={assess.keyChallenges}
                onChange={(v) => updateAssessment(assess.locationId, "keyChallenges", v)}
                limit={CHAR_LIMITS.communityChallenges}
              />

              <CharTextarea
                label={t("wizard.s6a.selection") || "Justification for Community Selection"}
                placeholder={
                  t("wizard.s6a.selection.ph") ||
                  "Explain why this community has been selected for the Tier 5 programme..."
                }
                value={assess.selectionJustification}
                onChange={(v) => updateAssessment(assess.locationId, "selectionJustification", v)}
                limit={CHAR_LIMITS.additionalComments}
              />

              <CharTextarea
                label={t("wizard.s6a.intervention") || "Justification for Financial Intervention"}
                placeholder={
                  t("wizard.s6a.intervention.ph") ||
                  "Explain why financial support is necessary and why existing community resources are insufficient..."
                }
                value={assess.interventionJustification}
                onChange={(v) =>
                  updateAssessment(assess.locationId, "interventionJustification", v)
                }
                limit={CHAR_LIMITS.interventionJustification}
              />

              <CharTextarea
                label={t("wizard.s6a.benefits") || "Expected Benefits"}
                placeholder={
                  t("wizard.s6a.benefits.ph") ||
                  "Describe how the proposed intervention will improve household and community conditions..."
                }
                value={assess.expectedBenefits}
                onChange={(v) => updateAssessment(assess.locationId, "expectedBenefits", v)}
                limit={CHAR_LIMITS.expectedBenefits}
              />
            </div>
          );
        })}

        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onPrev} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("wizard.previous")}
          </Button>
          <Button type="button" onClick={onNext} className="gap-2">
            {t("wizard.next")}: {t("wizard.s7.title") || "Review & Submit"}{" "}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// Reusable character-limited textarea with live counter
export function CharTextarea({
  label,
  placeholder,
  value,
  onChange,
  limit,
  required,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  limit: number;
  required?: boolean;
}) {
  const count = charCount(value);
  const over = count > limit;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold">
          {label} {required && "*"}
        </label>
        <span
          className={`text-[10px] font-mono ${over ? "text-red-500" : "text-muted-foreground"}`}
        >
          {count}/{limit}
        </span>
      </div>
      <Textarea
        rows={3}
        placeholder={placeholder}
        value={value}
        maxLength={limit}
        onChange={(e) => onChange(e.target.value)}
        className={over ? "border-red-500" : ""}
      />
    </div>
  );
}

// Mandatory section acknowledgement checkbox
export function AcknowledgementCheck({
  step,
  form,
  setForm,
  label,
}: {
  step: number;
  form: ProposalFormState;
  setForm: React.Dispatch<React.SetStateAction<ProposalFormState>>;
  label: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/20 p-3">
      <Checkbox
        id={`ack-${step}`}
        checked={!!form.acknowledgements[step]}
        onCheckedChange={(checked) => {
          setForm((p) => ({
            ...p,
            acknowledgements: { ...p.acknowledgements, [step]: checked === true },
          }));
        }}
      />
      <label
        htmlFor={`ack-${step}`}
        className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
      >
        {label}
      </label>
    </div>
  );
}

export { withinLimit };
