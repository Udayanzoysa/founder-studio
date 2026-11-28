import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Customer, LedgerEntry, Page } from "../../shared/contracts";
import { BackLink, DataPanel, EmptyState, formatDate, formatNumber, Header, humanize, initials, LoadState, PageControls, StatusBadge, usePageFilter } from "../../shared/ui";
import { useEndpoint } from "../../shared/useEndpoint";

export function CustomersPage() {
  const { page } = usePageFilter();
  const [search, setSearch] = useState("");
  const result = useEndpoint<Page<Customer>>(`/admin/customers/?page=${page}`);
  const customers = result.data?.results.filter((customer) =>
    `${customer.fullName} ${customer.email}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return <>
    <Header title="Customers" description="View customer accounts, credit balances, and ledger activity." />
    <DataPanel title="Customer accounts" actions={
      <label className="search-input"><Search size={17} /><input aria-label="Find customers on this page" placeholder="Search this page…" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
    }>
      {!result.data ? <LoadState error={result.error} retry={result.reload} label="Loading customers…" /> :
        <>
          {customers?.length ? <div className="table-scroll"><table>
            <thead><tr><th>Customer</th><th>Status</th><th>Available</th><th>Reserved</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{customers.map((customer) => <tr key={customer.id}>
              <td><Link to={`/customers/${customer.id}`} className="person-row">
                <span className="avatar">{initials(customer.fullName || customer.email)}</span>
                <span><strong>{customer.fullName || customer.email}</strong><small>{customer.email}</small></span>
              </Link></td>
              <td><StatusBadge status={customer.isActive ? "active" : "suspended"} /></td>
              <td>{formatNumber(customer.credits.available)} credits</td>
              <td>{formatNumber(customer.credits.reserved)}</td>
              <td><Link to={`/customers/${customer.id}`} className="icon-button" aria-label={`Details for ${customer.fullName || customer.email}`}><ArrowRight size={17} /></Link></td>
            </tr>)}</tbody>
          </table></div> : <EmptyState title={search ? "No matching customers on this page" : "No customers yet"} />}
          {result.data.count > 0 && <PageControls data={result.data} />}
        </>
      }
    </DataPanel>
  </>;
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const { page } = usePageFilter();
  const customer = useEndpoint<Customer>(`/admin/customers/${id}/`);
  const ledger = useEndpoint<Page<LedgerEntry>>(`/admin/customers/${id}/transactions/?page=${page}`);
  if (!customer.data) return <><BackLink to="/customers">Customers</BackLink><DataPanel><LoadState error={customer.error} retry={customer.reload} label="Loading account…" /></DataPanel></>;
  const { fullName, email, whatsappNumber, isActive, credits } = customer.data;

  return <>
    <BackLink to="/customers">Customers</BackLink>
    <Header title={fullName || email} description={email} actions={<StatusBadge status={isActive ? "active" : "suspended"} />} />
    <div className="detail-grid">
      <DataPanel title="Account details">
        <dl className="detail-list"><div><dt>Email</dt><dd>{email}</dd></div><div><dt>WhatsApp</dt><dd>{whatsappNumber || "—"}</dd></div><div><dt>Account ID</dt><dd className="mono">{customer.data.id}</dd></div></dl>
      </DataPanel>
      <DataPanel title="Credit balance">
        <dl className="balance-grid">
          <div><dt>Available</dt><dd>{formatNumber(credits.available)}</dd></div>
          <div><dt>Reserved</dt><dd>{formatNumber(credits.reserved)}</dd></div>
          <div><dt>Purchased</dt><dd>{formatNumber(credits.lifetimePurchased)}</dd></div>
          <div><dt>Used</dt><dd>{formatNumber(credits.lifetimeUsed)}</dd></div>
        </dl>
      </DataPanel>
    </div>
    <DataPanel title="Credit ledger" description="Recorded changes to the available and reserved balances.">
      {!ledger.data ? <LoadState error={ledger.error} retry={ledger.reload} label="Loading ledger…" /> :
        ledger.data.results.length ? <>
          <div className="table-scroll"><table>
            <thead><tr><th>Event</th><th>Available change</th><th>Reserved change</th><th>Available after</th><th>Recorded</th></tr></thead>
            <tbody>{ledger.data.results.map((entry) => <tr key={entry.id}>
              <td>{humanize(entry.kind)}</td><td>{entry.balanceDelta > 0 ? "+" : ""}{entry.balanceDelta}</td>
              <td>{entry.reservedDelta > 0 ? "+" : ""}{entry.reservedDelta}</td><td>{formatNumber(entry.availableAfter)}</td>
              <td>{formatDate(entry.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>
          <PageControls data={ledger.data} />
        </> : <EmptyState title="No credit transactions yet" />}
    </DataPanel>
  </>;
}
