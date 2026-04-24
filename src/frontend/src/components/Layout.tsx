import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Link, useNavigate } from "@tanstack/react-router";
import { Mail, ScanLine } from "lucide-react";
import { usePhoneAuth } from "../hooks/usePhoneAuth";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { isAuthenticated, profile, phone } = usePhoneAuth();
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  const hostname = encodeURIComponent(
    typeof window !== "undefined" ? window.location.hostname : "",
  );

  const displayName = profile?.fullName || phone || "Account";

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Public header */}
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <Link
            to="/"
            className="flex items-center gap-2 group"
            data-ocid="nav.logo_link"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
              <ScanLine className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground tracking-tight">
              Ai Bizi<span className="text-primary"> Scanner</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <a
              href="#features"
              className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              Features
            </a>
            <a
              href="#security"
              className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              Security
            </a>
            <a
              href="#pricing"
              className="text-sm font-body text-muted-foreground hover:text-foreground transition-colors duration-200"
            >
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground font-body hidden sm:block">
                  {displayName}
                </span>
                <Button asChild size="sm" data-ocid="nav.open_app_button">
                  <Link to="/app">Open App</Link>
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                onClick={() => navigate({ to: "/login" })}
                data-ocid="nav.sign_in_button"
              >
                Sign In
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-card border-t border-border">
        <div className="container py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
            {/* Brand column */}
            <div className="md:col-span-2 flex flex-col gap-3">
              <Link
                to="/"
                className="flex items-center gap-2 w-fit"
                data-ocid="footer.logo_link"
              >
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm">
                  <ScanLine className="w-4 h-4 text-primary-foreground" />
                </div>
                <span className="font-display font-bold text-lg text-foreground tracking-tight">
                  Ai Bizi<span className="text-primary"> Scanner</span>
                </span>
              </Link>
              <p className="text-sm text-muted-foreground font-body max-w-xs leading-relaxed">
                Never lose a connection again. Transform paper business cards
                into digital contacts instantly with AI-powered OCR technology.
              </p>
              <a
                href="mailto:support@aibiziscanner.com"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 font-body w-fit mt-1"
                data-ocid="footer.email_link"
              >
                <Mail className="w-4 h-4 text-primary" />
                support@aibiziscanner.com
              </a>
            </div>

            {/* Product links */}
            <div>
              <h4 className="font-display font-semibold text-foreground text-sm mb-4">
                Product
              </h4>
              <ul className="flex flex-col gap-2.5">
                {[
                  { label: "Features", href: "#features" },
                  { label: "Pricing", href: "#pricing" },
                  {
                    label: "Contact",
                    href: "mailto:support@aibiziscanner.com",
                  },
                ].map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 font-body"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Legal links */}
            <div>
              <h4 className="font-display font-semibold text-foreground text-sm mb-4">
                Legal
              </h4>
              <ul className="flex flex-col gap-2.5">
                {[
                  { label: "Privacy Policy", href: "/privacy" },
                  { label: "Terms of Service", href: "/terms" },
                  { label: "Refund Policy", href: "/refund" },
                ].map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors duration-200 font-body"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <Separator className="mb-6" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground font-body">
              © {year} Ai Bizi Scanner. All rights reserved.
            </p>
            <p className="text-sm text-muted-foreground font-body">
              Built with love using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${hostname}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                caffeine.ai
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
