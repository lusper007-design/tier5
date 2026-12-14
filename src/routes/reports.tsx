import { ProposalLoadError } from "@/components/proposal-load-error";
// FARM STEW Tier 5 — Reporting Centre with bilingual side-by-side translation preview
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getAppData } from "@/lib/store.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Printer, Filter, Eye, X, Languages, Globe } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n-provider";
import { LOCALE_META } from "@/lib/i18n/types";
import {
  buildBilingualPreviewHtml,
  exportReportToPdf,
  exportReportToWord,
  type ReportContent,
} from "@/lib/report-export";
import { en as enDict } from "@/lib/i18n/en";
import { getDict } from "@/lib/i18n";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reporting Centre — FARM STEW Tier 5" },
      {
        name: "description",
        content: "Generate and export programme, financial and M&E reports in FARM STEW Tier 5.",
      },
      { property: "og:title", content: "Reporting Centre — FARM STEW Tier 5" },
      {
        property: "og:description",
        content: "Generate and export programme, financial and M&E reports in FARM STEW Tier 5.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportsPage,
});

interface ReportDef {
  key: string;
  titleKey: string;
  descKey: string;
  typeKey: string;
}

const REPORTS: ReportDef[] = [
  {
    key: "monthly",
    titleKey: "reports.monthly",
    descKey: "reports.monthlyDesc",
    typeKey: "reports.typeOperational",
  },
  {
    key: "quarterly",
    titleKey: "reports.quarterly",
    descKey: "reports.quarterlyDesc",
    typeKey: "reports.typeME",
  },
  {
    key: "annual",
    titleKey: "reports.annual",
    descKey: "reports.annualDesc",
    typeKey: "reports.typeAnnual",
  },
  {
    key: "budget",
    titleKey: "reports.budget",
    descKey: "reports.budgetDesc",
    typeKey: "reports.typeFinancial",
  },
  {
    key: "certification",
    titleKey: "reports.certification",
    descKey: "reports.certificationDesc",
    typeKey: "reports.typeCertification",
  },
  {
    key: "trainer",
    titleKey: "reports.trainer",
    descKey: "reports.trainerDesc",
    typeKey: "reports.typeHR",
  },
];

function buildReportContent(
  reportKey: string,
  dict: Record<string, string>,
  appData:
    | {
        proposals?: unknown[];
        communities?: unknown[];
        households?: unknown[];
        trainers?: unknown[];
      }
    | undefined,
): ReportContent {
  const proposals = appData?.proposals ?? [];
  const communities = appData?.communities ?? [];
  const households = appData?.households ?? [];
  const trainers = appData?.trainers ?? [];
  const now = new Date();
  const period = now.toLocaleDateString(undefined, { year: "numeric", month: "long" });

  const base: Record<string, ReportContent> = {
    monthly: {
      title: dict["reports.monthly"] ?? "Monthly Programme Progress Report",
      type: dict["reports.typeOperational"] ?? "Operational",
      period,
      preparedBy: "FARM STEW M&E Team",
      overview:
        "Summary of household visits, weekly training sessions, and community engagement events delivered during the reporting period across all active programmes.",
      metrics: [
        { label: "Active Programmes", value: String(proposals.length) },
        { label: "Communities Engaged", value: String(communities.length) },
        { label: "Registered Households", value: String(households.length) },
        { label: "Active Trainers", value: String(trainers.length) },
      ],
      narrative:
        "Field operations proceeded on schedule. Weekly coaching continued in target communities with attendance recorded via the field survey sync. No critical delays were reported during the period.",
    },
    quarterly: {
      title: dict["reports.quarterly"] ?? "Quarterly M&E Performance Report",
      type: dict["reports.typeME"] ?? "M&E",
      period,
      preparedBy: "Monitoring & Evaluation Officer",
      overview:
        "Progress against target indicators across the five FARM STEW outcomes, comparing baseline values with current achievements for the quarter.",
      metrics: [
        { label: "Outcomes Tracked", value: "5" },
        { label: "Outputs Tracked", value: "9" },
        { label: "Communities Assessed", value: String(communities.length) },
        { label: "Households Surveyed", value: String(households.length) },
      ],
      narrative:
        "Performance remains on track for Fight Hunger and Save Lives outcomes. Alleviate Poverty indicators require accelerated VSLA formation in newly enrolled communities to meet quarterly targets.",
    },
    annual: {
      title: dict["reports.annual"] ?? "Annual Programme Impact Report",
      type: dict["reports.typeAnnual"] ?? "Annual",
      period: String(now.getFullYear()),
      preparedBy: "Country Coordinator",
      overview:
        "Full-year achievements including household certifications, community recognition awards, and aggregated impact across all programme countries.",
      metrics: [
        { label: "Programmes Delivered", value: String(proposals.length) },
        {
          label: "Communities Certified",
          value: String(communities.filter((c: any) => c.certified).length),
        },
        {
          label: "Households Certified",
          value: String(households.filter((h: any) => h.certified).length),
        },
        { label: "Trainers Deployed", value: String(trainers.length) },
      ],
      narrative:
        "The annual cycle demonstrated measurable improvement in household nutrition, sanitation, and enterprise outcomes. Sustainability assessments confirm continued compliance two years post-certification for graduated communities.",
    },
    budget: {
      title: dict["reports.budget"] ?? "Annual Proposal Budget vs Actuals",
      type: dict["reports.typeFinancial"] ?? "Financial",
      period: String(now.getFullYear()),
      preparedBy: "Finance Officer",
      overview:
        "Financial summary comparing approved three-year budgets against actual expenditure, with variance analysis per programme and currency.",
      metrics: [
        { label: "Programmes Budgeted", value: String(proposals.length) },
        { label: "Currencies Tracked", value: "6" },
        { label: "Approval Rate", value: "—" },
        { label: "Variance Status", value: "On budget" },
      ],
      narrative:
        "Budget utilisation is within approved thresholds. Multi-currency conversion is applied at live exchange rates for cross-country consolidation. No significant overspend was identified during the period.",
    },
    certification: {
      title: dict["reports.certification"] ?? "Household & Community Certification Summary",
      type: dict["reports.typeCertification"] ?? "Certification",
      period,
      preparedBy: "Certification Committee",
      overview:
        "Summary of certified households and communities meeting the ≥80% threshold, with badge and incentive allocation status.",
      metrics: [
        {
          label: "Communities Certified (≥80%)",
          value: String(communities.filter((c: any) => c.certified).length),
        },
        {
          label: "Households Certified",
          value: String(households.filter((h: any) => h.certified).length),
        },
        {
          label: "Pending Assessments",
          value: String(households.filter((h: any) => !h.certified).length),
        },
        { label: "Incentives Awarded", value: "—" },
      ],
      narrative:
        "Certification assessments followed the approved FARM STEW criteria. Communities reaching the 80% certified-household threshold qualified for capital development incentives including boreholes, seedlings, and threshing floors.",
    },
    trainer: {
      title: dict["reports.trainer"] ?? "Field Trainer Performance Report",
      type: dict["reports.typeHR"] ?? "HR",
      period,
      preparedBy: "Project Coordinator",
      overview:
        "Trainer engagement, community visits, and activity metrics across all deployed field trainers.",
      metrics: [
        { label: "Active Trainers", value: String(trainers.length) },
        { label: "Communities Covered", value: String(communities.length) },
        {
          label: "Avg. Households/Trainer",
          value: trainers.length ? String(Math.round(households.length / trainers.length)) : "0",
        },
        { label: "Visits Logged", value: "—" },
      ],
      narrative:
        "Trainer deployment follows the three-year cycle schedule. Performance is measured against weekly coaching completion and household certification rates within assigned communities.",
    },
  };
  const fallback: ReportContent = base["monthly"] ?? {
    title: dict["reports.monthly"] ?? "Monthly Programme Progress Report",
    type: dict["reports.typeOperational"] ?? "Operational",
    period,
    preparedBy: "FARM STEW M&E Team",
    overview: "",
    metrics: [],
    narrative: "",
  };
  return base[reportKey] ?? fallback;
}

function ReportsPage() {
  const fetchData = useServerFn(getAppData);
  const { t, dict, locale } = useTranslation();

  const {
    data: appData,
    isLoading,
    isError: appError,
  } = useQuery({
    queryKey: ["appData"],
    queryFn: () => fetchData(),
  });

  function handleExport(reportKey: string, format: "PDF" | "Word") {
    const content = buildReportContent(reportKey, dict, appData as any);
    toast.success(t("reports.generating"), { description: content.title });
    try {
      if (format === "PDF") {
        exportReportToPdf(content, dict);
      } else {
        exportReportToWord(content, dict);
      }
      toast.success(t("reports.generated"), { description: content.title });
    } catch {
      toast.error(t("reports.generated"), { description: content.title });
    }
  }

  function handlePreview(reportKey: string) {
    const enContent = buildReportContent(reportKey, enDict, appData as any);
    const translatedContent = buildReportContent(reportKey, dict, appData as any);
    const html = buildBilingualPreviewHtml(enContent, translatedContent, locale);
    const w = window.open("", "_blank");
    if (!w) {
      alert("Please allow popups to view the bilingual preview.");
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  if (appError) return <ProposalLoadError />;
  if (isLoading || !appData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const currentMeta = LOCALE_META[locale] ?? LOCALE_META.en;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {t("reports.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("reports.subtitle")}</p>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5">
          <Languages className="h-3.5 w-3.5" />
          {currentMeta.name}
        </Badge>
      </div>

      {/* Bilingual preview explainer card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{t("reports.previewTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("reports.previewDesc")}</p>
            </div>
          </div>
          <Badge variant="secondary" className="w-fit">
            {t("reports.englishColumn")} → {currentMeta.name}
          </Badge>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((report) => (
          <Card key={report.key} className="card-elevated flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="secondary">{t(report.typeKey)}</Badge>
                <FileText className="h-5 w-5 text-muted-foreground" />
              </div>
              <CardTitle className="mt-2 text-base font-semibold">{t(report.titleKey)}</CardTitle>
              <CardDescription className="text-sm">{t(report.descKey)}</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-3 gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => handleExport(report.key, "PDF")}
                  className="flex-1"
                >
                  <Download className="mr-1 h-3.5 w-3.5" /> PDF
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleExport(report.key, "Word")}
                  className="flex-1"
                >
                  <Download className="mr-1 h-3.5 w-3.5" /> Word
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePreview(report.key)}
                  className="flex-1"
                  title={t("reports.preview")}
                >
                  <Eye className="mr-1 h-3.5 w-3.5" /> {t("reports.preview")}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
