import type { ReviewStatus } from "../../domain/model";
import { useTranslation } from "react-i18next";

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  const { t } = useTranslation();
  return <span className={`review-badge review-badge--${status}`}>{t(`reviewStatus.${status}`)}</span>;
}
