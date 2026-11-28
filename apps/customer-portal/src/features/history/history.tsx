"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDownToLine, ArrowUpRight, ChevronLeft, ChevronRight, Images, LayoutGrid, List, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { getJobs, processingLabel, studioJobPath, studioQueries, type EditingJob, type JobStatus } from "../studio/api";
import { JobStatusBadge } from "../studio/job-status";
import styles from "./history.module.css";

const dateFormat = new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeZone: "Asia/Colombo" });
const filterStatuses: JobStatus[] = ["queued", "processing", "completed", "failed", "cancelled"];

function thumbnail(job: EditingJob) {
  return (
    // Same-origin protected media uses the current user's session.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={(job.output ?? job.original).previewUrl} alt="" loading="lazy" />
  );
}

export function History() {
  const [view, setView] = useState<"table" | "grid">("table");
  const [status, setStatus] = useState<"all" | JobStatus>("all");
  const [page, setPage] = useState(1);
  const history = useQuery({
    queryKey: [...studioQueries.jobs, page],
    queryFn: ({ signal }) => getJobs(page, signal),
  });
  const rows = history.data?.results.filter((job) => status === "all" || job.status === status) ?? [];

  return (
    <section className={styles.history} aria-labelledby="history-title">
      <div className={styles.heading}>
        <div><p>Photo studio</p><h1 id="history-title">Edit history</h1><p className={styles.subtitle}>Find an earlier edit, compare versions or download a result.</p></div>
        <Link href="/workspace/new" className={styles.primary}><Plus size={17} aria-hidden="true" /> New job</Link>
      </div>
      <div className={styles.controls}>
        <label className={styles.filter}>Status
          <select value={status} onChange={(event) => setStatus(event.target.value as "all" | JobStatus)}>
            <option value="all">All edits</option>
            {filterStatuses.map((state) => <option key={state} value={state}>{state[0].toUpperCase() + state.slice(1)}</option>)}
          </select>
        </label>
        <div className={styles.views} aria-label="History view">
          <button type="button" aria-pressed={view === "table"} aria-label="List view" onClick={() => setView("table")}><List size={17} /></button>
          <button type="button" aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}><LayoutGrid size={17} /></button>
        </div>
      </div>
      {history.isPending ? (
        <div className={styles.loading} role="status" aria-label="Loading edit history"><span /><span /><span /></div>
      ) : history.isError ? (
        <div className={styles.empty} role="alert"><h2>Couldn’t load your edits</h2><button type="button" className={styles.secondary} onClick={() => void history.refetch()}>Retry</button></div>
      ) : !rows.length ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}><Images size={24} aria-hidden="true" /></span>
          <h2>{status === "all" ? "No edits yet" : "No matching edits on this page"}</h2>
          {status === "all"
            ? <Link href="/workspace/new" className={styles.primary}><Plus size={16} /> Start an edit</Link>
            : <button type="button" className={styles.secondary} onClick={() => setStatus("all")}>Clear filter</button>}
        </div>
      ) : view === "grid" ? (
        <div className={styles.grid}>
          {rows.map((job) => (
            <article className={styles.card} key={job.id}>
              <Link href={studioJobPath(job.id)} className={styles.cardImage} aria-label={`Open ${job.operationName}`}>{thumbnail(job)}</Link>
              <div className={styles.cardContent}>
                <JobStatusBadge status={job.status} />
                <h2>{job.operationName}</h2>
                <p>{processingLabel(job)} · {dateFormat.format(new Date(job.createdAt))}</p>
                <Link className={styles.jobLink} href={studioJobPath(job.id)}>Open in Studio <ArrowUpRight size={14} aria-hidden="true" /></Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th scope="col">Photo &amp; edit</th><th scope="col">Status</th><th scope="col">Date</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              {rows.map((job) => (
                <tr key={job.id}>
                  <td><div className={styles.photoCell}><span className={styles.thumbnail}>{thumbnail(job)}</span><div><strong>{job.operationName}</strong><span>{job.original.displayName || "Uploaded photo"} · {processingLabel(job)}</span></div></div></td>
                  <td><JobStatusBadge status={job.status} /></td>
                  <td><time dateTime={job.createdAt}>{dateFormat.format(new Date(job.createdAt))}</time></td>
                  <td><div className={styles.rowActions}>
                    <Link className={styles.jobLink} href={studioJobPath(job.id)} aria-label={`Open ${job.operationName} in Studio`}>Open <ArrowUpRight size={14} aria-hidden="true" /></Link>
                    {job.output?.downloadUrl && <a className={styles.jobLink} href={job.output.downloadUrl} download aria-label={`Download ${job.operationName} result`}><ArrowDownToLine size={16} aria-hidden="true" /></a>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!history.data && history.data.count > 0 && (
        <nav className={styles.pagination} aria-label="History pages">
          <button type="button" className={styles.secondary} disabled={!history.data.previous} onClick={() => setPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
          <span>Page {page}</span>
          <button type="button" className={styles.secondary} disabled={!history.data.next} onClick={() => setPage(page + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></button>
        </nav>
      )}
    </section>
  );
}
