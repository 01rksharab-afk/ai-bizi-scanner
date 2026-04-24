import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SharedContactView } from "../backend.d";
import type { SharedContact } from "../types";
import { useBackend } from "./useBackend";
import { mapContact } from "./useContacts";

function mapSharedContact(sv: SharedContactView): SharedContact {
  return {
    id: sv.id,
    contactId: sv.contactId,
    contact: sv.contact ? mapContact(sv.contact) : undefined,
    sharedBy: sv.sharedBy?.toText(),
    sharedWithEmail: sv.sharedWithEmail,
    status: sv.status as "pending" | "accepted" | "declined",
    sharedAt: sv.sharedAt,
    permission: sv.permission,
  };
}

export function useSharedWithMe() {
  const { actor, isFetching } = useBackend();
  return useQuery<SharedContact[]>({
    queryKey: ["shared-with-me"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getSharedWithMe();
      return (result ?? []).map(mapSharedContact);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSharedByMe() {
  const { actor, isFetching } = useBackend();
  return useQuery<SharedContact[]>({
    queryKey: ["shared-by-me"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getSharedByMe();
      return (result ?? []).map(mapSharedContact);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useShareContact() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<
    SharedContact,
    Error,
    { contactId: string; withEmail: string }
  >({
    mutationFn: async ({ contactId, withEmail }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.shareContact(contactId, withEmail);
      return mapSharedContact(result);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-by-me"] });
    },
  });
}

export function useRespondToShare() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, { shareId: string; accept: boolean }>({
    mutationFn: async ({ shareId, accept }) => {
      if (!actor) throw new Error("Actor not ready");
      await actor.respondToShare(shareId, accept);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-with-me"] });
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

export function useRevokeShare() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (shareId) => {
      if (!actor) throw new Error("Actor not ready");
      await actor.revokeShare(shareId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shared-by-me"] });
    },
  });
}
