import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Tag } from "../types";
import { useBackend } from "./useBackend";

export function useTags() {
  const { actor, isFetching } = useBackend();
  return useQuery<Tag[]>({
    queryKey: ["tags"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getTags();
      return (result ?? []).map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color,
      }));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateTag() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<Tag, Error, { name: string; color: string }>({
    mutationFn: async ({ name, color }) => {
      if (!actor) throw new Error("Actor not ready");
      // createTag returns TagView directly (no Result wrapper)
      const tagView = await actor.createTag(name, color);
      return { id: tagView.id, name: tagView.name, color: tagView.color };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}

export function useDeleteTag() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      if (!actor) throw new Error("Actor not ready");
      // deleteTag returns Promise<void> directly
      await actor.deleteTag(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tags"] });
    },
  });
}
