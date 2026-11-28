import { api, apiUpload } from "@founders/api-client";

export type JobStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";
export type ProcessingProvider = "local" | "retouch4me";

export const manualAdjustmentCode = "MANUAL_ADJUSTMENTS";
export type ManualAdjustmentKey =
  | "exposure" | "brilliance" | "highlights" | "shadows" | "contrast" | "brightness" | "blackPoint"
  | "saturation" | "vibrance" | "warmth" | "tint"
  | "sharpness" | "definition" | "noiseReduction" | "vignette";
export type ManualAdjustments = Partial<Record<ManualAdjustmentKey, number>>;

export interface StudioImage {
  id: string;
  kind: "original" | "reference" | "output";
  displayName: string;
  width: number | null;
  height: number | null;
  previewUrl: string;
  downloadUrl: string | null;
}

export interface EditingOperation {
  id: string;
  code: string;
  name: string;
  description: string;
  creditCost: number;
  isSimulated: boolean;
  processingProvider?: ProcessingProvider;
  requiresReference: boolean;
}

export interface EditingJob {
  id: string;
  operationId: string;
  operationCode: string;
  operationName: string;
  creditCost: number;
  isSimulated: boolean;
  processingProvider?: ProcessingProvider;
  status: JobStatus;
  original: StudioImage;
  reference: StudioImage | null;
  output: StudioImage | null;
  createdAt: string;
  params?: ManualAdjustments;
  resultDetails: { palette?: string[]; adjustment?: string };
}

export interface CreditSummary {
  available: number;
  reserved: number;
  lifetimePurchased: number;
  lifetimeUsed: number;
}

export interface JobPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: EditingJob[];
}

export interface JobSubmission {
  operationId: string;
  imageId: string;
  processingProvider: ProcessingProvider;
  expectedCreditCost?: number;
  referenceImageId?: string;
  params?: ManualAdjustments;
}

export function isStudioJobId(id: unknown): id is string {
  return typeof id === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id);
}

export function studioJobPath(id: string) {
  return `/workspace/${encodeURIComponent(id)}`;
}

export function processingLabel(value: Pick<EditingOperation, "isSimulated" | "processingProvider">) {
  if (value.processingProvider === "retouch4me") return "Retouch4me Cloud";
  return value.isSimulated ? "Simulated" : "Studio processing";
}

export const creditSummaryKey = ["credit-summary"] as const;
export const studioQueries = {
  operations: ["studio-operations"] as const,
  jobs: ["customer-jobs"] as const,
  job: (id: string) => ["customer-job", id] as const,
};

export function getOperations(signal?: AbortSignal) {
  return api<EditingOperation[]>("/editing-operations/", { signal });
}

export function getCreditSummary(signal?: AbortSignal) {
  return api<CreditSummary>("/credits/summary/", { signal });
}

export function getJob(id: string, signal?: AbortSignal) {
  return api<EditingJob>(`/jobs/${encodeURIComponent(id)}/`, { signal });
}

export function getJobs(page: number, signal?: AbortSignal) {
  return api<JobPage>(`/jobs/?page=${page}&pageSize=24`, { signal });
}

export function uploadStudioImage(file: File, kind: "original" | "reference") {
  const form = new FormData();
  form.set("file", file);
  form.set("kind", kind);
  return apiUpload<StudioImage>("/images/", form);
}

export function submitStudioJob(body: JobSubmission, idempotencyKey: string) {
  return api<EditingJob>("/jobs/", { method: "POST", body, idempotencyKey });
}

export function isJobActive(job: EditingJob | undefined) {
  return job?.status === "queued" || job?.status === "processing";
}
