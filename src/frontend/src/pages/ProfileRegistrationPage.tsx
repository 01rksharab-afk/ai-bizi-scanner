import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  Loader2,
  ScanLine,
  SkipForward,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { usePhoneAuth } from "../hooks/usePhoneAuth";
import { useCompleteProfile } from "../hooks/useUserProfile";

const STEPS = ["Phone Verification", "Verify OTP", "Complete Your Profile"];

/** Read the email the user entered during login (email OTP flow) */
function getStoredEmail(): string {
  try {
    return sessionStorage.getItem("phone_auth_email") ?? "";
  } catch {
    return "";
  }
}

export default function ProfileRegistrationPage() {
  const navigate = useNavigate();
  const { mutate: completeProfileMutation, isPending } = useCompleteProfile();
  const { skipProfile } = usePhoneAuth();

  const [form, setForm] = useState({
    fullName: "",
    company: "",
    jobTitle: "",
    // Pre-fill email from email-OTP flow if available
    email: getStoredEmail(),
    bio: "",
    photoUrl: "",
  });
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // F19: Re-read stored email after the component mounts (in case auth state changes)
  useEffect(() => {
    const storedEmail = getStoredEmail();
    if (storedEmail) {
      setForm((f) => (f.email ? f : { ...f, email: storedEmail }));
    }
  }, []);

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
    // F8: Use FileReader.readAsDataURL to get a base64 data URL that persists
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
    const newErrors: Partial<Record<string, string>> = {};
    if (!form.fullName.trim()) newErrors.fullName = "Full name is required";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) {
      newErrors.email = "Enter a valid email address";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    completeProfileMutation(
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
          // Clear the stored email now that it's been saved
          try {
            sessionStorage.removeItem("phone_auth_email");
          } catch {
            /* ignore */
          }
          toast.success("Profile saved! Welcome to Ai Bizi Scanner.");
          // Navigate to app — auth is already persisted from OTP step
          navigate({ to: "/app" });
        },
        onError: (err) => {
          toast.error(
            err.message || "Failed to save profile. Please try again.",
          );
        },
      },
    );
  }

  function handleSkip() {
    // Ensure auth step transitions to authenticated before navigating
    skipProfile();
    navigate({ to: "/app" });
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-card">
        <div className="container flex h-14 items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <ScanLine className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-display font-bold text-lg text-foreground tracking-tight">
            Ai Bizi <span className="text-primary">Scanner</span>
          </span>
        </div>
      </header>

      {/* Progress Steps */}
      <div className="bg-card border-b border-border">
        <div className="container py-4">
          <div className="flex items-center gap-0 max-w-md mx-auto">
            {STEPS.map((step, i) => {
              const done = i < 2;
              const active = i === 2;
              return (
                <div
                  key={step}
                  className="flex items-center flex-1 last:flex-none"
                >
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        done
                          ? "bg-accent text-accent-foreground"
                          : active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
                    </div>
                    <span
                      className={`text-[10px] font-body whitespace-nowrap ${
                        active
                          ? "text-primary font-medium"
                          : "text-muted-foreground"
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                  {i < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-px mx-2 mb-4 ${done ? "bg-accent" : "bg-border"}`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Form */}
      <main className="flex-1 flex items-start justify-center py-8 px-4">
        <div className="w-full max-w-md">
          <div className="bg-card border border-border rounded-xl shadow-card p-6 space-y-6">
            {/* Title */}
            <div className="space-y-1">
              <h1 className="font-display font-bold text-2xl text-foreground">
                Complete Your Profile
              </h1>
              <p className="text-sm text-muted-foreground font-body">
                Help others recognise you. You can always update this later.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
              data-ocid="profile_reg.form"
            >
              {/* Photo */}
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-full border-2 border-dashed border-primary/40 flex items-center justify-center bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer overflow-hidden"
                  aria-label="Upload profile photo"
                  data-ocid="profile_reg.photo_upload_button"
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt="Profile preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Camera className="w-6 h-6 text-primary/60" />
                      <span className="text-[9px] font-body text-primary/60">
                        Photo
                      </span>
                    </div>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                  data-ocid="profile_reg.photo_input"
                />
                <p className="text-xs text-muted-foreground">
                  Optional — tap to upload a photo
                </p>
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="fullName"
                  className="text-sm font-medium text-foreground"
                >
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="fullName"
                  name="fullName"
                  placeholder="Jane Doe"
                  value={form.fullName}
                  onChange={handleChange}
                  className={errors.fullName ? "border-destructive" : ""}
                  data-ocid="profile_reg.fullname_input"
                />
                {errors.fullName && (
                  <p
                    className="text-xs text-destructive"
                    data-ocid="profile_reg.fullname_field_error"
                  >
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Company + Job Title */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="company"
                    className="text-sm font-medium text-foreground"
                  >
                    Company
                  </Label>
                  <Input
                    id="company"
                    name="company"
                    placeholder="Acme Inc."
                    value={form.company}
                    onChange={handleChange}
                    data-ocid="profile_reg.company_input"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label
                    htmlFor="jobTitle"
                    className="text-sm font-medium text-foreground"
                  >
                    Job Title
                  </Label>
                  <Input
                    id="jobTitle"
                    name="jobTitle"
                    placeholder="Sales Manager"
                    value={form.jobTitle}
                    onChange={handleChange}
                    data-ocid="profile_reg.jobtitle_input"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-foreground"
                >
                  Email Address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="jane@example.com"
                  value={form.email}
                  onChange={handleChange}
                  className={errors.email ? "border-destructive" : ""}
                  data-ocid="profile_reg.email_input"
                />
                {errors.email && (
                  <p
                    className="text-xs text-destructive"
                    data-ocid="profile_reg.email_field_error"
                  >
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Bio */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="bio"
                  className="text-sm font-medium text-foreground"
                >
                  Bio
                </Label>
                <Textarea
                  id="bio"
                  name="bio"
                  placeholder="A short introduction about yourself…"
                  value={form.bio}
                  onChange={handleChange}
                  rows={3}
                  className="resize-none"
                  data-ocid="profile_reg.bio_textarea"
                />
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-3 pt-2">
                <Button
                  type="submit"
                  className="w-full h-11 font-display font-semibold text-base"
                  disabled={isPending}
                  data-ocid="profile_reg.submit_button"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <User className="w-4 h-4 mr-2" />
                      Save Profile &amp; Continue
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full text-muted-foreground hover:text-foreground"
                  onClick={handleSkip}
                  data-ocid="profile_reg.skip_button"
                >
                  <SkipForward className="w-4 h-4 mr-2" />
                  Skip for now
                </Button>
              </div>
            </form>
          </div>

          <p className="text-center text-xs text-muted-foreground mt-4">
            Your information is encrypted and never shared without consent.
          </p>
        </div>
      </main>
    </div>
  );
}
