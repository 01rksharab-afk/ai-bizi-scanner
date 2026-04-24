import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  Share2,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import { useContacts } from "../hooks/useContacts";
import {
  useRespondToShare,
  useRevokeShare,
  useShareContact,
  useSharedByMe,
  useSharedWithMe,
} from "../hooks/useSharedContacts";
import type { SharedContact } from "../types";

function truncatePrincipal(p: string): string {
  if (p.length <= 14) return p;
  return `${p.slice(0, 6)}…${p.slice(-5)}`;
}

function formatDate(ts: bigint | undefined): string {
  if (!ts) return "—";
  const ms = Number(ts / 1_000_000n);
  if (!ms) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(ms));
}

function ShareContactModal({ onClose }: { onClose: () => void }) {
  const { data: contacts = [] } = useContacts();
  const shareContact = useShareContact();
  const [selectedContactId, setSelectedContactId] = useState("");
  const [email, setEmail] = useState("");

  const handleShare = async () => {
    if (!selectedContactId || !email) return;
    try {
      await shareContact.mutateAsync({
        contactId: selectedContactId,
        withEmail: email,
      });
      toast.success("Contact shared successfully");
      onClose();
    } catch {
      toast.error("Failed to share contact");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 backdrop-blur-sm"
      data-ocid="share.dialog"
    >
      <Card className="bg-card shadow-card-hover border-border w-full max-w-md mx-4">
        <CardHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="font-display text-lg text-foreground">
              Share Contact
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              data-ocid="share.close_button"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label className="font-body text-sm">Select Contact</Label>
            <select
              className="w-full h-9 px-3 rounded-md border border-input bg-background text-foreground font-body text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={selectedContactId}
              onChange={(e) => setSelectedContactId(e.target.value)}
              data-ocid="share.contact_select"
            >
              <option value="">Choose a contact…</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.companyName}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label className="font-body text-sm">Recipient Email</Label>
            <Input
              type="email"
              placeholder="colleague@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-background border-input font-body"
              data-ocid="share.email_input"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              className="flex-1 font-display font-semibold gap-2"
              onClick={handleShare}
              disabled={!selectedContactId || !email || shareContact.isPending}
              data-ocid="share.confirm_button"
            >
              {shareContact.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
              Share
            </Button>
            <Button
              variant="outline"
              className="font-body"
              onClick={onClose}
              data-ocid="share.cancel_button"
            >
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "accepted") {
    return (
      <Badge className="bg-accent/10 text-accent border-accent/20 font-body text-xs gap-1">
        <CheckCircle2 className="w-3 h-3" />
        Accepted
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge className="bg-destructive/10 text-destructive border-destructive/20 font-body text-xs gap-1">
        <UserX className="w-3 h-3" />
        Declined
      </Badge>
    );
  }
  return (
    <Badge className="bg-secondary text-secondary-foreground border-border font-body text-xs gap-1">
      <Clock className="w-3 h-3" />
      Pending
    </Badge>
  );
}

export default function TeamPage() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const [showShareModal, setShowShareModal] = useState(false);
  const [revokeConfirmId, setRevokeConfirmId] = useState<string | null>(null);
  const { data: sharedByMe = [], isLoading: loadingByMe } = useSharedByMe();
  const { data: sharedWithMe = [], isLoading: loadingWithMe } =
    useSharedWithMe();
  const revokeShare = useRevokeShare();
  const respondToShare = useRespondToShare();

  if (!isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Button onClick={login} data-ocid="auth.sign_in_button">
          Sign In
        </Button>
      </div>
    );
  }

  const handleRevoke = async (shareId: string) => {
    try {
      await revokeShare.mutateAsync(shareId);
      toast.success("Share revoked");
      setRevokeConfirmId(null);
    } catch {
      toast.error("Failed to revoke share");
    }
  };

  const handleRespond = async (shareId: string, accept: boolean) => {
    try {
      await respondToShare.mutateAsync({ shareId, accept });
      toast.success(accept ? "Contact accepted" : "Invitation declined");
    } catch {
      toast.error("Failed to respond");
    }
  };

  return (
    <AppLayout>
      <div className="container py-8 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display font-bold text-3xl text-foreground mb-2">
              Team Sharing
            </h1>
            <p className="text-muted-foreground font-body">
              Share contacts with teammates and manage incoming invitations.
            </p>
          </div>
          <Button
            className="gap-2 font-display font-semibold shrink-0"
            onClick={() => setShowShareModal(true)}
            data-ocid="team.share_contact_button"
          >
            <Share2 className="w-4 h-4" />
            Share Contact
          </Button>
        </div>

        <Tabs defaultValue="shared-with-me" data-ocid="team.tabs">
          <TabsList className="mb-6 bg-muted/50">
            {/* "Shared With Me" tab first per requirements */}
            <TabsTrigger
              value="shared-with-me"
              className="font-body data-[state=active]:bg-card data-[state=active]:text-foreground"
              data-ocid="team.shared_with_me_tab"
            >
              <Users className="w-3.5 h-3.5 mr-1.5" />
              Shared With Me
              {sharedWithMe.filter((s) => s.status === "pending").length >
                0 && (
                <Badge className="ml-1.5 bg-destructive/10 text-destructive border-destructive/20 font-body text-xs h-4 px-1">
                  {sharedWithMe.filter((s) => s.status === "pending").length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="i-shared"
              className="font-body data-[state=active]:bg-card data-[state=active]:text-foreground"
              data-ocid="team.i_shared_tab"
            >
              <Share2 className="w-3.5 h-3.5 mr-1.5" />I Shared
              {sharedByMe.length > 0 && (
                <Badge className="ml-1.5 bg-primary/10 text-primary border-primary/20 font-body text-xs h-4 px-1">
                  {sharedByMe.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* ─── Shared With Me ─── */}
          <TabsContent value="shared-with-me">
            {loadingWithMe && (
              <div
                className="flex items-center justify-center py-12"
                data-ocid="team.shared_with_me_loading_state"
              >
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            )}
            {!loadingWithMe && sharedWithMe.length === 0 && (
              <div
                className="flex flex-col items-center justify-center py-16 text-center"
                data-ocid="team.shared_with_me_empty_state"
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Users className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-display font-semibold text-foreground text-lg mb-2">
                  No shared contacts
                </h3>
                <p className="text-muted-foreground font-body text-sm max-w-xs">
                  When a teammate shares a contact with you, it will appear
                  here.
                </p>
              </div>
            )}
            {!loadingWithMe && sharedWithMe.length > 0 && (
              <div className="space-y-3">
                {sharedWithMe.map((share: SharedContact, i: number) => (
                  <motion.div
                    key={share.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.05 }}
                  >
                    <Card
                      className="bg-card shadow-card border-border"
                      data-ocid={`team.shared_with_me_item.${i + 1}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center shrink-0 mt-0.5">
                              <UserCheck className="w-4 h-4 text-accent" />
                            </div>
                            <div className="min-w-0">
                              {/* Contact name + company */}
                              {share.contact ? (
                                <>
                                  <p className="font-body font-semibold text-foreground text-sm truncate">
                                    {share.contact.name}
                                  </p>
                                  {share.contact.companyName && (
                                    <p className="font-body text-xs text-muted-foreground truncate">
                                      {share.contact.companyName}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p className="font-body font-semibold text-foreground text-sm truncate">
                                  Contact #{share.contactId.slice(0, 8)}
                                </p>
                              )}
                              {/* Sharer principal */}
                              <p className="font-mono text-xs text-muted-foreground mt-1">
                                From:{" "}
                                <span className="font-semibold text-foreground">
                                  {share.sharedBy
                                    ? truncatePrincipal(share.sharedBy)
                                    : "Unknown"}
                                </span>
                              </p>
                              {/* Share date */}
                              <p className="font-body text-xs text-muted-foreground">
                                {formatDate(share.sharedAt)}
                              </p>
                            </div>
                          </div>
                          {/* Status + actions */}
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <StatusBadge status={share.status} />
                            {share.status === "pending" && (
                              <div className="flex gap-1.5">
                                <Button
                                  size="sm"
                                  className="h-7 px-3 gap-1 font-body text-xs bg-accent hover:bg-accent/90 text-accent-foreground"
                                  onClick={() => handleRespond(share.id, true)}
                                  data-ocid={`team.accept_share_button.${i + 1}`}
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-3 gap-1 font-body text-xs text-destructive border-destructive/30 hover:bg-destructive/5"
                                  onClick={() => handleRespond(share.id, false)}
                                  data-ocid={`team.decline_share_button.${i + 1}`}
                                >
                                  <X className="w-3 h-3" />
                                  Decline
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* ─── I Shared ─── */}
          <TabsContent value="i-shared">
            {loadingByMe && (
              <div
                className="flex items-center justify-center py-12"
                data-ocid="team.i_shared_loading_state"
              >
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              </div>
            )}
            {!loadingByMe && sharedByMe.length === 0 && (
              <div
                className="flex flex-col items-center justify-center py-16 text-center"
                data-ocid="team.i_shared_empty_state"
              >
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Share2 className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-display font-semibold text-foreground text-lg mb-2">
                  Nothing shared yet
                </h3>
                <p className="text-muted-foreground font-body text-sm mb-4 max-w-xs">
                  Share a contact with a teammate to start collaborating.
                </p>
                <Button
                  variant="outline"
                  className="gap-2 font-body"
                  onClick={() => setShowShareModal(true)}
                  data-ocid="team.share_first_contact_button"
                >
                  <Share2 className="w-4 h-4" />
                  Share a Contact
                </Button>
              </div>
            )}
            {!loadingByMe && sharedByMe.length > 0 && (
              <div className="space-y-3">
                {sharedByMe.map((share: SharedContact, i: number) => (
                  <motion.div
                    key={share.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.05 }}
                  >
                    <Card
                      className="bg-card shadow-card border-border"
                      data-ocid={`team.i_shared_item.${i + 1}`}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                              <Mail className="w-4 h-4 text-primary" />
                            </div>
                            <div className="min-w-0">
                              {/* Contact name + company */}
                              {share.contact ? (
                                <>
                                  <p className="font-body font-semibold text-foreground text-sm truncate">
                                    {share.contact.name}
                                  </p>
                                  {share.contact.companyName && (
                                    <p className="font-body text-xs text-muted-foreground truncate">
                                      {share.contact.companyName}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p className="font-body font-semibold text-foreground text-sm truncate">
                                  Contact #{share.contactId.slice(0, 8)}
                                </p>
                              )}
                              {/* Recipient email */}
                              <p className="font-body text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <Mail className="w-3 h-3 shrink-0" />
                                {share.sharedWithEmail ?? "Unknown recipient"}
                              </p>
                              {/* Share date */}
                              <p className="font-body text-xs text-muted-foreground">
                                {formatDate(share.sharedAt)}
                              </p>
                            </div>
                          </div>
                          {/* Status + revoke */}
                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <StatusBadge status={share.status} />
                            {revokeConfirmId === share.id ? (
                              <div className="flex gap-1.5">
                                <Button
                                  size="sm"
                                  className="h-7 px-3 gap-1 font-body text-xs bg-destructive hover:bg-destructive/90"
                                  onClick={() => handleRevoke(share.id)}
                                  disabled={revokeShare.isPending}
                                  data-ocid={`team.revoke_confirm_button.${i + 1}`}
                                >
                                  {revokeShare.isPending ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3 h-3" />
                                  )}
                                  Revoke
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 px-3 font-body text-xs"
                                  onClick={() => setRevokeConfirmId(null)}
                                  data-ocid={`team.revoke_cancel_button.${i + 1}`}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-3 gap-1 font-body text-xs text-destructive hover:text-destructive hover:bg-destructive/5"
                                onClick={() => setRevokeConfirmId(share.id)}
                                data-ocid={`team.revoke_share_button.${i + 1}`}
                              >
                                <Trash2 className="w-3 h-3" />
                                Revoke
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {showShareModal && (
        <ShareContactModal onClose={() => setShowShareModal(false)} />
      )}
    </AppLayout>
  );
}
