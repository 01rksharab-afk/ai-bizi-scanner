import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";

interface PolicySection {
  title: string;
  body: string;
}

const SECTIONS: PolicySection[] = [
  {
    title: "1. Acceptance of Terms",
    body: 'By accessing or using Ai Bizi Scanner (the "Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service. These terms apply to all users, including those accessing via the web app, mobile apps (iOS and Android), or the Chrome extension.',
  },
  {
    title: "2. Account Registration",
    body: "To use Ai Bizi Scanner, you must register with a valid phone number. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You agree to provide accurate and complete information during registration and to update it as necessary. One-time verification codes may be sent via SMS or email at your choice.",
  },
  {
    title: "3. Subscription Plans and Payments",
    body: "Ai Bizi Scanner offers multiple subscription tiers, including a free plan. The free plan is limited to 25 card scans. Paid plans unlock higher scan limits and premium features. Subscription fees are billed in advance on a monthly or annual basis. All payments are processed securely. You may cancel your subscription at any time; cancellation takes effect at the end of the current billing period. Refunds are governed by the Refund Policy.",
  },
  {
    title: "4. Acceptable Use",
    body: "You agree to use Ai Bizi Scanner only for lawful purposes and in accordance with these Terms. You must not use the Service to scan, store, or distribute materials that infringe intellectual property rights, violate privacy laws, contain malware or malicious code, or are otherwise illegal. You must not attempt to reverse engineer, decompile, or interfere with the operation of the Service.",
  },
  {
    title: "5. Intellectual Property",
    body: "All content, features, and functionality of Ai Bizi Scanner — including the name, logo, software, algorithms, and UI design — are owned by Ai Bizi Scanner and protected by applicable intellectual property laws. You are granted a limited, non-exclusive, non-transferable license to use the Service for personal or business purposes in accordance with these Terms.",
  },
  {
    title: "6. Data and Privacy",
    body: "Your use of the Service is also governed by our Privacy Policy, which is incorporated into these Terms by reference. You retain ownership of the contact data and documents you scan and store. By using the Service, you grant Ai Bizi Scanner a limited license to process your data solely for the purpose of providing the Service.",
  },
  {
    title: "7. Team Sharing and CRM Integration",
    body: "The Team Sharing and CRM integration features allow you to share contact data with other users or third-party services. You are responsible for ensuring you have the necessary permissions to share contact data with other individuals or services. Ai Bizi Scanner is not responsible for how third-party CRM services handle data once it is shared with them.",
  },
  {
    title: "8. Offline Functionality",
    body: "The offline scan queue allows you to scan cards and documents without an internet connection. Locally stored data will be uploaded when connectivity is restored. You are responsible for ensuring your device is secure. Ai Bizi Scanner is not liable for data loss resulting from device failure or loss while in offline mode.",
  },
  {
    title: "9. Disclaimer of Warranties",
    body: 'The Service is provided "as is" and "as available" without warranties of any kind, express or implied. Ai Bizi Scanner does not warrant that the Service will be uninterrupted, error-free, or completely accurate. OCR accuracy rates are approximate and may vary depending on card quality, language, and lighting conditions.',
  },
  {
    title: "10. Limitation of Liability",
    body: "To the maximum extent permitted by law, Ai Bizi Scanner shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of or inability to use the Service. Our total liability for any claim related to the Service shall not exceed the amount you paid us in the 12 months preceding the claim.",
  },
  {
    title: "11. Termination",
    body: "We reserve the right to suspend or terminate your account at any time for violations of these Terms. You may delete your account at any time through the app settings. Upon termination, your right to use the Service ceases immediately and your data will be deleted in accordance with our Privacy Policy.",
  },
  {
    title: "12. Changes to Terms",
    body: "We may update these Terms of Service at any time. We will notify registered users of material changes via email or in-app notification. Your continued use of the Service after changes are posted constitutes your acceptance of the revised Terms. The effective date at the top of this document will be updated with each revision.",
  },
  {
    title: "13. Governing Law",
    body: "These Terms are governed by and construed in accordance with applicable laws. Any disputes arising from these Terms or your use of the Service will be resolved through good-faith negotiation, and if necessary, through binding arbitration or the courts of the applicable jurisdiction.",
  },
];

export default function TermsPage() {
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  const hostname =
    typeof window !== "undefined" ? window.location.hostname : "";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-30">
        <div className="container max-w-3xl py-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="gap-2 font-body text-muted-foreground hover:text-foreground -ml-2"
            onClick={() => navigate({ to: "/" })}
            data-ocid="terms.back_button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            <span className="font-display font-semibold text-foreground text-sm">
              Terms of Service
            </span>
          </div>
        </div>
      </header>

      <main className="container max-w-3xl py-10 px-4">
        {/* Hero */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-body font-medium mb-4">
            <FileText className="w-3.5 h-3.5" />
            Effective: January 1, 2025
          </div>
          <h1 className="font-display font-bold text-3xl text-foreground mb-3">
            Terms of Service
          </h1>
          <p className="font-body text-muted-foreground text-base leading-relaxed">
            Please read these Terms of Service carefully before using{" "}
            <strong className="text-foreground">Ai Bizi Scanner</strong>. By
            using our service, you agree to be bound by these terms.
          </p>
        </div>

        <Separator className="mb-8" />

        {/* Sections */}
        <div className="space-y-8" data-ocid="terms.content_section">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-display font-semibold text-lg text-foreground mb-3">
                {section.title}
              </h2>
              <p className="font-body text-muted-foreground leading-relaxed text-sm">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <Separator className="my-8" />

        <div className="bg-card border border-border rounded-xl p-6 text-center">
          <p className="font-body text-muted-foreground text-sm mb-4">
            Questions about our Terms of Service?
          </p>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/login" })}
            data-ocid="terms.contact_support_button"
            className="font-body"
          >
            Contact Support
          </Button>
        </div>
      </main>

      <footer className="bg-muted/40 border-t border-border py-6 mt-10">
        <div className="container max-w-3xl text-center">
          <p className="font-body text-muted-foreground text-xs">
            {`© ${year} Ai Bizi Scanner. All rights reserved. Built with love using `}
            <a
              href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(hostname)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
