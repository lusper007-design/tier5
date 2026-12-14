import React from "react";
import {
  Sprout,
  HeartHandshake,
  TrendingUp,
  Sun,
  ShieldCheck,
  Calendar,
  Users,
  Target,
  Award,
  CheckCircle2,
  Apple,
  Droplets,
  Coins,
  Sparkles,
  MapPin,
  ClipboardList,
  ArrowRight,
  BookOpen,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslation } from "@/lib/i18n-provider";

interface Tier5ProposalShowcaseProps {
  onApplyClick: () => void;
}

export function Tier5ProposalShowcase({ onApplyClick }: Tier5ProposalShowcaseProps) {
  const { t } = useTranslation();

  const outcomes = [
    {
      icon: Apple,
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      title: t("showcase.outcome1.title"),
      problem: t("showcase.outcome1.problem"),
      result: t("showcase.outcome1.result"),
    },
    {
      icon: Droplets,
      color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
      title: t("showcase.outcome2.title"),
      problem: t("showcase.outcome2.problem"),
      result: t("showcase.outcome2.result"),
    },
    {
      icon: Coins,
      color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      title: t("showcase.outcome3.title"),
      problem: t("showcase.outcome3.problem"),
      result: t("showcase.outcome3.result"),
    },
    {
      icon: HeartHandshake,
      color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
      title: t("showcase.outcome4.title"),
      problem: t("showcase.outcome4.problem"),
      result: t("showcase.outcome4.result"),
    },
    {
      icon: TrendingUp,
      color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      title: t("showcase.outcome5.title"),
      problem: t("showcase.outcome5.problem"),
      result: t("showcase.outcome5.result"),
    },
  ];

  const yearCards = [
    {
      label: t("showcase.year1.label"),
      badge: t("showcase.year1.badge"),
      items: [
        t("showcase.year1.item1"),
        t("showcase.year1.item2"),
        t("showcase.year1.item3"),
        t("showcase.year1.item4"),
      ],
    },
    {
      label: t("showcase.year2.label"),
      badge: t("showcase.year2.badge"),
      items: [t("showcase.year2.item1"), t("showcase.year2.item2"), t("showcase.year2.item3")],
    },
    {
      label: t("showcase.year3.label"),
      badge: t("showcase.year3.badge"),
      items: [
        t("showcase.year3.item1"),
        t("showcase.year3.item2"),
        t("showcase.year3.item3"),
        t("showcase.year3.item4"),
      ],
    },
  ];

  const outputs = [
    {
      id: 1,
      title: t("showcase.output1.title"),
      desc: t("showcase.output1.desc"),
      category: t("showcase.cat.hunger"),
    },
    {
      id: 2,
      title: t("showcase.output2.title"),
      desc: t("showcase.output2.desc"),
      category: t("showcase.cat.hunger"),
    },
    {
      id: 3,
      title: t("showcase.output3.title"),
      desc: t("showcase.output3.desc"),
      category: t("showcase.cat.disease"),
    },
    {
      id: 4,
      title: t("showcase.output4.title"),
      desc: t("showcase.output4.desc"),
      category: t("showcase.cat.disease"),
    },
    {
      id: 5,
      title: t("showcase.output5.title"),
      desc: t("showcase.output5.desc"),
      category: t("showcase.cat.poverty"),
    },
    {
      id: 6,
      title: t("showcase.output6.title"),
      desc: t("showcase.output6.desc"),
      category: t("showcase.cat.poverty"),
    },
    {
      id: 7,
      title: t("showcase.output7.title"),
      desc: t("showcase.output7.desc"),
      category: t("showcase.cat.hope"),
    },
    {
      id: 8,
      title: t("showcase.output8.title"),
      desc: t("showcase.output8.desc"),
      category: t("showcase.cat.hope"),
    },
    {
      id: 9,
      title: t("showcase.output9.title"),
      desc: t("showcase.output9.desc"),
      category: t("showcase.cat.selfreliance"),
    },
  ];

  return (
    <div className="space-y-10 sm:space-y-16">
      {/* Hero Visual Section */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-background to-emerald-500/5 p-5 sm:p-8 md:p-12 shadow-xl">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 sm:-mr-16 sm:-mt-16 w-56 h-56 sm:w-80 sm:h-80 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="max-w-3xl space-y-4 sm:space-y-6 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-primary/40 text-primary font-bold px-2.5 py-1 text-[10px] sm:text-xs"
            >
              {t("showcase.heroBadge1")}
            </Badge>
            <Badge className="bg-emerald-600 text-white font-semibold text-[10px] sm:text-xs">
              {t("showcase.heroBadge2")}
            </Badge>
          </div>

          <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-foreground leading-[1.15]">
            {t("showcase.heroTitle")}
          </h1>

          <p className="text-sm sm:text-lg text-muted-foreground leading-relaxed">
            {t("showcase.heroDesc")}
          </p>

          <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
            <Button
              size="lg"
              onClick={onApplyClick}
              className="gap-2 font-bold shadow-md shadow-primary/20 text-sm sm:text-base h-10 sm:h-11"
            >
              {t("landing.applyNow")} <ArrowRight className="h-4 w-4" />
            </Button>
            <a
              href="#framework"
              className="text-xs sm:text-sm font-semibold text-primary hover:underline"
            >
              {t("showcase.exploreLink")}
            </a>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-4 sm:pt-6 border-t border-border/60">
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-black text-primary">50</span>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                {t("showcase.statHouseholds")}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-black text-primary">48</span>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                {t("showcase.statWeeks")}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-black text-primary">&ge; 80%</span>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                {t("showcase.statCert")}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xl sm:text-2xl font-black text-primary">10</span>
              <p className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                {t("showcase.statCommunities")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 1: Program Outcome (formerly Section 10) */}
      <section id="framework" className="space-y-4 sm:space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2 px-2">
          <Badge
            variant="outline"
            className="border-primary/30 text-primary text-[10px] sm:text-xs"
          >
            {t("showcase.section1")}
          </Badge>
          <h2 className="font-display text-xl sm:text-3xl font-extrabold text-foreground">
            {t("showcase.outcomesHeading")}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">{t("showcase.outcomesSub")}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {outcomes.map((o, idx) => {
            const Icon = o.icon;
            const isLast = idx === outcomes.length - 1;
            return (
              <Card
                key={idx}
                className={`border-primary/20 hover:border-primary/40 transition-all hover:shadow-md ${isLast ? "sm:col-span-2 lg:col-span-2" : ""}`}
              >
                <CardContent className="p-6 space-y-3">
                  <div
                    className={`h-10 w-10 rounded-xl ${o.color} flex items-center justify-center`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-foreground">{o.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <strong className="text-foreground">{t("showcase.problemLabel")}</strong>{" "}
                    {o.problem}
                  </p>
                  <p className="text-xs text-foreground/90 leading-relaxed">
                    <strong className="text-primary">{t("showcase.outcomeLabel")}</strong>{" "}
                    {o.result}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Program Cycle (formerly Section 8) */}
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 md:p-8 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-border pb-4 sm:pb-6">
          <div className="min-w-0">
            <Badge
              variant="outline"
              className="border-primary/30 text-primary mb-1 text-[10px] sm:text-xs"
            >
              {t("showcase.section2")}
            </Badge>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold text-foreground">
              {t("showcase.cycleHeading")}
            </h2>
            <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
              {t("showcase.cycleSub")}
            </p>
          </div>
          <Button onClick={onApplyClick} size="sm" className="font-bold shrink-0 w-full sm:w-auto">
            {t("showcase.submitForCountry")}
          </Button>
        </div>

        <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
          {yearCards.map((yc, idx) => (
            <div key={idx} className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-black text-primary">{yc.label}</span>
                <Badge className="bg-primary/10 text-primary hover:bg-primary/20">{yc.badge}</Badge>
              </div>
              <ul className="text-xs space-y-2.5 text-muted-foreground">
                {yc.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item.replace(/<\/?strong>/g, "").replaceAll("&ge;", "≥")}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 9 Project Outputs */}
      <section className="space-y-4 sm:space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2 px-2">
          <Badge
            variant="outline"
            className="border-primary/30 text-primary text-[10px] sm:text-xs"
          >
            {t("showcase.sectionOutputs")}
          </Badge>
          <h2 className="font-display text-xl sm:text-3xl font-extrabold text-foreground">
            {t("showcase.outputsHeading")}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">{t("showcase.outputsSub")}</p>
        </div>

        <div className="grid gap-3 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {outputs.map((out) => (
            <div
              key={out.id}
              className="p-4 rounded-xl border border-border bg-card space-y-2 hover:border-primary/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary">
                  {t("showcase.outputLabel")} {out.id}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-muted text-muted-foreground">
                  {out.category}
                </span>
              </div>
              <h4 className="font-display text-sm font-bold text-foreground">{out.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{out.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology & Certified Community Incentives */}
      <section className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <Card className="border-border">
          <CardContent className="p-4 sm:p-6 space-y-3 sm:space-y-4">
            <Badge
              variant="outline"
              className="border-primary/30 text-primary text-[10px] sm:text-xs"
            >
              {t("showcase.sectionMethodology")}
            </Badge>
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              {t("showcase.methodologyHeading")}
            </h3>
            <ul className="text-xs space-y-3 text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <BookOpen className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">{t("showcase.methodTot")}</strong>{" "}
                  {t("showcase.methodTotDesc")}
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Users className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">{t("showcase.methodVolunteer")}</strong>{" "}
                  {t("showcase.methodVolunteerDesc")}
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <HeartHandshake className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong className="text-foreground">{t("showcase.methodEngagement")}</strong>{" "}
                  {t("showcase.methodEngagementDesc")}
                </div>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-4 sm:p-6 space-y-3 sm:space-y-4">
            <Badge
              variant="outline"
              className="border-primary/30 text-primary text-[10px] sm:text-xs"
            >
              {t("showcase.sectionIncentives")}
            </Badge>
            <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
              {t("showcase.incentivesHeading")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("showcase.incentivesDesc")
                .replace(/<\/?strong>/g, "")
                .replaceAll("&ge;", "≥")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 pt-1">
              <div className="p-2 sm:p-2.5 rounded-lg bg-muted/40 border border-border text-xs font-medium flex items-center gap-2">
                <Droplets className="h-4 w-4 text-blue-500 shrink-0" />
                <span>{t("showcase.incentive1")}</span>
              </div>
              <div className="p-2 sm:p-2.5 rounded-lg bg-muted/40 border border-border text-xs font-medium flex items-center gap-2">
                <Sprout className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{t("showcase.incentive2")}</span>
              </div>
              <div className="p-2 sm:p-2.5 rounded-lg bg-muted/40 border border-border text-xs font-medium flex items-center gap-2">
                <Sun className="h-4 w-4 text-amber-500 shrink-0" />
                <span>{t("showcase.incentive3")}</span>
              </div>
              <div className="p-2 sm:p-2.5 rounded-lg bg-muted/40 border border-border text-xs font-medium flex items-center gap-2">
                <Coins className="h-4 w-4 text-primary shrink-0" />
                <span>{t("showcase.incentive4")}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Call to action at bottom */}
      <section className="rounded-2xl bg-primary text-primary-foreground p-6 sm:p-8 text-center space-y-3 sm:space-y-4 shadow-lg">
        <h3 className="font-display text-xl sm:text-2xl font-black">{t("showcase.ctaHeading")}</h3>
        <p className="text-xs sm:text-sm text-primary-foreground/90 max-w-xl mx-auto">
          {t("showcase.ctaDesc")}
        </p>
        <Button
          size="lg"
          variant="secondary"
          onClick={onApplyClick}
          className="font-bold text-primary gap-2 h-11"
        >
          {t("showcase.ctaButton")} <ArrowRight className="h-4 w-4" />
        </Button>
      </section>
    </div>
  );
}
