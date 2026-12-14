import { ProposalLoadError } from "@/components/proposal-load-error";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  FileText,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  CheckCircle,
  XCircle,
  Clock,
  ChevronRight,
  Building,
  Calendar,
  DollarSign,
  Globe2,
} from "lucide-react";
import { getAppData, updateProposalStatus } from "@/lib/store.functions";
import type { Proposal, ProposalStatus } from "@/lib/types";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n-provider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export const Route = createFileRoute("/proposals/")({
  head: () => ({
    meta: [
      { title: "Programme Proposals — FARM STEW Tier 5" },
      {
        name: "description",
        content: "Manage, review and approve FARM STEW annual programme proposals in Tier 5.",
      },
      { property: "og:title", content: "Programme Proposals — FARM STEW Tier 5" },
      {
        property: "og:description",
        content: "Manage, review and approve FARM STEW annual programme proposals in Tier 5.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProposalsIndexPage,
});

function ProposalsIndexPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const fetchData = useServerFn(getAppData);
  const updateStatusFn = useServerFn(updateProposalStatus);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");

  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [actionStatus, setActionStatus] = useState<ProposalStatus | null>(null);
  const [comment, setComment] = useState("");

  const {
    data: appData,
    isLoading,
    isError: appError,
  } = useQuery({
    queryKey: ["appData"],
    queryFn: () => fetchData(),
  });

  const statusMutation = useMutation({
    mutationFn: updateStatusFn,
    onSuccess: () => {
      toast.success(t("proposals.statusUpdated"));
      queryClient.invalidateQueries({ queryKey: ["appData"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      setSelectedProposal(null);
      setActionStatus(null);
      setComment("");
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : t("proposals.updateFailed"));
    },
  });

  if (appError) return <ProposalLoadError />;
  if (isLoading || !appData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const proposals = appData.proposals.filter((p) => {
    const contactPerson = p.contactPerson ?? p.mainContact ?? "";
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.reference.toLowerCase().includes(search.toLowerCase()) ||
      contactPerson.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    const matchesCountry =
      countryFilter === "all" ||
      p.locations.some((l) => l.country.toLowerCase() === countryFilter.toLowerCase());
    return matchesSearch && matchesStatus && matchesCountry;
  });

  const canApprove = appData.canReviewProposals;

  const statusBadgeText: Record<ProposalStatus, string> = {
    Draft: t("proposals.draft"),
    "Submitted for review": t("proposals.submitted"),
    "Under review": t("proposals.underReview"),
    "Revision requested": t("proposals.revisionRequested"),
    Approved: t("proposals.approve"),
    Rejected: t("proposals.rejected"),
    Archived: t("proposals.archived"),
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
            {t("proposals.title")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("proposals.subtitle")}</p>
        </div>
        <Button asChild className="gap-2">
          <Link to="/proposals/new">
            <Plus className="h-4 w-4" /> {t("proposals.new")}
          </Link>
        </Button>
      </div>

      {/* Filters bar */}
      <Card className="card-elevated">
        <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("proposals.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">
                {t("proposals.statusLabel")}
              </span>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder={t("proposals.allStatusPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("proposals.allStatus")}</SelectItem>
                  <SelectItem value="Draft">{t("proposals.draft")}</SelectItem>
                  <SelectItem value="Submitted for review">{t("proposals.submitted")}</SelectItem>
                  <SelectItem value="Under review">{t("proposals.underReview")}</SelectItem>
                  <SelectItem value="Revision requested">
                    {t("proposals.revisionRequested")}
                  </SelectItem>
                  <SelectItem value="Approved">{t("proposals.approve")}</SelectItem>
                  <SelectItem value="Rejected">{t("proposals.rejected")}</SelectItem>
                  <SelectItem value="Archived">{t("proposals.archived")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {t("proposals.countryLabel")}
              </span>
              <Select value={countryFilter} onValueChange={setCountryFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder={t("proposals.allCountriesPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("proposals.allCountries")}</SelectItem>
                  {appData.settings.countries.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Proposals List */}
      <div className="grid gap-4">
        {proposals.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
            <h3 className="mt-4 text-lg font-semibold text-foreground">
              {t("proposals.noResults")}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("proposals.noResultsDesc")}</p>
          </Card>
        ) : (
          proposals.map((p) => {
            const badge = STATUS_BADGES[p.status];
            return (
              <Card key={p.id} className="card-elevated transition-shadow hover:shadow-md">
                <CardContent className="p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          {p.reference}
                        </Badge>
                        <Badge variant="outline" className={badge.bg}>
                          {statusBadgeText[p.status]}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {p.startDate} – {p.endDate} · {t("wizard.s4.year")} {p.programmeYear}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-foreground">{p.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground pt-1">
                        <span className="flex items-center gap-1">
                          <Globe2 className="h-3.5 w-3.5" />
                          {p.locations[0]?.country ?? t("proposals.global")} ({p.locations.length}{" "}
                          {t("proposals.locationsCount")})
                        </span>
                        <span className="flex items-center gap-1">
                          <Building className="h-3.5 w-3.5" />
                          {p.contactPerson ?? p.mainContact} ({p.contactPosition ?? p.position})
                        </span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5" />${p.totalCost.toLocaleString()}{" "}
                          {p.currency}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/proposals/$id" params={{ id: p.id } as never}>
                          <Eye className="mr-1 h-4 w-4" /> {t("proposals.viewDocument")}
                        </Link>
                      </Button>

                      {canApprove && p.status !== "Approved" && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedProposal(p);
                            setActionStatus("Approved");
                          }}
                          className="bg-success text-success-foreground hover:bg-success/90"
                        >
                          <CheckCircle className="mr-1 h-4 w-4" /> {t("proposals.approve")}
                        </Button>
                      )}

                      {canApprove && p.status === "Submitted for review" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedProposal(p);
                            setActionStatus("Revision requested");
                          }}
                        >
                          <Clock className="mr-1 h-4 w-4" /> {t("proposals.requestRevision")}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Approval / Workflow Dialog */}
      <Dialog
        open={Boolean(selectedProposal && actionStatus)}
        onOpenChange={() => {
          setSelectedProposal(null);
          setActionStatus(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionStatus === "Approved"
                ? t("proposals.approveProposal")
                : t("proposals.requestRevisions")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              {t("proposals.youUpdatingPrefix")}{" "}
              <strong className="text-foreground">{selectedProposal?.title}</strong> (
              {selectedProposal?.reference}).
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("proposals.commentsLabel")}</label>
              <Textarea
                placeholder={t("proposals.commentsPh")}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedProposal(null);
                setActionStatus(null);
              }}
            >
              {t("proposals.cancel")}
            </Button>
            <Button
              disabled={statusMutation.isPending}
              onClick={() => {
                if (selectedProposal && actionStatus && user) {
                  statusMutation.mutate({
                    data: {
                      id: selectedProposal.id,
                      status: actionStatus,
                      by: user.name,
                      comment: comment || `Status changed to ${actionStatus}`,
                    },
                  });
                }
              }}
            >
              {t("proposals.confirm")} {actionStatus}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const STATUS_BADGES: Record<ProposalStatus, { bg: string; text: string }> = {
  Draft: { bg: "bg-muted text-muted-foreground", text: "Draft" },
  "Submitted for review": {
    bg: "bg-warning/20 text-warning-foreground border-warning",
    text: "Submitted",
  },
  "Under review": { bg: "bg-info/20 text-info border-info", text: "Under Review" },
  "Revision requested": {
    bg: "bg-destructive/20 text-destructive border-destructive",
    text: "Revision Requested",
  },
  Approved: { bg: "bg-success/20 text-success border-success", text: "Approved" },
  Rejected: { bg: "bg-destructive text-destructive-foreground", text: "Rejected" },
  Archived: { bg: "bg-muted text-muted-foreground", text: "Archived" },
};
