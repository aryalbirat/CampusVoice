import { Activity, CircleCheck, Clock3, Dot, Flag, LockKeyhole, OctagonX } from "lucide-react";
import { statusName } from "../utils/format";

const priorityTones = { critical: "risk", high: "warn", medium: "blue", low: "neutral" };
const statusStyles = {
  pending: ["neutral", Clock3],
  acknowledged: ["blue", CircleCheck],
  in_progress: ["warn", Activity],
  resolved: ["good", CircleCheck],
  rejected: ["risk", OctagonX],
  withdrawn: ["neutral", Dot],
};

export function PriorityBadge({ priority }) {
  return <span className={`badge badge-priority badge-${priorityTones[priority] || "neutral"}`}>
    <Flag className="icon" aria-hidden="true" />{statusName(priority)}
  </span>;
}

export function StatusBadge({ status }) {
  const [tone, Icon] = statusStyles[status] || statusStyles.pending;
  return <span className={`badge badge-${tone}`}><Icon className="icon" aria-hidden="true" />{statusName(status)}</span>;
}

export function RestrictedBadge() {
  return <span className="badge badge-warn"><LockKeyhole className="icon" aria-hidden="true" />Restricted</span>;
}
