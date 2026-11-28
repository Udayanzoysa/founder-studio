import { api, ApiError } from "@founders/api-client";
import { ArrowRight, Check, Download, ImageOff, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import type { Page, TopUp } from "../../shared/contracts";
import { BackLink, DataPanel, EmptyState, Filters, formatDate, formatMoney, formatNumber, Header, initials, LoadState, Notice, PageControls, StatusBadge, usePageFilter } from "../../shared/ui";
import { useEndpoint } from "../../shared/useEndpoint";

const statuses = ["all", "pending", "approved", "rejected"];

export function TopUpsPage() {
  const { page, status, setStatus } = usePageFilter();
  const result = useEndpoint<Page<TopUp>>(`/admin/top-ups/?page=${page}&status=${encodeURIComponent(status)}`);

  return <>
    <Header title="Top-up requests" description="Review payment proofs and confirm credit purchases." />
    <DataPanel title="Requests" actions={<Filters values={statuses} value={status} onChange={setStatus} label="Filter requests by status" />}>
      {!result.data ? <LoadState error={result.error} retry={result.reload} label="Loading requests…" /> :
        result.data.results.length ? <>
          <div className="table-scroll"><table>
            <thead><tr><th>Customer</th><th>Reference</th><th>Amount</th><th>Credits</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{result.data.results.map((request) => <tr key={request.id}>
              <td><Link to={`/top-ups/${request.id}`} className="person-row">
                <span className="avatar">{initials(request.customer.displayName || request.customer.email)}</span>
                <span><strong>{request.customer.displayName || request.customer.email}</strong><small>{formatDate(request.createdAt)}</small></span>
              </Link></td>
              <td className="mono">{request.reference}</td><td>{formatMoney(request.amountLkr, request.currency)}</td>
              <td>{formatNumber(request.credits)}</td><td><StatusBadge status={request.status} /></td>
              <td><Link className="icon-button" to={`/top-ups/${request.id}`} aria-label={`View request ${request.reference}`}><ArrowRight size={17} /></Link></td>
            </tr>)}</tbody>
          </table></div>
          <PageControls data={result.data} />
        </> : <EmptyState title={status === "pending" ? "No requests awaiting review" : "No matching top-up requests"}>New payment submissions will appear in this queue.</EmptyState>
      }
    </DataPanel>
  </>;
}

type Decision = "approve" | "reject";

export function TopUpDetailPage() {
  const { id } = useParams();
  const result = useEndpoint<TopUp>(`/admin/top-ups/${id}/`);
  const [saved, setSaved] = useState<TopUp | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [proofError, setProofError] = useState(false);
  const [notice, setNotice] = useState("");
  const detail = saved?.id === id ? saved : result.data;
  if (!detail) return <><BackLink to="/top-ups">Top-up requests</BackLink><DataPanel><LoadState error={result.error} retry={result.reload} label="Loading request…" /></DataPanel></>;

  return <>
    <BackLink to="/top-ups">Top-up requests</BackLink>
    <Header title={detail.reference} description={`Submitted ${formatDate(detail.createdAt)}`} actions={<StatusBadge status={detail.status} />} />
    {notice && <p className="confirmation" role="status">{notice}</p>}
    <div className="detail-grid detail-grid--preview">
      <DataPanel title="Request details">
        <dl className="detail-list">
          <div><dt>Customer</dt><dd><Link className="table-link" to={`/customers/${detail.customer.id}`}>{detail.customer.displayName || detail.customer.email}</Link></dd></div>
          <div><dt>Package</dt><dd>{detail.packageName}</dd></div>
          <div><dt>Amount</dt><dd>{formatMoney(detail.amountLkr, detail.currency)}</dd></div>
          <div><dt>Credit increase</dt><dd>{formatNumber(detail.credits)}</dd></div>
          {detail.reviewer && <div><dt>Reviewed by</dt><dd>{detail.reviewer.displayName || detail.reviewer.email}</dd></div>}
          {detail.decidedAt && <div><dt>Decided</dt><dd>{formatDate(detail.decidedAt)}</dd></div>}
          {detail.decisionNote && <div><dt>Review note</dt><dd>{detail.decisionNote}</dd></div>}
        </dl>
        {detail.status === "pending" && <div className="panel-actions">
          <button type="button" className="button button--primary" onClick={() => setDecision("approve")}><Check size={17} /> Approve</button>
          <button type="button" className="button button--danger" onClick={() => setDecision("reject")}><X size={17} /> Reject</button>
        </div>}
      </DataPanel>
      <DataPanel title="Payment proof" actions={<a className="inline-link" href={`${detail.proofUrl}?download=1`}><Download size={16} /> Download proof</a>}>
        {proofError ? <div className="private-image private-image--empty"><ImageOff size={26} /><p>The payment proof could not be displayed.</p></div> :
          <div className="private-image"><img src={detail.proofUrl} alt={`Payment proof for reference ${detail.reference}`} onError={() => setProofError(true)} /></div>}
      </DataPanel>
    </div>
    {decision && <DecisionDialog
      request={detail}
      decision={decision}
      onClose={() => setDecision(null)}
      onResult={(updated) => {
        setSaved(updated);
        setDecision(null);
        setNotice(updated.status === "approved" ? `Approved. ${formatNumber(updated.credits)} credits were added.` : "Top-up request rejected.");
      }}
      onConflict={() => {
        setDecision(null);
        setNotice("This request was already reviewed. The latest decision is shown below.");
        result.reload();
      }}
    />}
  </>;
}

function DecisionDialog({ request, decision, onClose, onResult, onConflict }: { request: TopUp; decision: Decision; onClose: () => void; onResult: (updated: TopUp) => void; onConflict: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const approval = decision === "approve";
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!approval && !note.trim()) {
      setError("Enter a short reason for rejecting this request.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const updated = await api<TopUp>(`/admin/top-ups/${request.id}/decision/`, {
        method: "POST", body: { decision, note: note.trim() },
      });
      onResult(updated);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        onConflict();
        return;
      }
      setError(requestError instanceof Error ? requestError.message : "Could not save the decision.");
    } finally {
      setSending(false);
    }
  }

  return <dialog ref={dialog} className="decision-dialog" aria-labelledby="decision-title" onCancel={(event) => {
    event.preventDefault();
    if (!sending) onClose();
  }}>
    <form onSubmit={submit}>
      <h2 id="decision-title">{approval ? "Approve top-up?" : "Reject top-up?"}</h2>
      <p>{approval ? `Add ${formatNumber(request.credits)} credits to ${request.customer.displayName || request.customer.email}.` :
        `Decline payment reference ${request.reference}. The customer will see your reason.`}</p>
      {error && <Notice>{error}</Notice>}
      <label htmlFor="decision-note">{approval ? "Review note (optional)" : "Rejection reason"}</label>
      <textarea id="decision-note" rows={3} maxLength={500} required={!approval} value={note} onChange={(event) => setNote(event.target.value)} />
      <div className="dialog-actions">
        <button className="button button--secondary" type="button" disabled={sending} onClick={onClose}>Cancel</button>
        <button className={`button ${approval ? "button--primary" : "button--danger"}`} type="submit" disabled={sending}>
          {sending ? "Saving…" : approval ? "Approve top-up" : "Reject request"}
        </button>
      </div>
    </form>
  </dialog>;
}
