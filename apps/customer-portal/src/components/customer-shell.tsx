"use client";

import { api } from "@founders/api-client";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Coins, Download, House, ImagePlus, ListOrdered, LogOut, Menu, MessageCircle, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Brand } from "./brand";
import { creditKey, creditTransactionsKey, sessionKey, topupKey, type Balance, type Session, type SessionUser } from "./customer-data";
import { ErrorNotice, Loading } from "./customer-ui";

const nav = [
  { label: "Dashboard", icon: House, path: "/dashboard" },
  { label: "Studio", icon: ImagePlus, path: "/workspace" },
  { label: "History", icon: ListOrdered, path: "/history" },
  { label: "Usage & Plans", icon: Coins, path: "/credits" },
  { label: "Profile", icon: UserRound, path: "/profile" },
  { label: "Downloads", icon: Download, path: "/downloads" },
  { label: "Resources", icon: MessageCircle, path: "/resources" },
];

const CustomerSessionContext = createContext<{ user: SessionUser; refresh: () => Promise<unknown> } | null>(null);

export function useCustomerSession() {
  const session = useContext(CustomerSessionContext);
  if (!session) throw new Error("Customer session is unavailable.");
  return session;
}

function CustomerUsageLink() {
  const queries = useQueryClient();
  const previous = useRef<Balance | undefined>(undefined);
  const balance = useQuery({
    queryKey: creditKey,
    queryFn: ({ signal }) => api<Balance>("/credits/summary/", { signal }),
    refetchOnWindowFocus: "always",
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
  });
  const current = balance.data;

  useEffect(() => {
    if (!current) return;
    const last = previous.current;
    previous.current = current;
    if (!last) return;

    const purchasedChanged = current.lifetimePurchased !== last.lifetimePurchased;
    if (purchasedChanged) void queries.invalidateQueries({ queryKey: topupKey });
    if (purchasedChanged || current.lifetimeUsed !== last.lifetimeUsed || current.available !== last.available || current.reserved !== last.reserved) {
      void queries.invalidateQueries({ queryKey: creditTransactionsKey });
    }
  }, [current, queries]);

  return <Link className="customer-credit" href="/credits"><Coins size={16} aria-hidden="true" /> Usage &amp; Plans</Link>;
}

export function CustomerShell({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 10_000 } } }));
  return <QueryClientProvider client={queryClient}><CustomerNavigation>{children}</CustomerNavigation></QueryClientProvider>;
}

function CustomerNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [menu, setMenu] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<unknown>(null);
  const session = useQuery({ queryKey: sessionKey, queryFn: ({ signal }) => api<Session>("/auth/session/", { signal }), staleTime: 0, refetchOnWindowFocus: "always" });
  const user = session.data?.user;
  const activeCustomer = user?.role === "customer" && user.status === "active";
  const customerQueries = useMemo(() => new QueryClient({ defaultOptions: queryClient.getDefaultOptions() }), [queryClient, user?.id]);
  const workspace = pathname === "/workspace" || pathname.startsWith("/workspace/");

  useEffect(() => {
    if (session.isSuccess && !user) {
      const target = `${pathname}${window.location.search}`;
      router.replace(`/login?next=${encodeURIComponent(target)}`);
    }
  }, [pathname, router, session.isSuccess, user]);

  async function logout() {
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await api("/auth/logout/", { method: "POST" });
      await Promise.all([queryClient.cancelQueries(), customerQueries.cancelQueries()]);
      queryClient.clear();
      customerQueries.clear();
      window.location.replace("/login");
    } catch (error) {
      setLogoutError(error);
      setLoggingOut(false);
    }
  }

  if (session.isPending || (session.isSuccess && !user)) return <main className="center-screen"><Brand /><Loading label="Checking your session…" /></main>;
  if (session.isError) return <main className="center-screen"><Brand /><ErrorNotice error={session.error} onRetry={session.refetch} /></main>;
  if (!activeCustomer) return (
    <main className="center-screen"><Brand /><h1>Customer access required</h1><p>Sign in with a customer account to open the studio.</p>
      <button className="button button-mint" onClick={() => void logout()} disabled={loggingOut}>Sign out</button>
      {Boolean(logoutError) && <ErrorNotice error={logoutError} />}
    </main>
  );

  const selected = nav.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  const initials = user.fullName.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join("").toUpperCase() || "F";
  return (
    <CustomerSessionContext.Provider value={{ user, refresh: session.refetch }}>
      <QueryClientProvider client={customerQueries} key={user.id}>
        <div className={`customer-shell ${workspace ? "shell-workspace" : ""}`}>
          <aside id="customer-nav" className={`customer-rail ${menu ? "rail-open" : ""}`}>
            <div className="rail-brand"><Brand href="/dashboard" /><button className="icon-button mobile-close" aria-label="Close navigation" onClick={() => setMenu(false)}><X size={20} /></button></div>
            <Link className="button button-mint rail-create" href="/workspace/new" onClick={() => setMenu(false)}><ImagePlus size={17} /> New job</Link>
            <nav aria-label="Customer navigation">{nav.map(({ path, label, icon: Icon }) => <Link key={path} href={path} aria-current={selected?.path === path ? "page" : undefined} onClick={() => setMenu(false)}><Icon size={17} />{label}</Link>)}</nav>
            <div className="rail-bottom"><Link href="/help">Help center <ArrowUpRight size={15} /></Link><button type="button" disabled={loggingOut} onClick={() => void logout()}><LogOut size={17} />{loggingOut ? "Signing out…" : "Sign out"}</button>{Boolean(logoutError) && <ErrorNotice error={logoutError} />}</div>
          </aside>
          {menu && <button type="button" className="rail-overlay" aria-label="Close navigation" onClick={() => setMenu(false)} />}
          <div className="customer-main">
            <header className={`customer-bar ${workspace ? "workspace-mobile-bar" : ""}`}>
              <div><button className="icon-button menu-trigger" aria-label="Open navigation" aria-controls="customer-nav" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={21} /></button><span>{selected?.label ?? "Studio"}</span></div>
              <div><CustomerUsageLink /><Link href="/profile" className="customer-avatar" aria-label="Profile">{initials}</Link></div>
            </header>
            <main className={workspace ? "workspace-main" : "customer-content"}>{children}</main>
          </div>
        </div>
      </QueryClientProvider>
    </CustomerSessionContext.Provider>
  );
}
