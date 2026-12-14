import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { FARM_STEW_LOGO_URL } from "@/lib/export-document";
import { LandingProposalForm } from "@/components/landing-proposal-form";
import { Tier5ProposalShowcase } from "@/components/tier5-proposal-showcase";
import { LanguageSwitcher } from "@/components/language-switcher";
import { LanguageDetectionBanner } from "@/components/language-detection";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Globe, LogIn, Sun, Moon, FileText, LayoutGrid, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n-provider";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FARM STEW Tier 5" },
      {
        name: "description",
        content: "Digitised FARM STEW Annual Tier 5 Proposal & Community Management System.",
      },
      { property: "og:title", content: "FARM STEW Tier 5" },
      {
        property: "og:description",
        content: "Digitised FARM STEW Annual Tier 5 Proposal & Community Management System.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const formSectionRef = useRef<HTMLDivElement>(null);

  const handleApplyClick = () => {
    if (!user) {
      navigate({ to: "/login" });
      return;
    }
    if (!user.emailVerified) {
      navigate({ to: "/verify-email", search: { email: user.email, verified: "" } });
      return;
    }
    setShowApplicationForm(true);
    setTimeout(() => {
      formSectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <LanguageDetectionBanner />
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur">
        <div className="container max-w-7xl mx-auto flex h-16 sm:h-20 items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <img
              src={FARM_STEW_LOGO_URL}
              alt="FARM STEW Logo"
              className="h-9 sm:h-12 w-auto object-contain shrink-0"
            />
            <div className="min-w-0 hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="font-display text-base sm:text-xl font-black tracking-tight text-primary uppercase block leading-tight">
                  {t("brand.farmstew")}
                </span>
                <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] sm:text-xs font-bold text-primary uppercase tracking-wide">
                  {t("brand.impact360")}
                </span>
              </div>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-medium hidden md:inline">
                {t("brand.tagline")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <LanguageSwitcher />

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>

            <Badge
              variant="outline"
              className="hidden lg:flex gap-1.5 py-1 px-3 border-primary/30 text-primary"
            >
              <Globe className="h-3.5 w-3.5" /> {t("brand.internationalNgo")}
            </Badge>

            {/* Apply Now button in header */}
            <Button
              size="sm"
              variant={showApplicationForm ? "outline" : "default"}
              onClick={handleApplyClick}
              className="gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm px-2.5 sm:px-4"
            >
              <FileText className="h-4 w-4" />
              <span className="hidden xs:inline">{t("landing.applyNow")}</span>
              <span className="xs:hidden">{t("landing.apply")}</span>
            </Button>

            {/* System portal login: icon only with accessible label & tooltip */}
            <Link to="/login" title="Login to System Portal" aria-label="Login to System Portal">
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9 text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Login to System Portal"
              >
                <LogIn className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 container max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-12 space-y-8 sm:space-y-12 w-full min-w-0">
        {/* Application Form — shown exclusively when active, hiding the main page content */}
        {showApplicationForm ? (
          <div
            ref={formSectionRef}
            className="rounded-2xl sm:rounded-3xl border-2 border-primary/30 bg-card p-4 sm:p-8 lg:p-10 shadow-xl space-y-4 sm:space-y-6 relative"
          >
            <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4 gap-3">
              <div className="min-w-0">
                <Badge className="bg-primary text-primary-foreground font-bold mb-1 text-[10px] sm:text-xs">
                  {t("landing.wizardBadge")}
                </Badge>
                <h2 className="font-display text-xl sm:text-2xl lg:text-3xl font-black text-foreground">
                  {t("landing.formTitle")}
                </h2>
                <p className="text-[11px] sm:text-xs lg:text-sm text-muted-foreground">
                  {t("landing.formDesc")}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowApplicationForm(false)}
                className="gap-1 text-muted-foreground hover:text-foreground shrink-0"
              >
                <X className="h-4 w-4" />{" "}
                <span className="hidden sm:inline">{t("landing.close")}</span>
              </Button>
            </div>

            <LandingProposalForm />
          </div>
        ) : (
          /* Website Landing & Document Visualizer — only shown when the form is closed */
          <Tier5ProposalShowcase onApplyClick={handleApplyClick} />
        )}
      </main>

      <footer className="border-t border-border bg-muted/30 py-6 sm:py-8 text-center text-[11px] sm:text-xs text-muted-foreground">
        <div className="container max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-semibold text-foreground">{t("landing.footerOrg")}</p>
          <p>{t("brand.acronym")}</p>
          <div className="pt-2 flex flex-col sm:flex-row justify-center gap-2 sm:gap-4 text-xs font-medium">
            <button
              onClick={handleApplyClick}
              className="text-primary hover:underline font-semibold"
            >
              {t("landing.submitProposal")}
            </button>
            <span className="hidden sm:inline">•</span>
            <Link to="/login" className="text-muted-foreground hover:text-foreground">
              {t("landing.staffPortal")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
