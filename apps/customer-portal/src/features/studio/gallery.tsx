"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, ChevronLeft, ChevronRight, Coins, ImageOff, Images, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { creditKey } from "@/components/customer-data";
import { getJobs, isJobActive, studioJobPath, studioQueries, type EditingJob } from "./api";
import { JobStatusBadge } from "./job-status";
import styles from "./gallery.module.css";

const dateTimeFormat = new Intl.DateTimeFormat("en-LK", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Colombo",
});

function JobPreview({ job }: { job: EditingJob }) {
  const [failed, setFailed] = useState<string[]>([]);
  const url = [job.output?.previewUrl, job.original.previewUrl]
    .find((source): source is string => Boolean(source && !failed.includes(source)));

  if (!url) {
    return <div className={styles.previewUnavailable}><ImageOff size={23} aria-hidden="true" />Preview unavailable</div>;
  }

  // Use the protected same-origin endpoint so Django can authorize the session.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed((sources) => [...sources, url])} />;
}

function JobCard({ job }: { job: EditingJob }) {
  const action = job.status === "completed" ? "Update edit" : isJobActive(job) ? "Continue job" : "Retry edit";
  return (
    <article className={styles.card}>
      <Link href={studioJobPath(job.id)} className={styles.cardLink}>
        <div className={styles.image}>
          <JobPreview job={job} />
          <span className={styles.cardStatus}><JobStatusBadge status={job.status} /></span>
        </div>
        <div className={styles.cardDetails}>
          <h3>{job.original.displayName || "Untitled photo"}</h3>
          <p>{job.operationName}</p>
          <div className={styles.cardFooter}>
            <time dateTime={job.createdAt}>{dateTimeFormat.format(new Date(job.createdAt))}</time>
            <span className={styles.jobAction}>{action}<ArrowUpRight size={15} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function StudioGallery() {
  const queries = useQueryClient();
  const [page, setPage] = useState(1);
  const section = useRef<HTMLElement>(null);
  const previous = useRef<{ page: number; activeIds: Set<string> } | null>(null);
  const jobs = useQuery({
    queryKey: [...studioQueries.jobs, page],
    queryFn: ({ signal }) => getJobs(page, signal),
    refetchInterval: ({ state }) => state.data?.results.some(isJobActive) ? 4_000 : false,
  });
  const result = jobs.data;

  useEffect(() => {
    if (!result) return;
    const last = previous.current;
    previous.current = { page, activeIds: new Set(result.results.filter(isJobActive).map((job) => job.id)) };
    if (last?.page === page && result.results.some((job) => last.activeIds.has(job.id) && !isJobActive(job))) {
      void queries.invalidateQueries({ queryKey: creditKey });
    }
  }, [page, queries, result]);

  function changePage(next: number) {
    setPage(next);
    section.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section ref={section} className={styles.gallery} aria-labelledby="studio-gallery-title">
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 id="studio-gallery-title">Studio</h1>
          <div className={styles.headerActions}>
            <Link className={styles.balance} href="/credits"><Coins size={17} aria-hidden="true" /> Usage &amp; Plans</Link>
            <Link className={styles.newJob} href="/workspace/new"><Plus size={18} aria-hidden="true" /> New job</Link>
          </div>
        </header>

        {jobs.isPending ? (
          <div className={styles.grid} role="status" aria-label="Loading jobs">
            {[0, 1, 2].map((item) => <span key={item} className={styles.skeleton} aria-hidden="true" />)}
          </div>
        ) : jobs.isError && !result ? (
          <div className={styles.state} role="alert">
            <ImageOff size={27} aria-hidden="true" />
            <h2>Couldn’t load your jobs</h2>
            <button type="button" className={styles.secondary} onClick={() => void jobs.refetch()}>Retry</button>
          </div>
        ) : result?.results.length ? (
          <>
            <div className={styles.sectionHeading}>
              <h2>Jobs</h2>
              <span>{result.count.toLocaleString()}</span>
            </div>
            <div className={styles.grid}>
              {result.results.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
            {jobs.isError && <p className={styles.refreshError} role="alert">
              Couldn’t refresh job status. <button type="button" onClick={() => void jobs.refetch()}>Retry</button>
            </p>}
            {(result.previous || result.next) && (
              <nav className={styles.paging} aria-label="Studio jobs pages">
                <button type="button" className={styles.secondary} disabled={!result.previous} onClick={() => changePage(page - 1)}>
                  <ChevronLeft size={15} aria-hidden="true" /> Previous
                </button>
                <span>Page {page}</span>
                <button type="button" className={styles.secondary} disabled={!result.next} onClick={() => changePage(page + 1)}>
                  Next <ChevronRight size={15} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className={styles.state}>
            <Images size={29} aria-hidden="true" />
            <h2>No jobs yet</h2>
            <p>Start a new job to upload a photo and make your first edit.</p>
          </div>
        )}
      </div>
    </section>
  );
}
