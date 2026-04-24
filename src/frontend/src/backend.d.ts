import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface ContactInput {
    fax: string;
    extractedConfidence: bigint;
    name: string;
    tags: Array<string>;
    emails: Array<string>;
    website: string;
    customFields: Array<[string, string]>;
    jobTitle: string;
    address: Address;
    notes: string;
    cardImageUrl: string;
    companyName: string;
    socialMedia: SocialMedia;
    phones: Array<string>;
}
export interface Address {
    zip: string;
    street: string;
    country: string;
    city: string;
    state: string;
}
export interface ScanQuota {
    tier: SubscriptionTier;
    used: bigint;
    limit: bigint;
}
export interface SocialMedia {
    linkedin: string;
    twitter: string;
    other: string;
    instagram: string;
    facebook: string;
}
export interface ExtractedContact {
    fax: string;
    rawText: string;
    name: string;
    emails: Array<string>;
    website: string;
    customFields: Array<[string, string]>;
    jobTitle: string;
    address: Address;
    companyName: string;
    confidence: bigint;
    socialMedia: SocialMedia;
    phones: Array<string>;
}
export interface ContactView {
    id: string;
    fax: string;
    extractedConfidence: bigint;
    ownerId: Principal;
    name: string;
    createdAt: bigint;
    tags: Array<string>;
    emails: Array<string>;
    website: string;
    customFields: Array<[string, string]>;
    updatedAt: bigint;
    jobTitle: string;
    address: Address;
    notes: string;
    cardImageUrl: string;
    companyName: string;
    socialMedia: SocialMedia;
    phones: Array<string>;
}
export interface TagView {
    id: string;
    ownerId: Principal;
    name: string;
    color: string;
}
export interface UserProfileView {
    id: Principal;
    bio?: string;
    createdAt: bigint;
    subscriptionTier: SubscriptionTier;
    fullName: string;
    photoUrl?: string;
    email?: string;
    scanCount: bigint;
    updatedAt: bigint;
    company?: string;
    jobTitle?: string;
    phone: string;
}
export interface DuplicateGroupView {
    status: DuplicateStatus;
    duplicateIds: Array<string>;
    similarityScore: number;
    primaryId: string;
    folderId?: string;
}
export interface DuplicateFolder {
    id: string;
    name: string;
    count: bigint;
}
export interface SharedContactView {
    id: string;
    permission: string;
    status: ShareStatus;
    contact?: ContactView;
    sharedWithEmail: string;
    sharedAt: bigint;
    sharedBy: Principal;
    contactId: string;
}
export interface UserProfileInput {
    bio?: string;
    fullName: string;
    photoUrl?: string;
    email?: string;
    company?: string;
    jobTitle?: string;
}
export enum DuplicateStatus {
    merged = "merged",
    deleted = "deleted",
    pending = "pending",
    saved = "saved"
}
export enum OTPMethod {
    sms = "sms",
    email = "email"
}
export enum ShareStatus {
    pending = "pending",
    accepted = "accepted",
    declined = "declined"
}
export enum SubscriptionTier {
    pro = "pro",
    enterprise = "enterprise",
    starter = "starter",
    free = "free"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    completeProfile(input: UserProfileInput): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createContact(input: ContactInput): Promise<ContactView>;
    createTag(name: string, color: string): Promise<TagView>;
    deleteContact(id: string): Promise<void>;
    deleteDuplicate(duplicateId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteTag(id: string): Promise<void>;
    detectDuplicates(): Promise<{
        __kind__: "ok";
        ok: Array<DuplicateGroupView>;
    } | {
        __kind__: "err";
        err: string;
    }>;
    getCallerUserRole(): Promise<UserRole>;
    getContact(id: string): Promise<ContactView | null>;
    getContacts(): Promise<Array<ContactView>>;
    getDuplicateFolders(): Promise<{
        __kind__: "ok";
        ok: Array<DuplicateFolder>;
    } | {
        __kind__: "err";
        err: string;
    }>;
    getScanQuota(): Promise<{
        __kind__: "ok";
        ok: ScanQuota;
    } | {
        __kind__: "err";
        err: string;
    }>;
    getSharedByMe(): Promise<Array<SharedContactView>>;
    getSharedWithMe(): Promise<Array<SharedContactView>>;
    getTag(id: string): Promise<TagView | null>;
    getTags(): Promise<Array<TagView>>;
    getUserProfile(): Promise<{
        __kind__: "ok";
        ok: UserProfileView;
    } | {
        __kind__: "err";
        err: string;
    }>;
    incrementScanCount(): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    isCallerAdmin(): Promise<boolean>;
    processCardImage(imageData: Uint8Array): Promise<{
        __kind__: "ok";
        ok: ExtractedContact;
    } | {
        __kind__: "err";
        err: string;
    }>;
    registerUser(phone: string, otpMethod: OTPMethod): Promise<{
        __kind__: "ok";
        ok: string;
    } | {
        __kind__: "err";
        err: string;
    }>;
    respondToShare(shareId: string, accept: boolean): Promise<void>;
    revokeShare(shareId: string): Promise<void>;
    saveDuplicateCopy(duplicateId: string, folderId: string | null): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    shareContact(contactId: string, withEmail: string): Promise<SharedContactView>;
    updateContact(id: string, input: ContactInput): Promise<ContactView>;
    updateTag(id: string, name: string, color: string): Promise<TagView>;
    updateUserProfile(input: UserProfileInput): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    verifyOTP(phone: string, code: string): Promise<{
        __kind__: "ok";
        ok: boolean;
    } | {
        __kind__: "err";
        err: string;
    }>;
}
