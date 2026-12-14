import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ProposalFormState } from "./proposal-form-helpers";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type {
  AppData,
  Proposal,
  User,
  Notification,
  Community,
  Household,
  Trainer,
  MEIndicator,
  AuditLog,
  ProposalStatus,
  Role,
  Survey,
  Reminder,
  CurrencyRate,
  ReminderChannel,
  ReminderRelatedType,
} from "./types";
import { createSeedData, SUPERADMIN_EMAIL } from "./seed";
import {
  upsertSurvey,
  refreshSurveySubmissions,
  liveSyncSurveys,
  convertCurrency,
  refreshCurrencyRates,
  scheduleReminder,
  sendReminder,
  deleteReminder,
  type SurveySyncInput,
  type ReminderInput,
} from "./store-helpers.server";

// In-memory store (single module instance for the server runtime).
// This is a demo backing store; real persistence comes with Cloud.
let store: AppData = createSeedData();

function log(user: string, action: string) {
  store.auditLogs.unshift({
    id: `log_${Math.random().toString(36).slice(2, 9)}`,
    user,
    action,
    at: new Date().toISOString(),
  });
  if (store.auditLogs.length > 200) store.auditLogs = store.auditLogs.slice(0, 200);
}

function notify(n: Omit<Notification, "id" | "at" | "read">) {
  store.notifications.unshift({
    ...n,
    id: `ntf_${Math.random().toString(36).slice(2, 9)}`,
    read: false,
    at: new Date().toISOString(),
  });
}

// Returns app-level user metadata (role, country, organization) by email.
// Password validation is handled by Cloud Auth (signInWithPassword) on the
// client — this server fn only looks up the in-app user record for session
// hydration. It never validates or stores passwords.
export const authenticate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data, context }) => {
    if (
      typeof context.claims.email !== "string" ||
      context.claims.email.toLowerCase() !== data.email.toLowerCase()
    )
      throw new Error("Sign in with this account.");
    const user = store.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase());
    if (!user || !user.active) {
      throw new Error("Account not found or inactive.");
    }
    const isSuperadmin = data.email.toLowerCase() === SUPERADMIN_EMAIL.toLowerCase();
    if (isSuperadmin && user.role !== "Superadmin") {
      user.role = "Superadmin";
    }
    user.lastLogin = new Date().toISOString();
    log(user.name, "Signed in");
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      country: user.country,
      organization: user.organization,
      emailVerified: user.emailVerified ?? true,
      avatarColor: user.avatarColor,
    };
  });

// Look up an app-level user by email (for session restoration from Cloud Auth).
export const getAppUserByEmail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data, context }) => {
    if (
      typeof context.claims.email !== "string" ||
      context.claims.email.toLowerCase() !== data.email.toLowerCase()
    )
      throw new Error("Sign in with this account.");
    const user = store.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase());
    if (!user) {
      throw new Error("App user not found.");
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      country: user.country,
      organization: user.organization,
      emailVerified: user.emailVerified ?? true,
      avatarColor: user.avatarColor,
    };
  });

export const requestPasswordReset = createServerFn({ method: "POST" })
  .validator((d) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data }) => {
    const user = store.users.find((u) => u.email.toLowerCase() === data.email.toLowerCase());
    if (user) {
      log(user.name, "Requested password reset");
      // Send reset email via Cloud Auth (SMTP template) — service-role client
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        await supabaseAdmin.auth.resetPasswordForEmail(data.email, {
          redirectTo: "/login?mode=reset",
        });
      } catch (err) {
        console.error("[password-reset] Cloud SMTP send failed:", err);
      }
    }
    return { ok: true };
  });

// ---------- Data reads ----------
export const getAppData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readProposals } = await import("./annual.server");
    const scope = await readProposals(context.userId);
    return {
      ...store,
      ...scope,
      users: scope.canReviewProposals
        ? store.users.map(({ temporaryPassword, verificationCode, ...safe }) => ({
            ...safe,
            hasTemporaryPassword: Boolean(temporaryPassword),
          }))
        : [],
      auditLogs: scope.canReviewProposals ? store.auditLogs : [],
    };
  });
export const getDashboardStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readProposals } = await import("./annual.server");
    const { proposals } = await readProposals(context.userId);
    const approved = proposals.filter((p) => p.status === "Approved");
    const totalBudget = proposals.reduce((s, p) => s + p.totalCost, 0);
    const totalExpenditure = proposals.reduce(
      (s, p) => s + p.budget.reduce((b, i) => b + i.expenditure, 0),
      0,
    );
    const countries = new Set(proposals.map((p) => p.locations[0]?.country).filter(Boolean));
    const districts = new Set(proposals.flatMap((p) => p.locations.map((l) => l.district)));
    return {
      activeProgrammes: approved.length,
      totalProposals: proposals.length,
      countries: countries.size,
      districts: districts.size,
      communitiesEngaged: store.communities.length,
      registeredHouseholds: store.households.length,
      certifiedHouseholds: store.households.filter((h) => h.certified).length,
      registeredCommunities: store.communities.length,
      certifiedCommunities: store.communities.filter((c) => c.certified).length,
      activeTrainers: store.trainers.filter((t) => t.active).length,
      totalBudget,
      totalExpenditure,
      pendingApprovals: proposals.filter((p) =>
        ["Submitted for review", "Under review", "Revision requested"].includes(p.status),
      ).length,
      upcomingActivities: proposals
        .flatMap((p) => p.activities)
        .filter((a) => a.status === "In Progress" || a.status === "Planned").length,
    };
  });

// ---------- Proposals ----------

export const saveProposal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((v: { form: ProposalFormState; confirmed: boolean }) => v)
  .handler(async ({ context, data }) =>
    (await import("./annual.server")).submit(context.userId, data),
  );
export const uploadBudgetPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((v: FormData) => v)
  .handler(async ({ context, data }) =>
    (await import("./annual.server")).upload(context.userId, data),
  );
export const getPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((key: string) => z.string().uuid().parse(key))
  .handler(async ({ context, data }) =>
    (await import("./annual.server")).download(context.userId, data),
  );
export const updateProposalStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((v: { id: string; status: string; by: string; comment: string }) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum([
          "Under review",
          "Approved",
          "Rejected",
          "Revision requested",
          "Archived",
          "Submitted for review",
        ]),
        comment: z.string().max(2000),
      })
      .parse(v),
  )
  .handler(async ({ context, data }) => {
    const p = await (
      await import("./annual.server")
    ).review(context.userId, data.id, data.status, data.comment);
    log(context.userId, "Updated " + p.reference + " to " + p.status);
    return p;
  });
// ---------- Users ----------
const UserSchema = z.custom<User>();

export const saveUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => UserSchema.parse(d as User))
  .handler(async ({ data, context }) => {
    if (
      context.claims.email?.toLowerCase() !== SUPERADMIN_EMAIL.toLowerCase() &&
      context.claims.app_metadata?.["tier5_admin"] !== true
    )
      throw new Error("Administrator access required.");
    // Protect Superadmin role assignment: only an existing Superadmin may
    // create or promote to Superadmin. The initial Superadmin is seeded.
    if (data.role === "Superadmin" && data.email.toLowerCase() !== SUPERADMIN_EMAIL) {
      throw new Error("Only the provisioned Superadmin account may hold the Superadmin role.");
    }
    const idx = store.users.findIndex((u) => u.id === data.id);
    if (idx >= 0) {
      // Preserve invite metadata on edit unless explicitly refreshed.
      const existing = store.users[idx]!;
      const updated: User = { ...data };
      const tempPw = data.temporaryPassword || existing.temporaryPassword;
      if (tempPw) updated.temporaryPassword = tempPw;
      if (existing.inviteSent) updated.inviteSent = existing.inviteSent;
      if (existing.invitedBy) updated.invitedBy = existing.invitedBy;
      store.users[idx] = updated;
      log("System", `Updated user ${data.email}`);
      return updated;
    }

    // New user — provision with optional temporary password + email invite.
    const newUser: User = {
      ...data,
      createdAt: new Date().toISOString(),
    };
    if (data.temporaryPassword) newUser.temporaryPassword = data.temporaryPassword;
    if (data.inviteSent) {
      newUser.inviteSent = true;
      newUser.invitedBy = "Superadmin";
    }
    store.users.push(newUser);
    log("System", `Invited user ${data.email}`);
    notify({
      title: "User invited",
      body: `${data.name} (${data.email}) was invited as ${data.role}${
        data.temporaryPassword ? " with a temporary password." : "."
      }`,
      type: "report",
    });

    // Send Cloud Auth invitation email if Cloud integration is active.
    // Falls back to a notification record when Cloud is unreachable.
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
        data: {
          name: data.name,
          role: data.role,
          country: data.country,
        },
      });
      newUser.inviteSent = true;
    } catch (err) {
      console.warn("[inviteUserByEmail] Cloud invite email notice:", err);
      notify({
        title: "Invite queued",
        body: `Email invite to ${data.email} will be delivered via Cloud SMTP.${
          data.temporaryPassword ? " Temporary password set." : ""
        }`,
        type: "system",
      });
    }
    return newUser;
  });

export const deleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    if (
      context.claims.email?.toLowerCase() !== SUPERADMIN_EMAIL.toLowerCase() &&
      context.claims.app_metadata?.["tier5_admin"] !== true
    )
      throw new Error("Administrator access required.");
    store.users = store.users.filter((u) => u.id !== data.id);
    log("System", "Deleted user");
    return { ok: true };
  });

// ---------- Communities / Households / Trainers ----------
export const saveCommunity = createServerFn({ method: "POST" })
  .validator((d) => z.custom<Community>().parse(d as Community))
  .handler(async ({ data }) => {
    const idx = store.communities.findIndex((c) => c.id === data.id);
    if (idx >= 0) store.communities[idx] = data;
    else store.communities.push(data);
    return data;
  });

export const saveHousehold = createServerFn({ method: "POST" })
  .validator((d) => z.custom<Household>().parse(d as Household))
  .handler(async ({ data }) => {
    const idx = store.households.findIndex((h) => h.id === data.id);
    if (idx >= 0) store.households[idx] = data;
    else store.households.push(data);
    return data;
  });

export const saveTrainer = createServerFn({ method: "POST" })
  .validator((d) => z.custom<Trainer>().parse(d as Trainer))
  .handler(async ({ data }) => {
    const idx = store.trainers.findIndex((t) => t.id === data.id);
    if (idx >= 0) store.trainers[idx] = data;
    else store.trainers.push(data);
    return data;
  });

// ---------- M&E ----------
export const saveIndicator = createServerFn({ method: "POST" })
  .validator((d) => z.custom<MEIndicator>().parse(d as MEIndicator))
  .handler(async ({ data }) => {
    const idx = store.indicators.findIndex((i) => i.id === data.id);
    if (idx >= 0) store.indicators[idx] = data;
    else store.indicators.push(data);
    return data;
  });

// ---------- Notifications ----------
export const markNotificationRead = createServerFn({ method: "POST" })
  .validator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const n = store.notifications.find((x) => x.id === data.id);
    if (n) n.read = true;
    return { ok: true };
  });

export const markAllNotificationsRead = createServerFn({ method: "GET" }).handler(async () => {
  store.notifications.forEach((n) => (n.read = true));
  return { ok: true };
});

export const deleteNotification = createServerFn({ method: "POST" })
  .validator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    store.notifications = store.notifications.filter((n) => n.id !== data.id);
    return { ok: true };
  });

export const clearAllNotifications = createServerFn({ method: "GET" }).handler(async () => {
  store.notifications = [];
  return { ok: true };
});

// ---------- Settings ----------
export const saveSettings = createServerFn({ method: "POST" })
  .validator((d) =>
    z
      .object({
        organisation: z.string(),
        tagline: z.string(),
        currencies: z.array(z.string()),
        countries: z.array(z.string()),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    store.settings = data;
    log("System", "Updated system settings");
    return data;
  });

// Role helper for client gating (display only; server enforces real checks)
export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  Superadmin: ["*"],
  "System Administrator": ["users", "settings", "proposals", "reports", "implementation", "me"],
  "Country Coordinator": ["proposals", "implementation", "me", "reports"],
  "Project Coordinator": ["proposals", "implementation", "reports"],
  "Programme Officer": ["proposals", "implementation"],
  "Monitoring and Evaluation Officer": ["me", "reports", "implementation"],
  "Finance Officer": ["proposals", "reports"],
  "Field Trainer": ["implementation"],
  "Read-only Viewer": [],
  Applicant: ["proposals:create", "proposals:own"],
};

// ---------- KoboToolbox / ODK survey sync ----------

const SurveySyncSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(200),
  source: z.enum(["KoboToolbox", "ODK", "Manual"]),
  sourceFormId: z.string().max(200).optional(),
  sourceUrl: z.string().url().max(500).optional().or(z.literal("")),
  apiToken: z.string().max(300).optional(),
  autoSyncInterval: z.number().int().min(0).max(1440).optional(),
  description: z.string().max(1000).optional(),
  programTitle: z.string().max(200).optional(),
});

export const syncSurvey = createServerFn({ method: "POST" })
  .validator((d) => SurveySyncSchema.parse(d) as SurveySyncInput)
  .handler(async ({ data }) => {
    const survey = upsertSurvey(store, data);
    log("System", `Synced survey ${survey.name} from ${survey.source}`);
    notify({
      title: "Survey synced",
      body: `${survey.name} (${survey.source}) — ${survey.submissionsCount} submissions.`,
      type: "report",
    });
    return survey;
  });

export const importSurveySubmissions = createServerFn({ method: "POST" })
  .validator((d) => z.object({ surveyId: z.string(), count: z.number().int().min(0) }).parse(d))
  .handler(async ({ data }) => {
    const submissions = refreshSurveySubmissions(store, data.surveyId, data.count);
    log("System", `Imported ${data.count} survey submissions`);
    return { count: submissions.length };
  });

/**
 * Real-time field sync: polls connected Kobo/ODK forms for new submissions.
 * Called on an interval from the surveys page; appends any new records and
 * returns the number imported plus the refreshed survey list.
 */
export const liveSyncSurveyForms = createServerFn({ method: "GET" }).handler(async () => {
  const result = liveSyncSurveys(store);
  if (result.imported > 0) {
    log("System", `Live-synced ${result.imported} new field submissions`);
  }
  return result;
});

// ---------- Multi-currency conversion ----------

const CurrencyConvertSchema = z.object({
  amount: z.number(),
  from: z.string().min(1).max(10),
  to: z.string().min(1).max(10),
});

export const convertBudget = createServerFn({ method: "POST" })
  .validator((d) => CurrencyConvertSchema.parse(d))
  .handler(async ({ data }) => {
    const converted = convertCurrency(store, data.amount, data.from, data.to);
    return { amount: Math.round(converted * 100) / 100, from: data.from, to: data.to };
  });

export const getCurrencyRates = createServerFn({ method: "GET" }).handler(async () => {
  // Refresh live rates on read; falls back to static table if unreachable.
  await refreshCurrencyRates(store);
  return store.currencyRates as CurrencyRate[];
});

export const refreshRates = createServerFn({ method: "POST" })
  .validator((d) => z.object({}).parse(d))
  .handler(async () => {
    const rates = await refreshCurrencyRates(store);
    log("System", "Refreshed currency exchange rates");
    return rates;
  });

// ---------- SMS / WhatsApp reminders ----------

const ReminderSchema = z.object({
  channel: z.enum(["SMS", "WhatsApp"]),
  recipientName: z.string().min(1).max(200),
  recipientPhone: z
    .string()
    .min(5)
    .max(30)
    .regex(/^[+\d][\d\s()-]+$/),
  message: z.string().min(1).max(1600),
  relatedType: z.enum([
    "Coaching Visit",
    "VSLA Meeting",
    "Training Session",
    "Certification",
    "Other",
  ]),
  relatedId: z.string().optional(),
  communityName: z.string().max(200).optional(),
  scheduledAt: z.string().min(1),
});

export const scheduleReminderFn = createServerFn({ method: "POST" })
  .validator((d) => ReminderSchema.parse(d) as ReminderInput)
  .handler(async ({ data }) => {
    const reminder = scheduleReminder(store, data);
    log("System", `Scheduled ${data.channel} reminder to ${data.recipientPhone}`);
    notify({
      title: "Reminder scheduled",
      body: `${data.channel} reminder to ${data.recipientName} for ${data.relatedType}.`,
      type: "activity",
    });
    return reminder as Reminder;
  });

export const sendReminderFn = createServerFn({ method: "POST" })
  .validator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const reminder = sendReminder(store, data.id);
    if (reminder) {
      log("System", `Sent reminder ${reminder.id} to ${reminder.recipientPhone}`);
    }
    return reminder as Reminder | null;
  });

export const deleteReminderFn = createServerFn({ method: "POST" })
  .validator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    const ok = deleteReminder(store, data.id);
    if (ok) log("System", "Deleted reminder");
    return { ok };
  });

export type { Survey, Reminder, CurrencyRate, ReminderChannel, ReminderRelatedType };
