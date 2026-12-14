import { createFileRoute } from "@tanstack/react-router";
import { LandingProposalForm } from "@/components/landing-proposal-form";
export const Route = createFileRoute("/proposals/new")({
  head: () => ({ meta: [{ title: "Tier 5 — FARM STEW annual proposal" }] }),
  component: () => <LandingProposalForm />,
});
