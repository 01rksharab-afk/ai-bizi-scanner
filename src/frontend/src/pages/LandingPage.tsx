import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useNavigate } from "@tanstack/react-router";
import {
  BadgeCheck,
  Brain,
  Building2,
  Camera,
  Chrome,
  Cloud,
  Download,
  Globe,
  Mail,
  Phone,
  ScanLine,
  Search,
  Shield,
  Smartphone,
  Tag,
  Timer,
  Zap,
} from "lucide-react";
import { motion } from "motion/react";
import { Layout } from "../components/Layout";
import { useAuth } from "../hooks/useAuth";

const features = [
  {
    icon: Zap,
    title: "AI-Powered Scanning",
    description:
      "Point your camera at any business card and our AI instantly recognizes and extracts all contact information with 99.9% accuracy.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: Timer,
    title: "Lightning Fast",
    description:
      "Scan and digitize a business card in under 2 seconds. No waiting, no manual entry required.",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    icon: Globe,
    title: "50+ Languages",
    description:
      "Support for English, Hindi, Chinese, Japanese, Korean, Arabic, and 45+ other languages with native accuracy.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: Download,
    title: "Multiple Export Formats",
    description:
      "Export contacts as VCF, CSV, Excel, or JSON. Sync directly with Google Contacts, Outlook, or your CRM.",
    color: "text-accent",
    bg: "bg-accent/10",
  },
  {
    icon: Shield,
    title: "Bank-Grade Security",
    description:
      "256-bit encryption for all data. Card images are deleted immediately after processing. GDPR compliant.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: Cloud,
    title: "Cloud Sync",
    description:
      "Access your contacts from any device. Changes sync automatically across your phone, tablet, and computer.",
    color: "text-accent",
    bg: "bg-accent/10",
  },
];

const steps = [
  {
    number: "1",
    icon: Camera,
    title: "Point your camera",
    description:
      "Simply point your phone camera at any business card. Ai Bizi Scanner's AI recognizes it instantly.",
  },
  {
    number: "2",
    icon: Brain,
    title: "AI extracts all data",
    description:
      "Our AI instantly reads names, titles, companies, emails, phones, addresses, and social profiles.",
  },
  {
    number: "3",
    icon: BadgeCheck,
    title: "Save and export",
    description:
      "Your contacts are saved securely to the cloud and ready to export in VCF, CSV, Excel, or JSON.",
  },
];

const stats = [
  { value: "99.9%", label: "Accuracy" },
  { value: "< 2s", label: "Scan Time" },
  { value: "50+", label: "Languages" },
  { value: "10K+", label: "Professionals" },
];

const extractedFields = [
  "Full Name",
  "Job Title",
  "Company Name",
  "Email Addresses",
  "Phone Numbers",
  "Fax Numbers",
  "Website URL",
  "Physical Address",
  "Social Media",
  "Custom Fields",
];

const moreFeatures = [
  {
    icon: Search,
    title: "Smart Search",
    desc: "Find any contact instantly by name, company, email, or any field.",
  },
  {
    icon: Tag,
    title: "Custom Tags",
    desc: "Organize contacts with custom tags and categories for easy filtering.",
  },
  {
    icon: Building2,
    title: "Team Sharing",
    desc: "Share contacts with team members and collaborate on your network.",
  },
  {
    icon: Cloud,
    title: "Works Offline",
    desc: "Scan cards without internet. Syncs automatically when connected.",
  },
  {
    icon: Brain,
    title: "Duplicate Detection",
    desc: "Automatically detect and merge duplicate contacts.",
  },
  {
    icon: Globe,
    title: "CRM Integration",
    desc: "Connect with Salesforce, HubSpot, Pipedrive, and more.",
  },
];

const platforms = [
  { icon: Smartphone, label: "iOS App" },
  { icon: Smartphone, label: "Android App" },
  { icon: Globe, label: "Web App" },
  { icon: Chrome, label: "Chrome Extension" },
];

export default function LandingPage() {
  const { isAuthenticated, login, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate({ to: "/app" });
    } else {
      login();
    }
  };

  return (
    <Layout>
      {/* Hero */}
      <section className="relative bg-background overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-accent/6 pointer-events-none" />
        <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 rounded-full bg-accent/5 blur-3xl pointer-events-none" />

        <div className="container py-24 md:py-32 flex flex-col items-center text-center gap-6 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 font-body px-4 py-1.5">
              AI-Powered Card Scanner
            </Badge>
            <h1 className="font-display font-bold text-5xl md:text-7xl text-foreground leading-[1.05] tracking-tight">
              Transform Cards into{" "}
              <span className="text-primary">Digital Contacts</span>
            </h1>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-lg md:text-xl text-muted-foreground max-w-2xl font-body leading-relaxed"
          >
            Transform paper business cards into digital contacts instantly with
            AI-powered OCR technology. Never lose a connection again.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <Button
              size="lg"
              className="text-base px-8 h-12 font-display font-semibold shadow-card-hover hover:shadow-card transition-all duration-200 hover:scale-[1.02]"
              onClick={handleGetStarted}
              disabled={isLoading}
              data-ocid="hero.start_scanning_button"
            >
              {isLoading ? "Signing in…" : "Start Scanning Free"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="text-base px-8 h-12 font-display font-medium hover:bg-secondary transition-colors duration-200"
              onClick={() =>
                document
                  .getElementById("features")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              data-ocid="hero.view_features_button"
            >
              View Features
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-primary py-10">
        <div className="container">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x divide-primary-foreground/20">
            {stats.map(({ value, label }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="text-center px-6"
                data-ocid={`stats.item.${i + 1}`}
              >
                <p className="font-display font-bold text-3xl md:text-4xl text-primary-foreground">
                  {value}
                </p>
                <p className="text-sm text-primary-foreground/70 font-body mt-1">
                  {label}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-muted/30 py-20">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              Everything You Need to Digitize Contacts
            </h2>
            <p className="text-muted-foreground font-body text-lg max-w-2xl mx-auto">
              Ai Bizi Scanner combines cutting-edge AI with intuitive design to
              give you the most powerful business card scanning experience.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(
              ({ icon: Icon, title, description, color, bg }, i) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08 }}
                >
                  <Card className="bg-card shadow-card hover:shadow-card-hover transition-all duration-200 hover:-translate-y-0.5 h-full border-border">
                    <CardContent className="p-6 flex flex-col gap-4">
                      <div
                        className={`w-11 h-11 rounded-xl ${bg} flex items-center justify-center`}
                      >
                        <Icon className={`w-5 h-5 ${color}`} />
                      </div>
                      <h3 className="font-display font-semibold text-foreground text-lg">
                        {title}
                      </h3>
                      <p className="text-muted-foreground font-body text-sm leading-relaxed">
                        {description}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ),
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-background py-20">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              How It Works
            </h2>
            <p className="text-muted-foreground font-body text-lg max-w-xl mx-auto">
              From paper card to digital contact in three simple steps.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connector lines on desktop */}
            <div className="hidden md:block absolute top-14 left-1/3 right-1/3 h-0.5 bg-gradient-to-r from-primary/20 via-primary/40 to-primary/20" />

            {steps.map(({ number, icon: Icon, title, description }, i) => (
              <motion.div
                key={number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.12 }}
                className="flex flex-col items-center text-center gap-4"
                data-ocid={`how_it_works.step.${i + 1}`}
              >
                <div className="relative">
                  <div className="w-28 h-28 rounded-2xl bg-primary/8 border-2 border-primary/15 flex items-center justify-center">
                    <Icon className="w-10 h-10 text-primary" />
                  </div>
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-card">
                    <span className="font-display font-bold text-sm text-primary-foreground">
                      {number}
                    </span>
                  </div>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-foreground text-xl mb-2">
                    {title}
                  </h3>
                  <p className="text-muted-foreground font-body text-sm leading-relaxed max-w-xs mx-auto">
                    {description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Extraction showcase */}
      <section id="security" className="bg-muted/30 py-20">
        <div className="container">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-4">
                Intelligent Data Extraction
              </h2>
              <p className="text-muted-foreground font-body text-lg mb-8 leading-relaxed">
                Our AI doesn't just read text — it understands context. It knows
                the difference between a name and a company, between a mobile
                and a fax number.
              </p>
              <div className="grid grid-cols-2 gap-3">
                {extractedFields.map((field) => (
                  <div
                    key={field}
                    className="flex items-center gap-2 text-sm text-foreground font-body"
                  >
                    <BadgeCheck className="w-4 h-4 text-accent shrink-0" />
                    {field}
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <Card className="bg-card shadow-card-hover border-border overflow-hidden">
                <div className="bg-primary/5 border-b border-border p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ScanLine className="w-5 h-5 text-primary" />
                    <span className="font-display font-semibold text-foreground text-sm">
                      Card Extracted
                    </span>
                  </div>
                  <Badge className="bg-accent/15 text-accent border-accent/20 text-xs font-body">
                    99.9% Confidence
                  </Badge>
                </div>
                <CardContent className="p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center font-display font-bold text-primary text-lg">
                      AJ
                    </div>
                    <div>
                      <p className="font-display font-semibold text-foreground">
                        Alexandra Johnson
                      </p>
                      <p className="text-sm text-muted-foreground font-body">
                        Chief Technology Officer
                      </p>
                      <p className="text-sm text-primary font-body font-medium">
                        TechVentures Inc.
                      </p>
                    </div>
                  </div>
                  <Separator />
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-body">
                      <Mail className="w-4 h-4 text-primary shrink-0" />
                      alex.johnson@techventures.com
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-body">
                      <Phone className="w-4 h-4 text-primary shrink-0" />
                      +1 (415) 555-0194
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground font-body">
                      <Globe className="w-4 h-4 text-primary shrink-0" />
                      techventures.com
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono bg-muted/50 rounded px-3 py-1.5 inline-block w-fit">
                    Extracted in 1.2s · NAME · COMPANY · EMAIL · PHONE
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* More features */}
      <section className="bg-background py-20">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              And Much More
            </h2>
            <p className="text-muted-foreground font-body text-lg max-w-xl mx-auto">
              Discover all the features that make Ai Bizi Scanner the complete
              solution for contact management.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {moreFeatures.map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="flex items-start gap-4 bg-card rounded-xl p-5 shadow-card border border-border hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-foreground text-sm mb-1">
                    {title}
                  </h3>
                  <p className="text-muted-foreground font-body text-xs leading-relaxed">
                    {desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Platforms */}
      <section className="bg-muted/30 py-20">
        <div className="container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="font-display font-bold text-3xl md:text-4xl text-foreground mb-3">
              Available Everywhere
            </h2>
            <p className="text-muted-foreground font-body text-lg max-w-xl mx-auto mb-10">
              Use Ai Bizi Scanner on your phone, tablet, or computer. Your
              contacts sync automatically across all devices.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {platforms.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 bg-card border border-border rounded-xl px-5 py-3 shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-200"
                >
                  <Icon className="w-5 h-5 text-primary" />
                  <span className="font-body font-medium text-foreground text-sm">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary py-24" id="pricing">
        <div className="container text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl mx-auto"
          >
            <h2 className="font-display font-bold text-3xl md:text-5xl text-primary-foreground mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-primary-foreground/80 font-body text-lg mb-8 leading-relaxed">
              Join thousands of professionals who have simplified their contact
              management. Start scanning for free today.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                size="lg"
                variant="secondary"
                className="text-base px-8 h-12 font-display font-semibold hover:scale-[1.02] transition-transform duration-200"
                onClick={handleGetStarted}
                disabled={isLoading}
                data-ocid="cta.start_free_button"
              >
                {isLoading ? "Signing in…" : "Start Free"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="text-base px-8 h-12 font-display font-medium border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground transition-all duration-200"
                onClick={() =>
                  document
                    .getElementById("pricing")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                data-ocid="cta.view_pricing_button"
              >
                View Pricing
              </Button>
            </div>
            <p className="text-primary-foreground/60 font-body text-sm mt-5">
              No credit card required
            </p>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
