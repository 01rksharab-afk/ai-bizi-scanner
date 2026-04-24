import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CreditCard } from "lucide-react";

interface PolicySection {
  title: string;
  body: string;
}

const SECTIONS: PolicySection[] = [
  {
    title: "1. Free Plan",
    body: "Ai Bizi Scanner offers a free plan that includes 25 card scans per account. No payment is required to use the free plan and there is nothing to refund for free accounts. If you exceed the 25 scan limit on the free plan, you will be prompted to upgrade to a paid subscription to continue scanning.",
  },
  {
    title: "2. Paid Subscriptions — 14-Day Money-Back Guarantee",
    body: "All new paid subscriptions are eligible for a full refund within 14 days of the initial payment, no questions asked. To request a refund within this period, contact our support team through the in-app Help Center or Quick Actions menu. Refunds are processed back to the original payment method within 5-10 business days.",
  },
  {
    title: "3. Refunds After 14 Days",
    body: "After the 14-day money-back guarantee period, subscriptions are generally non-refundable. However, we evaluate refund requests on a case-by-case basis. If you have experienced a significant technical issue that we were unable to resolve within a reasonable time, you may be eligible for a partial or full refund. Please contact our support team with details of the issue.",
  },
  {
    title: "4. Annual Subscriptions",
    body: "Annual subscription refunds are prorated for the unused months remaining in the subscription period if requested within 30 days of purchase. After 30 days, annual subscriptions are non-refundable but you may continue to use the service until the end of the subscription period. Cancellation of an annual plan stops renewal but does not trigger a refund.",
  },
  {
    title: "5. Subscription Cancellation",
    body: "You may cancel your subscription at any time through your account settings or by contacting support. When you cancel, your subscription remains active until the end of the current billing period. You will not be charged for the next period. Cancellation does not entitle you to a refund for the current billing period except under the 14-day guarantee or prorated annual policy above.",
  },
  {
    title: "6. Billing Disputes",
    body: "If you believe you have been charged in error, please contact our support team before initiating a chargeback with your bank or payment provider. We will investigate and resolve billing disputes promptly. Chargebacks filed without first contacting support may result in account suspension pending resolution.",
  },
  {
    title: "7. Plan Downgrades",
    body: "If you downgrade from a paid plan to a lower tier or the free plan, the downgrade takes effect at the start of the next billing cycle. You are not entitled to a refund for the remaining days of the current billing period. Your access to premium features continues until the end of the current period.",
  },
  {
    title: "8. How to Request a Refund",
    body: "To request a refund, open the Ai Bizi Scanner app, go to Quick Actions, then Support, and submit a refund request with your account phone number and reason for the request. Our support team will respond within 2 business days and process eligible refunds promptly.",
  },
  {
    title: "9. Changes to This Policy",
    body: "We may update this Refund Policy from time to time. Changes will be communicated via in-app notification or email. The policy in effect at the time of your purchase governs your refund eligibility for that transaction.",
  },
];

export default function RefundPage() {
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
            data-ocid="refund.back_button"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-primary" />
            <span className="font-display font-semibold text-foreground text-sm">
              Refund Policy
            </span>
          </div>
        </div>
      </header>

      <main className="container max-w-3xl py-10 px-4">
        {/* Hero */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-body font-medium mb-4">
            <CreditCard className="w-3.5 h-3.5" />
            Effective: January 1, 2025
          </div>
          <h1 className="font-display font-bold text-3xl text-foreground mb-3">
            Refund Policy
          </h1>
          <p className="font-body text-muted-foreground text-base leading-relaxed">
            <strong className="text-foreground">Ai Bizi Scanner</strong> wants
            you to be completely satisfied with your subscription. Our refund
            policy is designed to be fair and transparent.
          </p>
        </div>

        {/* Guarantee highlight */}
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-5 mb-8 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <CreditCard className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-display font-semibold text-foreground mb-1">
              14-Day Money-Back Guarantee
            </p>
            <p className="font-body text-muted-foreground text-sm">
              Try any paid plan risk-free. If you are not satisfied within the
              first 14 days, we will issue a full refund — no questions asked.
            </p>
          </div>
        </div>

        <Separator className="mb-8" />

        {/* Sections */}
        <div className="space-y-8" data-ocid="refund.content_section">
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
          <p className="font-display font-semibold text-foreground text-sm mb-1">
            Need a refund or have billing questions?
          </p>
          <p className="font-body text-muted-foreground text-sm mb-4">
            Our support team is here to help. Reach out through the in-app
            Support option.
          </p>
          <Button
            variant="outline"
            onClick={() => navigate({ to: "/login" })}
            data-ocid="refund.contact_support_button"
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
