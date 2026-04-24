import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContactView, TagView } from "../backend.d";
import type { Contact, ContactInput, ExtractedContact, Tag } from "../types";
import { useBackend } from "./useBackend";

/** Stable color palette for fallback tag coloring (cycles by index) */
const TAG_FALLBACK_COLORS = [
  "#0066FF",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
];

/** Deterministic color from a tag ID string */
function tagColorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % TAG_FALLBACK_COLORS.length;
  return TAG_FALLBACK_COLORS[idx] ?? "#0066FF";
}

export function mapTag(t: TagView): Tag {
  return { id: t.id, name: t.name, color: t.color };
}

/**
 * Maps a ContactView to a Contact. Pass an optional tagMap for full
 * tag enrichment (name + color). Without it, falls back to a stable
 * color derived from the tag ID.
 */
export function mapContact(
  cv: ContactView,
  tagMap?: Map<string, Tag>,
): Contact {
  return {
    id: cv.id,
    name: cv.name,
    jobTitle: cv.jobTitle,
    companyName: cv.companyName,
    emails: cv.emails,
    phones: cv.phones,
    fax: cv.fax || undefined,
    website: cv.website || undefined,
    address: cv.address,
    socialMedia: cv.socialMedia,
    tags: cv.tags.map((tagId) => {
      if (tagMap) {
        const found = tagMap.get(tagId);
        if (found) return found;
      }
      // Fallback: use tag ID as name with a stable color
      return { id: tagId, name: tagId, color: tagColorFromId(tagId) };
    }),
    createdAt: cv.createdAt,
    updatedAt: cv.updatedAt,
    aiConfidence: Number(cv.extractedConfidence),
    cardImageUrl: cv.cardImageUrl || undefined,
  };
}

function toBackendInput(
  input: ContactInput,
): import("../backend.d").ContactInput {
  return {
    name: input.name,
    jobTitle: input.jobTitle,
    companyName: input.companyName,
    emails: input.emails,
    phones: input.phones,
    fax: input.fax ?? "",
    website: input.website ?? "",
    address: input.address ?? {
      street: "",
      city: "",
      state: "",
      zip: "",
      country: "",
    },
    socialMedia: input.socialMedia ?? {
      linkedin: "",
      twitter: "",
      facebook: "",
      instagram: "",
      other: "",
    },
    customFields: [],
    tags: input.tagIds,
    cardImageUrl: input.cardImageUrl ?? "",
    notes: input.notes ?? "",
    extractedConfidence: 0n,
  };
}

export function useContacts() {
  const { actor, isFetching } = useBackend();
  return useQuery<Contact[]>({
    queryKey: ["contacts"],
    queryFn: async () => {
      if (!actor) return [];
      // Fetch contacts and tags together for full tag enrichment
      const [contactViews, tagViews] = await Promise.all([
        actor.getContacts(),
        actor.getTags(),
      ]);
      const tagMap = new Map<string, Tag>(
        tagViews.map((t) => [t.id, { id: t.id, name: t.name, color: t.color }]),
      );
      return (contactViews ?? []).map((cv) => mapContact(cv, tagMap));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useContact(id: string) {
  const { actor, isFetching } = useBackend();
  return useQuery<Contact | null>({
    queryKey: ["contact", id],
    queryFn: async () => {
      if (!actor || !id) return null;
      const [result, tagViews] = await Promise.all([
        actor.getContact(id),
        actor.getTags(),
      ]);
      if (!result) return null;
      const tagMap = new Map<string, Tag>(
        tagViews.map((t) => [t.id, { id: t.id, name: t.name, color: t.color }]),
      );
      return mapContact(result, tagMap);
    },
    enabled: !!actor && !isFetching && !!id,
  });
}

export function useCreateContact() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<Contact, Error, ContactInput>({
    mutationFn: async (input) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.createContact(toBackendInput(input));
      return mapContact(result);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

export function useUpdateContact() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<Contact, Error, { id: string; input: ContactInput }>({
    mutationFn: async ({ id, input }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.updateContact(id, toBackendInput(input));
      return mapContact(result);
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      queryClient.invalidateQueries({ queryKey: ["contact", id] });
    },
  });
}

export function useDeleteContact() {
  const { actor } = useBackend();
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      if (!actor) throw new Error("Actor not ready");
      await actor.deleteContact(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
    },
  });
}

/** Error types emitted by useProcessCardImage so callers can show precise messages */
export class ImageConversionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageConversionError";
  }
}

export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NetworkError";
  }
}

export class BackendOcrError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackendOcrError";
  }
}

/**
 * Converts a File or Blob to a validated Uint8Array.
 * Throws ImageConversionError if the resulting bytes are empty.
 */
export async function fileToBytes(file: File | Blob): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.length === 0) {
    throw new ImageConversionError(
      "Image capture failed — file produced zero bytes. Please try again.",
    );
  }
  return bytes;
}

/** IC rejection codes that are transient and worth retrying */
const IC_RETRIABLE_CODES = [
  "IC0503",
  "IC0504",
  "IC0505",
  "IC0506",
  "IC0507",
  "IC0508",
];

/** Returns true if the error message contains a retriable IC error code */
function isIcRetriableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return IC_RETRIABLE_CODES.some((code) => msg.includes(code));
}

/** Wraps an IC actor call with a single auto-retry on transient IC errors */
async function withIcRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (firstErr) {
    if (isIcRetriableError(firstErr)) {
      // Wait 2 s then retry once — same pattern as usePhoneAuth
      await new Promise((r) => setTimeout(r, 2000));
      return fn();
    }
    throw firstErr;
  }
}

export function useProcessCardImage() {
  const { actor, isFetching } = useBackend();

  return useMutation<ExtractedContact, Error, Uint8Array>({
    mutationFn: async (imageData) => {
      // Gate on actor being ready — avoids triggering a NetworkError before
      // the anonymous actor has finished initialising.
      if (isFetching || !actor) {
        throw new NetworkError(
          "Service is starting up — please wait a moment and try again.",
        );
      }

      // Validate bytes are non-empty before calling the backend
      if (imageData.length === 0) {
        throw new ImageConversionError(
          "Image capture failed — please try again.",
        );
      }

      let result: Awaited<ReturnType<typeof actor.processCardImage>>;
      try {
        result = await withIcRetry(() => actor.processCardImage(imageData));
      } catch (callErr) {
        const msg =
          callErr instanceof Error ? callErr.message : "Unknown error";
        // F9: Handle AbortError / timeout specifically
        if (
          callErr instanceof Error &&
          (callErr.name === "AbortError" || callErr.name === "TimeoutError")
        ) {
          throw new NetworkError(`Request timed out — ${msg}`);
        }
        // Surface IC errors distinctly so ScanPage can show a better message
        if (isIcRetriableError(callErr)) {
          throw new NetworkError(`Service temporarily unavailable — ${msg}`);
        }
        throw new NetworkError(`Connection error — ${msg}`);
      }

      if (result.__kind__ === "err") {
        throw new BackendOcrError(result.err);
      }

      const extracted = result.ok;
      return {
        name: extracted.name,
        jobTitle: extracted.jobTitle,
        companyName: extracted.companyName,
        emails: extracted.emails,
        phones: extracted.phones,
        fax: extracted.fax || undefined,
        website: extracted.website || undefined,
        address: extracted.address,
        socialMedia: extracted.socialMedia,
        confidence: Number(extracted.confidence),
      };
    },
    // Never auto-retry via React Query — we handle retries inside mutationFn
    retry: false,
  });
}
