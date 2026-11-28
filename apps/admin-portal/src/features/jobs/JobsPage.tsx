import { ArrowRight, Images } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Job, Page } from "../../shared/contracts";
import { BackLink, DataPanel, EmptyState, Filters, formatDate, Header, LoadState, PageControls, StatusBadge, usePageFilter } from "../../shared/ui";
import { useEndpoint } from "../../shared/useEndpoint";

const statuses = ["all", "queued", "processing", "completed", "failed", "cancelled"];

export function JobsPage() {
  const { page, status, setStatus } = usePageFilter();
  const result = useEndpoint<Page<Job>>(`/admin/jobs/?page=${page}&status=${encodeURIComponent(status)}`);

  return <>
    <Header title="Processing jobs" description="Track photo edits and image processing across the studio." />
    <DataPanel title="Job activity" actions={<Filters values={statuses} value={status} onChange={setStatus} label="Filter jobs by status" />}>
      {!result.data ? <LoadState error={result.error} retry={result.reload} label="Loading jobs…" /> :
        result.data.results.length ? <>
          <div className="table-scroll"><table>
            <thead><tr><th>Operation</th><th>Status</th><th>Cost</th><th>Submitted</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{result.data.results.map((job) => <tr key={job.id}>
              <td><Link className="table-link" to={`/jobs/${job.id}`}>{job.operationName}</Link>{job.isSimulated && <span className="table-note">Simulated</span>}</td>
              <td><StatusBadge status={job.status} /></td><td>{job.creditCost} {job.creditCost === 1 ? "credit" : "credits"}</td><td>{formatDate(job.createdAt)}</td>
              <td><Link className="icon-button" to={`/jobs/${job.id}`} aria-label={`View ${job.operationName} job`}><ArrowRight size={17} /></Link></td>
            </tr>)}</tbody>
          </table></div>
          <PageControls data={result.data} />
        </> : <EmptyState title="No jobs match this view">Choose a different status to see other jobs.</EmptyState>
      }
    </DataPanel>
  </>;
}

export function JobDetailPage() {
  const { id } = useParams();
  const result = useEndpoint<Job>(`/admin/jobs/${id}/`);
  const [preview, setPreview] = useState<"original" | "output" | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  if (!result.data) return <><BackLink to="/jobs">Processing jobs</BackLink><DataPanel><LoadState error={result.error} retry={result.reload} label="Loading job…" /></DataPanel></>;
  const job = result.data;
  const image = preview && job[preview];

  function showImage(next: "original" | "output") {
    setUnavailable(false);
    setPreview(next);
  }

  return <>
    <BackLink to="/jobs">Processing jobs</BackLink>
    <Header title={job.operationName} description={job.isSimulated ? "Simulated photo processing job" : "Photo processing job"} actions={<StatusBadge status={job.status} />} />
    <div className="detail-grid detail-grid--preview">
      <DataPanel title="Job details">
        <dl className="detail-list">
          <div><dt>Job ID</dt><dd className="mono">{job.id}</dd></div>
          <div><dt>Customer</dt><dd><Link className="table-link mono" to={`/customers/${job.ownerId}`}>{job.ownerId}</Link></dd></div>
          <div><dt>Credit cost</dt><dd>{job.creditCost}</dd></div>
          <div><dt>Submitted</dt><dd>{formatDate(job.createdAt)}</dd></div>
          <div><dt>Started</dt><dd>{formatDate(job.startedAt)}</dd></div>
          <div><dt>Finished</dt><dd>{formatDate(job.finishedAt)}</dd></div>
          {job.failureCode && <div><dt>Failure code</dt><dd className="mono">{job.failureCode}</dd></div>}
        </dl>
      </DataPanel>
      <DataPanel title="Private images">
        {preview && image && !unavailable ? <div className="private-image"><img src={image.previewUrl} alt={preview === "original" ? "Source photo" : "Processed photo"} onError={() => setUnavailable(true)} /></div> :
          <div className="private-image private-image--empty"><Images size={28} /><p>{unavailable ? "This image could not be loaded." : "Select an image to preview it."}</p></div>}
        <div className="panel-actions">
          <button className="button button--secondary" type="button" onClick={() => showImage("original")}>View original</button>
          {job.output && <button className="button button--secondary" type="button" onClick={() => showImage("output")}>View result</button>}
        </div>
      </DataPanel>
    </div>
  </>;
}
