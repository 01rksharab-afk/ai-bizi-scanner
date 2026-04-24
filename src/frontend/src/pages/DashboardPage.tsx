import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  ChevronDown,
  Download,
  Filter,
  Mail,
  Pencil,
  Phone,
  ScanLine,
  Search,
  SortAsc,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import { useContacts, useDeleteContact } from "../hooks/useContacts";
import { useDetectDuplicates } from "../hooks/useDuplicates";
import { useTags } from "../hooks/useTags";
import type { Contact, Tag } from "../types";

type SortOption = "name-asc" | "date-desc" | "company-asc";

const SORT_LABELS: Record<SortOption, string> = {
  "name-asc": "Name A–Z",
  "date-desc": "Date Added (newest)",
  "company-asc": "Company A–Z",
};

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0] ?? "")
    .join("")
    .toUpperCase();
}

function formatDate(ts: bigint) {
  return new Date(Number(ts) / 1_000_000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function ContactCard({
  contact,
  index,
  isSelected,
  isBulkMode,
  onDelete,
  onToggleSelect,
}: {
  contact: Contact;
  index: number;
  isSelected: boolean;
  isBulkMode: boolean;
  onDelete: (id: string) => void;
  onToggleSelect: (id: string) => void;
}) {
  const navigate = useNavigate();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
    >
      <Card
        className={`bg-card transition-all duration-200 cursor-pointer group border relative
          ${isSelected ? "border-primary shadow-md ring-1 ring-primary/30" : "border-border shadow-card hover:shadow-card-hover hover:border-primary/30"}
        `}
        onClick={() => {
          if (isBulkMode) {
            onToggleSelect(contact.id);
          } else {
            navigate({ to: "/app/contacts/$id", params: { id: contact.id } });
          }
        }}
        data-ocid={`contacts.item.${index + 1}`}
      >
        {/* Bulk select checkbox */}
        {isBulkMode && (
          <button
            type="button"
            className="absolute top-3 left-3 z-10"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(contact.id);
            }}
            aria-label="Select contact"
          >
            <Checkbox
              checked={isSelected}
              className="w-4 h-4 border-primary data-[state=checked]:bg-primary"
              data-ocid={`contacts.checkbox.${index + 1}`}
            />
          </button>
        )}

        <CardContent className={`p-4 ${isBulkMode ? "pl-9" : ""}`}>
          {/* Header row */}
          <div className="flex items-start gap-3 mb-3">
            <Avatar className="w-11 h-11 shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary font-display font-bold text-sm">
                {getInitials(contact.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="font-display font-semibold text-foreground text-sm truncate">
                  {contact.name}
                </p>
                {contact.aiConfidence && contact.aiConfidence >= 90 && (
                  <BadgeCheck className="w-3.5 h-3.5 text-accent shrink-0" />
                )}
              </div>
              {contact.jobTitle && (
                <p className="text-xs text-muted-foreground font-body truncate">
                  {contact.jobTitle}
                </p>
              )}
              {contact.companyName && (
                <p className="text-xs text-primary font-body font-medium truncate">
                  {contact.companyName}
                </p>
              )}
            </div>
          </div>

          {/* Contact fields */}
          <div className="space-y-1 mb-3">
            {contact.emails[0] && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-body">
                <Mail className="w-3 h-3 shrink-0" />
                <span className="truncate">{contact.emails[0]}</span>
              </div>
            )}
            {contact.phones[0] && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-body">
                <Phone className="w-3 h-3 shrink-0" />
                <span className="truncate">{contact.phones[0]}</span>
              </div>
            )}
          </div>

          {/* Tags + date row */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex gap-1 flex-wrap min-w-0">
              {contact.tags.slice(0, 3).map((tag: Tag) => (
                <Badge
                  key={tag.id}
                  variant="secondary"
                  className="text-xs font-body h-5 px-1.5 border-0"
                  style={{
                    backgroundColor: `${tag.color}22`,
                    color: tag.color,
                  }}
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
              <CalendarDays className="w-3 h-3" />
              <span className="whitespace-nowrap">
                {formatDate(contact.createdAt)}
              </span>
            </div>
          </div>

          {/* Quick action bar — revealed on hover */}
          {!isBulkMode && (
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pt-2 border-t border-border/50">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground hover:bg-muted/60 flex-1"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate({
                    to: "/app/contacts/$id",
                    params: { id: contact.id },
                  });
                }}
                data-ocid={`contacts.edit_button.${index + 1}`}
              >
                <Pencil className="w-3 h-3" />
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground hover:bg-muted/60 flex-1"
                onClick={(e) => {
                  e.stopPropagation();
                  toast.info("Share feature coming soon");
                }}
                data-ocid={`contacts.share_button.${index + 1}`}
              >
                <UserPlus className="w-3 h-3" />
                Share
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10 flex-1"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(contact.id);
                }}
                data-ocid={`contacts.delete_button.${index + 1}`}
              >
                <Trash2 className="w-3 h-3" />
                Delete
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function ContactSkeletons() {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
      data-ocid="contacts.loading_state"
    >
      {["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"].map((key) => (
        <Card key={key} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
              <Skeleton className="w-11 h-11 rounded-full shrink-0" />
              <div className="flex-1">
                <Skeleton className="h-4 w-28 mb-1.5" />
                <Skeleton className="h-3 w-20 mb-1" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-3 w-full mb-1.5" />
            <Skeleton className="h-3 w-3/4 mb-3" />
            <div className="flex gap-1.5">
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [sortOption, setSortOption] = useState<SortOption>("date-desc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const isBulkMode = selectedIds.size > 0;

  const { data: contacts = [], isLoading } = useContacts();
  const { data: tags = [] } = useTags();
  const deleteContact = useDeleteContact();
  const { data: duplicateGroups = [] } = useDetectDuplicates();
  const hasDuplicates = duplicateGroups.length > 0;

  if (!isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="bg-card shadow-card-hover border-border p-8 text-center max-w-sm w-full mx-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <ScanLine className="w-7 h-7 text-primary" />
          </div>
          <h2 className="font-display font-bold text-2xl text-foreground mb-2">
            Sign in to Ai Bizi Scanner
          </h2>
          <p className="text-muted-foreground font-body text-sm mb-6">
            Sign in with your phone number to access your contacts and scan
            cards.
          </p>
          <Button
            className="w-full font-display font-semibold"
            onClick={login}
            disabled={authLoading}
            data-ocid="auth.sign_in_button"
          >
            {authLoading ? "Signing in…" : "Sign In"}
          </Button>
        </Card>
      </div>
    );
  }

  // Filter + sort
  const filtered = contacts
    .filter((c: Contact) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.jobTitle.toLowerCase().includes(q) ||
        c.emails.some((e) => e.toLowerCase().includes(q)) ||
        c.phones.some((p) => p.toLowerCase().includes(q));

      const matchesTags =
        selectedTagIds.length === 0 ||
        selectedTagIds.every((tid) => c.tags.some((t: Tag) => t.id === tid));

      return matchesSearch && matchesTags;
    })
    .sort((a: Contact, b: Contact) => {
      if (sortOption === "name-asc") return a.name.localeCompare(b.name);
      if (sortOption === "company-asc")
        return a.companyName.localeCompare(b.companyName);
      // date-desc: newest first
      return Number(b.createdAt - a.createdAt);
    });

  const handleDelete = async (id: string) => {
    try {
      await deleteContact.mutateAsync(id);
      toast.success("Contact deleted");
      setSelectedIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch {
      toast.error("Failed to delete contact");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTagFilter = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId],
    );
  };

  const hasActiveFilters =
    selectedTagIds.length > 0 || sortOption !== "date-desc";

  return (
    <AppLayout onSearch={setSearchQuery} searchValue={searchQuery}>
      <div className="container py-6 md:py-8 pb-24">
        {/* Page header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground leading-tight mb-1">
              My Contacts
              <span
                className="ml-3 inline-flex items-center justify-center h-7 min-w-7 px-2 rounded-full bg-primary text-primary-foreground text-sm font-display font-bold"
                data-ocid="dashboard.contacts_count_badge"
              >
                {contacts.length}
              </span>
            </h1>
            <p className="text-muted-foreground font-body text-sm">
              {contacts.length} contact{contacts.length !== 1 ? "s" : ""} in
              your library
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="font-display font-medium gap-1.5"
              onClick={() => navigate({ to: "/app/export" })}
              data-ocid="dashboard.export_button"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </Button>
            <Button
              size="sm"
              className="font-display font-semibold gap-1.5 shadow-card-hover hidden sm:flex"
              onClick={() => navigate({ to: "/app/scan" })}
              data-ocid="dashboard.start_scan_button"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Scan New Card
            </Button>
          </div>
        </div>

        {/* Duplicate contacts banner */}
        {hasDuplicates && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 mb-4"
            data-ocid="dashboard.duplicates_banner"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-sm font-body text-amber-800 dark:text-amber-300 flex-1">
              <span className="font-display font-semibold">
                {duplicateGroups.length} duplicate group
                {duplicateGroups.length !== 1 ? "s" : ""}
              </span>{" "}
              detected in your contacts.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 font-display font-semibold text-xs border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 shrink-0"
              onClick={() => navigate({ to: "/app/duplicates" })}
              data-ocid="dashboard.check_duplicates_button"
            >
              Check Duplicates
            </Button>
          </motion.div>
        )}

        {/* Search + filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          {/* Mobile search */}
          <div className="relative flex-1 md:hidden">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, company, email, phone…"
              className="pl-9 bg-background border-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-ocid="dashboard.mobile_search_input"
            />
          </div>

          <div className="flex gap-2 flex-wrap items-center">
            {/* Tag filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-1.5 font-body text-sm ${selectedTagIds.length > 0 ? "border-primary text-primary bg-primary/5" : ""}`}
                  data-ocid="dashboard.tag_filter_button"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Tags
                  {selectedTagIds.length > 0 && (
                    <span className="ml-0.5 bg-primary text-primary-foreground rounded-full w-4 h-4 text-xs flex items-center justify-center font-display font-bold">
                      {selectedTagIds.length}
                    </span>
                  )}
                  <ChevronDown className="w-3 h-3 ml-0.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuLabel className="text-xs font-body text-muted-foreground uppercase tracking-wider">
                  Filter by Tag
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {tags.length === 0 ? (
                  <div className="px-3 py-4 text-center text-xs text-muted-foreground font-body">
                    No tags created yet
                  </div>
                ) : (
                  tags.map((tag: Tag) => (
                    <DropdownMenuCheckboxItem
                      key={tag.id}
                      checked={selectedTagIds.includes(tag.id)}
                      onCheckedChange={() => toggleTagFilter(tag.id)}
                      className="font-body text-sm"
                      data-ocid={`dashboard.tag_filter.${tag.name.toLowerCase()}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full mr-2 shrink-0"
                        style={{ backgroundColor: tag.color }}
                      />
                      {tag.name}
                    </DropdownMenuCheckboxItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Sort */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className={`gap-1.5 font-body text-sm ${sortOption !== "date-desc" ? "border-primary text-primary bg-primary/5" : ""}`}
                  data-ocid="dashboard.sort_button"
                >
                  <SortAsc className="w-3.5 h-3.5" />
                  {SORT_LABELS[sortOption]}
                  <ChevronDown className="w-3 h-3 ml-0.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuLabel className="text-xs font-body text-muted-foreground uppercase tracking-wider">
                  Sort By
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(Object.keys(SORT_LABELS) as SortOption[]).map((opt) => (
                  <DropdownMenuCheckboxItem
                    key={opt}
                    checked={sortOption === opt}
                    onCheckedChange={() => setSortOption(opt)}
                    className="font-body text-sm"
                    data-ocid={`dashboard.sort_option.${opt}`}
                  >
                    {SORT_LABELS[opt]}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Clear filters */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1.5 font-body text-sm text-muted-foreground h-8 px-2"
                onClick={() => {
                  setSelectedTagIds([]);
                  setSortOption("date-desc");
                }}
                data-ocid="dashboard.clear_filters_button"
              >
                <X className="w-3.5 h-3.5" />
                Clear
              </Button>
            )}

            {/* Active tag chips */}
            {selectedTagIds.length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {selectedTagIds.map((tid) => {
                  const tag = tags.find((t: Tag) => t.id === tid);
                  if (!tag) return null;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => toggleTagFilter(tid)}
                      className="flex items-center gap-1 text-xs font-body h-6 px-2 rounded-full border border-border transition-smooth hover:border-destructive/50 hover:text-destructive"
                      style={{
                        backgroundColor: `${tag.color}15`,
                        color: tag.color,
                      }}
                      data-ocid={`dashboard.active_tag.${tag.name.toLowerCase()}`}
                    >
                      {tag.name}
                      <X className="w-2.5 h-2.5" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bulk selection bar */}
        {isBulkMode && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between bg-primary/10 border border-primary/30 rounded-lg px-4 py-3 mb-4"
            data-ocid="dashboard.bulk_action_bar"
          >
            <div className="flex items-center gap-3">
              <span className="font-display font-semibold text-primary text-sm">
                {selectedIds.size} selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-muted-foreground h-7 font-body"
                onClick={() => setSelectedIds(new Set())}
                data-ocid="dashboard.deselect_all_button"
              >
                Deselect all
              </Button>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 font-display font-semibold border-primary text-primary hover:bg-primary hover:text-primary-foreground"
              onClick={() => {
                navigate({ to: "/app/export" });
              }}
              data-ocid="dashboard.export_selected_button"
            >
              <Download className="w-3.5 h-3.5" />
              Export Selected ({selectedIds.size})
            </Button>
          </motion.div>
        )}

        {/* Results count when filtered */}
        {!isLoading && (searchQuery || selectedTagIds.length > 0) && (
          <p className="text-xs text-muted-foreground font-body mb-3">
            Showing {filtered.length} of {contacts.length} contacts
          </p>
        )}

        {/* Loading skeleton */}
        {isLoading && <ContactSkeletons />}

        {/* Empty state */}
        {!isLoading && filtered.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="contacts.empty_state"
          >
            <div className="w-20 h-20 rounded-3xl bg-muted flex items-center justify-center mb-5 shadow-inner">
              <Users className="w-9 h-9 text-muted-foreground" />
            </div>
            <h3 className="font-display font-bold text-foreground text-xl mb-2">
              {searchQuery || selectedTagIds.length > 0
                ? "No contacts found"
                : "No contacts yet"}
            </h3>
            <p className="text-muted-foreground font-body text-sm mb-6 max-w-xs leading-relaxed">
              {searchQuery
                ? `No contacts match "${searchQuery}". Try a different search term.`
                : selectedTagIds.length > 0
                  ? "No contacts match the selected tags. Try adjusting your filters."
                  : "Point your camera at a business card and our AI will extract all contact info in seconds."}
            </p>
            {!searchQuery && selectedTagIds.length === 0 && (
              <Button
                className="font-display font-semibold gap-2 shadow-card-hover"
                onClick={() => navigate({ to: "/app/scan" })}
                data-ocid="empty_state.scan_button"
              >
                <ScanLine className="w-4 h-4" />
                Scan Your First Card
              </Button>
            )}
          </motion.div>
        )}

        {/* Contacts grid */}
        {!isLoading && filtered.length > 0 && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            data-ocid="contacts.list"
          >
            {filtered.map((contact: Contact, i: number) => (
              <ContactCard
                key={contact.id}
                contact={contact}
                index={i}
                isSelected={selectedIds.has(contact.id)}
                isBulkMode={isBulkMode}
                onDelete={handleDelete}
                onToggleSelect={toggleSelect}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Scan New Card button */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 260, damping: 20 }}
        className="fixed bottom-6 right-6 z-40"
      >
        <Button
          size="lg"
          className="rounded-full h-14 px-6 gap-2.5 font-display font-bold shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
          onClick={() => navigate({ to: "/app/scan" })}
          data-ocid="dashboard.fab_scan_button"
        >
          <ScanLine className="w-5 h-5" />
          <span className="hidden sm:block">Scan New Card</span>
          <span className="sm:hidden">Scan</span>
        </Button>
      </motion.div>
    </AppLayout>
  );
}
