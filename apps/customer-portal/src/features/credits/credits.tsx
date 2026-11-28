"use client";

import { api } from "@founders/api-client";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import {
  creditKey, creditPackagesKey, creditTransactionsKey, dateLabel, formatLkr, titleCase, topupKey,
  type Balance, type CreditPackage, type PackageList, type Page, type TopUp, type Transaction,
} from "@/components/customer-data";
import { Empty, ErrorNotice, Loading, PageIntro, Panel, Status } from "@/components/customer-ui";
import { getOperations, manualAdjustmentCode, studioQueries } from "@/features/studio/api";
import { Checkout } from "./checkout";
import styles from "./credits.module.css";

const planCodes = ["lite", "pro", "heavy"];
const number = new Intl.NumberFormat("en-LK");
const percentage = new Intl.NumberFormat("en-LK", { style: "percent", maximumFractionDigits: 1 });

function tokens(value: number) {
  return `${number.format(value)} ${value === 1 ? "token" : "tokens"}`;
}

function Usage({ balance }: { balance: Balance }) {
  const allocation = balance.currentAllocation ?? 0;
  const remaining = Math.min(allocation, Math.max(0, balance.available));
  const percent = allocation > 0 ? percentage.format(Math.floor(remaining * 1000 / allocation) / 1000) : "—";

  return <div className={styles.usage}>
    <div className={styles.usageOverview}>
      <div><strong>{number.format(balance.available)}</strong><span> tokens available</span></div>
      <span className={styles.planName}>{balance.activePlan?.name ?? "No active plan"}</span>
    </div>
    {allocation > 0 && <div className={styles.allocation}>
      <div><span>Token allocation remaining</span><strong>{percent}</strong></div>
      <progress max={allocation} value={remaining} aria-label="Token allocation remaining" aria-valuetext={`${percent} remaining. ${tokens(balance.available)} available out of ${number.format(allocation)} allocated.`} />
    </div>}
    <dl className={styles.usageNumbers}>
      <div><dt>Allocated</dt><dd>{number.format(allocation)}</dd></div>
      <div><dt>Used</dt><dd>{number.format(balance.cycleUsed ?? 0)}</dd></div>
      <div><dt>Reserved</dt><dd>{number.format(balance.reserved)}</dd></div>
    </dl>
  </div>;
}

export function Credits() {
  const [selected, setSelected] = useState<CreditPackage | null>(null);
  const balance = useQuery({
    queryKey: creditKey, queryFn: ({ signal }) => api<Balance>("/credits/summary/", { signal }),
    refetchOnWindowFocus: "always",
  });
  const packages = useQuery({ queryKey: creditPackagesKey, queryFn: ({ signal }) => api<PackageList>("/credits/packages/", { signal }) });
  const plans = planCodes.flatMap((code) => packages.data?.packages.find((item) => item.kind === "plan" && item.code === code) ?? []);
  const extra = packages.data?.packages.find((item) => item.kind === "add_on" && item.code === "extra");
  const activePlan = balance.data?.activePlan;

  return <>
    <PageIntro title="Usage & Plans" />
    <div className="credits-stack">
      <Panel title="Current usage" className={styles.usagePanel}>
        {balance.isPending && <Loading label="Loading usage…" />}
        {balance.isError && <ErrorNotice error={balance.error} onRetry={balance.refetch} />}
        {balance.data && <Usage balance={balance.data} />}
      </Panel>
      <div id="plans" className={styles.anchor}>
        <Panel title="Plans">
          {packages.isPending && <Loading label="Loading plans…" />}
          {packages.isError && <ErrorNotice error={packages.error} onRetry={packages.refetch} />}
          {packages.isSuccess && (plans.length ? <><p className={styles.planNote}>One-time payments. Unused tokens carry forward.</p><div className={styles.plans}>
            {plans.map((plan) => {
              const current = activePlan?.code === plan.code;
              return <article className={styles.plan} key={plan.id} data-current={current}>
                <div className={styles.planHeading}><h3>{plan.name}</h3>{current && <span>Current plan</span>}</div>
                <strong className={styles.tokenCount}>{tokens(plan.credits)}</strong>
                <p>{formatLkr(plan.amountMinor)}</p>
                <button type="button" className={`button ${current ? "button-mint" : "button-secondary"}`} onClick={() => setSelected(plan)}>
                  {current ? `Buy ${plan.name} again` : `Choose ${plan.name}`} <ArrowRight size={16} aria-hidden="true" />
                </button>
              </article>;
            })}
          </div></> : <Empty title="No plans are available" />)}
        </Panel>
      </div>
      <div id="add-tokens" className={styles.anchor}>
        <Panel title="Add tokens">
          {packages.isPending && <Loading label="Loading extra tokens…" />}
          {packages.isError && <ErrorNotice error={packages.error} onRetry={packages.refetch} />}
          {packages.isSuccess && (extra ? <div className={styles.addOn}>
            <div><strong>{tokens(extra.credits)}</strong><p>{formatLkr(extra.amountMinor)}</p></div>
            {activePlan ? <button type="button" className="button button-mint" onClick={() => setSelected(extra)}>Add tokens <ArrowRight size={16} aria-hidden="true" /></button>
              : balance.isSuccess ? <div className={styles.eligibility}><p>Extra tokens are available after your first plan is approved.</p><a href="#plans" className="button button-secondary">View plans</a></div>
                : <button type="button" className="button button-secondary" disabled>Add tokens</button>}
          </div> : <Empty title="Extra tokens are unavailable" />)}
        </Panel>
      </div>
      <EditingRates />
      <PaymentRequests />
      <TokenHistory />
    </div>
    {selected && packages.data && <Checkout key={selected.id} item={selected} instructions={packages.data.transferInstructions} onClose={() => setSelected(null)} />}
  </>;
}

function EditingRates() {
  const rates = useQuery({ queryKey: studioQueries.operations, queryFn: ({ signal }) => getOperations(signal) });

  return <div id="editing-rates" className={styles.anchor}>
    <Panel title="Editing rates">
      {rates.isPending && <Loading label="Loading editing rates…" />}
      {rates.isError && <ErrorNotice error={rates.error} onRetry={rates.refetch} />}
      {rates.isSuccess && <dl className={styles.rates}>
        {rates.data.filter((operation) => operation.code !== manualAdjustmentCode).map((operation) => <div key={operation.id}>
          <dt>{operation.name}</dt><dd>{tokens(operation.creditCost)}</dd>
        </div>)}
        <div><dt>Manual adjustments</dt><dd>{tokens(0)}</dd></div>
      </dl>}
    </Panel>
  </div>;
}

function PaymentRequests() {
  const requests = useQuery({
    queryKey: topupKey, queryFn: ({ signal }) => api<Page<TopUp>>("/top-ups/", { signal }),
    refetchOnWindowFocus: "always",
    refetchInterval: ({ state }) => state.data?.results.some((request) => request.status === "pending") ? 20_000 : false,
  });

  return <div id="payment-requests" className={styles.anchor}>
    <Panel title="Payment requests">
      {requests.isPending && <Loading label="Loading requests…" />}
      {requests.isError && <ErrorNotice error={requests.error} onRetry={requests.refetch} />}
      {requests.isSuccess && (requests.data.results.length ? <div className="table-scroll">
        <table className="data-table">
          <thead><tr><th>Reference</th><th>Package</th><th>Submitted</th><th>Status</th></tr></thead>
          <tbody>{requests.data.results.map((request) => <tr key={request.id}>
            <td>{request.reference}{request.decisionNote && <small className="topup-note">{request.decisionNote}</small>}</td>
            <td>{request.packageName} · {tokens(request.credits)}</td><td>{dateLabel(request.createdAt)}</td><td><Status value={request.status} /></td>
          </tr>)}</tbody>
        </table>
      </div> : <Empty title="No payment requests yet" />)}
    </Panel>
  </div>;
}

function TokenHistory() {
  const transactions = useQuery({ queryKey: creditTransactionsKey, queryFn: ({ signal }) => api<Page<Transaction>>("/credits/transactions/", { signal }) });

  return <Panel title="Token history">
    {transactions.isPending && <Loading label="Loading transactions…" />}
    {transactions.isError && <ErrorNotice error={transactions.error} onRetry={transactions.refetch} />}
    {transactions.isSuccess && (transactions.data.results.length ? <div className="table-scroll">
      <table className="data-table">
        <thead><tr><th>Action</th><th>Date</th><th>Available change</th><th>Balance</th></tr></thead>
        <tbody>{transactions.data.results.map((entry) => <tr key={entry.id}>
          <td>{titleCase(entry.kind)}</td><td>{dateLabel(entry.createdAt)}</td>
          <td>{entry.balanceDelta > 0 && "+"}{number.format(entry.balanceDelta)}</td><td>{number.format(entry.availableAfter)}</td>
        </tr>)}</tbody>
      </table>
    </div> : <Empty title="No transactions yet" />)}
  </Panel>;
}
