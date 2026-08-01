import type { TagAssignmentStatus } from "../../domain/model";

export function TagChip({
  label,
  status = "confirmed",
}: {
  label: string;
  status?: TagAssignmentStatus;
}) {
  return <span className={`tag-chip tag-chip--${status}`}>{label}</span>;
}
