import { useTranslation } from "@/lib/i18n-provider";
export function ProposalLoadError() {
  const { t } = useTranslation();
  return (
    <div role="alert" className="mx-auto max-w-lg p-6 text-center">
      <p>{t("proposals.loadError")}</p>
      <button type="button" className="mt-3 underline" onClick={() => window.location.reload()}>
        {t("proposals.retry")}
      </button>
    </div>
  );
}
