"use client";

import { ApiError, apiUpload, newIdempotencyKey } from "@founders/api-client";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Copy, FileImage, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { creditKey, creditPackagesKey, formatLkr, topupKey, type CreditPackage, type TopUp } from "@/components/customer-data";
import { ErrorNotice, Status } from "@/components/customer-ui";
import styles from "./credits.module.css";

const steps = ["Transfer", "Proof", "Review"];

export function Checkout({ item, instructions, onClose }: { item: CreditPackage; instructions: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const submission = useRef<{ reference: string; proof: File; key: string } | null>(null);
  const [step, setStep] = useState(0);
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [error, setError] = useState<unknown>();
  const [pending, setPending] = useState(false);
  const [confirmed, setConfirmed] = useState<TopUp | null>(null);
  const [copied, setCopied] = useState(false);
  const priceChanged = error instanceof ApiError && error.code === "package_price_changed";
  const normalizedReference = reference.trim();

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  useEffect(() => {
    heading.current?.focus();
  }, [step, confirmed]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!normalizedReference || !proof) return;
    if (!proof.size || proof.size > 5 * 1024 * 1024 || !/\.(jpe?g|png)$/i.test(proof.name)) {
      setError(new Error("Choose a non-empty JPG or PNG proof image up to 5 MB."));
      return;
    }
    setError(undefined);
    setStep(2);
  }

  async function submit() {
    if (!normalizedReference || !proof || pending || priceChanged) return;
    if (submission.current?.reference !== normalizedReference || submission.current.proof !== proof) {
      submission.current = { reference: normalizedReference, proof, key: newIdempotencyKey() };
    }
    const form = new FormData();
    form.set("packageId", item.id);
    form.set("expectedAmountMinor", String(item.amountMinor));
    form.set("reference", normalizedReference);
    form.set("proof", proof);
    setError(undefined);
    setPending(true);
    try {
      const request = await apiUpload<TopUp>("/top-ups/", form, { idempotencyKey: submission.current.key });
      setConfirmed(request);
      await Promise.all([queryClient.invalidateQueries({ queryKey: topupKey }), queryClient.invalidateQueries({ queryKey: creditKey })]);
    } catch (failure) {
      setError(failure);
      if (failure instanceof ApiError && failure.code === "package_price_changed") {
        void queryClient.invalidateQueries({ queryKey: creditPackagesKey });
      }
    } finally {
      setPending(false);
    }
  }

  return <dialog
    ref={dialog}
    className={`confirm-dialog ${styles.checkout}`}
    aria-labelledby={`${id}-title`}
    onClose={onClose}
    onCancel={(event) => { if (pending) event.preventDefault(); }}
  >
    <div className={styles.checkoutTitle}>
      <h2 id={`${id}-title`} ref={confirmed ? heading : undefined} tabIndex={confirmed ? -1 : undefined}>{confirmed ? "Request submitted" : `${item.name} checkout`}</h2>
      <button type="button" className="icon-button" aria-label="Close checkout" disabled={pending} onClick={() => dialog.current?.close()}><X size={19} /></button>
    </div>
    {confirmed ? <div className="form-stack">
      <p className="feedback" role="status"><Check size={17} aria-hidden="true" /> Payment proof submitted.</p>
      <p>{confirmed.reference} · {confirmed.credits} tokens</p>
      <div><Status value={confirmed.status} /></div>
      <a href="#payment-requests" className="button button-secondary" onClick={() => dialog.current?.close()}>View payment requests</a>
    </div> : <>
      <p className={styles.demoNotice}>Demo checkout. Use sample transfer details and proof.</p>
      <p className={styles.checkoutQuote}>{item.credits} tokens · {formatLkr(item.amountMinor)}</p>
      <ol className="topup-stepper" aria-label="Checkout steps">{steps.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined}>{index < step && <Check size={12} aria-hidden="true" />}{label}</li>)}</ol>
      <h3 ref={heading} tabIndex={-1}>{["Transfer instructions", "Payment proof", "Review demo payment"][step]}</h3>
      {step === 0 && <>
        <p className="bank-instructions">{instructions}</p>
        <div className="topup-controls">
          <button className="button button-secondary" type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(instructions); setCopied(true); } catch { setCopied(false); }
          }}><Copy size={13} aria-hidden="true" /> {copied ? "Copied" : "Copy instructions"}</button>
          <button className="button button-mint" type="button" onClick={() => setStep(1)}>Add proof <ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </>}
      {step === 1 && <form className="form-stack" onSubmit={review}>
        {Boolean(error) && <ErrorNotice error={error} />}
        <label className="form-field">Payment reference<input required maxLength={100} value={reference} placeholder="Enter a unique demo reference" onChange={(event) => setReference(event.target.value)} /></label>
        <label className="form-field proof-field"><span><FileImage size={15} aria-hidden="true" /> Proof of payment</span><input type="file" required={!proof} accept=".jpeg,.jpg,.png" onChange={(event) => setProof(event.target.files?.[0] || null)} /><small>{proof ? proof.name : "JPEG or PNG up to 5 MB"}</small></label>
        <div className="topup-controls">
          <button type="button" className="button button-secondary" onClick={() => setStep(0)}>Back</button>
          <button className="button button-mint" disabled={!proof || !normalizedReference}>Review submission</button>
        </div>
      </form>}
      {step === 2 && <div className="form-stack">
        <p>Reference {normalizedReference} and {proof?.name} will be submitted for staff review.</p>
        {Boolean(error) && <ErrorNotice error={priceChanged ? new Error("The package price changed. Choose a package again to review the updated price.") : error} />}
        <div className="topup-controls">
          {priceChanged ? <button className="button button-secondary" type="button" onClick={() => dialog.current?.close()}>View updated prices</button> : <>
            <button className="button button-secondary" type="button" disabled={pending} onClick={() => { setError(undefined); setStep(1); }}>Back</button>
            <button className="button button-mint" type="button" disabled={pending} onClick={() => void submit()}>{pending ? "Submitting…" : "Submit for review"}</button>
          </>}
        </div>
      </div>}
    </>}
  </dialog>;
}
