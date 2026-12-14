import type { Proposal } from "@/lib/types";
import { proposalSections } from "@/lib/export-document";
import { useTranslation } from "@/lib/i18n-provider";
export function ProposalSummary({
  proposal,
  edit,
}: {
  proposal: Proposal;
  edit?: (n: number) => void;
}) {
  const { locale, t } = useTranslation();
  return (
    <div className="space-y-4">
      {proposalSections(proposal, locale).map(({ title, rows }, i) => (
        <section className="rounded-xl border p-4" key={i}>
          <div className="flex justify-between gap-2">
            <h3 className="font-bold text-primary">{title}</h3>
            {edit && (
              <button type="button" className="underline" onClick={() => edit(i + 1)}>
                {t("wizard.s7.edit")}
              </button>
            )}
          </div>
          <dl>
            {rows.map(([k, v], j) => (
              <div
                key={j}
                className="grid gap-1 sm:grid-cols-3 border-b last:border-b-0 py-2 text-sm"
              >
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="sm:col-span-2 whitespace-pre-wrap break-words min-w-0">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
