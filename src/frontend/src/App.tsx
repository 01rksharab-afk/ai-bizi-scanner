import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";
import { ToastProvider } from "./components/Toast";
import ContactDetailPage from "./pages/ContactDetailPage";
import DashboardPage from "./pages/DashboardPage";
import DuplicatesPage from "./pages/DuplicatesPage";
import ExportPage from "./pages/ExportPage";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import PrivacyPage from "./pages/PrivacyPage";
import ProfileRegistrationPage from "./pages/ProfileRegistrationPage";
import RefundPage from "./pages/RefundPage";
import ScanPage from "./pages/ScanPage";
import SettingsPage from "./pages/SettingsPage";
import TeamPage from "./pages/TeamPage";
import TermsPage from "./pages/TermsPage";

function isAuthenticated(): boolean {
  try {
    const raw = sessionStorage.getItem("phone_auth_state");
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { authenticated?: boolean };
    return parsed.authenticated === true;
  } catch {
    return false;
  }
}

const rootRoute = createRootRoute();

const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LandingPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/register",
  component: ProfileRegistrationPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app",
  component: DashboardPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const scanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/scan",
  component: ScanPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const contactDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/contacts/$id",
  component: ContactDetailPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const exportRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/export",
  component: ExportPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/team",
  component: TeamPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const duplicatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app/duplicates",
  component: DuplicatesPage,
  beforeLoad: () => {
    if (!isAuthenticated()) throw redirect({ to: "/login" });
  },
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/privacy",
  component: PrivacyPage,
});

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/terms",
  component: TermsPage,
});

const refundRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/refund",
  component: RefundPage,
});

const routeTree = rootRoute.addChildren([
  landingRoute,
  loginRoute,
  registerRoute,
  settingsRoute,
  appRoute,
  scanRoute,
  contactDetailRoute,
  exportRoute,
  teamRoute,
  duplicatesRoute,
  privacyRoute,
  termsRoute,
  refundRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ToastProvider />
    </>
  );
}
