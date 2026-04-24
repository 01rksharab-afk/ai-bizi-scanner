import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Copy,
  FolderOpen,
  Mail,
  Phone,
  RefreshCw,
  Trash2,
  Users2,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import {
  useDeleteDuplicate,
  useDuplicateFolders,
  useDuplicateGroups,
  useSaveDuplicateCopy,
} from "../hooks/useDuplicates";
import type { Contact } from "../types";

function getInitials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0] ?? "")
    .join("")
    .toUpperCase();
}

function ContactMiniCard({ contact }: { contact: Contact }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="w-9 h-9 shrink-0">
        <AvatarFallback className="bg-primary/10 text-primary font-display font-bold text-xs">
          {getInitials(contact.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="font-display font-semibold text-foreground text-sm truncate">
          {contact.name}
        </p>
        {contact.companyName && (
          <p className="text-xs text-primary font-body truncate">
            {contact.companyName}
          </p>
        )}
        {contact.emails[0] && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground font-body">
            <Mail className="w-3 h-3 shrink-0" />
            <span className="truncate">{contact.emails[0]}</span>
          </div>
        )}
        {contact.phones[0] && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground font-body">
            <Phone className="w-3 h-3 shrink-0" />
            <span className="truncate">{contact.phones[0]}</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface FolderPickerProps {
  duplicateId: string;
  onSaved: () => void;
  index: number;
  dupIndex: number;
}

function FolderPicker({
  duplicateId,
  onSaved,
  index,
  dupIndex,
}: FolderPickerProps) {
  const [open, setOpen] = useState(false);
  const { data: folders = [], isLoading } = useDuplicateFolders();
  const saveCopy = useSaveDuplicateCopy();

  const handleSave = async (folderId: string | null, folderName?: string) => {
    try {
      await saveCopy.mutateAsync({ duplicateId, folderId });
      toast.success(
        folderName
          ? `Saved copy to "${folderName}"`
          : "Saved copy to new folder",
      );
      setOpen(false);
      onSaved();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : undefined;
      toast.error(message || "Failed to save copy — please try again");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 font-body text-xs border-primary/30 text-primary hover:bg-primary/5"
          data-ocid={`duplicates.save_copy_button.${index}.${dupIndex}`}
        >
          <Copy className="w-3 h-3" />
          Save Copy
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-56 p-2"
        data-ocid={`duplicates.folder_picker.${index}.${dupIndex}`}
      >
        <p className="text-xs font-display font-semibold text-foreground px-2 py-1.5 mb-1">
          Save to folder
        </p>
        {isLoading ? (
          <div className="space-y-1 p-1">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (
          <div className="space-y-0.5">
            <button
              type="button"
              className="w-full flex items-center gap-2 px-2 py-2 text-xs font-body rounded-md hover:bg-muted transition-colors text-left"
              onClick={() => handleSave(null)}
              data-ocid="duplicates.folder_option.new"
            >
              <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-foreground">New folder</span>
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                className="w-full flex items-center gap-2 px-2 py-2 text-xs font-body rounded-md hover:bg-muted transition-colors text-left"
                onClick={() => handleSave(folder.id, folder.name)}
                data-ocid="duplicates.folder_option.existing"
              >
                <FolderOpen className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-foreground truncate">{folder.name}</span>
                <Badge
                  variant="secondary"
                  className="ml-auto text-xs h-4 px-1 font-body"
                >
                  {folder.count}
                </Badge>
              </button>
            ))}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface DeleteConfirmProps {
  duplicateId: string;
  contactName: string;
  onDeleted: () => void;
  index: number;
  dupIndex: number;
}

function DeleteConfirm({
  duplicateId,
  contactName,
  onDeleted,
  index,
  dupIndex,
}: DeleteConfirmProps) {
  const [open, setOpen] = useState(false);
  const deleteDuplicate = useDeleteDuplicate();

  const handleDelete = async () => {
    try {
      await deleteDuplicate.mutateAsync(duplicateId);
      toast.success(`"${contactName}" deleted`);
      setOpen(false);
      onDeleted();
    } catch {
      toast.error("Failed to delete contact");
    }
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5 font-body text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={() => setOpen(true)}
        data-ocid={`duplicates.delete_button.${index}.${dupIndex}`}
      >
        <Trash2 className="w-3 h-3" />
        Delete
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          data-ocid={`duplicates.delete_dialog.${index}.${dupIndex}`}
        >
          <DialogHeader>
            <DialogTitle className="font-display font-bold">
              Delete duplicate contact?
            </DialogTitle>
            <DialogDescription className="font-body text-sm">
              This will permanently delete{" "}
              <span className="font-semibold text-foreground">
                "{contactName}"
              </span>
              . This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
              className="font-body"
              data-ocid={`duplicates.delete_cancel_button.${index}.${dupIndex}`}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleteDuplicate.isPending}
              className="font-display font-semibold"
              data-ocid={`duplicates.delete_confirm_button.${index}.${dupIndex}`}
            >
              {deleteDuplicate.isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function DuplicateGroupCard({
  group,
  index,
  onRefresh,
}: {
  group: {
    primaryId: string;
    primary: Contact | null;
    duplicateIds: string[];
    duplicates: Contact[];
    similarityScore: number;
    status: string;
  };
  index: number;
  onRefresh: () => void;
}) {
  const matchPct = Math.round(group.similarityScore * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
    >
      <Card
        className="bg-card border-border shadow-card"
        data-ocid={`duplicates.item.${index + 1}`}
      >
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="font-display font-semibold text-foreground text-sm">
                  {group.duplicates.length} duplicate
                  {group.duplicates.length !== 1 ? "s" : ""} found
                </p>
                <p className="text-xs text-muted-foreground font-body">
                  {matchPct}% similarity match
                </p>
              </div>
            </div>
            <Badge
              variant="secondary"
              className="font-body text-xs shrink-0 bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
            >
              {group.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4">
          {/* Primary contact */}
          {group.primary && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-accent" />
                <span className="text-xs font-display font-semibold text-muted-foreground uppercase tracking-wide">
                  Primary contact
                </span>
              </div>
              <div className="bg-muted/40 rounded-lg p-3">
                <ContactMiniCard contact={group.primary} />
              </div>
            </div>
          )}

          {/* Duplicates */}
          {group.duplicates.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs font-display font-semibold text-muted-foreground uppercase tracking-wide">
                  Duplicate{group.duplicates.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div className="space-y-2">
                {group.duplicates.map((dup, di) => (
                  <div
                    key={dup.id}
                    className="flex items-start justify-between gap-3 bg-background border border-border/60 rounded-lg p-3"
                    data-ocid={`duplicates.duplicate_item.${index + 1}.${di + 1}`}
                  >
                    <div className="min-w-0 flex-1">
                      <ContactMiniCard contact={dup} />
                    </div>
                    <div className="flex items-center gap-1 shrink-0 mt-0.5">
                      <FolderPicker
                        duplicateId={dup.id}
                        onSaved={onRefresh}
                        index={index + 1}
                        dupIndex={di + 1}
                      />
                      <DeleteConfirm
                        duplicateId={dup.id}
                        contactName={dup.name}
                        onDeleted={onRefresh}
                        index={index + 1}
                        dupIndex={di + 1}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function DuplicateSkeletons() {
  return (
    <div className="space-y-4" data-ocid="duplicates.loading_state">
      {[1, 2, 3].map((k) => (
        <Card key={k} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-4">
              <Skeleton className="w-8 h-8 rounded-lg" />
              <div>
                <Skeleton className="h-4 w-32 mb-1" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-16 w-full rounded-lg mb-3" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function DuplicatesPage() {
  const navigate = useNavigate();
  const {
    data: groups = [],
    isLoading,
    refetch,
    isFetching,
  } = useDuplicateGroups();

  const handleRefresh = () => {
    refetch();
  };

  const pendingGroups = groups.filter((g) => g.status === "pending");

  return (
    <AppLayout>
      <div className="container py-6 md:py-8 pb-24 max-w-2xl">
        {/* Page header */}
        <div className="flex items-start gap-3 mb-6">
          <Button
            variant="ghost"
            size="sm"
            className="mt-0.5 gap-1.5 font-body text-muted-foreground hover:text-foreground shrink-0"
            onClick={() => navigate({ to: "/app" })}
            data-ocid="duplicates.back_button"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground leading-tight mb-1">
              Duplicate Contacts
            </h1>
            <p className="text-muted-foreground font-body text-sm">
              Review and resolve duplicate entries in your contact library.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 font-display font-medium shrink-0"
            onClick={handleRefresh}
            disabled={isFetching}
            data-ocid="duplicates.scan_button"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            {isFetching ? "Scanning…" : "Scan for Duplicates"}
          </Button>
        </div>

        {/* Stats banner */}
        {!isLoading && groups.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 mb-6"
            data-ocid="duplicates.stats_banner"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-sm font-body text-amber-800 dark:text-amber-300 flex-1">
              <span className="font-display font-semibold">
                {pendingGroups.length} group
                {pendingGroups.length !== 1 ? "s" : ""}
              </span>{" "}
              with potential duplicates detected. Review each group and save a
              copy or delete the duplicate.
            </p>
          </motion.div>
        )}

        {/* Loading skeleton */}
        {isLoading && <DuplicateSkeletons />}

        {/* Empty state */}
        {!isLoading && groups.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="duplicates.empty_state"
          >
            <div className="w-20 h-20 rounded-3xl bg-accent/10 flex items-center justify-center mb-5 shadow-inner">
              <Users2 className="w-9 h-9 text-accent" />
            </div>
            <h3 className="font-display font-bold text-foreground text-xl mb-2">
              No duplicates found
            </h3>
            <p className="text-muted-foreground font-body text-sm mb-6 max-w-xs leading-relaxed">
              Your contact library looks clean! Run a scan to check for any
              duplicate entries.
            </p>
            <Button
              className="font-display font-semibold gap-2"
              onClick={handleRefresh}
              disabled={isFetching}
              data-ocid="duplicates.scan_empty_button"
            >
              <RefreshCw
                className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
              />
              {isFetching ? "Scanning…" : "Scan Now"}
            </Button>
          </motion.div>
        )}

        {/* Duplicate groups */}
        {!isLoading && groups.length > 0 && (
          <div className="space-y-4" data-ocid="duplicates.list">
            {groups.map((group, i) => (
              <DuplicateGroupCard
                key={group.primaryId}
                group={group}
                index={i}
                onRefresh={handleRefresh}
              />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
