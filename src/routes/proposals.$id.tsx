import { ProposalLoadError } from "@/components/proposal-load-error";
import { ProposalSummary } from "@/components/proposal-summary";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getPlan, getAppData } from "@/lib/store.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  Globe2,
  DollarSign,
  Calendar,
  Download,
} from "lucide-react";
import { exportProposalToPdf, exportProposalToWord } from "@/lib/export-document";
import { CurrencyConverter } from "@/components/currency-converter";
import { useTranslation } from "@/lib/i18n-provider";

export const Route = createFileRoute("/proposals/$id")({
  head: () => ({
    meta: [
      { title: "Proposal Details — FARM STEW" },
      { name: "description", content: "View and manage FARM STEW annual proposal document." },
    ],
  }),
  component: ProposalDetailPage,
});

function ProposalDetailPage() {
  const { id } = Route.useParams();
  const { t, locale } = useTranslation();
  const navigate = useNavigate();
  const fetchPlan = useServerFn(getPlan);
  const fetchData = useServerFn(getAppData);

  const {
    data: appData,
    isLoading,
    isError: appError,
  } = useQuery({
    queryKey: ["appData"],
    queryFn: () => fetchData(),
  });
  if (appError) return <ProposalLoadError />;

  const proposal = appData?.proposals.find((p) => p.id === id);

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!proposal) {
    return (
      <Card className="p-12 text-center">
        <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">{t("propDetail.notFound")}</h3>
        <Button className="mt-4" onClick={() => navigate({ to: "/proposals" })}>
          {t("propDetail.backToProposals")}
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/proposals" })}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-xs">
                {proposal.reference}
              </Badge>
              <Badge>{proposal.status}</Badge>
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">{proposal.title}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportProposalToWord(proposal, locale)}
            className="gap-1.5"
          >
            <Download className="h-4 w-4" /> {t("propDetail.word")}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={() => exportProposalToPdf(proposal, locale)}
            className="gap-1.5"
          >
            <Download className="h-4 w-4" /> {t("propDetail.officialPdf")}
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{t("propDetail.totalBudget")}</p>
            <p className="font-display text-2xl font-bold">
              ${proposal.totalCost.toLocaleString()} {proposal.currency}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{t("propDetail.implementationPeriod")}</p>
            <p className="font-display text-2xl font-bold">
              {proposal.startDate} – {proposal.endDate}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">{t("propDetail.targetCommunities")}</p>
            <p className="font-display text-2xl font-bold">
              {proposal.locations.length} {t("propDetail.locations")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Document Sections */}
      <ProposalSummary proposal={proposal} />
      <Button
        onClick={async () => {
          try {
            window.location.assign(await fetchPlan({ data: proposal.id }));
          } catch {
            alert(t("wizard.planFailed"));
          }
        }}
      >
        <Download />
        {t("wizard.s3.budgetPlan")}
      </Button>
    </div>
  );
}
