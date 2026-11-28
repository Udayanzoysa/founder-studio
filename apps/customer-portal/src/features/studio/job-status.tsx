import { CircleCheck, CircleHelp, CircleX, Clock3, LoaderCircle, OctagonX } from "lucide-react";
import type { JobStatus } from "./api";
import styles from "./studio.module.css";

const statusLabels = {
  queued: { label: "Queued", Icon: Clock3 },
  processing: { label: "Processing", Icon: LoaderCircle },
  completed: { label: "Completed", Icon: CircleCheck },
  failed: { label: "Failed", Icon: CircleX },
  cancelled: { label: "Cancelled", Icon: OctagonX },
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const { label, Icon } = statusLabels[status] ?? { label: status, Icon: CircleHelp };
  return <span className={styles.badge} data-status={status}><Icon size={13} aria-hidden="true" />{label}</span>;
}
