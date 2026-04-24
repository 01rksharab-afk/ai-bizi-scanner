import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  Save,
  Share2,
  Trash2,
  Twitter,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import {
  useContact,
  useDeleteContact,
  useUpdateContact,
} from "../hooks/useContacts";
import { useShareContact } from "../hooks/useSharedContacts";
import { useCreateTag } from "../hooks/useTags";
import type { Contact, ContactInput, Tag } from "../types";

// ── Types ───────────────────────────────────────────────────────────────────

let _uidCounter = 0;
function nextId() {
  _uidCounter += 1;
  return `field_${_uidCounter}`;
}

interface KeyedValue {
  id: string;
  val: string;
}

interface CustomField {
  id: string;
  key: string;
  value: string;
}

interface EditState {
  name: string;
  jobTitle: string;
  companyName: string;
  emails: KeyedValue[];
  phones: KeyedValue[];
  fax: string;
  website: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  linkedin: string;
  twitter: string;
  facebook: string;
  instagram: string;
  notes: string;
  tagIds: string[];
  customFields: CustomField[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name: string) {
  return (
    name
      .split(" ")
      .slice(0, 2)
      .map((n) => n[0] ?? "")
      .join("")
      .toUpperCase() || "??"
  );
}

function buildEditState(contact: Contact): EditState {
  return {
    name: contact.name,
    jobTitle: contact.jobTitle,
    companyName: contact.companyName,
    emails: contact.emails.map((val) => ({ id: nextId(), val })),
    phones: contact.phones.map((val) => ({ id: nextId(), val })),
    fax: contact.fax ?? "",
    website: contact.website ?? "",
    street: contact.address?.street ?? "",
    city: contact.address?.city ?? "",
    state: contact.address?.state ?? "",
    zip: contact.address?.zip ?? "",
    country: contact.address?.country ?? "",
    linkedin: contact.socialMedia?.linkedin ?? "",
    twitter: contact.socialMedia?.twitter ?? "",
    facebook: contact.socialMedia?.facebook ?? "",
    instagram: contact.socialMedia?.instagram ?? "",
    notes: contact.notes ?? "",
    tagIds: contact.tags.map((t) => t.id),
    customFields: [],
  };
}

function exportVCF(contact: Contact) {
  const addr = contact.address;
  const addrStr = addr
    ? [addr.street, addr.city, addr.state, addr.zip, addr.country]
        .filter(Boolean)
        .join(", ")
    : "";
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `FN:${contact.name}`,
    `TITLE:${contact.jobTitle}`,
    `ORG:${contact.companyName}`,
    ...contact.emails.map((e) => `EMAIL:${e}`),
    ...contact.phones.map((p) => `TEL:${p}`),
    contact.fax ? `TEL;TYPE=FAX:${contact.fax}` : "",
    contact.website ? `URL:${contact.website}` : "",
    addrStr ? `ADR:;;${addrStr};;;;` : "",
    "END:VCARD",
  ].filter(Boolean);
  const blob = new Blob([lines.join("\n")], { type: "text/vcard" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ai-bizi-scanner-${contact.name.replace(/\s+/g, "_")}.vcf`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportCSV(contact: Contact) {
  const addr = contact.address;
  const addrStr = addr
    ? [addr.street, addr.city, addr.state, addr.zip, addr.country]
        .filter(Boolean)
        .join(", ")
    : "";
  const headers = [
    "Name",
    "Title",
    "Company",
    "Email",
    "Phone",
    "Fax",
    "Website",
    "Address",
    "LinkedIn",
    "Twitter",
  ];
  const row = [
    contact.name,
    contact.jobTitle,
    contact.companyName,
    contact.emails.join("; "),
    contact.phones.join("; "),
    contact.fax ?? "",
    contact.website ?? "",
    addrStr,
    contact.socialMedia?.linkedin ?? "",
    contact.socialMedia?.twitter ?? "",
  ].map((v) => `"${v.replace(/"/g, '""')}"`);
  const csv = [headers.join(","), row.join(",")].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ai-bizi-scanner-${contact.name.replace(/\s+/g, "_")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function exportJSON(contact: Contact) {
  const blob = new Blob([JSON.stringify(contact, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ai-bizi-scanner-${contact.name.replace(/\s+/g, "_")}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Info Row Component ────────────────────────────────────────────────────────

interface InfoRowProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  href?: string;
  onCopy?: () => void;
}

function InfoRow({ icon, label, value, href, onCopy }: InfoRowProps) {
  return (
    <div className="flex items-center justify-between group py-1">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground font-body">{label}</p>
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-body text-sm hover:underline truncate flex items-center gap-1"
            >
              {value}
              <ExternalLink className="w-3 h-3 inline-block shrink-0" />
            </a>
          ) : (
            <p className="text-foreground font-body text-sm truncate">
              {value}
            </p>
          )}
        </div>
      </div>
      {onCopy && (
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          onClick={onCopy}
          aria-label="Copy"
        >
          <Copy className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>
  );
}

// ── Section Card ──────────────────────────────────────────────────────────────

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="bg-card border-border shadow-card">
      <CardHeader className="pb-3 pt-4 px-5">
        <CardTitle className="font-display text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-5 pb-4 space-y-1">{children}</CardContent>
    </Card>
  );
}

// ── Tag COLOR Options ─────────────────────────────────────────────────────────

const TAG_COLORS = [
  "#0066FF",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
];

// ── Main Component ────────────────────────────────────────────────────────────

export default function ContactDetailPage() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const params = useParams({ from: "/app/contacts/$id" });
  const id = params.id;
  const navigate = useNavigate();

  const { data: contact, isLoading } = useContact(id);
  const updateContact = useUpdateContact();
  const deleteContact = useDeleteContact();
  const createTag = useCreateTag();
  const shareContact = useShareContact();

  // Edit mode
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<EditState | null>(null);

  // Delete modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Tag input
  const [tagInput, setTagInput] = useState("");
  const [tagColor, setTagColor] = useState(TAG_COLORS[0] ?? "#0066FF");

  // Share
  const [shareRecipient, setShareRecipient] = useState("");
  const [shareSuccess, setShareSuccess] = useState(false);

  if (!isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Button onClick={login} data-ocid="auth.sign_in_button">
          Sign In
        </Button>
      </div>
    );
  }

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleEdit = () => {
    if (!contact) return;
    setForm(buildEditState(contact));
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setForm(null);
  };

  const handleSave = async () => {
    if (!contact || !form || !form.name) return;
    const input: ContactInput = {
      name: form.name,
      jobTitle: form.jobTitle,
      companyName: form.companyName,
      emails: form.emails.map((e) => e.val).filter(Boolean),
      phones: form.phones.map((p) => p.val).filter(Boolean),
      fax: form.fax || undefined,
      website: form.website || undefined,
      address: {
        street: form.street,
        city: form.city,
        state: form.state,
        zip: form.zip,
        country: form.country,
      },
      socialMedia: {
        linkedin: form.linkedin,
        twitter: form.twitter,
        facebook: form.facebook,
        instagram: form.instagram,
        other: "",
      },
      notes: form.notes || undefined,
      tagIds: form.tagIds,
    };
    try {
      await updateContact.mutateAsync({ id: contact.id, input });
      toast.success("Contact updated successfully");
      setEditing(false);
      setForm(null);
    } catch {
      toast.error("Failed to update contact");
    }
  };

  const handleDelete = async () => {
    if (!contact) return;
    try {
      await deleteContact.mutateAsync(contact.id);
      toast.success("Contact deleted");
      navigate({ to: "/app" });
    } catch {
      toast.error("Failed to delete contact");
    }
    setShowDeleteModal(false);
  };

  const handleShare = async () => {
    if (!contact || !shareRecipient.trim()) return;
    try {
      await shareContact.mutateAsync({
        contactId: contact.id,
        withEmail: shareRecipient.trim(),
      });
      setShareSuccess(true);
      setShareRecipient("");
      toast.success("Contact shared successfully");
      setTimeout(() => setShareSuccess(false), 4000);
    } catch {
      toast.error("Failed to share contact");
    }
  };

  const handleAddTag = async () => {
    if (!tagInput.trim() || !contact) return;
    try {
      await createTag.mutateAsync({ name: tagInput.trim(), color: tagColor });
      setTagInput("");
      toast.success("Tag created");
    } catch {
      toast.error("Failed to create tag");
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  // ── Array field helpers ───────────────────────────────────────────────────

  const addArrayField = (field: "emails" | "phones") => {
    setForm((f) =>
      f ? { ...f, [field]: [...f[field], { id: nextId(), val: "" }] } : f,
    );
  };

  const updateArrayField = (
    field: "emails" | "phones",
    id: string,
    value: string,
  ) => {
    setForm((f) => {
      if (!f) return f;
      return {
        ...f,
        [field]: f[field].map((item) =>
          item.id === id ? { ...item, val: value } : item,
        ),
      };
    });
  };

  const removeArrayField = (field: "emails" | "phones", id: string) => {
    setForm((f) => {
      if (!f) return f;
      return { ...f, [field]: f[field].filter((item) => item.id !== id) };
    });
  };

  // ── Custom field helpers ──────────────────────────────────────────────────

  const addCustomField = () => {
    setForm((f) =>
      f
        ? {
            ...f,
            customFields: [
              ...f.customFields,
              { id: nextId(), key: "", value: "" },
            ],
          }
        : f,
    );
  };

  const updateCustomField = (
    id: string,
    part: "key" | "value",
    value: string,
  ) => {
    setForm((f) => {
      if (!f) return f;
      return {
        ...f,
        customFields: f.customFields.map((cf) =>
          cf.id === id ? { ...cf, [part]: value } : cf,
        ),
      };
    });
  };

  const removeCustomField = (id: string) => {
    setForm((f) => {
      if (!f) return f;
      return {
        ...f,
        customFields: f.customFields.filter((cf) => cf.id !== id),
      };
    });
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const initials = contact ? getInitials(contact.name) : "??";

  const hasSocial =
    contact?.socialMedia?.linkedin ||
    contact?.socialMedia?.twitter ||
    contact?.socialMedia?.facebook ||
    contact?.socialMedia?.instagram;

  const hasLocation =
    contact?.address &&
    (contact.address.street || contact.address.city || contact.address.country);

  const addressStr = contact?.address
    ? [
        contact.address.street,
        contact.address.city,
        contact.address.state,
        contact.address.zip,
        contact.address.country,
      ]
        .filter(Boolean)
        .join(", ")
    : "";

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        {/* Back button */}
        <Button
          variant="ghost"
          className="mb-6 gap-2 font-body text-muted-foreground hover:text-foreground -ml-2"
          onClick={() => navigate({ to: "/app" })}
          data-ocid="contact_detail.back_button"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to contacts
        </Button>

        {/* Loading */}
        {isLoading && (
          <div data-ocid="contact_detail.loading_state" className="space-y-4">
            <div className="flex items-center gap-4">
              <Skeleton className="w-20 h-20 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-7 w-52" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-28" />
              </div>
            </div>
            <Skeleton className="h-48 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        )}

        {/* Not found */}
        {!isLoading && !contact && (
          <div
            className="text-center py-20"
            data-ocid="contact_detail.error_state"
          >
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Mail className="w-7 h-7 text-muted-foreground" />
            </div>
            <p className="text-foreground font-display font-semibold text-lg mb-1">
              Contact not found
            </p>
            <p className="text-muted-foreground font-body text-sm mb-6">
              This contact may have been deleted or the link is invalid.
            </p>
            <Button
              onClick={() => navigate({ to: "/app" })}
              data-ocid="contact_detail.back_home_button"
            >
              Go to Dashboard
            </Button>
          </div>
        )}

        {/* View mode */}
        {!isLoading && contact && !editing && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* Header card */}
            <Card className="bg-card border-border shadow-card-hover overflow-hidden">
              <div className="bg-primary/5 border-b border-border p-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-5">
                    <Avatar className="w-20 h-20 shadow-card border-2 border-primary/20">
                      <AvatarFallback className="bg-primary/10 text-primary font-display font-bold text-2xl">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="font-display font-bold text-2xl text-foreground leading-tight">
                          {contact.name}
                        </h1>
                        <BadgeCheck className="w-5 h-5 text-accent shrink-0" />
                      </div>
                      {contact.jobTitle && (
                        <p className="text-muted-foreground font-body mt-0.5">
                          {contact.jobTitle}
                        </p>
                      )}
                      {contact.companyName && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                          <p className="text-primary font-body font-semibold text-sm">
                            {contact.companyName}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-2 flex-wrap">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 font-body"
                      onClick={handleEdit}
                      data-ocid="contact_detail.edit_button"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Contact
                    </Button>

                    {/* Export dropdown */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 font-body"
                          data-ocid="contact_detail.export_dropdown"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Export
                          <ChevronDown className="w-3 h-3 ml-0.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            exportVCF(contact);
                            toast.success("Exported as VCF");
                          }}
                          data-ocid="contact_detail.export_vcf"
                          className="font-body cursor-pointer"
                        >
                          Export as VCF
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            exportCSV(contact);
                            toast.success("Exported as CSV");
                          }}
                          data-ocid="contact_detail.export_csv"
                          className="font-body cursor-pointer"
                        >
                          Export as CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => {
                            exportJSON(contact);
                            toast.success("Exported as JSON");
                          }}
                          data-ocid="contact_detail.export_json"
                          className="font-body cursor-pointer"
                        >
                          Export as JSON
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 font-body text-destructive border-destructive/30 hover:bg-destructive/10"
                      onClick={() => setShowDeleteModal(true)}
                      data-ocid="contact_detail.delete_button"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Tags */}
                {contact.tags.length > 0 && (
                  <div className="flex gap-1.5 flex-wrap mt-4">
                    {contact.tags.map((tag, i) => (
                      <Badge
                        key={tag.id}
                        variant="secondary"
                        className="font-body text-xs px-2.5 py-0.5"
                        style={{
                          backgroundColor: `${tag.color}22`,
                          color: tag.color,
                          border: `1px solid ${tag.color}44`,
                        }}
                        data-ocid={`contact_detail.tag.${i + 1}`}
                      >
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Contact Info */}
            {(contact.emails.length > 0 ||
              contact.phones.length > 0 ||
              contact.fax ||
              contact.website) && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <SectionCard title="Contact Info">
                  {contact.emails.map((email) => (
                    <InfoRow
                      key={email}
                      icon={<Mail className="w-4 h-4 text-primary" />}
                      label="Email"
                      value={email}
                      href={`mailto:${email}`}
                      onCopy={() => copyToClipboard(email, "Email")}
                    />
                  ))}
                  {contact.phones.map((phone) => (
                    <InfoRow
                      key={phone}
                      icon={<Phone className="w-4 h-4 text-primary" />}
                      label="Phone"
                      value={phone}
                      href={`tel:${phone}`}
                      onCopy={() => copyToClipboard(phone, "Phone")}
                    />
                  ))}
                  {contact.fax && (
                    <InfoRow
                      icon={<PhoneCall className="w-4 h-4 text-primary" />}
                      label="Fax"
                      value={contact.fax}
                      onCopy={() => copyToClipboard(contact.fax ?? "", "Fax")}
                    />
                  )}
                  {contact.website && (
                    <InfoRow
                      icon={<Globe className="w-4 h-4 text-primary" />}
                      label="Website"
                      value={contact.website}
                      href={
                        contact.website.startsWith("http")
                          ? contact.website
                          : `https://${contact.website}`
                      }
                    />
                  )}
                </SectionCard>
              </motion.div>
            )}

            {/* Location */}
            {hasLocation && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <SectionCard title="Location">
                  <InfoRow
                    icon={<MapPin className="w-4 h-4 text-primary" />}
                    label="Address"
                    value={addressStr}
                    onCopy={() => copyToClipboard(addressStr, "Address")}
                  />
                </SectionCard>
              </motion.div>
            )}

            {/* Social Media */}
            {hasSocial && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <SectionCard title="Social Media">
                  {contact.socialMedia?.linkedin && (
                    <InfoRow
                      icon={<Linkedin className="w-4 h-4 text-primary" />}
                      label="LinkedIn"
                      value={contact.socialMedia.linkedin}
                      href={
                        contact.socialMedia.linkedin.startsWith("http")
                          ? contact.socialMedia.linkedin
                          : `https://linkedin.com/in/${contact.socialMedia.linkedin}`
                      }
                    />
                  )}
                  {contact.socialMedia?.twitter && (
                    <InfoRow
                      icon={<Twitter className="w-4 h-4 text-primary" />}
                      label="Twitter / X"
                      value={contact.socialMedia.twitter}
                      href={
                        contact.socialMedia.twitter.startsWith("http")
                          ? contact.socialMedia.twitter
                          : `https://twitter.com/${contact.socialMedia.twitter}`
                      }
                    />
                  )}
                  {contact.socialMedia?.facebook && (
                    <InfoRow
                      icon={<Facebook className="w-4 h-4 text-primary" />}
                      label="Facebook"
                      value={contact.socialMedia.facebook}
                      href={
                        contact.socialMedia.facebook.startsWith("http")
                          ? contact.socialMedia.facebook
                          : `https://facebook.com/${contact.socialMedia.facebook}`
                      }
                    />
                  )}
                  {contact.socialMedia?.instagram && (
                    <InfoRow
                      icon={<Instagram className="w-4 h-4 text-primary" />}
                      label="Instagram"
                      value={contact.socialMedia.instagram}
                      href={
                        contact.socialMedia.instagram.startsWith("http")
                          ? contact.socialMedia.instagram
                          : `https://instagram.com/${contact.socialMedia.instagram}`
                      }
                    />
                  )}
                </SectionCard>
              </motion.div>
            )}

            {/* Notes */}
            {contact.notes && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
              >
                <SectionCard title="Notes">
                  <p className="text-foreground font-body text-sm leading-relaxed py-1">
                    {contact.notes}
                  </p>
                </SectionCard>
              </motion.div>
            )}

            {/* Add Tag */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="bg-card border-border shadow-card">
                <CardHeader className="pb-3 pt-4 px-5">
                  <CardTitle className="font-display text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    Tags
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  <div className="flex gap-2 flex-wrap mb-3">
                    {contact.tags.length === 0 && (
                      <p className="text-muted-foreground font-body text-sm">
                        No tags yet
                      </p>
                    )}
                    {contact.tags.map((tag, i) => (
                      <Badge
                        key={tag.id}
                        className="font-body text-xs gap-1.5 pr-1.5"
                        style={{
                          backgroundColor: `${tag.color}22`,
                          color: tag.color,
                          border: `1px solid ${tag.color}44`,
                        }}
                        data-ocid={`contact_tags.tag.${i + 1}`}
                      >
                        {tag.name}
                      </Badge>
                    ))}
                  </div>
                  <Separator className="mb-3" />
                  <div className="flex items-center gap-2 flex-wrap">
                    <Input
                      placeholder="New tag name…"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddTag();
                      }}
                      className="bg-background border-input font-body h-8 w-40"
                      data-ocid="contact_tags.name_input"
                    />
                    <div className="flex gap-1.5">
                      {TAG_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110"
                          style={{
                            backgroundColor: c,
                            borderColor: tagColor === c ? c : "transparent",
                            outline: tagColor === c ? `2px solid ${c}` : "none",
                            outlineOffset: "1px",
                          }}
                          onClick={() => setTagColor(c)}
                          aria-label={`Select color ${c}`}
                          data-ocid="contact_tags.color_option"
                        />
                      ))}
                    </div>
                    <Button
                      size="sm"
                      className="h-8 gap-1.5 font-body"
                      onClick={handleAddTag}
                      disabled={!tagInput.trim() || createTag.isPending}
                      data-ocid="contact_tags.add_button"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Tag
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Share Contact */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
            >
              <Card className="bg-card border-border shadow-card">
                <CardHeader className="pb-3 pt-4 px-5">
                  <CardTitle className="font-display text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                    <Share2 className="w-4 h-4" />
                    Share Contact
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  {shareSuccess ? (
                    <div
                      className="flex items-center gap-2 text-accent font-body text-sm py-2"
                      data-ocid="contact_share.success_state"
                    >
                      <BadgeCheck className="w-4 h-4" />
                      Contact shared successfully!
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Recipient email or principal…"
                        value={shareRecipient}
                        onChange={(e) => setShareRecipient(e.target.value)}
                        className="bg-background border-input font-body flex-1"
                        data-ocid="contact_share.recipient_input"
                      />
                      <Button
                        className="gap-1.5 font-body shrink-0"
                        onClick={handleShare}
                        disabled={
                          !shareRecipient.trim() || shareContact.isPending
                        }
                        data-ocid="contact_share.share_button"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        {shareContact.isPending ? "Sharing…" : "Share"}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {/* Edit mode */}
        {!isLoading && contact && editing && form && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-4"
          >
            {/* Edit header */}
            <Card className="bg-card border-border shadow-card-hover">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-display text-xl text-foreground flex items-center gap-2">
                    <Pencil className="w-5 h-5 text-primary" />
                    Edit Contact
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button
                      className="font-display font-semibold gap-2"
                      onClick={handleSave}
                      disabled={updateContact.isPending}
                      data-ocid="contact_edit.save_button"
                    >
                      <Save className="w-4 h-4" />
                      {updateContact.isPending ? "Saving…" : "Save Changes"}
                    </Button>
                    <Button
                      variant="outline"
                      className="font-body"
                      onClick={handleCancel}
                      data-ocid="contact_edit.cancel_button"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {/* Identity fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      Full Name *
                    </Label>
                    <Input
                      value={form.name}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, name: e.target.value } : f))
                      }
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.full_name_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      Job Title
                    </Label>
                    <Input
                      value={form.jobTitle}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, jobTitle: e.target.value } : f,
                        )
                      }
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.job_title_input"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="font-body text-sm font-medium">
                      Company
                    </Label>
                    <Input
                      value={form.companyName}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, companyName: e.target.value } : f,
                        )
                      }
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.company_input"
                    />
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Emails */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="font-body text-sm font-medium text-muted-foreground uppercase tracking-wide text-xs">
                      Emails
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 font-body text-primary hover:text-primary"
                      onClick={() => addArrayField("emails")}
                      data-ocid="contact_edit.add_email_button"
                    >
                      <Plus className="w-3 h-3" /> Add Email
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.emails.map((item, i) => (
                      <div key={item.id} className="flex gap-2">
                        <Input
                          value={item.val}
                          onChange={(e) =>
                            updateArrayField("emails", item.id, e.target.value)
                          }
                          placeholder="email@example.com"
                          className="bg-background border-input font-body"
                          data-ocid={`contact_edit.email_input.${i + 1}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeArrayField("emails", item.id)}
                          aria-label="Remove email"
                          data-ocid={`contact_edit.remove_email_button.${i + 1}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {form.emails.length === 0 && (
                      <p className="text-muted-foreground font-body text-sm italic">
                        No emails — click Add Email
                      </p>
                    )}
                  </div>
                </div>

                {/* Phones */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="font-body text-sm font-medium text-muted-foreground uppercase tracking-wide text-xs">
                      Phone Numbers
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 font-body text-primary hover:text-primary"
                      onClick={() => addArrayField("phones")}
                      data-ocid="contact_edit.add_phone_button"
                    >
                      <Plus className="w-3 h-3" /> Add Phone
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.phones.map((item, i) => (
                      <div key={item.id} className="flex gap-2">
                        <Input
                          value={item.val}
                          onChange={(e) =>
                            updateArrayField("phones", item.id, e.target.value)
                          }
                          placeholder="+1 (555) 000-0000"
                          className="bg-background border-input font-body"
                          data-ocid={`contact_edit.phone_input.${i + 1}`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeArrayField("phones", item.id)}
                          aria-label="Remove phone"
                          data-ocid={`contact_edit.remove_phone_button.${i + 1}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {form.phones.length === 0 && (
                      <p className="text-muted-foreground font-body text-sm italic">
                        No phones — click Add Phone
                      </p>
                    )}
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Web + Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">Fax</Label>
                    <Input
                      value={form.fax}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, fax: e.target.value } : f))
                      }
                      placeholder="+1 (555) 000-0000"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.fax_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      Website
                    </Label>
                    <Input
                      value={form.website}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, website: e.target.value } : f,
                        )
                      }
                      placeholder="https://example.com"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.website_input"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="font-body text-sm font-medium">
                      Street Address
                    </Label>
                    <Input
                      value={form.street}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, street: e.target.value } : f,
                        )
                      }
                      placeholder="123 Main St"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.street_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      City
                    </Label>
                    <Input
                      value={form.city}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, city: e.target.value } : f))
                      }
                      placeholder="San Francisco"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.city_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      State
                    </Label>
                    <Input
                      value={form.state}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, state: e.target.value } : f,
                        )
                      }
                      placeholder="CA"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.state_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">ZIP</Label>
                    <Input
                      value={form.zip}
                      onChange={(e) =>
                        setForm((f) => (f ? { ...f, zip: e.target.value } : f))
                      }
                      placeholder="94105"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.zip_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium">
                      Country
                    </Label>
                    <Input
                      value={form.country}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, country: e.target.value } : f,
                        )
                      }
                      placeholder="United States"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.country_input"
                    />
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Social */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium flex items-center gap-1.5">
                      <Linkedin className="w-3.5 h-3.5" /> LinkedIn
                    </Label>
                    <Input
                      value={form.linkedin}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, linkedin: e.target.value } : f,
                        )
                      }
                      placeholder="linkedin.com/in/yourprofile"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.linkedin_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium flex items-center gap-1.5">
                      <Twitter className="w-3.5 h-3.5" /> Twitter / X
                    </Label>
                    <Input
                      value={form.twitter}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, twitter: e.target.value } : f,
                        )
                      }
                      placeholder="@username"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.twitter_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium flex items-center gap-1.5">
                      <Facebook className="w-3.5 h-3.5" /> Facebook
                    </Label>
                    <Input
                      value={form.facebook}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, facebook: e.target.value } : f,
                        )
                      }
                      placeholder="facebook.com/yourprofile"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.facebook_input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-body text-sm font-medium flex items-center gap-1.5">
                      <Instagram className="w-3.5 h-3.5" /> Instagram
                    </Label>
                    <Input
                      value={form.instagram}
                      onChange={(e) =>
                        setForm((f) =>
                          f ? { ...f, instagram: e.target.value } : f,
                        )
                      }
                      placeholder="@username"
                      className="bg-background border-input font-body"
                      data-ocid="contact_edit.instagram_input"
                    />
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Custom Fields */}
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-3">
                    <Label className="font-body text-sm font-medium text-muted-foreground uppercase tracking-wide text-xs">
                      Custom Fields
                    </Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 font-body text-primary hover:text-primary"
                      onClick={addCustomField}
                      data-ocid="contact_edit.add_custom_field_button"
                    >
                      <Plus className="w-3 h-3" /> Add Field
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {form.customFields.map((cf, i) => (
                      <div
                        key={cf.id}
                        className="flex gap-2"
                        data-ocid={`contact_edit.custom_field.${i + 1}`}
                      >
                        <Input
                          value={cf.key}
                          onChange={(e) =>
                            updateCustomField(cf.id, "key", e.target.value)
                          }
                          placeholder="Field name"
                          className="bg-background border-input font-body w-36 shrink-0"
                        />
                        <Input
                          value={cf.value}
                          onChange={(e) =>
                            updateCustomField(cf.id, "value", e.target.value)
                          }
                          placeholder="Value"
                          className="bg-background border-input font-body flex-1"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-10 w-10 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => removeCustomField(cf.id)}
                          aria-label="Remove field"
                          data-ocid={`contact_edit.remove_custom_field_button.${i + 1}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    {form.customFields.length === 0 && (
                      <p className="text-muted-foreground font-body text-sm italic">
                        No custom fields — click Add Field
                      </p>
                    )}
                  </div>
                </div>

                <Separator className="mb-5" />

                {/* Notes */}
                <div className="space-y-1.5">
                  <Label className="font-body text-sm font-medium">Notes</Label>
                  <Textarea
                    value={form.notes}
                    onChange={(e) =>
                      setForm((f) => (f ? { ...f, notes: e.target.value } : f))
                    }
                    className="bg-background border-input font-body resize-none"
                    rows={4}
                    placeholder="Add notes about this contact…"
                    data-ocid="contact_edit.notes_textarea"
                  />
                </div>

                {/* Save/Cancel footer */}
                <div className="flex gap-3 pt-6">
                  <Button
                    className="font-display font-semibold gap-2"
                    onClick={handleSave}
                    disabled={updateContact.isPending}
                    data-ocid="contact_edit.save_button_footer"
                  >
                    <Save className="w-4 h-4" />
                    {updateContact.isPending ? "Saving…" : "Save Changes"}
                  </Button>
                  <Button
                    variant="outline"
                    className="font-body"
                    onClick={handleCancel}
                    data-ocid="contact_edit.cancel_button_footer"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent
          className="bg-card border-border max-w-sm"
          data-ocid="contact_delete.dialog"
        >
          <DialogHeader>
            <DialogTitle className="font-display text-lg text-foreground">
              Delete Contact
            </DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground font-body text-sm leading-relaxed">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {contact?.name}
            </span>
            ? This action cannot be undone.
          </p>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              className="font-body"
              onClick={() => setShowDeleteModal(false)}
              data-ocid="contact_delete.cancel_button"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="font-body gap-2"
              onClick={handleDelete}
              disabled={deleteContact.isPending}
              data-ocid="contact_delete.confirm_button"
            >
              <Trash2 className="w-4 h-4" />
              {deleteContact.isPending ? "Deleting…" : "Delete Contact"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
