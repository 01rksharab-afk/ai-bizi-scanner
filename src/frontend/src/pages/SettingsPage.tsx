import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Save,
  ScanLine,
  User,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { SubscriptionTier } from "../backend.d";
import { AppLayout } from "../components/AppLayout";
import {
  useScanQuota,
  useUpdateUserProfile,
  useUserProfile,
} from "../hooks/useUserProfile";

const TIER_LABELS: Record<SubscriptionTier, string> = {
  free: "Free",
  starter: "Starter",
  pro: "Pro",
  enterprise: "Enterprise",
};

const TIER_COLORS: Record<SubscriptionTier, string> = {
  free: "bg-muted text-muted-foreground",
  starter: "bg-accent/20 text-accent-foreground",
  pro: "bg-primary/15 text-primary",
  enterprise: "bg-secondary text-secondary-foreground",
};

function UsageBar({ used, limit }: { used: bigint; limit: bigint }) {
  const usedN = Number(used);
  const limitN = Number(limit);
  const pct = limitN > 0 ? Math.min((usedN / limitN) * 100, 100) : 0;
  const isNearLimit = pct >= 80;

  return (
    <div className="space-y-1.5" data-ocid="settings.quota_section">
      <div className="flex justify-between text-sm">
        <span className="text-foreground font-medium">Scan Usage</span>
        <span
          className={`font-mono text-xs ${isNearLimit ? "text-destructive" : "text-muted-foreground"}`}
        >
          {usedN} / {limitN === 0 ? "∞" : limitN}
        </span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${isNearLimit ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {isNearLimit && (
        <p className="text-xs text-destructive">
          You're approaching your scan limit. Consider upgrading.
        </p>
      )}
    </div>
  );
}

export default function SettingsPage() {
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const { data: quota, isLoading: quotaLoading } = useScanQuota();
  const { mutate: updateProfile, isPending: isSaving } = useUpdateUserProfile();

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    company: "",
    jobTitle: "",
    email: "",
    bio: "",
    photoUrl: "",
  });
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  function startEditing() {
    if (!profile) return;
    setForm({
      fullName: profile.fullName ?? "",
      company: profile.company ?? "",
      jobTitle: profile.jobTitle ?? "",
      email: profile.email ?? "",
      bio: profile.bio ?? "",
      photoUrl: profile.photoUrl ?? "",
    });
    setPhotoPreview(profile.photoUrl ?? null);
    setErrors({});
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setErrors({});
    setPhotoPreview(null);
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // Use FileReader.readAsDataURL to get a persistent base64 data URL
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setPhotoPreview(reader.result);
        setForm((f) => ({ ...f, photoUrl: reader.result as string }));
      }
    };
    reader.onerror = () => {
      toast.error("Failed to read photo — please try another image.");
    };
    reader.readAsDataURL(file);
  }

  function validate() {
    const errs: Partial<Record<string, string>> = {};
    if (!form.fullName.trim()) errs.fullName = "Full name is required";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
      errs.email = "Enter a valid email address";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    updateProfile(
      {
        fullName: form.fullName.trim(),
        company: form.company.trim() || undefined,
        jobTitle: form.jobTitle.trim() || undefined,
        email: form.email.trim() || undefined,
        bio: form.bio.trim() || undefined,
        photoUrl: form.photoUrl || undefined,
      },
      {
        onSuccess: () => {
          toast.success("Profile updated successfully.");
          setIsEditing(false);
        },
        onError: (err) => {
          toast.error(err.message || "Failed to update profile.");
        },
      },
    );
  }

  const displayName = profile?.fullName || "Your Profile";
  // F16: Guard against undefined/empty displayName to prevent crash
  const initials = (() => {
    if (!displayName || displayName.trim() === "") return "AB";
    return (
      displayName
        .split(" ")
        .map((w) => w[0] ?? "")
        .slice(0, 2)
        .join("")
        .toUpperCase() || "AB"
    );
  })();

  const isLoading = profileLoading || quotaLoading;

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl" data-ocid="settings.page">
        {/* Page header */}
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/app"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            data-ocid="settings.back_link"
          >
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium text-foreground">Settings</span>
        </div>

        <h1 className="font-display font-bold text-2xl text-foreground mb-6">
          Account Settings
        </h1>

        <div className="space-y-6">
          {/* Profile card */}
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            {/* Card header */}
            <div className="bg-primary/8 border-b border-border px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                <span className="font-display font-semibold text-foreground">
                  Profile
                </span>
              </div>
              {!isEditing && !isLoading && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={startEditing}
                  data-ocid="settings.edit_button"
                >
                  Edit Profile
                </Button>
              )}
            </div>

            <div className="p-6">
              {isLoading ? (
                <div className="space-y-4" data-ocid="settings.loading_state">
                  <div className="flex items-center gap-4">
                    <Skeleton className="w-16 h-16 rounded-full" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ) : isEditing ? (
                /* Edit form */
                <form
                  onSubmit={handleSave}
                  className="space-y-5"
                  data-ocid="settings.edit_form"
                >
                  {/* Photo edit */}
                  <div className="flex items-center gap-4">
                    <div className="relative shrink-0">
                      <Avatar className="w-16 h-16 border-2 border-primary/20">
                        {photoPreview && (
                          <AvatarImage src={photoPreview} alt={form.fullName} />
                        )}
                        <AvatarFallback className="bg-primary/10 text-primary font-display font-bold text-xl">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors"
                        aria-label="Change photo"
                        data-ocid="settings.photo_upload_button"
                      >
                        <Camera className="w-3 h-3" />
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoChange}
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Profile Photo
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Optional. Click the icon to change.
                      </p>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div className="space-y-1.5">
                    <Label htmlFor="s-fullName" className="text-sm font-medium">
                      Full Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="s-fullName"
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      className={errors.fullName ? "border-destructive" : ""}
                      data-ocid="settings.fullname_input"
                    />
                    {errors.fullName && (
                      <p
                        className="text-xs text-destructive"
                        data-ocid="settings.fullname_field_error"
                      >
                        {errors.fullName}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="s-company"
                        className="text-sm font-medium"
                      >
                        Company
                      </Label>
                      <Input
                        id="s-company"
                        name="company"
                        value={form.company}
                        onChange={handleChange}
                        data-ocid="settings.company_input"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="s-jobTitle"
                        className="text-sm font-medium"
                      >
                        Job Title
                      </Label>
                      <Input
                        id="s-jobTitle"
                        name="jobTitle"
                        value={form.jobTitle}
                        onChange={handleChange}
                        data-ocid="settings.jobtitle_input"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="s-email" className="text-sm font-medium">
                      Email Address
                    </Label>
                    <Input
                      id="s-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleChange}
                      className={errors.email ? "border-destructive" : ""}
                      data-ocid="settings.email_input"
                    />
                    {errors.email && (
                      <p
                        className="text-xs text-destructive"
                        data-ocid="settings.email_field_error"
                      >
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="s-bio" className="text-sm font-medium">
                      Bio
                    </Label>
                    <Textarea
                      id="s-bio"
                      name="bio"
                      value={form.bio}
                      onChange={handleChange}
                      rows={3}
                      className="resize-none"
                      data-ocid="settings.bio_textarea"
                    />
                  </div>

                  <div className="flex gap-3 pt-1">
                    <Button
                      type="submit"
                      disabled={isSaving}
                      className="flex-1 h-10 font-semibold"
                      data-ocid="settings.save_button"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Saving…
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4 mr-2" />
                          Save Changes
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={cancelEditing}
                      className="h-10"
                      data-ocid="settings.cancel_button"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                /* View mode */
                <div className="space-y-5" data-ocid="settings.profile_view">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-16 h-16 border-2 border-primary/20">
                      {profile?.photoUrl && (
                        <AvatarImage
                          src={profile.photoUrl}
                          alt={profile.fullName}
                        />
                      )}
                      <AvatarFallback className="bg-primary/10 text-primary font-display font-bold text-xl">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-display font-semibold text-lg text-foreground">
                        {profile?.fullName || "—"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {[profile?.jobTitle, profile?.company]
                          .filter(Boolean)
                          .join(" · ") || "No title set"}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Phone</p>
                        <p className="text-sm text-foreground">
                          {profile?.phone || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="text-sm text-foreground">
                          {profile?.email || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Building2 className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Company</p>
                        <p className="text-sm text-foreground">
                          {profile?.company || "—"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ScanLine className="w-4 h-4 mt-0.5 text-primary shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">
                          Job Title
                        </p>
                        <p className="text-sm text-foreground">
                          {profile?.jobTitle || "—"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {profile?.bio && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">
                          Bio
                        </p>
                        <p className="text-sm text-foreground leading-relaxed">
                          {profile.bio}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Subscription & Scan Usage */}
          <div className="bg-card border border-border rounded-xl shadow-card overflow-hidden">
            <div className="bg-primary/8 border-b border-border px-6 py-4 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <span className="font-display font-semibold text-foreground">
                Subscription &amp; Usage
              </span>
            </div>
            <div className="p-6 space-y-5">
              {isLoading ? (
                <div
                  className="space-y-3"
                  data-ocid="settings.quota_loading_state"
                >
                  <Skeleton className="h-6 w-32" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">
                        Current Plan
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border-0 ${
                            TIER_COLORS[profile?.subscriptionTier ?? "free"]
                          }`}
                          data-ocid="settings.subscription_tier_badge"
                        >
                          {TIER_LABELS[profile?.subscriptionTier ?? "free"]}
                        </Badge>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-primary border-primary/40 hover:bg-primary/5"
                      data-ocid="settings.upgrade_button"
                    >
                      Upgrade
                    </Button>
                  </div>

                  {quota && <UsageBar used={quota.used} limit={quota.limit} />}

                  <p className="text-xs text-muted-foreground">
                    Free plan includes 25 card scans per month. Upgrade to Pro
                    for unlimited scans.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
