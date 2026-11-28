"use client";

import { api } from "@founders/api-client";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Coins, Download, ImagePlus, ListOrdered, MessageCircle } from "lucide-react";
import Link from "next/link";
import type { JobSummary, Page, Release } from "@/components/customer-data";
import { useCustomerSession } from "@/components/customer-shell";
import { Empty, ErrorNotice, Loading, PageIntro, Panel, Status } from "@/components/customer-ui";
import { studioJobPath } from "../studio/api";

export function Dashboard() {
  const { user } = useCustomerSession();
  const jobs = useQuery({ queryKey: ["dashboard-jobs"], queryFn: ({ signal }) => api<Page<JobSummary>>("/jobs/?pageSize=3", { signal }) });
  const downloads = useQuery({ queryKey: ["customer-release-preview"], queryFn: ({ signal }) => api<Page<Release>>("/dashboard/releases/?pageSize=1", { signal }) });
  const firstName = user?.fullName.trim().split(/\s+/)[0];
  return <>
    <PageIntro title={firstName ? `Welcome, ${firstName}.` : "Your dashboard"} description="Continue an edit or check recent activity." action={<Link className="button button-mint" href="/workspace/new"><ImagePlus size={17} /> New job</Link>} />
    <div className="dashboard-grid">
      <Panel title="Usage &amp; Plans" action={<Coins size={18} aria-hidden="true" />}><p>View your editing usage, choose a plan, or add tokens.</p><Link className="text-link" href="/credits">Open Usage &amp; Plans <ArrowUpRight size={14} aria-hidden="true" /></Link></Panel>
      <Panel title="Your account" className="account-summary" action={<Link href="/profile" className="text-link" aria-label="Edit profile"><ArrowUpRight size={16} /></Link>}>{user && <><strong>{user.fullName}</strong><p>{user.email}</p><Status value={user.status} /></>}</Panel>
      <Panel title="Quick actions"><div className="quick-links"><Link href="/workspace"><ImagePlus size={16} /> Open Studio</Link><Link href="/history"><ListOrdered size={16} /> View history</Link></div></Panel>
    </div>
    <Panel title="Recent edits" action={<Link className="text-link" href="/history">View all <ArrowUpRight size={14} /></Link>}>
      {jobs.isPending && <Loading label="Loading edits…" />}
      {jobs.isError && <ErrorNotice error={jobs.error} onRetry={jobs.refetch} />}
      {jobs.isSuccess && (jobs.data.results.length ? <div className="job-grid">{jobs.data.results.map((job) => <Link className="job-card" href={studioJobPath(job.id)} key={job.id}><img src={job.output?.previewUrl || job.original.previewUrl} alt="" /><div><strong>{job.operationName}</strong><Status value={job.status} /></div></Link>)}</div> : <Empty title="No edits yet" detail="Upload a photo to start your first job." action={<Link className="button button-secondary button-small" href="/workspace/new">New job</Link>} />)}
    </Panel>
    <div className="dashboard-grid dashboard-extra">
      <Panel title="App downloads" action={<Download size={17} />}>
        {downloads.isPending && <Loading label="Loading releases…" />}
        {downloads.isError && <ErrorNotice error={downloads.error} onRetry={downloads.refetch} />}
        {downloads.isSuccess && (downloads.data.results.length ? <><strong>{downloads.data.results[0].name}</strong><p>{downloads.data.results[0].version} · {downloads.data.results[0].os}</p><Link className="text-link" href="/downloads">View releases <ArrowUpRight size={13} /></Link></> : <Empty title="No releases published" />)}
      </Panel>
      <Panel title="Community & support" action={<MessageCircle size={17} />}><p>Check studio announcements or get help with an edit.</p><Link className="text-link" href="/resources">Open resources <ArrowUpRight size={13} /></Link></Panel>
    </div>
  </>;
}
