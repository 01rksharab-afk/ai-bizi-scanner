import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Mail,
  MessageSquare,
  ScanLine,
  Shield,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { OTPMethod } from "../backend";
import { usePhoneAuth } from "../hooks/usePhoneAuth";

const COUNTRY_CODES = [
  { code: "+1", country: "US/CA" },
  { code: "+44", country: "UK" },
  { code: "+91", country: "IN" },
  { code: "+61", country: "AU" },
  { code: "+49", country: "DE" },
  { code: "+33", country: "FR" },
  { code: "+81", country: "JP" },
  { code: "+86", country: "CN" },
  { code: "+55", country: "BR" },
  { code: "+34", country: "ES" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const {
    step,
    devOtp,
    error,
    isLoading,
    isAuthenticated,
    startLogin,
    submitOTP,
    skipProfile,
    goBack,
  } = usePhoneAuth();

  // Phone entry state
  const [countryCode, setCountryCode] = useState("+1");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<OTPMethod>(
    OTPMethod.sms,
  );
  const [email, setEmail] = useState("");

  // OTP state
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAuthenticated) navigate({ to: "/app" });
  }, [isAuthenticated, navigate]);

  const fullPhone = `${countryCode}${phoneNumber.replace(/\D/g, "")}`;

  function handleSendOTP() {
    if (!phoneNumber.trim()) return;
    startLogin(
      fullPhone,
      selectedMethod,
      selectedMethod === OTPMethod.email ? email : undefined,
    );
  }

  function handleOtpChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleVerifyOTP() {
    const code = otpDigits.join("");
    if (code.length < 6) return;
    submitOTP(code);
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (text.length === 6) {
      setOtpDigits(text.split(""));
      otpRefs.current[5]?.focus();
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="container flex h-16 items-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
              <ScanLine className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground tracking-tight">
              Ai Bizi<span className="text-primary"> Scanner</span>
            </span>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          {/* Card */}
          <div className="bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
            {/* Purple accent top bar */}
            <div className="h-1 bg-primary w-full" />

            <div className="p-8">
              {/* Step: Phone entry */}
              {step === "enterPhone" && (
                <div className="space-y-6" data-ocid="login.phone_step">
                  <div className="space-y-1">
                    <h1 className="font-display font-bold text-2xl text-foreground">
                      Welcome back
                    </h1>
                    <p className="text-sm text-muted-foreground font-body">
                      Enter your phone number to sign in or create an account
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-sm font-body font-medium">
                        Phone Number
                      </Label>
                      <div className="flex gap-2">
                        <select
                          className="h-10 rounded-md border border-input bg-background px-2 text-sm font-body text-foreground focus:outline-none focus:ring-2 focus:ring-ring w-24 shrink-0"
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          data-ocid="login.country_code_select"
                        >
                          {COUNTRY_CODES.map(({ code, country }) => (
                            <option key={code} value={code}>
                              {code} {country}
                            </option>
                          ))}
                        </select>
                        <Input
                          type="tel"
                          placeholder="(555) 000-0000"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleSendOTP()
                          }
                          className="flex-1"
                          data-ocid="login.phone_input"
                          autoFocus
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-body font-medium">
                        Verification method
                      </Label>
                      <div className="grid grid-cols-2 gap-2">
                        {([OTPMethod.sms, OTPMethod.email] as OTPMethod[]).map(
                          (method) => (
                            <button
                              key={method}
                              type="button"
                              onClick={() => setSelectedMethod(method)}
                              className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2.5 text-sm font-body font-medium transition-all duration-200 ${
                                selectedMethod === method
                                  ? "border-primary bg-primary/5 text-primary"
                                  : "border-border text-muted-foreground hover:border-primary/50"
                              }`}
                              data-ocid={`login.otp_method_${method}`}
                            >
                              {method === "sms" ? (
                                <MessageSquare className="w-4 h-4 shrink-0" />
                              ) : (
                                <Mail className="w-4 h-4 shrink-0" />
                              )}
                              {method === "sms" ? "SMS" : "Email"}
                            </button>
                          ),
                        )}
                      </div>
                    </div>

                    {selectedMethod === "email" && (
                      <div className="space-y-1.5">
                        <Label className="text-sm font-body font-medium">
                          Email address
                        </Label>
                        <Input
                          type="email"
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleSendOTP()
                          }
                          data-ocid="login.email_input"
                        />
                      </div>
                    )}

                    {error && (
                      <div
                        className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5"
                        data-ocid="login.phone_error_state"
                        role="alert"
                      >
                        <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                        <p className="text-xs text-destructive font-body leading-relaxed">
                          {error}
                        </p>
                      </div>
                    )}

                    <Button
                      className="w-full"
                      onClick={handleSendOTP}
                      disabled={isLoading || !phoneNumber.trim()}
                      data-ocid="login.send_otp_button"
                    >
                      {isLoading ? "Sending code…" : "Send Verification Code"}
                    </Button>
                  </div>

                  <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground font-body">
                    <Shield className="w-3.5 h-3.5 text-primary shrink-0" />
                    Secured with 256-bit encryption
                  </div>
                </div>
              )}

              {/* Step: Enter OTP */}
              {step === "enterOTP" && (
                <div className="space-y-6" data-ocid="login.otp_step">
                  <button
                    type="button"
                    onClick={goBack}
                    className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors font-body"
                    data-ocid="login.otp_back_button"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Back
                  </button>

                  <div className="space-y-1">
                    <h1 className="font-display font-bold text-2xl text-foreground">
                      Enter code
                    </h1>
                    <p className="text-sm text-muted-foreground font-body">
                      We sent a 6-digit code to{" "}
                      <span className="font-medium text-foreground">
                        {fullPhone}
                      </span>
                    </p>
                  </div>

                  {/* Dev hint */}
                  {devOtp && (
                    <div
                      className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5"
                      data-ocid="login.dev_hint"
                    >
                      <p className="text-xs font-mono text-primary font-medium">
                        🧪 Dev mode — OTP:{" "}
                        <span className="font-bold">{devOtp}</span>
                      </p>
                    </div>
                  )}

                  <div className="space-y-4">
                    <div
                      className="flex gap-2 justify-center"
                      onPaste={handleOtpPaste}
                    >
                      {([0, 1, 2, 3, 4, 5] as const).map((pos) => (
                        <input
                          key={pos}
                          ref={(el) => {
                            otpRefs.current[pos] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={otpDigits[pos]}
                          onChange={(e) => handleOtpChange(pos, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(pos, e)}
                          className="w-11 h-12 rounded-lg border-2 border-input bg-background text-center text-lg font-display font-bold text-foreground focus:outline-none focus:border-primary transition-colors duration-150"
                          data-ocid={`login.otp_digit_${pos + 1}`}
                        />
                      ))}
                    </div>

                    {error && (
                      <div
                        className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5"
                        data-ocid="login.otp_error_state"
                        role="alert"
                      >
                        <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                        <p className="text-xs text-destructive font-body leading-relaxed">
                          {error}
                        </p>
                      </div>
                    )}

                    <Button
                      className="w-full"
                      onClick={handleVerifyOTP}
                      disabled={isLoading || otpDigits.join("").length < 6}
                      data-ocid="login.verify_otp_button"
                    >
                      {isLoading ? "Verifying…" : "Verify Code"}
                    </Button>

                    <button
                      type="button"
                      onClick={goBack}
                      className="w-full text-sm text-muted-foreground hover:text-foreground font-body transition-colors text-center"
                      data-ocid="login.resend_button"
                      aria-label="Go back to resend code"
                    >
                      Didn't receive the code? Go back and resend
                    </button>
                  </div>
                </div>
              )}

              {/* Step: completeProfile — redirect to profile page */}
              {step === "completeProfile" && (
                <div
                  className="space-y-6 text-center"
                  data-ocid="login.profile_redirect_step"
                >
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                    <Shield className="w-7 h-7 text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h1 className="font-display font-bold text-2xl text-foreground">
                      Phone verified!
                    </h1>
                    <p className="text-sm text-muted-foreground font-body">
                      Complete your profile to get the most out of Ai Bizi
                      Scanner.
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Button
                      className="w-full"
                      onClick={() => {
                        // Auth is already persisted after OTP verify.
                        // Just navigate — the /register route guard will pass.
                        navigate({ to: "/register" });
                      }}
                      data-ocid="login.complete_profile_button"
                    >
                      Complete Profile
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        // Mark step as authenticated, then navigate.
                        skipProfile();
                        navigate({ to: "/app" });
                      }}
                      data-ocid="login.skip_profile_button"
                    >
                      Skip for now
                    </Button>
                  </div>
                  <Badge variant="outline" className="text-xs font-body">
                    You can complete your profile later in Settings
                  </Badge>
                </div>
              )}
            </div>
          </div>

          {/* Bottom note */}
          <p className="text-center text-xs text-muted-foreground font-body mt-4">
            By continuing, you agree to our{" "}
            <a href="/terms" className="text-primary hover:underline">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="/privacy" className="text-primary hover:underline">
              Privacy Policy
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
