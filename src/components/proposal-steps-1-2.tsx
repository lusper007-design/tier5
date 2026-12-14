import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Building2, FileText, ArrowRight, ArrowLeft } from "lucide-react";
import { useTranslation } from "@/lib/i18n-provider";
import type { ProposalFormState } from "@/lib/proposal-form-helpers";

export function StepOrganisation({
  form,
  setForm,
  onNext,
}: {
  form: ProposalFormState;
  setForm: React.Dispatch<React.SetStateAction<ProposalFormState>>;
  onNext: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20">
        <CardTitle className="text-xl flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" /> {t("wizard.s1.title")}
        </CardTitle>
        <CardDescription>{t("wizard.s1.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.organisation")} *</label>
            <Input
              maxLength={150}
              required
              placeholder={t("wizard.s1.organisation.ph")}
              value={form.organisation}
              onChange={(e) => setForm((p) => ({ ...p, organisation: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.reference")} *</label>
            <Input
              maxLength={150}
              required
              placeholder={t("wizard.s1.reference.ph")}
              value={form.reference}
              onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.contactPerson")} *</label>
            <Input
              maxLength={150}
              required
              placeholder={t("wizard.s1.contactPerson.ph")}
              value={form.contactPerson}
              onChange={(e) => setForm((p) => ({ ...p, contactPerson: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.position")} *</label>
            <Input
              maxLength={150}
              required
              placeholder={t("wizard.s1.position.ph")}
              value={form.contactPosition}
              onChange={(e) => setForm((p) => ({ ...p, contactPosition: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.phone")} *</label>
            <Input
              maxLength={150}
              required
              type="tel"
              pattern="^[+]?[\d\s\-()]{5,30}$"
              placeholder={t("wizard.s1.phone.ph")}
              value={form.contactPhone}
              onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs font-bold">{t("wizard.s1.email")} *</label>
            <Input
              maxLength={150}
              required
              type="email"
              placeholder={t("wizard.s1.email.ph")}
              value={form.contactEmail}
              onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
            />
          </div>
        </div>
        <div className="flex justify-end pt-4">
          <Button type="button" onClick={onNext} className="gap-2">
            {t("wizard.next")}: {t("wizard.s2.title")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function StepProjectInfo({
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

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20">
        <CardTitle className="text-xl flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" /> {t("wizard.s2.title")}
        </CardTitle>
        <CardDescription>{t("wizard.s2.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div>
          <label className="block text-sm mb-4">
            {t("wizard.year")} *
            <select
              className="block w-full rounded-md border p-2 bg-background"
              required
              value={form.programmeYear}
              onChange={(e) => {
                const programmeYear = Number(e.target.value);
                setForm((p) => ({
                  ...p,
                  programmeYear,
                  locations: p.locations.map((l) => ({ ...l, year: programmeYear })),
                }));
              }}
            >
              <option value={0} disabled>
                —
              </option>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {t("wizard.s4.year")} {n}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-bold">{t("wizard.s2.projectTitle")} *</label>
          <Input
            maxLength={150}
            required
            placeholder={t("wizard.s2.projectTitle.ph")}
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
          />
        </div>
        <div>
          <label className="text-xs font-bold">{t("wizard.s2.description")} *</label>
          <Textarea
            maxLength={2000}
            required
            rows={3}
            placeholder={t("wizard.s2.description.ph")}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>
        <div>
          <label className="text-xs font-bold">{t("wizard.s2.objectives")} *</label>
          <Textarea
            maxLength={2000}
            required
            rows={3}
            placeholder={t("wizard.s2.objectives.ph")}
            value={form.objectives}
            onChange={(e) => setForm((p) => ({ ...p, objectives: e.target.value }))}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-bold">
              {t("wizard.s2.startDate") || "Start Date (Day, Month & Year)"} *
            </label>
            <Input
              maxLength={150}
              type="date"
              required
              value={form.startDate}
              onChange={(e) => {
                const val = e.target.value;
                const parsedYear = val ? new Date(val).getUTCFullYear() : form.startYear;
                setForm((p) => ({
                  ...p,
                  startDate: val,
                  startYear: !Number.isNaN(parsedYear) ? parsedYear : p.startYear,
                }));
              }}
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              {t("wizard.s2.startDateHelp") ||
                "Country-specific launch date (exact day, month and year)"}
            </p>
          </div>
          <div>
            <label className="text-xs font-bold">
              {t("wizard.s2.endDate") || "End Date (Day, Month & Year)"} *
            </label>
            <Input
              maxLength={150}
              type="date"
              required
              value={form.endDate}
              onChange={(e) => {
                const val = e.target.value;
                const parsedYear = val ? new Date(val).getUTCFullYear() : form.endYear;
                setForm((p) => ({
                  ...p,
                  endDate: val,
                  endYear: !Number.isNaN(parsedYear) ? parsedYear : p.endYear,
                }));
              }}
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              {t("wizard.s2.endDateHelp") ||
                "Scheduled completion date (exact day, month and year)"}
            </p>
          </div>
        </div>
        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onPrev} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("wizard.previous")}
          </Button>
          <Button type="button" onClick={onNext} className="gap-2">
            {t("wizard.next")}: {t("wizard.s3.title")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
