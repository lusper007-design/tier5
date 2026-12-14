import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Proposal, ProposalStatus } from "./types";
import { SUPERADMIN_EMAIL } from "./seed";
import { partnerKey, buildProposalFromState } from "./proposal-form-helpers";
import { submission } from "./annual-validation";
import type { ProposalFormState } from "./proposal-form-helpers";
const table = () => (supabaseAdmin as unknown as SupabaseClient).from("tier5_proposals");
const plans = () => supabaseAdmin.storage.from("tier5-plans");
async function actor(id: string) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(id);
  const u = data.user;
  if (error || !u?.email_confirmed_at || !u.email)
    throw new Error("Sign in with a verified email first.");
  const staff =
    u.email.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase() ||
    u.app_metadata["tier5_reviewer"] === true;
  const partner = u.app_metadata["tier5_partner_id"];
  return {
    id,
    email: u.email,
    staff,
    partner: typeof partner === "string" && partner.trim() ? partner.trim() : null,
  };
}
export async function upload(id: string, data: FormData) {
  await actor(id);
  const file = data.get("plan");
  if (
    !(file instanceof File) ||
    !file.size ||
    file.size > 10485760 ||
    file.name.length > 255 ||
    !/[.](pdf|docx?|xlsx?)$/i.test(file.name)
  )
    throw new Error("Select a PDF, Word or Excel file up to 10 MB.");
  const path = id + "/" + crypto.randomUUID() + "." + file.name.split(".").pop()!.toLowerCase();
  const { error } = await plans().upload(path, file, { upsert: false });
  if (error) throw new Error("Could not store the plan. Please retry.");
  return { url: path };
}
export async function submit(id: string, input: unknown) {
  const u = await actor(id);
  const { form: f } = submission.parse(input);
  const path = f.budgetPlanFileUrl;
  if (
    !path.startsWith(id + "/") ||
    !/^[-a-f0-9]{36}[.](pdf|docx?|xlsx?)$/.test(path.slice(id.length + 1)) ||
    !f.budgetPlanFileName.toLowerCase().endsWith(path.slice(-path.split(".").pop()!.length - 1))
  )
    throw new Error("Please upload your budget plan again.");
  const info = await plans().info(path);
  if (info.error || Number(info.data.size ?? info.data.metadata?.["size"]) !== f.budgetPlanFileSize)
    throw new Error("Cannot verify the budget plan. Please upload it again.");
  const form: ProposalFormState = {
    ...f,
    locations: f.locations.map((l) => ({
      ...l,
      year: f.programmeYear,
      traditionalAuthority: l.localAuthority,
    })),
    startYear: Number(f.startDate.slice(0, 4)),
    endYear: Number(f.endDate.slice(0, 4)),
    totalCost: f.annualBudget,
    year1Budget: 0,
    year2Budget: 0,
    year3Budget: 0,
    fundingRequirements: "",
  };
  const p = buildProposalFromState(form);
  p.id = crypto.randomUUID();
  p.createdByUserId = id;
  p.createdBy = u.email;
  p.submittedAt = p.createdAt;
  const { error } = await table().insert({
    id: p.id,
    owner_id: id,
    partner_key: partnerKey(p.implementingOrg),
    partner_id: u.partner ?? (u.staff ? null : "account:" + id),
    plan_path: path,
    payload: p,
  });
  if (error?.code === "23505") return { duplicate: true as const };
  if (error) throw new Error("Submission failed. Your draft has been retained.");
  return { duplicate: false as const, proposal: p };
}
export async function readProposals(id: string) {
  const u = await actor(id);
  let q = table().select("payload").order("created_at", { ascending: false });
  if (!u.staff) q = q.eq("owner_id", id);
  const { data, error } = await q;
  if (error) throw new Error("Cannot load proposals.");
  return {
    proposals: (data ?? []).map((row) => row["payload"] as Proposal),
    canReviewProposals: u.staff,
  };
}
export async function download(id: string, key: string) {
  const u = await actor(id);
  let q = table().select("plan_path").eq("id", key);
  if (!u.staff) q = q.eq("owner_id", id);
  const { data, error } = await q.single();
  if (error || !data) throw new Error("Plan unavailable");
  const link = await plans().createSignedUrl(data["plan_path"], 90, { download: true });
  if (link.error) throw new Error("Plan unavailable");
  return link.data.signedUrl;
}
export async function review(id: string, key: string, status: ProposalStatus, comment: string) {
  const u = await actor(id);
  if (!u.staff) throw new Error("Reviewer access required.");
  const { data, error } = await table().select("payload,version").eq("id", key).single();
  if (error || !data) throw new Error("Proposal unavailable");
  const p = data["payload"] as Proposal;
  p.status = status;
  p.updatedAt = new Date().toISOString();
  p.approvalHistory.push({
    id: crypto.randomUUID(),
    status,
    by: u.email,
    comment,
    at: p.updatedAt,
  });
  const result = await table()
    .update({ payload: p, version: data["version"] + 1 })
    .eq("id", key)
    .eq("version", data["version"])
    .select("id")
    .single();
  if (result.error) throw new Error("Reload before reviewing this proposal.");
  return p;
}
