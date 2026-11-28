"use client";

import { AlertCircle, CircleCheck, CircleDashed, Clock, FolderOpen, LoaderCircle, XCircle } from "lucide-react";
import type { ReactNode } from "react";
import { titleCase } from "./customer-data";

export function PageIntro({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return <div className="page-intro"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

export function Panel({ children, title, action, className = "" }: { children: ReactNode; title?: string; action?: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{(title || action) && <div className="panel-heading">{title && <h2>{title}</h2>}{action}</div>}{children}</section>;
}

export function Status({ value }: { value: string }) {
  const Icon = ["completed", "approved", "active"].includes(value) ? CircleCheck : ["failed", "cancelled", "rejected", "suspended"].includes(value) ? XCircle : value === "processing" ? LoaderCircle : value === "pending" ? Clock : CircleDashed;
  return <span className={`status status-${value}`}><Icon size={13} />{titleCase(value)}</span>;
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <div className="loading-state" role="status"><LoaderCircle size={20} />{label}</div>;
}

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => unknown }) {
  const message = error instanceof Error ? error.message : "The request could not be completed.";
  return <div className="error-state" role="alert"><AlertCircle size={18} /><span>{message}</span>{onRetry && <button type="button" className="button button-secondary button-small" onClick={() => void onRetry()}>Retry</button>}</div>;
}

export function Empty({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="empty-state"><FolderOpen size={24} /><strong>{title}</strong>{detail && <p>{detail}</p>}{action}</div>;
}
