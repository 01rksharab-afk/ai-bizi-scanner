export interface Tag {
  id: string;
  name: string;
  color: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

export interface SocialMedia {
  linkedin: string;
  twitter: string;
  facebook: string;
  instagram: string;
  other: string;
}

export interface Contact {
  id: string;
  name: string;
  jobTitle: string;
  companyName: string;
  emails: string[];
  phones: string[];
  fax?: string;
  website?: string;
  address?: Address;
  socialMedia?: SocialMedia;
  notes?: string;
  tags: Tag[];
  createdAt: bigint;
  updatedAt: bigint;
  aiConfidence?: number;
  cardImageUrl?: string;
}

export interface ContactInput {
  name: string;
  jobTitle: string;
  companyName: string;
  emails: string[];
  phones: string[];
  fax?: string;
  website?: string;
  address?: Address;
  socialMedia?: SocialMedia;
  notes?: string;
  tagIds: string[];
  cardImageUrl?: string;
}

export interface ExtractedContact {
  name: string;
  jobTitle: string;
  companyName: string;
  emails: string[];
  phones: string[];
  fax?: string;
  website?: string;
  address?: Address;
  socialMedia?: SocialMedia;
  confidence: number;
}

export interface SharedContact {
  id: string;
  contactId: string;
  contact?: Contact;
  sharedBy?: string;
  sharedWithEmail: string;
  status: "pending" | "accepted" | "declined";
  sharedAt: bigint;
  permission: string;
}

export type ResultOk<T> = { __kind__: "Ok"; value: T };
export type ResultErr = { __kind__: "Err"; error: string };
export type Result<T> = ResultOk<T> | ResultErr;

export function isOk<T>(result: Result<T>): result is ResultOk<T> {
  return result.__kind__ === "Ok";
}

export function isErr<T>(result: Result<T>): result is ResultErr {
  return result.__kind__ === "Err";
}
