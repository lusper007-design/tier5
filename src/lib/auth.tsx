import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { authenticate, requestPasswordReset, getAppUserByEmail } from "./store.functions";
import { supabase } from "@/integrations/supabase/client";
import type { Role } from "./types";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  country: string;
  organization?: string | undefined;
  emailVerified?: boolean | undefined;
  avatarColor?: string | undefined;
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<SessionUser>;
  signUp: (data: {
    email: string;
    password: string;
    name: string;
    country: string;
    organization: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateUserSession: (u: SessionUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "farmstew.session";
const ACTIVITY_KEY = "farmstew.lastActivity";

// Session timeout configuration (30 minutes of inactivity)
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
const WARNING_AT_MS = 5 * 60 * 1000; // warn 5 min before lockout

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const authFn = useServerFn(authenticate);
  const reset = useServerFn(requestPasswordReset);
  const getAppUser = useServerFn(getAppUserByEmail);

  // On initial load, restore a Cloud Auth session if one exists.
  useEffect(() => {
    let cancelled = false;
    async function restore() {
      try {
        // Check for existing Cloud Auth session
        const { data } = await supabase.auth.getUser();
        if (data.user && !cancelled) {
          const isEmailConfirmed = !!data.user.email_confirmed_at;
          // Restore app-level user metadata from the server store
          try {
            const appUser = await getAppUser({ data: { email: data.user.email ?? "" } });
            if (!cancelled && appUser) {
              const resolved: SessionUser = {
                ...appUser,
                emailVerified: isEmailConfirmed,
              };
              setUser(resolved);
              localStorage.setItem(STORAGE_KEY, JSON.stringify(resolved));
            }
          } catch {
            // Cloud session exists but no app-level user — use fallback
            if (!cancelled) {
              const meta = data.user.user_metadata ?? {};
              const fallback: SessionUser = {
                id: data.user.id,
                name: (meta["name"] as string) ?? data.user.email ?? "User",
                email: data.user.email ?? "",
                role: "Applicant",
                country: (meta["country"] as string) ?? "Global",
                organization: meta["organization"] as string | undefined,
                emailVerified: isEmailConfirmed,
              };
              setUser(fallback);
              localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
            }
          }
        } else {
          // No Cloud session — clear any stale localStorage ghost so the user
          // is properly treated as unauthenticated (no ghost session).
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            /* ignore */
          }
          if (!cancelled) setUser(null);
        }
      } catch {
        // Cloud not available — do NOT restore a ghost from localStorage.
        // An unauthenticated user must be treated as such.
        if (!cancelled) setUser(null);
      }
      if (!cancelled) setLoading(false);
    }
    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for Cloud Auth session changes.
  // CRITICAL: When a user clicks the email verification link, Cloud Auth
  // establishes a session via the URL hash (#access_token=...&type=signup).
  // If Cloud's redirect URL allow-list sends the user to "/" (the Site URL)
  // instead of "/verify-email", we detect the fresh session here and
  // redirect to /verify-email so the verification flow completes correctly.
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        setUser(null);
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      // A fresh SIGNED_IN from an email link — the URL hash still contains
      // the auth tokens. Redirect to /verify-email to finish the flow.
      if (
        (event === "SIGNED_IN" || event === "USER_UPDATED") &&
        session?.user?.email_confirmed_at &&
        typeof window !== "undefined"
      ) {
        const hash = window.location.hash ?? "";
        const isFromEmailLink =
          hash.includes("type=signup") ||
          hash.includes("type=recovery") ||
          hash.includes("access_token");
        const currentPath = window.location.pathname;
        if (isFromEmailLink && currentPath !== "/verify-email" && currentPath !== "/login") {
          const emailParam = encodeURIComponent(session.user.email ?? "");
          // Clear the hash so we don't re-trigger on reload, then redirect.
          window.location.assign(`/verify-email?verified=1&email=${emailParam}`);
        }
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- Session inactivity tracking ---
  useEffect(() => {
    if (!user) return;

    const markActivity = () => {
      try {
        localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
      } catch {
        /* ignore */
      }
    };

    markActivity();

    const events = ["mousedown", "keydown", "scroll", "touchstart", "click"];
    events.forEach((e) => window.addEventListener(e, markActivity, { passive: true }));

    const interval = window.setInterval(() => {
      try {
        const last = Number(localStorage.getItem(ACTIVITY_KEY) ?? Date.now());
        const idle = Date.now() - last;
        if (idle >= SESSION_TIMEOUT_MS) {
          // Auto sign-out via Cloud Auth
          supabase.auth.signOut();
          setUser(null);
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(ACTIVITY_KEY);
          window.location.assign("/login?reason=timeout");
        } else if (idle >= SESSION_TIMEOUT_MS - WARNING_AT_MS) {
          // Show warning toast (imported lazily to avoid SSR issues)
          const remaining = Math.ceil((SESSION_TIMEOUT_MS - idle) / 60000);
          import("sonner").then(({ toast }) => {
            toast.warning(
              `Session expires in ${remaining} min — stay active to remain signed in.`,
              {
                id: "session-timeout",
                duration: 10000,
              },
            );
          });
        }
      } catch {
        /* ignore */
      }
    }, 30 * 1000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, markActivity));
      window.clearInterval(interval);
    };
  }, [user]);

  const signIn = async (email: string, password: string) => {
    if (!email || !password) throw new Error("Please enter your email and password.");

    const emailNorm = email.trim().toLowerCase();

    // 1. Validate credentials against Cloud Auth (real password validation)
    const { data: authData, error } = await supabase.auth.signInWithPassword({
      email: emailNorm,
      password,
    });
    if (error) {
      const errMsg = error.message?.toLowerCase() ?? "";
      if (
        errMsg.includes("not confirmed") ||
        errMsg.includes("email_not_confirmed") ||
        errMsg.includes("unconfirmed")
      ) {
        throw new Error("EMAIL_NOT_VERIFIED");
      }
      throw new Error("Invalid email address or password.");
    }
    if (!authData?.user) {
      throw new Error("Invalid email address or password.");
    }

    // 2. The applicant must verify by clicking the emailed link. Never confirm
    //    the address here: that would let anyone with a password skip verification.
    if (!authData.user.email_confirmed_at) {
      await supabase.auth.signOut();
      throw new Error("EMAIL_NOT_VERIFIED");
    }

    // 3. Get or create the app-level user record (role, country, org)
    const meta2 = authData.user.user_metadata ?? {};
    let appUser: SessionUser;
    try {
      appUser = await authFn({ data: { email: authData.user.email ?? email } });
      appUser = {
        ...appUser,
        emailVerified: true,
      };
    } catch {
      // If the app store doesn't have this user, create a fallback Applicant
      appUser = {
        id: authData.user.id,
        name: (meta2["name"] as string) ?? authData.user.email ?? "User",
        email: authData.user.email ?? email,
        role: "Applicant",
        country: (meta2["country"] as string) ?? "Global",
        organization: meta2["organization"] as string | undefined,
        emailVerified: true,
        avatarColor: "#0f1b3d",
      };
    }

    setUser(appUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appUser));
    try {
      localStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    return appUser;
  };

  const signUp = async (data: {
    email: string;
    password: string;
    name: string;
    country: string;
    organization: string;
  }) => {
    const emailNorm = data.email.trim().toLowerCase();
    // Cloud Auth sends the real verification email. The link returns to the
    // verify page, where the session is established by Cloud Auth itself.
    const emailRedirectTo =
      typeof window !== "undefined"
        ? `${window.location.origin}/verify-email?verified=1&email=${encodeURIComponent(emailNorm)}`
        : `/verify-email?verified=1&email=${encodeURIComponent(emailNorm)}`;
    const { error } = await supabase.auth.signUp({
      email: emailNorm,
      password: data.password,
      options: {
        emailRedirectTo,
        data: {
          name: data.name.trim(),
          country: data.country,
          organization: data.organization.trim(),
        },
      },
    });
    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes("already") || msg.includes("registered")) {
        const { error: resendError } = await supabase.auth.resend({
          type: "signup",
          email: emailNorm,
          options: { emailRedirectTo },
        });
        if (resendError) {
          throw new Error(
            "An account with this email already exists. Please check your inbox for the verification link, or try signing in.",
          );
        }
        return;
      }
      throw new Error(error.message);
    }
  };

  const signOut = async () => {
    // Sign out from Cloud Auth (invalidates the session server-side)
    try {
      await supabase.auth.signOut();
    } catch {
      /* ignore */
    }
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(ACTIVITY_KEY);
  };

  const resetPassword = async (email: string) => {
    await reset({ data: { email } });
  };

  const updateUserSession = (updated: SessionUser) => {
    setUser(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signIn, signUp, signOut, resetPassword, updateUserSession }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
