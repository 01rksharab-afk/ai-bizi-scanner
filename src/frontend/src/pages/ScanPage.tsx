import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Crown,
  FileText,
  FlipHorizontal,
  ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppLayout } from "../components/AppLayout";
import { useAuth } from "../hooks/useAuth";
import { useBackend } from "../hooks/useBackend";
import { useCamera } from "../hooks/useCamera";
import {
  BackendOcrError,
  ImageConversionError,
  NetworkError,
  fileToBytes,
  useCreateContact,
  useProcessCardImage,
} from "../hooks/useContacts";
import { useIncrementScanCount, useScanQuota } from "../hooks/useUserProfile";
import type { ExtractedContact } from "../types";

// ─── Types ────────────────────────────────────────────────────────────────────

type ScanMode = "card" | "document";
type ScanStep =
  | "camera"
  | "doc-upload"
  | "preview"
  | "processing"
  | "back-prompt"
  | "back-camera"
  | "back-preview"
  | "back-processing"
  | "review"
  | "saving"
  | "done"
  | "error";

interface EditableContact {
  name: string;
  jobTitle: string;
  companyName: string;
  emails: string[];
  phones: string[];
  fax: string;
  website: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  linkedin: string;
  twitter: string;
  confidence: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toEditable(e: ExtractedContact): EditableContact {
  return {
    name: e.name,
    jobTitle: e.jobTitle,
    companyName: e.companyName,
    emails: e.emails.length > 0 ? e.emails : [""],
    phones: e.phones.length > 0 ? e.phones : [""],
    fax: e.fax ?? "",
    website: e.website ?? "",
    street: e.address?.street ?? "",
    city: e.address?.city ?? "",
    state: e.address?.state ?? "",
    zip: e.address?.zip ?? "",
    country: e.address?.country ?? "",
    linkedin: e.socialMedia?.linkedin ?? "",
    twitter: e.socialMedia?.twitter ?? "",
    confidence: e.confidence,
  };
}

/** Merge back-of-card data into existing front data. Prefer non-empty values. */
function mergeEditable(
  front: EditableContact,
  back: ExtractedContact,
): EditableContact {
  const merged = { ...front };
  if (!merged.name && back.name) merged.name = back.name;
  if (!merged.jobTitle && back.jobTitle) merged.jobTitle = back.jobTitle;
  if (!merged.companyName && back.companyName)
    merged.companyName = back.companyName;
  if (!merged.fax && back.fax) merged.fax = back.fax;
  if (!merged.website && back.website) merged.website = back.website;
  if (!merged.street && back.address?.street)
    merged.street = back.address.street;
  if (!merged.city && back.address?.city) merged.city = back.address.city;
  if (!merged.state && back.address?.state) merged.state = back.address.state;
  if (!merged.zip && back.address?.zip) merged.zip = back.address.zip;
  if (!merged.country && back.address?.country)
    merged.country = back.address.country;
  if (!merged.linkedin && back.socialMedia?.linkedin)
    merged.linkedin = back.socialMedia.linkedin;
  if (!merged.twitter && back.socialMedia?.twitter)
    merged.twitter = back.socialMedia.twitter;
  // Merge arrays — deduplicate
  const allEmails = [
    ...merged.emails,
    ...back.emails.filter((e) => !merged.emails.includes(e)),
  ].filter((e) => e.trim() !== "");
  const allPhones = [
    ...merged.phones,
    ...back.phones.filter((p) => !merged.phones.includes(p)),
  ].filter((p) => p.trim() !== "");
  merged.emails = allEmails.length > 0 ? allEmails : [""];
  merged.phones = allPhones.length > 0 ? allPhones : [""];
  // Average confidence
  merged.confidence = (front.confidence + Number(back.confidence)) / 2;
  return merged;
}

function classifyError(err: unknown): string {
  if (err instanceof ImageConversionError) {
    return "Image capture failed — please try again.";
  }
  // F9: Handle AbortError / timeout specifically
  if (
    err instanceof Error &&
    (err.name === "AbortError" || err.name === "TimeoutError")
  ) {
    return "Request timed out — please check your connection and try again.";
  }
  if (err instanceof BackendOcrError) {
    return "Unable to process card — please retake a clearer photo.";
  }
  if (err instanceof NetworkError) {
    const msg = err.message;
    // F9: Check for timeout/abort within NetworkError message too
    if (
      msg.toLowerCase().includes("timeout") ||
      msg.toLowerCase().includes("abort")
    ) {
      return "Request timed out — please check your connection and try again.";
    }
    // IC canister stopped / transient error
    if (
      msg.includes("IC0508") ||
      msg.includes("IC0503") ||
      msg.includes("IC0504") ||
      msg.includes("IC0505") ||
      msg.includes("IC0506") ||
      msg.includes("IC0507") ||
      msg.includes("Service temporarily unavailable") ||
      msg.includes("starting up")
    ) {
      return "Service temporarily unavailable — please try again in a moment.";
    }
    return "Connection error — please check your connection and try again.";
  }
  // Fallback for any other unknown error
  return "Connection error — please check your connection and try again.";
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ScanPage() {
  const { isAuthenticated, login, isLoading: authLoading } = useAuth();
  const { actor, isFetching: actorFetching } = useBackend();
  const navigate = useNavigate();

  // Mode & step state
  const [scanMode, setScanMode] = useState<ScanMode>("card");
  const [step, setStep] = useState<ScanStep>("camera");

  // Captured file state — front + back
  const [capturedFile, setCapturedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [backPreviewUrl, setBackPreviewUrl] = useState<string | null>(null);

  // Card image as base64 for saving alongside contact data
  const [cardImageDataUrl, setCardImageDataUrl] = useState<string | null>(null);

  // Document upload state
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docPreviewUrl, setDocPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Flash & misc
  const [flashActive, setFlashActive] = useState(false);
  const [backFlashActive, setBackFlashActive] = useState(false);
  const [editContact, setEditContact] = useState<EditableContact | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isRetrying, setIsRetrying] = useState(false);
  const [frontExtracted, setFrontExtracted] = useState<ExtractedContact | null>(
    null,
  );

  const processCard = useProcessCardImage();
  const createContact = useCreateContact();
  const incrementScanCount = useIncrementScanCount();
  const { data: scanQuota, isLoading: quotaLoading } = useScanQuota();

  const scansUsed = scanQuota ? Number(scanQuota.used) : 0;
  const scansLimit = scanQuota ? Number(scanQuota.limit) : 25;
  const isQuotaExhausted = !!scanQuota && scansUsed >= scansLimit;

  const {
    isActive,
    isSupported,
    error: cameraError,
    isLoading: cameraLoading,
    startCamera,
    stopCamera,
    capturePhoto,
    videoRef,
    canvasRef,
  } = useCamera({
    facingMode: "environment",
    width: 1280,
    height: 720,
    quality: 0.92,
  });

  // Start camera when on camera steps; stop otherwise
  useEffect(() => {
    if (step === "camera" || step === "back-camera") {
      void startCamera();
    } else {
      void stopCamera();
    }
  }, [step, startCamera, stopCamera]);

  // When switching to document mode, stop camera and change step
  // F10: Use isCancelled ref to avoid setting state after mode has changed mid-async operation
  useEffect(() => {
    let isCancelled = false;
    if (scanMode === "document") {
      void stopCamera();
      if (!isCancelled) setStep("doc-upload");
    } else {
      if (!isCancelled) setStep("camera");
    }
    return () => {
      isCancelled = true;
    };
  }, [scanMode, stopCamera]);

  // ── Capture URL refs for cleanup on unmount
  const previewUrlRef = useRef(previewUrl);
  const backPreviewUrlRef = useRef(backPreviewUrl);
  const docPreviewUrlRef = useRef(docPreviewUrl);
  previewUrlRef.current = previewUrl;
  backPreviewUrlRef.current = backPreviewUrl;
  docPreviewUrlRef.current = docPreviewUrl;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (backPreviewUrlRef.current)
        URL.revokeObjectURL(backPreviewUrlRef.current);
      if (docPreviewUrlRef.current)
        URL.revokeObjectURL(docPreviewUrlRef.current);
    };
  }, []);

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleCapture = async () => {
    if (!isActive || cameraLoading) return;
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 350);
    const file = await capturePhoto();
    if (!file) {
      toast.error("Failed to capture photo. Please try again.");
      return;
    }
    const url = URL.createObjectURL(file);
    setCapturedFile(file);
    setPreviewUrl(url);
    // Convert to base64 so we can save it alongside the contact
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setCardImageDataUrl(reader.result);
      }
    };
    // F11: Handle FileReader errors gracefully — contact still saves without image
    reader.onerror = () => {
      toast.error("Photo encoding failed — card saved without image");
    };
    reader.readAsDataURL(file);
    setStep("preview");
  };

  const handleBackCapture = async () => {
    if (!isActive || cameraLoading) return;
    setBackFlashActive(true);
    setTimeout(() => setBackFlashActive(false), 350);
    const file = await capturePhoto();
    if (!file) {
      toast.error("Failed to capture photo. Please try again.");
      return;
    }
    const url = URL.createObjectURL(file);
    setBackFile(file);
    setBackPreviewUrl(url);
    setStep("back-preview");
  };

  const handleDocFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
    const url = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;
    setDocFile(file);
    setDocPreviewUrl(url);
  };

  const handleDocAnalyze = async () => {
    if (!docFile) return;
    // Gate on actor being ready before attempting OCR
    if (actorFetching || !actor) {
      toast.info("Service is starting up — please wait a moment.");
      return;
    }
    setStep("processing");
    setIsRetrying(false);
    try {
      const bytes = await fileToBytes(docFile);
      const result = await processCard.mutateAsync(bytes);
      setEditContact(toEditable(result));
      setStep("review");
    } catch (err) {
      setErrorMsg(classifyError(err));
      setStep("error");
    }
  };

  const handleAnalyze = async () => {
    if (!capturedFile) return;
    // Gate on actor being ready before attempting OCR
    if (actorFetching || !actor) {
      toast.info("Service is starting up — please wait a moment.");
      return;
    }
    setStep("processing");
    setIsRetrying(false);
    try {
      const bytes = await fileToBytes(capturedFile);
      const result = await processCard.mutateAsync(bytes);
      setFrontExtracted(result);
      setEditContact(toEditable(result));
      setStep("back-prompt");
    } catch (err) {
      setErrorMsg(classifyError(err));
      setStep("error");
    }
  };

  const handleSkipBack = () => {
    setStep("review");
  };

  const handleAddBack = () => {
    setStep("back-camera");
  };

  const handleAnalyzeBack = async () => {
    if (!backFile) return;
    setStep("back-processing");
    try {
      const bytes = await fileToBytes(backFile);
      const result = await processCard.mutateAsync(bytes);
      if (frontExtracted && editContact) {
        setEditContact(mergeEditable(editContact, result));
      } else {
        setEditContact(toEditable(result));
      }
      setStep("review");
    } catch {
      // F23: Clarify that the contact was saved with front-side data only
      toast.warning(
        "Could not read the back of the card — contact saved with front side data only. Some fields may be incomplete.",
      );
      setStep("review");
    }
  };

  const handleSave = async () => {
    if (!editContact) return;
    setStep("saving");
    try {
      // F4: Re-check editContact after the step state update (it's a closure capture)
      const contact = editContact;
      if (!contact) {
        toast.error("Scan was cancelled");
        setStep("review");
        return;
      }
      await createContact.mutateAsync({
        name: contact.name,
        jobTitle: contact.jobTitle,
        companyName: contact.companyName,
        emails: contact.emails.filter((e) => e.trim() !== ""),
        phones: contact.phones.filter((p) => p.trim() !== ""),
        fax: contact.fax || undefined,
        website: contact.website || undefined,
        address: {
          street: contact.street,
          city: contact.city,
          state: contact.state,
          zip: contact.zip,
          country: contact.country,
        },
        socialMedia: {
          linkedin: contact.linkedin,
          twitter: contact.twitter,
          facebook: "",
          instagram: "",
          other: "",
        },
        // F2: 'notes' is not a backend ContactInput field — removed
        tagIds: [],
        // Save the captured card photo alongside the contact
        cardImageUrl: cardImageDataUrl ?? undefined,
      });
      incrementScanCount.mutate();
      setStep("done");
      toast.success("Contact saved successfully!");
    } catch {
      toast.error("Failed to save contact");
      setStep("review");
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (backPreviewUrl) URL.revokeObjectURL(backPreviewUrl);
    if (docPreviewUrl) URL.revokeObjectURL(docPreviewUrl);
    setCapturedFile(null);
    setPreviewUrl(null);
    setBackFile(null);
    setBackPreviewUrl(null);
    setDocFile(null);
    setDocPreviewUrl(null);
    setEditContact(null);
    setFrontExtracted(null);
    setErrorMsg("");
    setCardImageDataUrl(null);
    setIsRetrying(false);
    if (scanMode === "card") {
      setStep("camera");
    } else {
      setStep("doc-upload");
    }
  };

  const handleRetake = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setCapturedFile(null);
    setStep("camera");
  };

  const handleBackRetake = () => {
    if (backPreviewUrl) URL.revokeObjectURL(backPreviewUrl);
    setBackPreviewUrl(null);
    setBackFile(null);
    setStep("back-camera");
  };

  const updateField = (key: keyof EditableContact, value: string) => {
    setEditContact((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const updateArrayField = (
    key: "emails" | "phones",
    index: number,
    value: string,
  ) => {
    setEditContact((prev) => {
      if (!prev) return prev;
      const arr = [...prev[key]];
      arr[index] = value;
      return { ...prev, [key]: arr };
    });
  };

  const addArrayField = (key: "emails" | "phones") => {
    setEditContact((prev) =>
      prev ? { ...prev, [key]: [...prev[key], ""] } : prev,
    );
  };

  const removeArrayField = (key: "emails" | "phones", index: number) => {
    setEditContact((prev) => {
      if (!prev) return prev;
      const arr = prev[key].filter((_, i) => i !== index);
      return { ...prev, [key]: arr.length > 0 ? arr : [""] };
    });
  };

  // ─── Auth gate ─────────────────────────────────────────────────────────────

  if (!isAuthenticated && !authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Button onClick={login} data-ocid="auth.sign_in_button">
          Sign In
        </Button>
      </div>
    );
  }

  if (quotaLoading || actorFetching) {
    return (
      <AppLayout>
        <div
          className="container py-8 max-w-2xl flex flex-col items-center justify-center gap-4 min-h-[50vh]"
          data-ocid="scan.loading_state"
        >
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="font-body text-muted-foreground text-sm">
            {actorFetching
              ? "Connecting to service…"
              : "Checking your scan quota…"}
          </p>
        </div>
      </AppLayout>
    );
  }

  // ─── Paywall ───────────────────────────────────────────────────────────────

  if (isQuotaExhausted) {
    return (
      <AppLayout>
        <div
          className="container py-8 max-w-2xl"
          data-ocid="scan.quota_paywall"
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="bg-card border-border shadow-card-hover overflow-hidden">
              <div className="bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-6 pt-8 pb-6 text-center border-b border-border">
                <div className="w-16 h-16 rounded-full bg-primary/15 flex items-center justify-center mx-auto mb-4">
                  <Crown className="w-8 h-8 text-primary" />
                </div>
                <h1 className="font-display font-bold text-2xl text-foreground mb-2">
                  You've Used All {scansLimit} Free Scans
                </h1>
                <p className="text-muted-foreground font-body text-sm max-w-sm mx-auto leading-relaxed">
                  Upgrade to Pro to scan unlimited cards and unlock advanced
                  features.
                </p>
              </div>
              <CardContent className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: "♾️", label: "Unlimited scans" },
                    { icon: "🤖", label: "AI accuracy 99.9%" },
                    { icon: "📤", label: "Export VCF / CSV" },
                    { icon: "🔄", label: "CRM integration" },
                  ].map((f) => (
                    <div
                      key={f.label}
                      className="flex items-center gap-2 bg-secondary/30 rounded-lg px-3 py-2"
                    >
                      <span className="text-base">{f.icon}</span>
                      <span className="font-body text-sm text-foreground">
                        {f.label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="bg-muted/40 rounded-lg p-4">
                  <div className="flex justify-between text-xs font-body text-muted-foreground mb-2">
                    <span>Free plan usage</span>
                    <span>
                      {scansUsed} / {scansLimit} scans
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-destructive rounded-full"
                      style={{ width: "100%" }}
                    />
                  </div>
                  <p className="text-xs font-body text-destructive mt-1.5">
                    Scan limit reached
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 pt-1">
                  <Button
                    className="w-full gap-2 font-display font-semibold"
                    onClick={() => {
                      toast.info(
                        "Subscription management coming soon! Contact support to upgrade.",
                      );
                      void navigate({ to: "/settings" });
                    }}
                    data-ocid="scan.upgrade_button"
                  >
                    <Crown className="w-4 h-4" />
                    Upgrade to Pro
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full font-body"
                    onClick={() => navigate({ to: "/app" })}
                    data-ocid="scan.go_back_button"
                  >
                    Go to Dashboard
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </AppLayout>
    );
  }

  // ─── Reusable sub-components ───────────────────────────────────────────────

  const ScanModeToggle = () => (
    <div
      className="flex items-center bg-muted/60 rounded-xl p-1 gap-1 mb-6"
      data-ocid="scan.mode_toggle"
    >
      <button
        type="button"
        onClick={() => setScanMode("card")}
        className={`flex-1 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-body text-sm font-medium transition-smooth ${
          scanMode === "card"
            ? "bg-card shadow-sm text-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
        data-ocid="scan.card_mode_tab"
      >
        <Camera className="w-4 h-4" />
        Card Scan
      </button>
      <button
        type="button"
        onClick={() => setScanMode("document")}
        className={`flex-1 flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 font-body text-sm font-medium transition-smooth ${
          scanMode === "document"
            ? "bg-card shadow-sm text-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
        data-ocid="scan.document_mode_tab"
      >
        <FileText className="w-4 h-4" />
        Document Upload
      </button>
    </div>
  );

  const CameraView = ({
    onCapture,
    flashOn,
    label,
    cancelOcid,
    captureOcid,
  }: {
    onCapture: () => void;
    flashOn: boolean;
    label: string;
    cancelOcid: string;
    captureOcid: string;
  }) => (
    <div className="relative rounded-2xl overflow-hidden bg-muted border border-border shadow-card-hover">
      {isSupported === false && (
        <div
          className="flex flex-col items-center justify-center gap-3 py-20 px-8 text-center"
          data-ocid="scan.camera_unsupported"
        >
          <AlertCircle className="w-10 h-10 text-destructive" />
          <p className="font-display font-semibold text-foreground">
            Camera not supported
          </p>
          <p className="text-muted-foreground font-body text-sm">
            Your browser does not support camera access.
          </p>
        </div>
      )}

      {cameraError && (
        <div
          className="flex flex-col items-center justify-center gap-4 py-20 px-8 text-center"
          data-ocid="scan.camera_error"
        >
          <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
            <Camera className="w-7 h-7 text-destructive" />
          </div>
          <div>
            <p className="font-display font-semibold text-foreground mb-1">
              {cameraError.type === "permission"
                ? "Camera Permission Denied"
                : "Camera Unavailable"}
            </p>
            <p className="text-muted-foreground font-body text-sm leading-relaxed">
              {cameraError.type === "permission"
                ? "Please allow camera access in your browser settings."
                : cameraError.message}
            </p>
          </div>
          <Button
            variant="outline"
            className="gap-2 font-body"
            onClick={() => startCamera()}
            data-ocid="scan.camera_retry_button"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </Button>
        </div>
      )}

      {!cameraError && isSupported !== false && (
        <>
          <AnimatePresence>
            {flashOn && (
              <motion.div
                key="flash"
                initial={{ opacity: 0.8 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="absolute inset-0 bg-white z-20 pointer-events-none"
              />
            )}
          </AnimatePresence>

          {cameraLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-muted/80">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-muted-foreground font-body text-sm">
                Starting camera…
              </p>
            </div>
          )}

          <video
            ref={videoRef}
            className="w-full aspect-[4/3] object-cover"
            playsInline
            muted
            data-ocid="scan.camera_preview"
          />
          <canvas ref={canvasRef} className="hidden" />

          {isActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="relative w-72 h-44">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/80 rounded-tl-md" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/80 rounded-tr-md" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/80 rounded-bl-md" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/80 rounded-br-md" />
                <motion.div
                  className="absolute left-0 right-0 h-0.5 bg-primary/70"
                  initial={{ top: "0%" }}
                  animate={{ top: "100%" }}
                  transition={{
                    duration: 1.8,
                    repeat: Number.POSITIVE_INFINITY,
                    ease: "linear",
                  }}
                />
              </div>
              <p className="mt-4 font-body text-white/80 text-sm drop-shadow">
                {label}
              </p>
            </div>
          )}

          {isActive && (
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <Badge className="bg-black/50 text-white border-0 font-body text-xs gap-1.5 backdrop-blur-sm">
                <Zap className="w-3 h-3" />
                AI ready to scan
              </Badge>
              <Badge className="bg-black/50 text-white border-0 font-body text-xs gap-1.5 backdrop-blur-sm">
                <ShieldCheck className="w-3 h-3" />
                Images deleted after scan
              </Badge>
            </div>
          )}

          <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-6">
            <Button
              variant="outline"
              size="icon"
              className="rounded-full w-10 h-10 bg-black/40 border-white/30 text-white hover:bg-black/60 backdrop-blur-sm"
              onClick={() => navigate({ to: "/app" })}
              aria-label="Cancel"
              data-ocid={cancelOcid}
            >
              <X className="w-4 h-4" />
            </Button>
            <button
              type="button"
              disabled={!isActive || cameraLoading}
              onClick={onCapture}
              className="w-16 h-16 rounded-full bg-primary flex items-center justify-center shadow-lg border-4 border-white/30 disabled:opacity-40 hover:bg-primary/90 active:scale-95 transition-smooth focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Capture photo"
              data-ocid={captureOcid}
            >
              <Camera className="w-7 h-7 text-primary-foreground" />
            </button>
            <div className="w-10 h-10" aria-hidden />
          </div>
        </>
      )}
    </div>
  );

  const ProcessingView = ({ caption }: { caption: string }) => (
    <motion.div
      key="processing"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      data-ocid="scan.loading_state"
    >
      <Card className="bg-card shadow-card-hover border-border overflow-hidden">
        {(previewUrl || docPreviewUrl) && (
          <div className="relative bg-muted h-48 overflow-hidden">
            <img
              src={(previewUrl ?? docPreviewUrl) as string}
              alt="Preview"
              className="w-full h-full object-contain"
            />
            <motion.div
              className="absolute left-0 right-0 h-0.5 bg-primary/60 z-10"
              initial={{ top: "0%" }}
              animate={{ top: "100%" }}
              transition={{
                duration: 1.5,
                repeat: Number.POSITIVE_INFINITY,
                ease: "linear",
              }}
            />
            <div className="absolute inset-0 bg-primary/5" />
          </div>
        )}
        <CardContent className="p-6 flex flex-col items-center text-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-primary animate-spin" />
          </div>
          <div>
            <p className="font-display font-semibold text-foreground text-lg">
              {isRetrying ? "Retrying…" : caption}
            </p>
            <p className="text-muted-foreground font-body text-sm mt-1">
              {isRetrying
                ? "Service was busy — retrying automatically…"
                : "Extracting name, company, contact details and more"}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-body text-muted-foreground">
            {["Detecting text", "Identifying fields", "Structuring data"].map(
              (label, i) => (
                <span key={label} className="flex items-center gap-1.5">
                  {i > 0 && <span className="text-border">›</span>}
                  <motion.span
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{
                      duration: 1.2,
                      repeat: Number.POSITIVE_INFINITY,
                      delay: i * 0.4,
                    }}
                  >
                    {label}
                  </motion.span>
                </span>
              ),
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  // ─── Main render ───────────────────────────────────────────────────────────

  const showModeToggle =
    step === "camera" || step === "doc-upload" || (step === "error" && true);

  const reviewLabel = scanMode === "card" ? "Business Card" : "Document";

  return (
    <AppLayout>
      <div className="container py-8 max-w-2xl">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-3xl text-foreground mb-1">
                {scanMode === "card" ? "Scan Business Card" : "Upload Document"}
              </h1>
              <p className="text-muted-foreground font-body text-sm">
                {scanMode === "card"
                  ? "Point your camera at a card — AI extracts all contact info instantly."
                  : "Upload a photo or PDF — AI extracts contact details instantly."}
              </p>
            </div>
            {scanQuota && (
              <div
                className="shrink-0 bg-card border border-border rounded-xl px-3 py-2 text-right min-w-[90px]"
                data-ocid="scan.quota_indicator"
              >
                <p className="font-display font-bold text-lg text-foreground leading-tight">
                  {scansLimit - scansUsed}
                </p>
                <p className="font-body text-xs text-muted-foreground">
                  scans left
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Mode toggle — only on initial entry steps */}
        {showModeToggle && <ScanModeToggle />}

        <AnimatePresence mode="wait">
          {/* ── CARD CAMERA ── */}
          {step === "camera" && (
            <motion.div
              key="camera"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <CameraView
                onCapture={handleCapture}
                flashOn={flashActive}
                label="Align card within the frame"
                cancelOcid="scan.cancel_button"
                captureOcid="scan.capture_button"
              />
              <div className="mt-4 bg-secondary/30 border border-border rounded-xl p-3 flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <p className="font-body text-muted-foreground text-xs">
                  Hold steady in good lighting. 50+ languages supported. Card
                  image is deleted immediately after processing.
                </p>
              </div>
            </motion.div>
          )}

          {/* ── DOCUMENT UPLOAD ── */}
          {step === "doc-upload" && (
            <motion.div
              key="doc-upload"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Card
                className="bg-card border-border shadow-card-hover overflow-hidden"
                data-ocid="scan.doc_upload_panel"
              >
                {/* Drop zone */}
                <button
                  type="button"
                  className="relative w-full border-2 border-dashed border-border m-4 rounded-xl cursor-pointer hover:border-primary/50 hover:bg-primary/3 transition-smooth group text-left"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Select file to upload"
                  data-ocid="scan.dropzone"
                  style={{ margin: "1rem", width: "calc(100% - 2rem)" }}
                >
                  {docFile ? (
                    /* File selected — preview */
                    <div className="flex flex-col items-center gap-3 py-8 px-6 text-center">
                      {docFile.type.startsWith("image/") && docPreviewUrl ? (
                        <img
                          src={docPreviewUrl}
                          alt="Selected document"
                          className="max-h-48 rounded-lg object-contain border border-border"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-xl bg-primary/10 flex flex-col items-center justify-center gap-1">
                          <FileText className="w-10 h-10 text-primary" />
                          <span className="font-body text-xs text-primary font-medium uppercase">
                            PDF
                          </span>
                        </div>
                      )}
                      <div>
                        <p className="font-body font-medium text-foreground text-sm truncate max-w-[260px]">
                          {docFile.name}
                        </p>
                        <p className="text-muted-foreground font-body text-xs mt-0.5">
                          {(docFile.size / 1024).toFixed(1)} KB ·{" "}
                          <button
                            type="button"
                            className="text-primary underline cursor-pointer font-body text-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDocFile(null);
                              setDocPreviewUrl(null);
                              if (fileInputRef.current)
                                fileInputRef.current.value = "";
                            }}
                          >
                            Change file
                          </button>
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* Empty state */
                    <div className="flex flex-col items-center gap-3 py-12 px-6 text-center">
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-smooth">
                        <Upload className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <p className="font-display font-semibold text-foreground text-base">
                          Upload a photo or PDF
                        </p>
                        <p className="text-muted-foreground font-body text-sm mt-1">
                          Click to browse or drag & drop
                        </p>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          variant="secondary"
                          className="font-body text-xs gap-1"
                        >
                          <ImageIcon className="w-3 h-3" />
                          JPG, PNG, WEBP
                        </Badge>
                        <Badge
                          variant="secondary"
                          className="font-body text-xs gap-1"
                        >
                          <FileText className="w-3 h-3" />
                          PDF
                        </Badge>
                      </div>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={handleDocFileSelect}
                    data-ocid="scan.file_input"
                  />
                </button>

                <CardContent className="px-4 pb-5 pt-0">
                  <Button
                    className="w-full gap-2 font-display font-semibold"
                    disabled={!docFile}
                    onClick={handleDocAnalyze}
                    data-ocid="scan.analyze_document_button"
                  >
                    <Zap className="w-4 h-4" />
                    {docFile ? "Analyze Document" : "Select a file first"}
                  </Button>
                  <p className="font-body text-xs text-muted-foreground text-center mt-3">
                    Supports business cards, IDs, letterheads, and any
                    contact-bearing document.
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── PREVIEW (front) ── */}
          {step === "preview" && previewUrl && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="bg-card shadow-card-hover border-border overflow-hidden">
                <div className="relative bg-muted">
                  <img
                    src={previewUrl}
                    alt="Captured card (front)"
                    className="w-full aspect-[4/3] object-contain"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-black/50 text-white border-0 font-body text-xs backdrop-blur-sm">
                      Front Side
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-5">
                  <p className="text-muted-foreground font-body text-sm mb-5">
                    Is the card clearly visible and readable? If not, retake for
                    best results.
                  </p>
                  <div className="flex gap-3">
                    <Button
                      className="gap-2 font-display font-semibold flex-1"
                      onClick={handleAnalyze}
                      data-ocid="scan.analyze_button"
                    >
                      <Zap className="w-4 h-4" />
                      Analyze Front
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 font-body"
                      onClick={handleRetake}
                      data-ocid="scan.retake_button"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Retake
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── PROCESSING (front / document) ── */}
          {step === "processing" && (
            <ProcessingView caption="Analyzing with AI…" />
          )}

          {/* ── BACK PROMPT ── */}
          {step === "back-prompt" && (
            <motion.div
              key="back-prompt"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="bg-card shadow-card-hover border-border overflow-hidden">
                <div className="relative bg-muted h-40 overflow-hidden">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Front side preview"
                      className="w-full h-full object-contain opacity-70"
                    />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="bg-card/90 backdrop-blur-sm rounded-xl px-4 py-2 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      <span className="font-body text-sm font-medium text-foreground">
                        Front side extracted
                      </span>
                    </div>
                  </div>
                </div>
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <FlipHorizontal className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-foreground mb-2">
                    Add the back of the card?
                  </h3>
                  <p className="text-muted-foreground font-body text-sm mb-6 max-w-xs mx-auto">
                    Scanning the back side can reveal additional contact details
                    like addresses or social handles.
                  </p>
                  <div className="flex gap-3 justify-center">
                    <Button
                      className="gap-2 font-display font-semibold"
                      onClick={handleAddBack}
                      data-ocid="scan.add_back_button"
                    >
                      <Camera className="w-4 h-4" />
                      Yes, scan back
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 font-body"
                      onClick={handleSkipBack}
                      data-ocid="scan.skip_back_button"
                    >
                      No, skip
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── BACK CAMERA ── */}
          {step === "back-camera" && (
            <motion.div
              key="back-camera"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <div className="mb-3">
                <Badge
                  variant="secondary"
                  className="font-body text-xs gap-1.5 mb-3"
                >
                  <FlipHorizontal className="w-3 h-3" />
                  Scanning back side
                </Badge>
              </div>
              <CameraView
                onCapture={handleBackCapture}
                flashOn={backFlashActive}
                label="Align back of card within the frame"
                cancelOcid="scan.cancel_back_button"
                captureOcid="scan.capture_back_button"
              />
            </motion.div>
          )}

          {/* ── BACK PREVIEW ── */}
          {step === "back-preview" && backPreviewUrl && (
            <motion.div
              key="back-preview"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="bg-card shadow-card-hover border-border overflow-hidden">
                <div className="relative bg-muted">
                  <img
                    src={backPreviewUrl}
                    alt="Captured card (back)"
                    className="w-full aspect-[4/3] object-contain"
                  />
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-black/50 text-white border-0 font-body text-xs backdrop-blur-sm">
                      Back Side
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-5">
                  <p className="text-muted-foreground font-body text-sm mb-5">
                    Is the back of the card clearly readable?
                  </p>
                  <div className="flex gap-3">
                    <Button
                      className="gap-2 font-display font-semibold flex-1"
                      onClick={handleAnalyzeBack}
                      data-ocid="scan.analyze_back_button"
                    >
                      <Zap className="w-4 h-4" />
                      Analyze Back
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 font-body"
                      onClick={handleBackRetake}
                      data-ocid="scan.retake_back_button"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Retake
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── BACK PROCESSING ── */}
          {step === "back-processing" && (
            <ProcessingView caption="Analyzing back of card…" />
          )}

          {/* ── REVIEW ── */}
          {step === "review" && editContact && (
            <motion.div
              key="review"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <Card
                className="bg-card shadow-card-hover border-border overflow-hidden"
                data-ocid="scan.review_card"
              >
                <CardHeader className="bg-primary/5 border-b border-border pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-display text-lg text-foreground flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-primary" />
                      {reviewLabel} Extracted
                    </CardTitle>
                    <Badge
                      className="bg-primary/10 text-primary border-primary/20 font-display font-semibold text-sm px-3"
                      data-ocid="scan.confidence_badge"
                    >
                      {Math.round(editContact.confidence * 100)}% confidence
                    </Badge>
                  </div>
                  <p className="text-muted-foreground font-body text-xs mt-1">
                    Review and edit fields before saving
                  </p>
                </CardHeader>

                {/* Card photo preview — shown if a card image was captured */}
                {(cardImageDataUrl || previewUrl) && (
                  <div className="relative bg-muted border-b border-border overflow-hidden h-36">
                    <img
                      src={(cardImageDataUrl ?? previewUrl) as string}
                      alt="Captured card"
                      className="w-full h-full object-contain"
                    />
                    <div className="absolute top-2 left-2">
                      <Badge className="bg-black/50 text-white border-0 font-body text-xs backdrop-blur-sm">
                        <Camera className="w-3 h-3 mr-1" />
                        Card Photo
                      </Badge>
                    </div>
                  </div>
                )}

                <CardContent className="p-5 space-y-4">
                  {(
                    [
                      ["name", "Full Name"],
                      ["jobTitle", "Job Title"],
                      ["companyName", "Company"],
                      ["website", "Website"],
                      ["street", "Street Address"],
                      ["city", "City"],
                      ["state", "State"],
                      ["zip", "ZIP"],
                      ["country", "Country"],
                      ["linkedin", "LinkedIn"],
                      ["twitter", "Twitter / X"],
                      ["fax", "Fax"],
                    ] as [keyof EditableContact, string][]
                  ).map(([key, label]) => (
                    <div key={key} className="space-y-1">
                      <Label className="font-body text-xs text-muted-foreground uppercase tracking-wide">
                        {label}
                      </Label>
                      <Input
                        value={
                          typeof editContact[key] === "string"
                            ? (editContact[key] as string)
                            : ""
                        }
                        onChange={(e) => updateField(key, e.target.value)}
                        className="font-body text-sm h-9"
                        placeholder={label}
                        data-ocid={`scan.field_${key}`}
                      />
                    </div>
                  ))}

                  {/* Dynamic emails */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="font-body text-xs text-muted-foreground uppercase tracking-wide">
                        Email Addresses
                      </Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs gap-1 text-primary font-body"
                        onClick={() => addArrayField("emails")}
                        data-ocid="scan.add_email_button"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </Button>
                    </div>
                    {editContact.emails.map((email, i) => (
                      <div
                        key={`email-field-${email || i}`}
                        className="flex gap-2"
                      >
                        <Input
                          value={email}
                          onChange={(e) =>
                            updateArrayField("emails", i, e.target.value)
                          }
                          className="font-body text-sm h-9"
                          placeholder="email@company.com"
                          type="email"
                          data-ocid={`scan.email_input.${i + 1}`}
                        />
                        {editContact.emails.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeArrayField("emails", i)}
                            aria-label="Remove email"
                            data-ocid={`scan.remove_email_button.${i + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Dynamic phones */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="font-body text-xs text-muted-foreground uppercase tracking-wide">
                        Phone Numbers
                      </Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-xs gap-1 text-primary font-body"
                        onClick={() => addArrayField("phones")}
                        data-ocid="scan.add_phone_button"
                      >
                        <Plus className="w-3 h-3" />
                        Add
                      </Button>
                    </div>
                    {editContact.phones.map((phone, i) => (
                      <div
                        key={`phone-field-${phone || i}`}
                        className="flex gap-2"
                      >
                        <Input
                          value={phone}
                          onChange={(e) =>
                            updateArrayField("phones", i, e.target.value)
                          }
                          className="font-body text-sm h-9"
                          placeholder="+1 (555) 000-0000"
                          type="tel"
                          data-ocid={`scan.phone_input.${i + 1}`}
                        />
                        {editContact.phones.length > 1 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                            onClick={() => removeArrayField("phones", i)}
                            aria-label="Remove phone"
                            data-ocid={`scan.remove_phone_button.${i + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-3 border-t border-border">
                    <Button
                      className="gap-2 font-display font-semibold flex-1"
                      onClick={handleSave}
                      data-ocid="scan.save_contact_button"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Save Contact
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 font-body"
                      onClick={() => navigate({ to: "/app" })}
                      data-ocid="scan.cancel_save_button"
                    >
                      Cancel
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── SAVING ── */}
          {step === "saving" && (
            <motion.div
              key="saving"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-20 gap-4"
              data-ocid="scan.saving_state"
            >
              <Loader2 className="w-9 h-9 text-primary animate-spin" />
              <p className="font-body text-muted-foreground">Saving contact…</p>
            </motion.div>
          )}

          {/* ── DONE ── */}
          {step === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="text-center py-20"
              data-ocid="scan.success_state"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.1 }}
                className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5"
              >
                <CheckCircle2 className="w-10 h-10 text-primary" />
              </motion.div>
              <h2 className="font-display font-bold text-2xl text-foreground mb-2">
                Contact Saved!
              </h2>
              <p className="text-muted-foreground font-body text-sm mb-8 max-w-xs mx-auto">
                The contact has been extracted and saved to your library.
              </p>
              <div className="flex gap-3 justify-center">
                <Button
                  className="font-display font-semibold gap-2"
                  onClick={() => navigate({ to: "/app" })}
                  data-ocid="scan.go_to_contacts_button"
                >
                  View Contacts
                </Button>
                <Button
                  variant="outline"
                  className="font-body gap-2"
                  onClick={handleReset}
                  data-ocid="scan.scan_another_button"
                >
                  <Camera className="w-4 h-4" />
                  Scan Another
                </Button>
              </div>
            </motion.div>
          )}

          {/* ── ERROR ── */}
          {step === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              data-ocid="scan.error_state"
            >
              <Card className="bg-card border-destructive/30 shadow-card">
                <CardContent className="p-8 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
                    <AlertCircle className="w-7 h-7 text-destructive" />
                  </div>
                  <div>
                    <p className="font-display font-semibold text-foreground text-lg">
                      Processing Failed
                    </p>
                    <p className="text-muted-foreground font-body text-sm mt-1 max-w-xs">
                      {errorMsg}
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      className="gap-2 font-display"
                      onClick={handleReset}
                      data-ocid="scan.retry_button"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Try Again
                    </Button>
                    <Button
                      variant="outline"
                      className="gap-2 font-body"
                      onClick={() => navigate({ to: "/app" })}
                      data-ocid="scan.go_back_button"
                    >
                      Go Back
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
