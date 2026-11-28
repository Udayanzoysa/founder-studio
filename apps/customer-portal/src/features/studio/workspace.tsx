"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, newIdempotencyKey } from "@founders/api-client";
import {
  ArrowDownToLine, ArrowLeft, Camera, ChevronsLeftRight, CircleHelp, Coins, Contrast, Droplets,
  ImagePlus, Images, Layers, LoaderCircle, ScanFace, Shirt, SlidersHorizontal, Sparkles, X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  creditSummaryKey, getCreditSummary, getJob, getJobs, getOperations, isJobActive, manualAdjustmentCode, processingLabel, studioJobPath, studioQueries,
  submitStudioJob, uploadStudioImage,
  type EditingJob, type EditingOperation, type JobSubmission, type ManualAdjustmentKey, type ManualAdjustments as AdjustmentValues, type StudioImage,
} from "./api";
import { CompareCanvas, type CompareMode } from "./compare-canvas";
import { FileDrop } from "./file-drop";
import { JobStatusBadge } from "./job-status";
import { ManualAdjustments } from "./manual-adjustments";
import { ManualPreview } from "./manual-preview";
import styles from "./studio.module.css";

const operationIcons = {
  SKIN_RETOUCHING: ScanFace,
  PIMPLE_BLEMISH_REMOVAL: Droplets,
  FABRIC_RETOUCHING: Shirt,
  DODGE_BURN: Contrast,
  PORTRAIT_VOLUME: Layers,
  COLOR_CORRECTION: SlidersHorizontal,
  REFERENCE_COLOR_MATCHING: Images,
};

const operationOrder = Object.keys(operationIcons);
const neutralAdjustments: AdjustmentValues = {};

function adjustmentSignature(values: AdjustmentValues) {
  return JSON.stringify(Object.entries(values).filter(([, value]) => value !== 0).sort(([first], [second]) => first.localeCompare(second)));
}

type EditReview = {
  fingerprint: string;
  name: string;
  creditCost: number;
  cloud: boolean;
  retry: boolean;
  createsVersion: boolean;
};

function refreshJobQueries(client: ReturnType<typeof useQueryClient>) {
  void client.invalidateQueries({ queryKey: creditSummaryKey });
  void client.invalidateQueries({ queryKey: studioQueries.jobs });
}

function displayError(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback;
  for (const field of Object.values(error.fieldErrors ?? {})) {
    if (typeof field === "string") return field;
    if (Array.isArray(field) && typeof field[0] === "string") return field[0];
  }
  return error.message;
}

function ToolRail({ operations, operation, onSelect, loading, failure, onRetry, blocked }: {
  operations: EditingOperation[];
  operation: EditingOperation | undefined;
  onSelect: (operation: EditingOperation) => void;
  loading: boolean;
  failure: boolean;
  onRetry: () => void;
  blocked: boolean;
}) {
  return (
    <aside className={styles.tools} aria-label="Editing tools">
      <div className={styles.panelHeading}><Sparkles size={16} aria-hidden="true" /><h2>Editing tools</h2></div>
      {loading && <div role="status" className={styles.skeletons}><span /><span /><span /><span /></div>}
      {failure && <div className={styles.toolMessage} role="alert">Tools couldn’t load. <button type="button" onClick={onRetry}>Retry</button></div>}
      {!loading && !failure && !operations.length && <p className={styles.toolMessage}>No editing operations are available.</p>}
      <div className={styles.toolList}>
        {operations.map((tool) => {
          const Icon = operationIcons[tool.code as keyof typeof operationIcons] || CircleHelp;
          return (
            <button key={tool.id} type="button" className={styles.tool} aria-pressed={tool.id === operation?.id} disabled={blocked} onClick={() => onSelect(tool)}>
              <span className={styles.toolIcon}><Icon size={18} aria-hidden="true" /></span>
              <span className={styles.toolLabel}>{tool.name}{(tool.isSimulated || tool.processingProvider === "retouch4me") && <small>{processingLabel(tool)}</small>}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}

export function Workspace({ initialJobId }: { initialJobId?: string }) {
  const client = useQueryClient();
  const router = useRouter();
  const [operationId, setOperationId] = useState<string>();
  const [newOriginal, setNewOriginal] = useState<StudioImage | null>(null);
  const [newReference, setNewReference] = useState<StudioImage | null>(null);
  const [compareMode, setCompareMode] = useState<CompareMode>("slider");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [editWarning, setEditWarning] = useState("");
  const [review, setReview] = useState<EditReview | null>(null);
  const [manualDraft, setManualDraft] = useState<AdjustmentValues | null>(null);
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const manualAttempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const settingsTrigger = useRef<HTMLButtonElement>(null);
  const settingsPanel = useRef<HTMLElement>(null);

  const catalog = useQuery({ queryKey: studioQueries.operations, queryFn: ({ signal }) => getOperations(signal) });
  const balance = useQuery({ queryKey: creditSummaryKey, queryFn: ({ signal }) => getCreditSummary(signal) });
  const history = useQuery({ queryKey: [...studioQueries.jobs, 1], queryFn: ({ signal }) => getJobs(1, signal) });
  const active = useQuery({
    queryKey: studioQueries.job(initialJobId ?? ""),
    queryFn: ({ signal }) => getJob(initialJobId ?? "", signal),
    enabled: Boolean(initialJobId),
    refetchInterval: ({ state }) => isJobActive(state.data) ? 1400 : false,
    retry: 1,
  });
  const submit = useMutation({
    mutationFn: ({ jobPayload, key }: { jobPayload: JobSubmission; key: string }) => submitStudioJob(jobPayload, key),
    onSuccess: (created) => {
      client.setQueryData(studioQueries.job(created.id), created);
      refreshJobQueries(client);
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: creditSummaryKey });
      void client.invalidateQueries({ queryKey: studioQueries.operations });
    },
  });

  const job = submit.data ?? active.data;
  const source = job?.original ?? newOriginal;
  const output = job?.output ?? null;
  const operations = (catalog.data ?? []).filter((tool) => tool.code !== manualAdjustmentCode)
    .sort((first, second) => operationOrder.indexOf(first.code) - operationOrder.indexOf(second.code));
  const manualOperation = catalog.data?.find((tool) => tool.code === manualAdjustmentCode);
  const manualJob = job?.operationCode === manualAdjustmentCode;
  const savedAdjustments = (manualJob ? job?.params : null) ?? neutralAdjustments;
  const adjustments = manualDraft ?? savedAdjustments;
  const currentAdjustmentSignature = adjustmentSignature(adjustments);
  const hasAdjustments = currentAdjustmentSignature !== "[]";
  const previewing = currentAdjustmentSignature !== adjustmentSignature(savedAdjustments);
  const previewingAdjustments = previewing && hasAdjustments;
  const manualPayload: JobSubmission | null = source && manualOperation && hasAdjustments ? {
    operationId: manualOperation.id, imageId: source.id, processingProvider: "local", params: adjustments,
  } : null;
  const manualFingerprint = manualPayload ? `${manualPayload.operationId}:${manualPayload.imageId}:${currentAdjustmentSignature}` : "";
  const submittingManual = submit.variables?.jobPayload.params !== undefined;
  const operation = operations.find((tool) => tool.id === (operationId ?? job?.operationId))
    ?? operations.find((tool) => tool.code === "COLOR_CORRECTION")
    ?? operations[0];
  const reference = newReference ?? (operation?.id === job?.operationId ? job?.reference ?? null : null);
  const available = balance.data?.available;
  const canAfford = operation && available !== undefined ? available >= operation.creditCost : false;
  const payload: JobSubmission | null = operation && source && (!operation.requiresReference || reference) ? {
    operationId: operation.id,
    imageId: source.id,
    processingProvider: operation.processingProvider ?? "local",
    expectedCreditCost: operation.creditCost,
    ...(operation.requiresReference && reference ? { referenceImageId: reference.id } : {}),
  } : null;
  const fingerprint = payload ? JSON.stringify([payload.operationId, payload.imageId, payload.processingProvider, payload.referenceImageId]) : "";
  const pending = isJobActive(job);
  const loadingJob = Boolean(initialJobId && active.isPending);
  const submitted = submit.isSuccess;
  const editingBlocked = Boolean(initialJobId && !active.data) || pending || submit.isPending || submitted;
  const versions = history.data?.results.filter((entry) => entry.original.id === source?.id) ?? [];
  const latest = job && !versions.some((entry) => entry.id === job.id) ? [job, ...versions] : versions;

  useEffect(() => {
    if (job?.status && !isJobActive(job)) refreshJobQueries(client);
  }, [client, job]);

  useEffect(() => {
    if (settingsOpen && window.matchMedia("(max-width: 767px)").matches) {
      settingsPanel.current?.focus();
    }
  }, [settingsOpen]);

  const upload = useMutation({
    mutationFn: ({ file, kind }: { file: File; kind: "original" | "reference" }) => uploadStudioImage(file, kind),
    onSuccess: (image, { kind }) => {
      if (kind === "reference") {
        setNewReference(image);
      } else {
        setNewOriginal(image);
        setNewReference(null);
        setManualDraft(null);
        manualAttempt.current = null;
        setCompareMode("slider");
      }
      setNotice("");
      attempt.current = null;
    },
    onError: (error) => setUploadError(displayError(error, "The image couldn’t be uploaded. Try again.")),
  });

  const retrying = Boolean(submit.isError && fingerprint && attempt.current?.fingerprint === fingerprint);
  const canSubmit = Boolean(payload && (canAfford || retrying) && !upload.isPending && !editingBlocked && !previewingAdjustments);
  const createsVersion = job?.status === "completed";
  const canReplaceSimulation = createsVersion && job.isSimulated && job.operationId === operation?.id
    && operation.processingProvider === "retouch4me";
  const retryingJob = job?.status === "failed" || job?.status === "cancelled";
  const retryingManual = Boolean(manualFingerprint && manualAttempt.current?.fingerprint === manualFingerprint) || Boolean(manualJob && retryingJob && !previewing);
  const manualBlocked = upload.isPending || editingBlocked;
  const canApplyManual = Boolean(manualPayload && (previewing || retryingManual) && !manualBlocked);
  const manualStatus = submittingManual && submit.isPending ? "Submitting adjustments…"
    : manualJob && pending ? (job.status === "queued" ? "Your adjustments are queued." : "Applying adjustments…") : undefined;
  const manualError = submittingManual && submit.isError ? displayError(submit.error, "The adjustments couldn’t be submitted. Try again.")
    : manualJob && retryingJob ? (job.status === "failed" ? "Adjustment processing failed." : "This adjustment was cancelled.")
    : !manualOperation && !catalog.isPending ? "Saving adjustments is unavailable." : undefined;
  const editLabel = retrying || (!manualJob && retryingJob) ? "Retry edit"
    : canReplaceSimulation ? "Run with Retouch4me" : createsVersion ? "Update edit" : "Process photo";

  function selectPhoto(file: File, kind: "original" | "reference") {
    if (editingBlocked || upload.isPending) return;
    setUploadError("");
    setEditWarning("");
    if (!/\.(?:jpe?g|png|webp)$/i.test(file.name)) {
      setUploadError("Choose a JPEG, PNG or WebP photo.");
      return;
    }
    if (file.size > 10 * 1024 * 1024 || file.size === 0) {
      setUploadError("Choose a non-empty photo up to 10 MB.");
      return;
    }
    submit.reset();
    upload.mutate({ file, kind });
  }

  function startEdit(jobPayload: JobSubmission, requestFingerprint: string) {
    const isManual = jobPayload.params !== undefined;
    const request = isManual ? manualAttempt : attempt;
    if (!request.current || request.current.fingerprint !== requestFingerprint) {
      request.current = { fingerprint: requestFingerprint, key: newIdempotencyKey() };
    }
    setNotice("");
    submit.mutate({ jobPayload, key: request.current.key }, {
      onSuccess: (created) => {
        setCompareMode("slider");
        setSettingsOpen(false);
        setManualDraft(null);
        setNotice(isManual ? "Adjustments submitted" : "Edit submitted");
        request.current = null;
        router.replace(studioJobPath(created.id), { scroll: false });
      },
    });
  }

  function requestEdit() {
    if (!canSubmit || !payload || !operation) return;
    setEditWarning("");
    const cloud = payload.processingProvider === "retouch4me";
    if (cloud || (operation.creditCost > 0 && !retrying)) {
      setReview({ fingerprint, creditCost: operation.creditCost, name: operation.name, cloud, retry: retrying, createsVersion });
      confirmation.current?.showModal();
      return;
    }
    startEdit(payload, fingerprint);
  }

  function confirmEdit() {
    confirmation.current?.close();
    if (!canSubmit || !payload || !review || review.fingerprint !== fingerprint || review.creditCost !== operation?.creditCost) {
      setEditWarning("The edit settings or balance changed. Review the current settings and try again.");
      return;
    }
    startEdit(payload, fingerprint);
  }

  function changeAdjustment(key: ManualAdjustmentKey, value: number) {
    const next = { ...adjustments, [key]: value };
    if (value === 0) delete next[key];
    setManualDraft(next);
    if (submit.isError && submittingManual) submit.reset();
  }

  function resetAdjustments() {
    setManualDraft(neutralAdjustments);
    setCompareMode("original");
    if (submit.isError && submittingManual) submit.reset();
  }

  function showVersion(mode: CompareMode) {
    setManualDraft(null);
    setCompareMode(mode);
    if (submit.isError && submittingManual) submit.reset();
  }

  function closeSettings() {
    setSettingsOpen(false);
    settingsTrigger.current?.focus();
  }

  return (
    <section className={styles.studio} aria-labelledby="workspace-title">
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <Link href="/workspace" className={styles.secondaryButton}><ArrowLeft size={17} aria-hidden="true" />All jobs</Link>
          <div className={styles.titleCopy}><span>Photo studio</span><h1 id="workspace-title">{source?.displayName || (initialJobId ? "Edit" : "New job")}</h1></div>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.creditChip} href="/credits"><Coins aria-hidden="true" size={15} /> Usage &amp; Plans</Link>
          {initialJobId ? (
            <Link href="/workspace/new" className={styles.iconButton} aria-label="New job" title="New job"><ImagePlus size={18} aria-hidden="true" /></Link>
          ) : source && (
            <>
              <input type="file" aria-label="Replace photo" hidden ref={fileInput} accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = "";
                if (file) selectPhoto(file, "original");
              }} />
              <button type="button" className={styles.iconButton} title="Replace photo" aria-label="Replace photo" disabled={upload.isPending || editingBlocked} onClick={() => fileInput.current?.click()}><ImagePlus size={18} /></button>
            </>
          )}
          <button type="button" className={styles.secondaryButton} aria-label="Compare photos" disabled={!output || previewing} onClick={() => setCompareMode(compareMode === "slider" ? "side" : "slider")}><ChevronsLeftRight size={16} aria-hidden="true" /><span>Compare</span></button>
          {output?.downloadUrl && !previewing ? <a className={styles.primaryButton} href={output.downloadUrl} download><ArrowDownToLine size={16} aria-hidden="true" /><span>Download</span></a>
            : <button type="button" className={styles.secondaryButton} aria-label="Download result" title={previewing ? "Apply adjustments before downloading" : undefined} disabled><ArrowDownToLine size={16} aria-hidden="true" /><span>Download</span></button>}
        </div>
      </header>

      <div className={styles.workspaceGrid}>
        <ToolRail operations={operations} operation={operation} loading={catalog.isPending} failure={catalog.isError} blocked={upload.isPending || editingBlocked}
          onRetry={() => void catalog.refetch()} onSelect={(tool) => {
            setSettingsOpen(true);
            if (tool.id === operation?.id) return;
            setOperationId(tool.id);
            setUploadError("");
            setEditWarning("");
            submit.reset();
          }} />
        <div className={styles.center}>
          <div className={styles.canvasHeading}><span><Camera size={14} aria-hidden="true" /> Canvas</span>{previewing ? <span>Adjustment preview</span> : job && <span className={styles.canvasJob}><span>{processingLabel(job)}</span><JobStatusBadge status={job.status} /></span>}</div>
          <div className={styles.canvas}>
            {active.isError && !job ? (
              <div role="alert" className={styles.centerNotice}>
                <h2>Couldn’t load this edit</h2>
                <button className={styles.secondaryButton} type="button" onClick={() => void active.refetch()}>Retry</button>
                <Link href="/workspace/new" className={styles.secondaryButton}>New job</Link>
              </div>
            ) : loadingJob ? (
              <div role="status" className={styles.centerNotice}><LoaderCircle size={24} />Loading edit…</div>
            ) : source ? (
              previewingAdjustments ? <ManualPreview key={source.id} source={source} adjustments={adjustments} />
                : <CompareCanvas key={`${source.id}-${!previewing && output ? output.id : "original"}`} original={source} output={previewing ? null : output} mode={previewing ? "original" : compareMode} setMode={setCompareMode} />
            ) : (
              <FileDrop label="Browse photos" pending={upload.isPending} onSelect={(file) => selectPhoto(file, "original")} />
            )}
          </div>
          {source && <ManualAdjustments
            values={adjustments}
            disabled={manualBlocked}
            canReset={hasAdjustments}
            canApply={canApplyManual}
            isRetry={retryingManual}
            status={manualStatus}
            error={manualError}
            onChange={changeAdjustment}
            onReset={resetAdjustments}
            onApply={() => {
              if (manualPayload && canApplyManual) startEdit(manualPayload, manualFingerprint);
            }}
          />}
          <div className={styles.versions} aria-label="Edit versions">
            <div className={styles.versionsHeading}><span><Layers size={15} aria-hidden="true" /> Versions</span></div>
            {!source && !initialJobId && <p>Upload a photo to start its edit history.</p>}
            {source && (
              <div className={styles.versionItems}>
                <button type="button" aria-pressed={previewing ? !hasAdjustments : compareMode === "original" || !job} onClick={() => showVersion("original")}>Original</button>
                {latest.map((version) => version.id === job?.id ? (
                  <button key={version.id} type="button" aria-pressed={!previewing && compareMode !== "original"} onClick={() => showVersion("slider")}>
                    {job.operationName}<JobStatusBadge status={job.status} />
                  </button>
                ) : (
                  <Link key={version.id} href={studioJobPath(version.id)}>
                    {version.operationName}<JobStatusBadge status={version.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
        <button ref={settingsTrigger} type="button" className={styles.settingsTrigger} onClick={() => setSettingsOpen((open) => !open)} aria-expanded={settingsOpen} aria-controls="studio-settings"><SlidersHorizontal size={17} aria-hidden="true" /> Edit settings</button>
        <aside ref={settingsPanel} id="studio-settings" className={styles.settings} data-open={settingsOpen} aria-label="Edit settings" tabIndex={-1} onKeyDown={(event) => {
          if (event.key === "Escape" && settingsOpen) closeSettings();
        }}>
          <div className={styles.panelHeading}><SlidersHorizontal size={16} aria-hidden="true" /><h2>Tool settings</h2>
            <button type="button" className={styles.closeSettings} aria-label="Close edit settings" onClick={closeSettings}><X size={18} /></button>
          </div>
          {operation ? (
            <>
              <div className={styles.settingsTool}>
                <h3>{operation.name}</h3><p>{operation.description}</p>
                <span className={styles.modeTag}>{processingLabel(operation)}</span>
              </div>
              {operation.requiresReference && (
                <div className={styles.reference}>
                  <span>Reference image</span>
                  {reference && <p>{reference.displayName || "Reference uploaded"}</p>}
                  {!editingBlocked && <FileDrop compact label={reference ? "Replace reference" : "Upload reference"} pending={upload.isPending} onSelect={(file) => selectPhoto(file, "reference")} />}
                  {job?.operationCode === "REFERENCE_COLOR_MATCHING" && job.resultDetails?.palette?.length ? (
                    <div className={styles.palette} aria-label="Dominant colors">
                      {job.resultDetails.palette.filter((color) => /^#[0-9a-f]{6}$/i.test(color)).map((color, index) => <span key={`${color}-${index}`} title={color} style={{ backgroundColor: color }} />)}
                    </div>
                  ) : null}
                </div>
              )}
              {canReplaceSimulation ? <p className={styles.adjustment}>This version was simulated. Run with Retouch4me to save a new version.</p>
                : job?.resultDetails?.adjustment && job.operationId === operation.id && <p className={styles.adjustment}>{job.resultDetails.adjustment}</p>}
              {operation.creditCost > 0 && <Link href="/credits#editing-rates" className={styles.rateLink}>View editing rates</Link>}
              {!!balance.isError && <p role="alert" className={styles.toolMessage}>Balance unavailable. <button type="button" onClick={() => void balance.refetch()}>Retry</button></p>}
              {active.isError && job && <p role="alert" className={styles.toolMessage}>Job status couldn’t refresh. <button type="button" onClick={() => void active.refetch()}>Retry</button></p>}
              {available !== undefined && !canAfford && <p className={styles.shortage}>Your balance is too low for this edit. <Link href="/credits#add-tokens">View plans or add tokens</Link></p>}
              {pending && !manualJob && <p className={styles.pending} role="status"><LoaderCircle size={16} aria-hidden="true" />{job?.status === "queued" ? "Your edit is queued." : "Processing your photo…"}</p>}
              {retryingJob && !manualJob && <p className={styles.warning} role="status">
                {job.status === "failed" ? "Processing failed." : "This edit was cancelled."}
                {job.creditCost > 0 && " Your reserved tokens were released."}
              </p>}
              {submit.isError && !submittingManual && <p role="alert" className={styles.warning}>{displayError(submit.error, "The edit couldn’t be submitted. Try again.")}</p>}
              {editWarning && <p role="alert" className={styles.warning}>{editWarning}</p>}
              {previewingAdjustments && !submit.isPending && <p className={styles.toolMessage}>Apply or reset your adjustments to use an editing tool.</p>}
              <button type="button" className={styles.primaryButton} disabled={!canSubmit} onClick={requestEdit}>
                {submit.isPending && !submittingManual ? <LoaderCircle size={17} aria-hidden="true" /> : <Sparkles size={17} aria-hidden="true" />}
                {submit.isPending && !submittingManual ? "Submitting…" : submitted && !submittingManual ? "Edit submitted" : editLabel}
              </button>
            </>
          ) : <p className={styles.toolMessage}>Select an editing tool to view its settings.</p>}
        </aside>
      </div>
      <dialog className={styles.confirmation} ref={confirmation} aria-labelledby="confirm-edit-title" aria-describedby="confirm-edit-detail" onClose={() => setReview(null)}>
        <h2 id="confirm-edit-title">{review?.retry ? "Retry this edit?" : review?.createsVersion ? "Create a new version?" : "Process this photo?"}</h2>
        <div id="confirm-edit-detail">
          {review?.cloud && <p>This edit sends your source photo to Retouch4me Cloud for processing.</p>}
          {review && <p>{review.retry ? "This retries the same request without a second charge." : review.creditCost ? <>{review.name} uses your token balance. <Link href="/credits#editing-rates" onClick={() => confirmation.current?.close()}>View editing rates</Link></> : `${review.name} is free.`}</p>}
        </div>
        <form method="dialog">
          <button type="submit" className={styles.secondaryButton}>Cancel</button>
          <button type="button" className={styles.primaryButton} onClick={confirmEdit}>{review?.cloud ? "Send and process" : "Confirm and process"}</button>
        </form>
      </dialog>
      {uploadError && <div role="alert" className={styles.notification} data-type="error">{uploadError}<button type="button" aria-label="Dismiss upload error" onClick={() => setUploadError("")}><X size={16} /></button></div>}
      {notice && <div role="status" className={styles.notification}>{notice}<button type="button" aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={16} /></button></div>}
    </section>
  );
}
