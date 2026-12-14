import React from "react";
import { Link } from "@tanstack/react-router";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Target,
  CheckCircle2,
  FileText,
  Download,
  Save,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { exportProposalToPdf, exportProposalToWord } from "@/lib/export-document";
import { buildProposalFromState, type ProposalFormState } from "@/lib/proposal-form-helpers";
import type { Proposal } from "@/lib/types";
import { useTranslation } from "@/lib/i18n-provider";

export function StepTargets({
  form,
  setForm,
  saving,
  onPrev,
  onNext,
}: {
  form: ProposalFormState;
  setForm: React.Dispatch<React.SetStateAction<ProposalFormState>>;
  saving: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  // onNext used by parent wizard to advance to the next step

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20">
        <CardTitle className="text-xl flex items-center gap-2">
          <Target className="h-5 w-5 text-primary" /> {t("wizard.s5.title")}
        </CardTitle>
        <CardDescription>{t("wizard.s5.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div>
          <label className="text-xs font-bold">{t("wizard.s5.objective")}</label>
          <Textarea
            rows={3}
            maxLength={500}
            placeholder={t("wizard.goalHint")}
            value={form.generalObjective}
            onChange={(e) => setForm((p) => ({ ...p, generalObjective: e.target.value }))}
          />
        </div>
        <div>
          <label className="text-xs font-bold">{t("wizard.s5.population")}</label>
          <Textarea
            rows={3}
            maxLength={2000}
            placeholder={t("wizard.peopleHint")}
            value={form.targetPopulation}
            onChange={(e) => setForm((p) => ({ ...p, targetPopulation: e.target.value }))}
          />
        </div>

        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onPrev} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("wizard.previous")}
          </Button>
          <Button
            type="button"
            onClick={onNext}
            disabled={saving}
            size="lg"
            className="gap-2 font-bold px-8"
          >
            <ArrowRight className="h-5 w-5" />
            {t("wizard.continue")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
