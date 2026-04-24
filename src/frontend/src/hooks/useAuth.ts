import { useNavigate } from "@tanstack/react-router";
import { usePhoneAuth } from "./usePhoneAuth";

/**
 * Legacy compatibility shim — delegates to usePhoneAuth.
 * Existing pages that import useAuth continue to work unchanged.
 */
export function useAuth() {
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, logout } = usePhoneAuth();

  function login() {
    void navigate({ to: "/login" });
  }

  return {
    isAuthenticated,
    isLoading,
    login,
    logout: () => {
      logout();
      void navigate({ to: "/login" });
    },
    // legacy compat — not used for display anymore
    identity: undefined,
    loginStatus: isAuthenticated
      ? ("success" as const)
      : ("anonymous" as const),
  };
}
