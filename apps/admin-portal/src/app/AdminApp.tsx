import { api } from "@founders/api-client";
import { Activity, ChevronRight, CircleHelp, CreditCard, LayoutDashboard, LogOut, Menu, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { LoginPage } from "../features/auth/LoginPage";
import { CustomersPage, CustomerDetailPage } from "../features/customers/CustomersPage";
import { OverviewPage } from "../features/overview/OverviewPage";
import { JobsPage, JobDetailPage } from "../features/jobs/JobsPage";
import { TopUpsPage, TopUpDetailPage } from "../features/topups/TopUpsPage";
import { initials, LoadState, Logo, Notice } from "../shared/ui";
import type { Session, SessionUser } from "../shared/contracts";
import { useEndpoint } from "../shared/useEndpoint";

const navigation = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Customers", to: "/customers", icon: Users },
  { label: "Top-up requests", to: "/top-ups", icon: CreditCard },
  { label: "Processing jobs", to: "/jobs", icon: Activity },
];

export function AdminApp() {
  if (import.meta.env.VITE_STUDIO_API_PENDING) {
    return <main className="session-loading">
      <Logo />
      <h1>Staff sign in</h1>
      <p>Staff sign-in will be available when the Studio API is connected.</p>
    </main>;
  }
  return <ConnectedAdminApp />;
}

function ConnectedAdminApp() {
  const session = useEndpoint<Session>("/auth/session/");
  const [localSession, setLocalSession] = useState<SessionUser | null | undefined>(undefined);
  const location = useLocation();
  const user = localSession === undefined ? session.data?.user : localSession;

  if (localSession === undefined && (session.loading || session.error)) {
    return <div className="session-loading"><Logo /><LoadState error={session.error} retry={session.reload} label="Checking staff session…" /></div>;
  }
  if (user?.role !== "administrator" || user.status !== "active") {
    return <LoginPage initialUser={user} onSession={setLocalSession} />;
  }
  if (location.pathname === "/login") return <Navigate to="/" replace />;

  return <AdminLayout user={user} onLogout={() => setLocalSession(null)} />;
}

function AdminLayout({ user, onLogout }: { user: SessionUser; onLogout: () => void }) {
  const [menu, setMenu] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const menuClose = useRef<HTMLButtonElement>(null);
  const [pending, setPending] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const section = navigation.find(({ to }) => to !== "/" && location.pathname.startsWith(to))?.label || "Overview";

  function closeMenu() {
    setMenu(false);
    menuTrigger.current?.focus();
  }

  useEffect(() => {
    if (!menu) return;
    menuClose.current?.focus();
    const dismissWithEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", dismissWithEscape);
    return () => window.removeEventListener("keydown", dismissWithEscape);
  }, [menu]);

  async function logout() {
    setPending(true);
    setLogoutError("");
    try {
      await api("/auth/logout/", { method: "POST" });
      onLogout();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setPending(false);
    }
  }

  return <div className="console">
    <a className="skip-link" href="#main-content">Skip to content</a>
    {menu && <button type="button" className="menu-scrim" onClick={closeMenu} aria-hidden="true" tabIndex={-1} />}
    <aside id="staff-sidebar" className={`sidebar${menu ? " sidebar--expanded" : ""}`}>
      <Link className="sidebar-logo" to="/" onClick={() => setMenu(false)}><Logo light /></Link>
      <button ref={menuClose} className="sidebar-close icon-button" type="button" aria-label="Close navigation" onClick={closeMenu}><X size={19} /></button>
      <nav aria-label="Staff navigation">
        {navigation.map(({ label, to, icon: Icon }) => <NavLink to={to} end={to === "/"} key={to} onClick={() => setMenu(false)}>
          <Icon size={18} strokeWidth={1.9} />{label}
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <button type="button" onClick={logout} disabled={pending}><LogOut size={17} />{pending ? "Signing out…" : "Sign out"}</button>
      </div>
    </aside>
    <div className="console-body">
      <header className="topbar">
        <div className="topbar-path">
          <button ref={menuTrigger} className="icon-button mobile-menu" type="button" aria-label="Open menu" aria-expanded={menu} aria-controls="staff-sidebar" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <span>Staff console</span><ChevronRight size={14} /><strong>{section}</strong>
        </div>
        <div className="topbar-user">
          <span className="avatar">{initials(user.fullName || user.email)}</span>
          <span className="topbar-name"><strong>{user.fullName || user.email}</strong><small>Administrator</small></span>
        </div>
      </header>
      <main className="console-content" id="main-content">
        {logoutError && <Notice>{logoutError}</Notice>}
        <Routes>
          <Route index element={<OverviewPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="top-ups" element={<TopUpsPage />} />
          <Route path="top-ups/:id" element={<TopUpDetailPage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/:id" element={<JobDetailPage />} />
          <Route path="*" element={<div className="empty"><CircleHelp size={28} /><h1>Page not found</h1><Link className="button button--secondary" to="/">Back to overview</Link></div>} />
        </Routes>
      </main>
    </div>
  </div>;
}
