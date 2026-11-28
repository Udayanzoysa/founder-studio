import { Activity, ArrowRight, CreditCard, Layers2, Users } from "lucide-react";
import { Link } from "react-router-dom";
import type { Job, Page, Stats, TopUp } from "../../shared/contracts";
import { DataPanel, EmptyState, formatDate, formatNumber, Header, LoadState, StatusBadge } from "../../shared/ui";
import { useEndpoint } from "../../shared/useEndpoint";

export function OverviewPage() {
  const stats = useEndpoint<Stats>("/admin/stats/");
  const jobs = useEndpoint<Page<Job>>("/admin/jobs/?pageSize=5");
  const topUps = useEndpoint<Page<TopUp>>("/admin/top-ups/?status=pending&pageSize=4");
  const metrics = [
    { title: "Customers", value: stats.data?.customers, icon: Users, path: "/customers" },
    { title: "Pending top-ups", value: stats.data?.pendingTopUps, icon: CreditCard, path: "/top-ups?status=pending" },
    { title: "Queued jobs", value: stats.data?.queuedJobs, icon: Layers2, path: "/jobs?status=queued" },
    { title: "Processing jobs", value: stats.data?.processingJobs, icon: Activity, path: "/jobs?status=processing" },
  ];

  return <>
    <Header title="Studio overview" description="Monitor credit requests, customers, and photo processing." actions={
      <Link to="/top-ups?status=pending" className="button button--primary"><CreditCard size={17} /> Review top-ups</Link>
    } />
    {stats.loading || stats.error ? <DataPanel><LoadState error={stats.error} retry={stats.reload} label="Loading studio metrics…" /></DataPanel> :
      <section className="metrics-grid" aria-label="Studio metrics">
        {metrics.map(({ title, value, icon: Icon, path }) =>
          <Link key={title} className="metric-card" to={path}>
            <div className="metric-top"><span className="metric-icon"><Icon size={21} strokeWidth={1.8} /></span><ArrowRight className="metric-arrow" size={17} /></div>
            <strong>{formatNumber(value ?? 0)}</strong>
            <span>{title}</span>
          </Link>
        )}
      </section>
    }
    <div className="overview-grid">
      <DataPanel title="Recent processing" description="Latest photo jobs across customer accounts." actions={
        <Link className="inline-link" to="/jobs">All jobs <ArrowRight size={15} /></Link>
      }>
        {!jobs.data ? <LoadState error={jobs.error} retry={jobs.reload} label="Loading recent jobs…" /> :
          jobs.data.results.length ? <div className="table-scroll"><table>
            <thead><tr><th>Operation</th><th>Status</th><th>Submitted</th></tr></thead>
            <tbody>{jobs.data.results.map((job) => <tr key={job.id}>
              <td><Link className="table-link" to={`/jobs/${job.id}`}>{job.operationName}</Link><span className="table-note">{job.creditCost} {job.creditCost === 1 ? "credit" : "credits"}</span></td>
              <td><StatusBadge status={job.status} /></td><td>{formatDate(job.createdAt)}</td>
            </tr>)}</tbody>
          </table></div> : <EmptyState title="No processing jobs yet">New edits will appear here.</EmptyState>}
      </DataPanel>
      <DataPanel title="Review queue" description="Credit requests awaiting a decision." actions={
        <Link className="inline-link" to="/top-ups?status=pending">Open queue <ArrowRight size={15} /></Link>
      }>
        {!topUps.data ? <LoadState error={topUps.error} retry={topUps.reload} label="Loading review queue…" /> :
          topUps.data.results.length ? <ul className="queue-preview">
            {topUps.data.results.map((request) => <li key={request.id}>
              <Link to={`/top-ups/${request.id}`}>
                <span className="queue-icon"><CreditCard size={17} /></span>
                <span><strong>{request.customer.displayName || request.customer.email}</strong><small>{request.packageName} · {formatNumber(request.credits)} credits</small></span>
                <ArrowRight size={15} />
              </Link>
            </li>)}
          </ul> : <EmptyState title="Queue is clear">Pending top-ups will appear here.</EmptyState>}
      </DataPanel>
    </div>
  </>;
}
