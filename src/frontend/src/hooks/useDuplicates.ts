import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DuplicateFolder, DuplicateGroupView } from "../backend.d";
import type { Contact, Tag } from "../types";
import { useBackend } from "./useBackend";
import { mapContact } from "./useContacts";

export interface DuplicateGroup {
  primaryId: string;
  primary: Contact | null;
  duplicateIds: string[];
  duplicates: Contact[];
  similarityScore: number;
  status: string;
}

export interface DuplicateFolderItem {
  id: string;
  name: string;
  count: number;
}

function mapFolder(f: DuplicateFolder): DuplicateFolderItem {
  return { id: f.id, name: f.name, count: Number(f.count) };
}

export function useDetectDuplicates() {
  const { actor, isFetching } = useBackend();
  return useQuery<DuplicateGroupView[]>({
    queryKey: ["duplicates"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.detectDuplicates();
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDuplicateFolders() {
  const { actor, isFetching } = useBackend();
  return useQuery<DuplicateFolderItem[]>({
    queryKey: ["duplicate-folders"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await actor.getDuplicateFolders();
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok.map(mapFolder);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveDuplicateCopy() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<
    void,
    Error,
    { duplicateId: string; folderId: string | null }
  >({
    mutationFn: async ({ duplicateId, folderId }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.saveDuplicateCopy(duplicateId, folderId);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["duplicates"] });
      queryClient.invalidateQueries({ queryKey: ["duplicate-folders"] });
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

export function useDeleteDuplicate() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (duplicateId) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.deleteDuplicate(duplicateId);
      if (result.__kind__ === "err") throw new Error(result.err);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["duplicates"] });
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

export function useDuplicateGroups() {
  const { actor, isFetching } = useBackend();
  return useQuery<DuplicateGroup[]>({
    queryKey: ["duplicate-groups-full"],
    queryFn: async () => {
      if (!actor) return [];
      const dupResult = await actor.detectDuplicates();
      if (dupResult.__kind__ === "err") throw new Error(dupResult.err);
      const groups = dupResult.ok;
      if (groups.length === 0) return [];

      // Fetch contacts and tags together for full enrichment
      const [contactViews, tagViews] = await Promise.all([
        actor.getContacts(),
        actor.getTags(),
      ]);

      // Build tag map for color/name lookup
      const tagMap = new Map<string, Tag>(
        tagViews.map((t) => [t.id, { id: t.id, name: t.name, color: t.color }]),
      );

      // Build contact map — guard against null/undefined entries (F3)
      const contactMap = new Map(
        (contactViews ?? [])
          .filter(Boolean)
          .map((c) => [c.id, mapContact(c, tagMap)]),
      );

      const result: DuplicateGroup[] = [];
      for (const g of groups) {
        const primary = contactMap.get(g.primaryId) ?? null;
        const duplicates = g.duplicateIds
          .map((id) => contactMap.get(id))
          .filter((c): c is Contact => c != null);
        result.push({
          primaryId: g.primaryId,
          primary,
          duplicateIds: g.duplicateIds,
          duplicates,
          similarityScore: g.similarityScore,
          status: String(g.status),
        });
      }
      return result;
    },
    enabled: !!actor && !isFetching,
  });
}
