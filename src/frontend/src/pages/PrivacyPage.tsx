import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Shield } from "lucide-react";

interface PolicySection {
  title: string;
  body: string;
}

const SECTIONS: PolicySection[] = [
  {
    title: "1. Information We Collect",
    body: "Ai Bizi Scanner collects information you provide directly, including your phone number, name, company, email address, and optional profile photo during registration. When you scan business cards or documents, we process the image to extract contact data using AI-powered OCR. We also collect usage data such as scan history, export logs, and feature interactions to improve the service.",
  },
  {
    title: "2. How We Use Your Information",
    body: "We use your information to provide and improve the Ai Bizi Scanner service, authenticate your account via phone number verification, extract and store contact data from scanned cards and documents, synchronize data across your devices, send verification codes (SMS or email) when you log in, and respond to support requests. We do not sell your personal data to third parties.",
  },
  {
    title: "3. Data Storage and Security",
    body: "All data is encrypted in transit using TLS and at rest using AES-256-bit encryption. Scanned card images are deleted immediately after OCR processing is complete — only the extracted contact data is retained. Your contacts and documents are stored securely on the Internet Computer blockchain infrastructure, which is distributed and tamper-resistant by design.",
  },
  {
    title: "4. GDPR and Data Rights",
    body: "If you are in the European Economic Area, you have the right to access, correct, delete, or export your personal data at any time. You may request deletion of your account and all associated data by contacting our support team. We will process your request within 30 days. Ai Bizi Scanner complies with GDPR requirements for data minimization, purpose limitation, and user consent.",
  },
  {
    title: "5. Data Sharing",
    body: "We share data only as necessary to provide the service: with your explicit consent when you use the Team Sharing feature, with CRM integrations (Salesforce, HubSpot, Pipedrive, etc.) you authorize, and with service providers who process data on our behalf under strict confidentiality agreements. We may disclose data if required by law or to protect the rights and safety of our users.",
  },
  {
    title: "6. Offline Functionality",
    body: "Ai Bizi Scanner supports offline scanning. When you scan cards or documents offline, the data is stored locally in an encrypted queue and uploaded securely to the cloud when connectivity is restored. Local data is protected using device-level encryption and is not accessible to other apps.",
  },
  {
    title: "7. Cookies and Tracking",
    body: "The Ai Bizi Scanner web app uses session storage to maintain your authenticated session. We do not use third-party tracking cookies or behavioral advertising technologies. Analytics data collected is anonymized and aggregated to understand feature usage patterns only.",
  },
  {
    title: "8. Children's Privacy",
    body: "Ai Bizi Scanner is not directed at children under 13. We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us and we will delete it promptly.",
  },
  {
    title: "9. Changes to This Policy",
    body: "We may update this Privacy Policy from time to time. When we do, we will update the effective date at the top of this page and notify registered users via email or in-app notification for material changes. Continued use of the service after changes constitutes acceptance of the revised policy.",
  },
  {
    title: "10. Contact Us",
    body: "If you have questions about this Privacy Policy or your data, please contact the Ai Bizi Scanner support team through the in-app Help Center or the Support option in the app's Quick Actions menu.",
  },
];

export default function PrivacyPage() {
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
            data-ocid="privacy.back_button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span className="font-display font-semibold text-foreground text-sm">
              Privacy Policy
            </span>
          </div>
        </div>
      </header>

      <main className="container max-w-3xl py-10 px-4">
        {/* Hero */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-body font-medium mb-4">
            <Shield className="w-3.5 h-3.5" />
            Effective: January 1, 2025
          </div>
          <h1 className="font-display font-bold text-3xl text-foreground mb-3">
            Privacy Policy
          </h1>
          <p className="font-body text-muted-foreground text-base leading-relaxed">
            At <strong className="text-foreground">Ai Bizi Scanner</strong>,
            your privacy is our priority. This policy explains what data we
            collect, how we use it, and the rights you have over your
            information.
          </p>
        </div>

        <Separator className="mb-8" />

        {/* Sections */}
        <div className="space-y-8" data-ocid="privacy.content_section">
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
            Have questions about your privacy?
          </p>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/login" })}
            data-ocid="privacy.contact_support_button"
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
