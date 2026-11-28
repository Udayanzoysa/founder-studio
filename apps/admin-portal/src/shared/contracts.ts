export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  role: "customer" | "administrator";
  status: "active" | "suspended";
};

export type Session = { user: SessionUser | null };
export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };
export type Stats = { customers: number; pendingTopUps: number; queuedJobs: number; processingJobs: number };

export type Customer = {
  id: string;
  fullName: string;
  email: string;
  whatsappNumber: string;
  isActive: boolean;
  credits: { available: number; reserved: number; lifetimePurchased: number; lifetimeUsed: number };
};

export type LedgerEntry = {
  id: string;
  kind: string;
  amount: number;
  balanceDelta: number;
  reservedDelta: number;
  availableAfter: number;
  reservedAfter: number;
  createdAt: string;
};

type StaffAccount = { id: string; displayName: string; email: string };

export type TopUp = {
  id: string;
  customer: StaffAccount;
  reviewer: StaffAccount | null;
  packageName: string;
  amountLkr: string;
  currency: string;
  credits: number;
  reference: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string;
  proofUrl: string;
};

type ImageAsset = { id: string; displayName: string; previewUrl: string; downloadUrl?: string | null };

export type Job = {
  id: string;
  ownerId: string;
  operationName: string;
  creditCost: number;
  isSimulated: boolean;
  status: "queued" | "processing" | "completed" | "failed" | "cancelled";
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  failureCode: string | null;
  original: ImageAsset;
  output: ImageAsset | null;
};
