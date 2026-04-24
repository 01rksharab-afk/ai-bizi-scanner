import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  CheckSquare2,
  Download,
  FileJson,
  FileSpreadsheet,
  Share2,
  Square,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import { useContacts } from "../hooks/useContacts";
import type { Contact } from "../types";

type ExportFormat = "vcf" | "csv" | "json";
type ScopeMode = "all" | "select";

const exportFormats: {
  id: ExportFormat;
  icon: React.ElementType;
  label: string;
  description: string;
  extension: string;
  mime: string;
}[] = [
  {
    id: "vcf",
    icon: Share2,
    label: "VCF / vCard",
    description: "Compatible with Google Contacts, Apple Contacts, and Outlook",
    extension: ".vcf",
    mime: "text/vcard",
  },
  {
    id: "csv",
    icon: FileSpreadsheet,
    label: "CSV Spreadsheet",
    description: "Open in Excel, Google Sheets, or any spreadsheet app",
    extension: ".csv",
    mime: "text/csv",
  },
  {
    id: "json",
    icon: FileJson,
    label: "JSON",
    description: "For developers, API integrations, and custom workflows",
    extension: ".json",
    mime: "application/json",
  },
];

/** F15: Sanitize a VCF field value — remove line breaks and escape backslashes/commas */
function sanitizeVcf(value: string): string {
  return value
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** F15: Properly CSV-quote a field value */
function csvField(value: string | undefined | null): string {
  const s = value ?? "";
  // Must quote if contains comma, double-quote, or newline
  if (
    s.includes(",") ||
    s.includes('"') ||
    s.includes("\n") ||
    s.includes("\r")
  ) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return `"${s}"`;
}

function buildVCF(contacts: Contact[]): string {
  return contacts
    .map((c) => {
      const addr = c.address;
      const addrStr = addr
        ? [addr.street, addr.city, addr.state, addr.zip, addr.country]
            .filter(Boolean)
            .join(", ")
        : "";
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `FN:${sanitizeVcf(c.name ?? "")}`,
        `ORG:${sanitizeVcf(c.companyName ?? "")}`,
        `TITLE:${sanitizeVcf(c.jobTitle ?? "")}`,
        ...c.emails.map((e) => `EMAIL:${sanitizeVcf(e)}`),
        ...c.phones.map((p) => `TEL:${sanitizeVcf(p)}`),
        c.website ? `URL:${sanitizeVcf(c.website)}` : null,
        addrStr ? `ADR:;;${sanitizeVcf(addrStr)};;;;` : null,
        "END:VCARD",
      ].filter(Boolean);
      return lines.join("\r\n");
    })
    .join("\r\n\r\n");
}

function buildCSV(contacts: Contact[]): string {
  const header = "Full Name,Job Title,Company,Email,Phone,Website,Address";
  const rows = contacts.map((c) => {
    const addr = c.address;
    const addrStr = addr
      ? [addr.street, addr.city, addr.state, addr.zip, addr.country]
          .filter(Boolean)
          .join(", ")
      : "";
    return [
      csvField(c.name),
      csvField(c.jobTitle),
      csvField(c.companyName),
      csvField(c.emails.join("; ")),
      csvField(c.phones.join("; ")),
      csvField(c.website ?? ""),
      csvField(addrStr),
    ].join(",");
  });
  return [header, ...rows].join("\n");
}

function downloadFile(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExportPage() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const { data: contacts = [], isLoading } = useContacts();
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("vcf");
  const [scopeMode, setScopeMode] = useState<ScopeMode>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [lastExportedFile, setLastExportedFile] = useState<string | null>(null);

  if (!isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Button onClick={login} data-ocid="auth.sign_in_button">
          Sign In
        </Button>
      </div>
    );
  }

  const targetContacts =
    scopeMode === "all"
      ? contacts
      : contacts.filter((c) => selectedIds.has(c.id));

  const exportCount = targetContacts.length;
  const formatLabel =
    exportFormats.find((f) => f.id === selectedFormat)?.label ??
    selectedFormat.toUpperCase();

  const toggleContact = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(contacts.map((c) => c.id)));
  const deselectAll = () => setSelectedIds(new Set());

  const handleExport = async () => {
    if (exportCount === 0) {
      toast.error("No contacts selected to export");
      return;
    }
    setExporting(true);
    try {
      const timestamp = new Date().toISOString().slice(0, 10);
      const fmt = exportFormats.find((f) => f.id === selectedFormat);
      const filename = `ai-bizi-scanner-contacts-${timestamp}${fmt?.extension ?? ""}`;
      if (selectedFormat === "vcf") {
        downloadFile(buildVCF(targetContacts), filename, "text/vcard");
      } else if (selectedFormat === "csv") {
        downloadFile(buildCSV(targetContacts), filename, "text/csv");
      } else {
        downloadFile(
          JSON.stringify(targetContacts, null, 2),
          filename,
          "application/json",
        );
      }
      setLastExportedFile(filename);
      toast.success(
        `Exported ${exportCount} contact${exportCount !== 1 ? "s" : ""} as ${filename}`,
      );
    } catch {
      toast.error("Export failed");
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8"
        >
          <div>
            <h1 className="font-display font-bold text-3xl text-foreground mb-1">
              Export Contacts
            </h1>
            <p className="text-muted-foreground font-body text-sm">
              Download your contacts in your preferred format.
            </p>
          </div>
          <Badge
            className="self-start sm:self-center bg-primary/10 text-primary border-primary/20 font-body px-3 py-1 text-sm"
            data-ocid="export.contact_count_badge"
          >
            <Users className="w-3.5 h-3.5 mr-1.5" />
            {contacts.length} contact{contacts.length !== 1 ? "s" : ""} ready to
            export
          </Badge>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="space-y-5"
        >
          {/* Scope selector */}
          <Card className="bg-card shadow-card border-border">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="font-display text-lg text-foreground">
                Which contacts?
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {/* All contacts radio */}
              <button
                type="button"
                onClick={() => setScopeMode("all")}
                className={`w-full flex items-center gap-3 p-3.5 rounded-lg border-2 text-left transition-all duration-200 ${
                  scopeMode === "all"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background hover:border-primary/30"
                }`}
                data-ocid="export.scope_all_toggle"
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    scopeMode === "all"
                      ? "border-primary"
                      : "border-muted-foreground"
                  }`}
                >
                  {scopeMode === "all" && (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`font-display font-semibold text-sm ${scopeMode === "all" ? "text-primary" : "text-foreground"}`}
                  >
                    All Contacts
                  </p>
                  <p className="text-muted-foreground font-body text-xs mt-0.5">
                    Export all {contacts.length} contact
                    {contacts.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </button>

              {/* Select contacts radio */}
              <button
                type="button"
                onClick={() => setScopeMode("select")}
                className={`w-full flex items-center gap-3 p-3.5 rounded-lg border-2 text-left transition-all duration-200 ${
                  scopeMode === "select"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-background hover:border-primary/30"
                }`}
                data-ocid="export.scope_select_toggle"
              >
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    scopeMode === "select"
                      ? "border-primary"
                      : "border-muted-foreground"
                  }`}
                >
                  {scopeMode === "select" && (
                    <div className="w-2 h-2 rounded-full bg-primary" />
                  )}
                </div>
                <div className="min-w-0">
                  <p
                    className={`font-display font-semibold text-sm ${scopeMode === "select" ? "text-primary" : "text-foreground"}`}
                  >
                    Select Contacts
                  </p>
                  <p className="text-muted-foreground font-body text-xs mt-0.5">
                    Choose specific contacts to include
                  </p>
                </div>
              </button>

              {/* Contact list (shown in select mode) */}
              {scopeMode === "select" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="pt-1"
                >
                  {/* Select all / Deselect all */}
                  <div className="flex items-center justify-between mb-2 px-1">
                    <span className="font-body text-xs text-muted-foreground">
                      {selectedIds.size} of {contacts.length} selected
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={selectAll}
                        className="flex items-center gap-1 font-body text-xs text-primary hover:underline"
                        data-ocid="export.select_all_button"
                      >
                        <CheckSquare2 className="w-3.5 h-3.5" />
                        Select All
                      </button>
                      <span className="text-muted-foreground text-xs">·</span>
                      <button
                        type="button"
                        onClick={deselectAll}
                        className="flex items-center gap-1 font-body text-xs text-muted-foreground hover:text-foreground hover:underline"
                        data-ocid="export.deselect_all_button"
                      >
                        <Square className="w-3.5 h-3.5" />
                        Deselect All
                      </button>
                    </div>
                  </div>

                  {contacts.length === 0 && !isLoading && (
                    <div
                      className="py-8 text-center text-muted-foreground font-body text-sm"
                      data-ocid="export.contacts_list_empty_state"
                    >
                      No contacts yet.
                    </div>
                  )}

                  {contacts.length > 0 && (
                    <ScrollArea
                      className="h-52 rounded-lg border border-border bg-background"
                      data-ocid="export.contacts_list"
                    >
                      <div className="p-2 space-y-0.5">
                        {contacts.map((contact: Contact, i: number) => (
                          <label
                            key={contact.id}
                            htmlFor={`ec-${contact.id}`}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-colors duration-150 ${
                              selectedIds.has(contact.id)
                                ? "bg-primary/5"
                                : "hover:bg-muted/30"
                            }`}
                            data-ocid={`export.contact_item.${i + 1}`}
                          >
                            <Checkbox
                              id={`ec-${contact.id}`}
                              checked={selectedIds.has(contact.id)}
                              onCheckedChange={() => toggleContact(contact.id)}
                              className="shrink-0"
                              data-ocid={`export.contact_checkbox.${i + 1}`}
                            />
                            <div className="min-w-0">
                              <p className="font-body font-medium text-foreground text-sm truncate">
                                {contact.name}
                              </p>
                              {contact.companyName && (
                                <p className="font-body text-xs text-muted-foreground truncate">
                                  {contact.companyName}
                                </p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </motion.div>
              )}
            </CardContent>
          </Card>

          {/* Format selector */}
          <Card className="bg-card shadow-card border-border">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle className="font-display text-lg text-foreground">
                Export Format
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              {exportFormats.map(({ id, icon: Icon, label, description }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedFormat(id)}
                  className={`w-full flex items-start gap-4 p-4 rounded-lg border-2 text-left transition-all duration-200 ${
                    selectedFormat === id
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background hover:border-primary/30 hover:bg-muted/20"
                  }`}
                  data-ocid={`export.format_${id}_button`}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      selectedFormat === id ? "bg-primary/15" : "bg-muted"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${selectedFormat === id ? "text-primary" : "text-muted-foreground"}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-display font-semibold text-sm ${selectedFormat === id ? "text-primary" : "text-foreground"}`}
                    >
                      {label}
                    </p>
                    <p className="text-muted-foreground font-body text-xs mt-0.5">
                      {description}
                    </p>
                  </div>
                  {selectedFormat === id && (
                    <Badge className="bg-primary/10 text-primary border-primary/20 font-body text-xs ml-auto shrink-0">
                      Selected
                    </Badge>
                  )}
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Download button + success message */}
          <div className="space-y-3">
            <Button
              size="lg"
              className="w-full gap-2 font-display font-semibold"
              onClick={handleExport}
              disabled={exporting || isLoading || exportCount === 0}
              data-ocid="export.download_button"
            >
              <Download className="w-4 h-4" />
              {exporting
                ? "Exporting…"
                : `Download ${exportCount} Contact${exportCount !== 1 ? "s" : ""} as ${formatLabel}`}
            </Button>

            {lastExportedFile && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="flex items-center gap-3 px-4 py-3 rounded-lg bg-accent/10 border border-accent/20"
                data-ocid="export.success_state"
              >
                <div className="w-7 h-7 rounded-full bg-accent/15 flex items-center justify-center shrink-0">
                  <Download className="w-3.5 h-3.5 text-accent" />
                </div>
                <div className="min-w-0">
                  <p className="font-body font-medium text-foreground text-sm truncate">
                    {lastExportedFile}
                  </p>
                  <p className="font-body text-xs text-muted-foreground">
                    {exportCount} contact{exportCount !== 1 ? "s" : ""} exported
                    successfully
                  </p>
                </div>
              </motion.div>
            )}
          </div>

          {/* Scope description hint */}
          {scopeMode === "select" && exportCount === 0 && (
            <p
              className="text-center font-body text-sm text-muted-foreground"
              data-ocid="export.no_selection_state"
            >
              Select at least one contact above to enable export.
            </p>
          )}
        </motion.div>
      </div>
    </AppLayout>
  );
}
