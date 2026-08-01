import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TrainingSession } from "../../domain/model";
import { emptySessionFilters, type SessionFilterState } from "./sessionAnalytics";

export function SessionFilters({
  sessions,
  filters,
  onChange,
}: {
  sessions: TrainingSession[];
  filters: SessionFilterState;
  onChange: (filters: SessionFilterState) => void;
}) {
  const { t } = useTranslation();
  const teams = unique(sessions.map((session) => session.teamName));
  const competitions = unique(sessions.map((session) => session.competition));
  const coaches = unique(sessions.map((session) => session.coachName));
  return (
    <section className="session-filters panel" aria-label={t("archive.filters")}>
      <label><span>{t("session.teamName")}</span><select value={filters.teamName} onChange={(event) => onChange({ ...filters, teamName: event.target.value })}><option value="">{t("archive.allTeams")}</option>{teams.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label><span>{t("session.competition")}</span><select value={filters.competition} onChange={(event) => onChange({ ...filters, competition: event.target.value })}><option value="">{t("archive.allCompetitions")}</option>{competitions.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label><span>{t("session.coachName")}</span><select value={filters.coachName} onChange={(event) => onChange({ ...filters, coachName: event.target.value })}><option value="">{t("archive.allCoaches")}</option>{coaches.map((value) => <option key={value}>{value}</option>)}</select></label>
      <label><span>{t("archive.dateFrom")}</span><input type="date" value={filters.dateFrom} onChange={(event) => onChange({ ...filters, dateFrom: event.target.value })} /></label>
      <label><span>{t("archive.dateTo")}</span><input type="date" value={filters.dateTo} onChange={(event) => onChange({ ...filters, dateTo: event.target.value })} /></label>
      <button type="button" className="button" onClick={() => onChange(emptySessionFilters)}><RotateCcw size={15} /> {t("archive.reset")}</button>
    </section>
  );
}

function unique(values: Array<string | null>) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((left, right) => left.localeCompare(right, "it", { sensitivity: "base" }));
}
