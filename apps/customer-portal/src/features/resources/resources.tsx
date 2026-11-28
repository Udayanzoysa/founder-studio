"use client";

import { api } from "@founders/api-client";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Download, Monitor } from "lucide-react";
import Link from "next/link";
import { dateLabel, type Announcement, type Page, type Release } from "@/components/customer-data";
import { Empty, ErrorNotice, Loading, PageIntro, Panel } from "@/components/customer-ui";

export function Downloads() {
  const releases = useQuery({ queryKey: ["customer-releases"], queryFn: ({ signal }) => api<Page<Release>>("/dashboard/releases/", { signal }) });
  return <><PageIntro title="Downloads" description="View the studio release list." /><Panel title="Studio releases" action={<Monitor size={18} />}>
    {releases.isPending && <Loading label="Checking releases…" />}
    {releases.isError && <ErrorNotice error={releases.error} onRetry={releases.refetch} />}
    {releases.isSuccess && (releases.data.results.length ? <ul className="list-plain">{releases.data.results.map((release) => <li key={release.id}><span><strong>{release.name}</strong><small>{release.version} · {release.os}</small></span>{release.downloadUrl ? <a className="button button-secondary button-small" href={release.downloadUrl}><Download size={14} /> Download</a> : <button className="button button-secondary button-small" disabled>Coming soon</button>}</li>)}</ul> : <Empty title="No releases published" />)}
  </Panel></>;
}

export function Resources() {
  const posts = useQuery({ queryKey: ["customer-announcements"], queryFn: ({ signal }) => api<Page<Announcement>>("/dashboard/announcements/", { signal }) });
  return <><PageIntro title="Resources" description="Studio announcements and help with common workflows." /><div className="two-pane"><Panel title="Announcements">
    {posts.isPending && <Loading label="Loading announcements…" />}
    {posts.isError && <ErrorNotice error={posts.error} onRetry={posts.refetch} />}
    {posts.isSuccess && (posts.data.results.length ? <ul className="list-plain">{posts.data.results.map((post) => <li key={post.id}><div><strong>{post.title}</strong><small>{dateLabel(post.publishedAt)}</small><p>{post.body}</p></div></li>)}</ul> : <Empty title="No announcements yet" />)}
  </Panel><Panel title="Community & support"><p>For editing, upload, and credit questions, start with the studio help center.</p><Link className="text-link" href="/help">Open help center <ArrowUpRight size={14} /></Link></Panel></div></>;
}
