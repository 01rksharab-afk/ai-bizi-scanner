import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ScanQuota,
  UserProfileInput,
  UserProfileView,
} from "../backend.d";
import { useBackend } from "./useBackend";

export function useUserProfile() {
  const { actor, isFetching } = useBackend();
  return useQuery<UserProfileView | null>({
    queryKey: ["userProfile"],
    queryFn: async () => {
      if (!actor) return null;
      const result = await actor.getUserProfile();
      if (result.__kind__ === "ok") return result.ok;
      return null;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useScanQuota() {
  const { actor, isFetching } = useBackend();
  return useQuery<ScanQuota | null>({
    queryKey: ["scanQuota"],
    queryFn: async () => {
      if (!actor) return null;
      const result = await actor.getScanQuota();
      if (result.__kind__ === "ok") return result.ok;
      return null;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCompleteProfile() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, UserProfileInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.completeProfile(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useUpdateUserProfile() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, UserProfileInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.updateUserProfile(input);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useIncrementScanCount() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.incrementScanCount();
      if (result.__kind__ === "err") {
        // F14: Surface specific backend error message; detect quota exceeded
        const errMsg = result.err;
        if (
          errMsg.toLowerCase().includes("quota") ||
          errMsg.toLowerCase().includes("limit") ||
          errMsg.toLowerCase().includes("exceeded")
        ) {
          throw new Error("Scan limit reached — please upgrade your plan.");
        }
        throw new Error(errMsg || "Failed to record scan count.");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scanQuota"] });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}
