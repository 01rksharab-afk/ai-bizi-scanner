import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ContactRound,
  Download,
  LogOut,
  ScanLine,
  Search,
  Settings,
  Share2,
  Users,
} from "lucide-react";
import { usePhoneAuth } from "../hooks/usePhoneAuth";

interface AppLayoutProps {
  children: React.ReactNode;
  onSearch?: (query: string) => void;
  searchValue?: string;
}

const navLinks = [
  { to: "/app", label: "Dashboard", icon: ContactRound, exact: true },
  { to: "/app/scan", label: "Scan", icon: ScanLine },
  { to: "/app/export", label: "Export", icon: Download },
  { to: "/app/team", label: "Team", icon: Users },
];

export function AppLayout({ children, onSearch, searchValue }: AppLayoutProps) {
  const { logout, profile, phone } = usePhoneAuth();
  const navigate = useNavigate();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const year = new Date().getFullYear();
  const hostname = encodeURIComponent(
    typeof window !== "undefined" ? window.location.hostname : "",
  );

  const displayName = profile?.fullName ?? phone ?? "User";
  const initials = profile?.fullName
    ? profile.fullName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : (phone ?? "AB").slice(0, 2).toUpperCase();

  function handleLogout() {
    logout();
    void navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* App header */}
      <header className="bg-card border-b border-border shadow-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center gap-4">
          {/* Logo */}
          <Link
            to="/app"
            className="flex items-center gap-2 shrink-0 group"
            data-ocid="app_nav.logo_link"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-200">
              <ScanLine className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-display font-bold text-xl text-foreground tracking-tight hidden sm:block">
              Ai Bizi<span className="text-primary"> Scanner</span>
            </span>
          </Link>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-1 ml-2">
            {navLinks.map(({ to, label, exact }) => {
              const isActive = exact
                ? currentPath === to
                : currentPath.startsWith(to) && to !== "/app";
              const isExactActive = to === "/app" && currentPath === "/app";
              const active = isActive || isExactActive;

              return (
                <Link
                  key={to}
                  to={to}
                  className={`px-3 py-1.5 rounded-md text-sm font-body font-medium transition-colors duration-200 ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                  data-ocid={`app_nav.${label.toLowerCase()}_link`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>

          {/* Search */}
          <div className="flex-1 max-w-sm ml-auto hidden md:flex">
            {onSearch !== undefined && (
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search contacts…"
                  className="pl-9 h-9 bg-background border-input"
                  value={searchValue ?? ""}
                  onChange={(e) => onSearch(e.target.value)}
                  data-ocid="app_nav.search_input"
                />
              </div>
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2 ml-auto md:ml-0">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="Notifications"
              data-ocid="app_nav.notifications_button"
            >
              <Bell className="w-4 h-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 h-9 px-2"
                  data-ocid="app_nav.user_menu_button"
                >
                  <Avatar className="w-7 h-7">
                    {profile?.photoUrl && (
                      <AvatarImage src={profile.photoUrl} alt={displayName} />
                    )}
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-display font-bold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-body text-foreground hidden sm:block max-w-[100px] truncate">
                    {displayName}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2 py-1.5">
                  <p className="text-sm font-body font-medium text-foreground truncate">
                    {displayName}
                  </p>
                  {phone && (
                    <p className="text-xs text-muted-foreground font-body truncate">
                      {phone}
                    </p>
                  )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link
                    to="/settings"
                    className="flex items-center gap-2 cursor-pointer"
                    data-ocid="app_nav.settings_menu_item"
                  >
                    <Settings className="w-4 h-4" />
                    Settings &amp; Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/app/team"
                    className="flex items-center gap-2 cursor-pointer"
                    data-ocid="app_nav.team_menu_item"
                  >
                    <Share2 className="w-4 h-4" />
                    Team &amp; Sharing
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-destructive focus:text-destructive cursor-pointer"
                  data-ocid="app_nav.logout_button"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Mobile nav */}
        <div className="md:hidden border-t border-border bg-card">
          <div className="container flex gap-1 py-1.5 overflow-x-auto">
            {navLinks.map(({ to, label, icon: Icon }) => {
              const active =
                to === "/app"
                  ? currentPath === "/app"
                  : currentPath.startsWith(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-body whitespace-nowrap transition-colors duration-200 ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  data-ocid={`app_nav.mobile_${label.toLowerCase()}_link`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-muted/40 border-t border-border">
        <div className="container py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground font-body">
            © {year} Ai Bizi Scanner. All rights reserved.
          </p>
          <p className="text-xs text-muted-foreground font-body">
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
      </footer>
    </div>
  );
}
