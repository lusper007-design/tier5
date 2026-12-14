import React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  DollarSign,
  MapPin,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Navigation,
  Loader2,
  Upload,
  FileText,
  X,
} from "lucide-react";
import { ClientOnly } from "@tanstack/react-router";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n-provider";
import { sanitizeBudget, type ProposalFormState } from "@/lib/proposal-form-helpers";

const LocationPickerMap = React.lazy(() => import("@/components/location-picker-map"));

export function StepFunding({
  form,
  setForm,
  uploading,
  fileInputRef,
  onFileSelect,
  onRemoveFile,
  onPrev,
  onNext,
}: {
  form: ProposalFormState;
  setForm: React.Dispatch<React.SetStateAction<ProposalFormState>>;
  uploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20">
        <CardTitle className="text-xl flex items-center gap-2">
          <DollarSign className="h-5 w-5 text-primary" /> {t("wizard.s3.title")}
        </CardTitle>
        <CardDescription>{t("wizard.s3.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="p-6 space-y-5">
        {/* Currency selection */}
        <div>
          <label className="text-xs font-bold">{t("wizard.s3.currency")} *</label>
          <Input
            maxLength={3}
            value={form.currency}
            onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))}
          />
        </div>

        {/* Annual Programme Budget — single one-year value */}
        <div>
          <label className="text-xs font-bold">{t("wizard.s3.annualBudget")} *</label>
          <Input
            type="number"
            min={0.01}
            step="any"
            required
            placeholder={t("wizard.s3.annualBudgetPh") || "e.g. 50000"}
            value={form.annualBudget === 0 ? "" : form.annualBudget}
            onChange={(e) => {
              const raw = e.target.value;
              if (raw === "") {
                setForm((p) => ({ ...p, annualBudget: "" }));
              } else {
                const parsed = Number(raw);
                setForm((p) => ({ ...p, annualBudget: sanitizeBudget(parsed) }));
              }
            }}
          />
          <p className="text-[11px] text-muted-foreground mt-1">
            {t("wizard.s3.annualBudgetHint")}
          </p>
        </div>

        {/* Budget Implementation Plan — mandatory document upload */}
        <div className="space-y-2">
          <p className="mb-3">
            {t("wizard.s3.totalCost")}{" "}
            <strong>
              {form.currency} {form.annualBudget || 0}
            </strong>
          </p>
          <label className="text-xs font-bold">{t("wizard.s3.budgetPlan")} *</label>

          {!form.budgetPlanFileName ? (
            <div
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
            >
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium text-foreground">{t("wizard.budget.dragDrop")}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{t("wizard.budget.formats")}</p>
            </div>
          ) : (
            <div className="border border-primary/30 rounded-xl p-4 flex items-center justify-between gap-3 bg-primary/5">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="h-5 w-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {form.budgetPlanFileName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {(form.budgetPlanFileSize / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={onRemoveFile}
                className="text-red-500 hover:text-red-600 shrink-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            disabled={uploading}
            accept=".pdf,.doc,.docx,.xls,.xlsx"
            onChange={onFileSelect}
            className="hidden"
          />

          {uploading && (
            <p className="text-xs text-primary flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("wizard.budget.uploading")}
            </p>
          )}
        </div>

        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onPrev} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("wizard.previous")}
          </Button>
          <Button type="button" onClick={onNext} className="gap-2">
            {t("wizard.next")}: {t("wizard.s4.title")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function StepLocations({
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
  const [pingingIndex, setPingingIndex] = React.useState<number | null>(null);

  const handlePingLocation = (idx: number) => {
    const id = form.locations[idx]?.id;
    if (!window.isSecureContext || !navigator.geolocation) {
      toast.error(t("wizard.gps.unsupported") || "Geolocation is not supported by your browser");
      return;
    }

    setPingingIndex(idx);
    toast.info(t("wizard.gps.requesting") || "Requesting GPS coordinates from your device...");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setForm((prev) => ({
          ...prev,
          locations: prev.locations.map((loc, i) => (loc.id === id ? { ...loc, lat, lng } : loc)),
        }));
        setPingingIndex(null);
        toast.success(
          `${t("wizard.gps.captured") || "Captured GPS"}: ${lat}, ${lng} (±${Math.round(pos.coords.accuracy)}m)`,
        );
      },
      (err) => {
        setPingingIndex(null);
        toast.error(t(err.code === 1 ? "wizard.denied" : "wizard.unavailable"));
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  const addLocation = () => {
    setForm((p) => ({
      ...p,
      locations: [
        ...p.locations,
        {
          id: `loc_${Date.now()}`,
          country: "",
          district: "",
          traditionalAuthority: "",
          localAuthority: "",
          community: "",
          lat: NaN,
          lng: NaN,
          year: p.programmeYear,
          description: "",
        },
      ],
    }));
  };

  const removeLocation = (index: number) => {
    if (form.locations.length <= 1) return;
    setForm((p) => ({
      ...p,
      locations: p.locations.filter((_, i) => i !== index),
    }));
  };

  return (
    <Card className="card-elevated">
      <CardHeader className="border-b border-border bg-muted/20 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" /> {t("wizard.s4.title")}
          </CardTitle>
          <CardDescription>{t("wizard.gpsGuide")}</CardDescription>
        </div>
        <Button type="button" size="sm" onClick={addLocation} className="gap-1.5 font-bold">
          <Plus className="h-4 w-4" /> {t("wizard.s4.addLocation")}
        </Button>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        {form.locations.map((loc, idx) => (
          <div key={loc.id} className="p-4 rounded-xl border border-border bg-muted/10 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary" />{" "}
                {loc.community || `${t("wizard.s4.unnamed")} #${idx + 1}`}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handlePingLocation(idx)}
                  disabled={pingingIndex !== null}
                  className="gap-1.5 text-xs font-bold border-primary/40 text-primary hover:bg-primary/10"
                >
                  {pingingIndex === idx ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> {t("wizard.s4.pinging")}
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3.5 w-3.5 text-primary" /> {t("wizard.s4.ping")}
                    </>
                  )}
                </Button>
                {form.locations.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => removeLocation(idx)}
                    className="text-red-500 hover:text-red-600 h-8 w-8 p-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  {t("wizard.s4.country")}
                </label>
                <Input
                  placeholder="Malawi"
                  maxLength={150}
                  value={loc.country}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) =>
                        i === idx ? { ...l, country: val } : l,
                      ),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  {t("wizard.s4.district")}
                </label>
                <Input
                  placeholder="Machinga"
                  maxLength={150}
                  value={loc.district}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) =>
                        i === idx ? { ...l, district: val } : l,
                      ),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  {t("wizard.s4.ta")}
                </label>
                <Input
                  placeholder="Local Authority / TA Liwonde"
                  maxLength={150}
                  value={loc.localAuthority ?? loc.traditionalAuthority ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) =>
                        i === idx ? { ...l, localAuthority: val, traditionalAuthority: val } : l,
                      ),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  {t("wizard.s4.community")}
                </label>
                <Input
                  placeholder="Mthawira"
                  maxLength={150}
                  value={loc.community}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) =>
                        i === idx ? { ...l, community: val } : l,
                      ),
                    }));
                  }}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold">{t("wizard.s4.lat")}</label>
                <Input
                  type="number"
                  step="any"
                  value={Number.isFinite(loc.lat) ? loc.lat : ""}
                  placeholder="-15.12345"
                  onChange={(e) => {
                    const val = e.target.valueAsNumber;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) => (i === idx ? { ...l, lat: val } : l)),
                    }));
                  }}
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  {t("wizard.s4.lng")}
                </label>
                <Input
                  type="number"
                  step="any"
                  value={Number.isFinite(loc.lng) ? loc.lng : ""}
                  placeholder="35.12345"
                  onChange={(e) => {
                    const val = e.target.valueAsNumber;
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) => (i === idx ? { ...l, lng: val } : l)),
                    }));
                  }}
                />
              </div>
            </div>

            <ClientOnly
              fallback={
                <div className="h-64 bg-muted animate-pulse rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                  {t("wizard.s4.loadingMap")}
                </div>
              }
            >
              <React.Suspense
                fallback={
                  <div className="h-64 bg-muted animate-pulse rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                    {t("wizard.s4.loadingMap")}
                  </div>
                }
              >
                <LocationPickerMap
                  lat={loc.lat}
                  lng={loc.lng}
                  communityName={loc.community}
                  onChange={(lat, lng) => {
                    setForm((prev) => ({
                      ...prev,
                      locations: prev.locations.map((l, i) =>
                        l.id === loc.id ? { ...l, lat, lng } : l,
                      ),
                    }));
                  }}
                />
              </React.Suspense>
            </ClientOnly>

            {/* Per-community socioeconomic description / justification */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-muted-foreground">
                {t("wizard.s4.communityDesc")}
              </label>
              <Textarea
                rows={4}
                placeholder={t("wizard.s4.communityDescPh")}
                maxLength={2000}
                value={loc.description ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    locations: prev.locations.map((l, i) =>
                      i === idx ? { ...l, description: val } : l,
                    ),
                  }));
                }}
              />
              <p className="text-[10px] text-muted-foreground">
                {t("wizard.s4.communityDescHint")}
              </p>
            </div>
          </div>
        ))}

        <div className="flex justify-between pt-4">
          <Button type="button" variant="outline" onClick={onPrev} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {t("wizard.previous")}
          </Button>
          <Button type="button" onClick={onNext} className="gap-2">
            {t("wizard.next")}: {t("wizard.s5.title")} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
