import { useCallback, useEffect, useState } from "react";
import type {
  OTPMethod,
  UserProfileInput,
  UserProfileView,
} from "../backend.d";
import { useBackend } from "./useBackend";

export type AuthStep =
  | "idle"
  | "enterPhone"
  | "chooseOTPMethod"
  | "enterOTP"
  | "completeProfile"
  | "authenticated";

export interface PhoneAuthState {
  step: AuthStep;
  phone: string;
  otpMethod: OTPMethod | null;
  email: string;
  /** Dev hint: test OTP returned from backend */
  devOtp: string | null;
  error: string | null;
  isLoading: boolean;
  profile: UserProfileView | null;
}

const STORAGE_KEY = "phone_auth_state";
const RETRY_DELAY_MS = 2000;
const CANISTER_DOWN_MSG =
  "Service is temporarily unavailable. Please try again in a moment.";

function loadPersistedAuth(): { phone: string; authenticated: boolean } | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function persistAuth(phone: string) {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ phone, authenticated: true }),
    );
  } catch {
    /* ignore */
  }
}

function clearPersistedAuth() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Returns true if the error looks like an IC canister-stopped / rejection error */
function isCanisterError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === "string"
        ? err
        : JSON.stringify(err);
  return (
    msg.includes("IC0508") ||
    msg.includes("canister is stopped") ||
    msg.includes("reject_code: 5") ||
    msg.includes('reject_code":5') ||
    msg.includes("Reject code: 5") ||
    msg.includes("non_replicated_rejection") ||
    msg.includes("IC0503") || // canister trapped
    msg.includes("IC0504") || // canister did not reply
    msg.includes("IC0505") || // canister rejected
    msg.includes("IC0506") || // canister not found
    msg.includes("IC0507") // canister out of cycles
  );
}

/** Resolve a caught error to a user-friendly message */
function friendlyError(err: unknown, fallback: string): string {
  if (isCanisterError(err)) return CANISTER_DOWN_MSG;
  if (err instanceof Error && err.message) {
    const msg = err.message;
    // Don't expose raw IC rejection JSON to the user
    if (
      msg.includes("{") ||
      msg.includes("reject") ||
      msg.includes("IC0") ||
      msg.length > 120
    ) {
      return fallback;
    }
    return msg;
  }
  return fallback;
}

/** Delay helper */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const initialState: PhoneAuthState = {
  step: "enterPhone",
  phone: "",
  otpMethod: null,
  email: "",
  devOtp: null,
  error: null,
  isLoading: false,
  profile: null,
};

export function usePhoneAuth() {
  const { actor } = useBackend();
  const [state, setState] = useState<PhoneAuthState>(() => {
    const persisted = loadPersistedAuth();
    if (persisted?.authenticated) {
      return { ...initialState, step: "authenticated", phone: persisted.phone };
    }
    return initialState;
  });

  // Load profile once authenticated
  useEffect(() => {
    if (state.step === "authenticated" && actor && !state.profile) {
      actor
        .getUserProfile()
        .then((res) => {
          if (res.__kind__ === "ok") {
            setState((s) => ({ ...s, profile: res.ok }));
          }
        })
        .catch(() => {
          /* silent */
        });
    }
  }, [state.step, state.profile, actor]);

  const setError = useCallback(
    (error: string | null) =>
      setState((s) => ({ ...s, error, isLoading: false })),
    [],
  );

  /** Step 1: User enters phone → backend sends OTP */
  const startLogin = useCallback(
    async (phone: string, otpMethod: OTPMethod, email?: string) => {
      if (!actor) return;
      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        let res: Awaited<ReturnType<typeof actor.registerUser>>;
        try {
          res = await actor.registerUser(phone, otpMethod);
        } catch (firstErr) {
          if (isCanisterError(firstErr)) {
            // Retry once after delay
            await delay(RETRY_DELAY_MS);
            res = await actor.registerUser(phone, otpMethod);
          } else {
            throw firstErr;
          }
        }

        if (res.__kind__ === "err") {
          setError(res.err);
          return;
        }
        setState((s) => ({
          ...s,
          step: "enterOTP",
          phone,
          otpMethod,
          email: email ?? "",
          devOtp: res.ok || null,
          isLoading: false,
          error: null,
        }));
      } catch (e) {
        setError(
          friendlyError(
            e,
            "Failed to send verification code. Please try again.",
          ),
        );
      }
    },
    [actor, setError],
  );

  /** Step 2: User submits OTP code */
  const submitOTP = useCallback(
    async (code: string) => {
      if (!actor) return;
      setState((s) => ({ ...s, isLoading: true, error: null }));

      try {
        let res: Awaited<ReturnType<typeof actor.verifyOTP>>;
        try {
          res = await actor.verifyOTP(state.phone, code);
        } catch (firstErr) {
          if (isCanisterError(firstErr)) {
            // Retry once after delay
            await delay(RETRY_DELAY_MS);
            res = await actor.verifyOTP(state.phone, code);
          } else {
            throw firstErr;
          }
        }

        if (res.__kind__ === "err") {
          setError(res.err);
          return;
        }
        // F12: Explicitly check the ok value is truthy (backend returns Bool)
        if (res.__kind__ !== "ok" || !res.ok) {
          setError("Invalid verification code. Please try again.");
          return;
        }
        // OTP verified — mark as authenticated immediately so route guards pass.
        // Profile completion is optional; user can skip it.
        persistAuth(state.phone);
        // Also store email (if email OTP method was used) for profile pre-fill.
        if (state.email) {
          try {
            sessionStorage.setItem("phone_auth_email", state.email);
          } catch {
            /* ignore */
          }
        }
        setState((s) => ({
          ...s,
          step: "completeProfile",
          isLoading: false,
          error: null,
        }));
      } catch (e) {
        setError(friendlyError(e, "Verification failed. Please try again."));
      }
    },
    [actor, state.phone, state.email, setError],
  );

  /** Step 3a: Complete profile */
  const completeProfile = useCallback(
    async (profileData: UserProfileInput) => {
      if (!actor) return;
      setState((s) => ({ ...s, isLoading: true, error: null }));
      try {
        const res = await actor.completeProfile(profileData);
        if (res.__kind__ === "err") {
          setError(res.err);
          return;
        }
        const profileRes = await actor.getUserProfile();
        const profile = profileRes.__kind__ === "ok" ? profileRes.ok : null;
        persistAuth(state.phone);
        setState((s) => ({
          ...s,
          step: "authenticated",
          profile,
          isLoading: false,
          error: null,
        }));
      } catch (e) {
        setError(friendlyError(e, "Failed to save profile. Please try again."));
      }
    },
    [actor, state.phone, setError],
  );

  /** Step 3b: Skip profile — go straight to dashboard */
  const skipProfile = useCallback(() => {
    // F21: Ensure auth is persisted before navigating away from profile step
    persistAuth(state.phone);
    setState((s) => ({ ...s, step: "authenticated", error: null }));
  }, [state.phone]);

  /** Go back one step */
  const goBack = useCallback(() => {
    setState((s) => {
      if (s.step === "enterOTP")
        return { ...s, step: "enterPhone", error: null, devOtp: null };
      if (s.step === "chooseOTPMethod")
        return { ...s, step: "enterPhone", error: null };
      if (s.step === "completeProfile")
        return { ...s, step: "authenticated", error: null };
      return { ...s, step: "enterPhone", error: null };
    });
  }, []);

  /** Logout */
  const logout = useCallback(() => {
    clearPersistedAuth();
    setState(initialState);
  }, []);

  return {
    ...state,
    isAuthenticated: state.step === "authenticated",
    startLogin,
    submitOTP,
    completeProfile,
    skipProfile,
    goBack,
    logout,
  };
}
