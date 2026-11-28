export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: "customer" | "administrator";
  status: "active" | "suspended";
}
export interface Profile extends SessionUser { whatsappNumber: string }
export interface Session { user: SessionUser | null }
export interface Page<T> { count: number; next: string | null; previous: string | null; results: T[] }
export interface Balance {
  available: number;
  reserved: number;
  lifetimePurchased: number;
  lifetimeUsed: number;
  currentAllocation: number;
  cycleUsed: number;
  activePlan: { code: string; name: string } | null;
}
export interface JobSummary {
  id: string; operationName: string; creditCost: number;
  status: "queued" | "processing" | "completed" | "failed" | "cancelled";
  createdAt: string; original: { previewUrl: string }; output: { previewUrl: string } | null;
}
export interface CreditPackage {
  id: string;
  code: string | null;
  kind: "plan" | "add_on" | "legacy";
  name: string;
  credits: number;
  priceLkr: string;
  amountMinor: number;
  currency: string;
}
export interface PackageList { packages: CreditPackage[]; transferInstructions: string }
export interface Transaction { id: string; kind: string; amount: number; balanceDelta: number; reservedDelta: number; availableAfter: number; createdAt: string }
export interface TopUp {
  id: string; packageName: string; credits: number; amountMinor: number; currency: string;
  reference: string; status: "pending" | "approved" | "rejected"; createdAt: string;
  decidedAt: string | null; decisionNote: string;
}
export interface Announcement { id: string; title: string; body: string; publishedAt: string }
export interface Release { id: string; name: string; version: string; os: string; downloadUrl: string | null }

export const creditKey = ["credit-summary"] as const;
export const creditPackagesKey = ["credit-packages"] as const;
export const creditTransactionsKey = ["credit-transactions"] as const;
export const sessionKey = ["customer-session"] as const;
export const topupKey = ["customer-topups"] as const;

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "Asia/Colombo" }).format(new Date(value));
}

export function formatLkr(amountMinor: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR" }).format(amountMinor / 100);
}

export function titleCase(value: string) {
  return value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
}
