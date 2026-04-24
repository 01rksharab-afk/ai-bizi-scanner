import { createActorWithConfig } from "@caffeineai/core-infrastructure";
import { Ed25519KeyIdentity } from "@dfinity/identity";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { type Backend, createActor } from "../backend";

const ACTOR_QUERY_KEY = "actor";
const IDENTITY_KEY = "phone_auth_identity";

/**
 * Returns a stable Ed25519KeyIdentity for the current session.
 * Generates a new key pair on first call and persists it in sessionStorage
 * so it survives re-renders but resets on tab close (matching auth lifetime).
 */
function getOrCreateIdentity(): Ed25519KeyIdentity | null {
  try {
    const authRaw = sessionStorage.getItem("phone_auth_state");
    if (!authRaw) return null;
    const auth = JSON.parse(authRaw) as { authenticated?: boolean };
    if (!auth.authenticated) return null;

    const existing = sessionStorage.getItem(IDENTITY_KEY);
    if (existing) {
      return Ed25519KeyIdentity.fromJSON(existing);
    }
    const identity = Ed25519KeyIdentity.generate();
    sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(identity.toJSON()));
    return identity;
  } catch (firstErr) {
    // F5: Log the error and retry once before giving up
    console.error(
      "[useBackend] getOrCreateIdentity failed (attempt 1):",
      firstErr,
    );
    try {
      const identity = Ed25519KeyIdentity.generate();
      sessionStorage.setItem(IDENTITY_KEY, JSON.stringify(identity.toJSON()));
      return identity;
    } catch (retryErr) {
      console.error(
        "[useBackend] getOrCreateIdentity failed (attempt 2):",
        retryErr,
      );
      return null;
    }
  }
}

/**
 * Creates the backend actor.
 * - Authenticated users: actor with a stable Ed25519 identity (avoids "Anonymous callers not allowed")
 * - Unauthenticated users: anonymous actor (sufficient for registerUser / verifyOTP)
 */
export function useBackend(): { actor: Backend | null; isFetching: boolean } {
  const queryClient = useQueryClient();

  // Recompute the identity key so the query refires when auth state changes
  const authRaw =
    typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem("phone_auth_state")
      : null;
  const isAuthenticated = (() => {
    try {
      return authRaw
        ? !!(JSON.parse(authRaw) as { authenticated?: boolean }).authenticated
        : false;
    } catch {
      return false;
    }
  })();

  const actorQuery = useQuery<Backend>({
    // Include auth status in the key so the actor rebuilds on login/logout
    queryKey: [ACTOR_QUERY_KEY, isAuthenticated],
    queryFn: async () => {
      const identity = getOrCreateIdentity();
      const agent = identity ? { agentOptions: { identity } } : undefined;
      const actor = await createActorWithConfig(createActor, agent);
      return actor as Backend;
    },
    staleTime: Number.POSITIVE_INFINITY,
    enabled: true,
  });

  useEffect(() => {
    if (actorQuery.data) {
      queryClient.invalidateQueries({
        predicate: (query) => !query.queryKey.includes(ACTOR_QUERY_KEY),
      });
    }
  }, [actorQuery.data, queryClient]);

  return {
    actor: actorQuery.data ?? null,
    isFetching: actorQuery.isFetching,
  };
}
