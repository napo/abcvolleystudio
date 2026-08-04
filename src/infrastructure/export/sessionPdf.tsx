/* eslint-disable react-refresh/only-export-components */
import { Document, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";
import type { TrainingCard, TrainingSession } from "../../domain/model";

export interface SessionPdfEntry {
  card: TrainingCard;
  diagramUrl: string | null;
  durationMinutes: number | null;
  note: string | null;
}

const styles = StyleSheet.create({
  page: { padding: 32, paddingBottom: 45, fontSize: 9, color: "#18302f", fontFamily: "Helvetica" },
  header: { display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  eyebrow: { color: "#d65d34", fontSize: 7, textTransform: "uppercase", letterSpacing: 1.2 },
  sessionTitle: { marginTop: 4, color: "#63706e", fontSize: 9 },
  duration: { padding: "6 9", borderRadius: 4, color: "#102d2c", backgroundColor: "#d9ed6f", fontFamily: "Helvetica-Bold" },
  title: { fontSize: 22, marginTop: 10, marginBottom: 12, fontFamily: "Helvetica-Bold" },
  image: { width: "100%", height: 205, objectFit: "contain", backgroundColor: "#f1eee5" },
  missingImage: { height: 55, padding: 20, color: "#63706e", backgroundColor: "#f1eee5", textAlign: "center" },
  note: { marginTop: 9, padding: 8, borderLeft: "3 solid #d65d34", backgroundColor: "#f8f5ed" },
  grid: { display: "flex", flexDirection: "row", gap: 16, marginTop: 13 },
  column: { flex: 1 },
  section: { marginBottom: 9 },
  sectionTitle: { marginBottom: 3, color: "#d65d34", fontSize: 7, textTransform: "uppercase", fontFamily: "Helvetica-Bold" },
  body: { lineHeight: 1.35 },
  footer: { position: "absolute", left: 32, right: 32, bottom: 20, borderTop: "1 solid #cdd5d0", paddingTop: 7, display: "flex", flexDirection: "row", justifyContent: "space-between", color: "#63706e", fontSize: 6.5 },
});

function SessionPdfDocument({
  session,
  entries,
  contentVersion,
  language,
}: {
  session: TrainingSession;
  entries: SessionPdfEntry[];
  contentVersion: string;
  language: "it" | "en" | "zh";
}) {
  const labels = pdfLabels[language];
  const totalMinutes = entries.reduce((total, entry) => total + (entry.durationMinutes ?? 0), 0);
  return (
    <Document title={session.title} author="ABC Volley Studio">
      {entries.map((entry, index) => (
        <Page key={`${entry.card.cardId}-${index}`} size="A4" style={styles.page} wrap={false}>
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>ABC Volley Studio · {labels.trainingSession}</Text>
              <Text style={styles.sessionTitle}>{session.title} · {labels.card} {index + 1}/{entries.length}</Text>
              <Text style={styles.sessionTitle}>{sessionMeta(session, labels)}</Text>
            </View>
            <Text style={styles.duration}>
              {entry.durationMinutes === null ? labels.durationMissing : `${entry.durationMinutes} ${labels.minutes}`}
            </Text>
          </View>
          <Text style={styles.title}>{entry.card.title ?? labels.untitled}</Text>
          {entry.diagramUrl ? (
            <Image style={styles.image} src={entry.diagramUrl} />
          ) : (
            <Text style={styles.missingImage}>{labels.imageMissing}</Text>
          )}
          {entry.note ? <Text style={styles.note}>{labels.note}: {entry.note}</Text> : null}
          <View style={styles.grid}>
            <View style={styles.column}>
              <Section title={labels.objectives} value={entry.card.objectives?.join("\n") ?? null} missing={labels.missing} />
              <Section title={labels.organisation} value={entry.card.organisation} missing={labels.missing} />
              <Section title={labels.execution} value={entry.card.execution} missing={labels.missing} />
            </View>
            <View style={styles.column}>
              <Section title={labels.rules} value={entry.card.rules?.join("\n") ?? null} missing={labels.missing} />
              <Section title={labels.constraints} value={entry.card.constraints?.join("\n") ?? null} missing={labels.missing} />
              <Section
                title={labels.sourceTiming}
                value={entry.card.timing?.workPattern ?? entry.card.timing?.legacyValue ?? null}
                missing={labels.missing}
              />
            </View>
          </View>
          <View style={styles.footer}>
            <Text>{labels.source} {sourceLabel(entry.card, labels.createdInApp)} · {labels.catalog} {contentVersion}</Text>
            <Text>{labels.total}: {totalMinutes} {labels.minutes} · {index + 1}/{entries.length}</Text>
          </View>
        </Page>
      ))}
    </Document>
  );
}

function Section({ title, value, missing }: { title: string; value: string | null; missing: string }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.body}>{value ?? missing}</Text>
    </View>
  );
}

export async function exportSessionPdf(
  session: TrainingSession,
  entries: SessionPdfEntry[],
  contentVersion: string,
  language: "it" | "en" | "zh" = "it",
) {
  if (!entries.length) return;
  const blob = await pdf(
    <SessionPdfDocument session={session} entries={entries} contentVersion={contentVersion} language={language} />,
  ).toBlob();
  const filename = `${slug(session.title || "allenamento")}.pdf`;
  if (window.__TAURI_INTERNALS__) {
    const [{ save }, { writeFile }] = await Promise.all([
      import("@tauri-apps/plugin-dialog"),
      import("@tauri-apps/plugin-fs"),
    ]);
    const destination = await save({ defaultPath: filename, filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (destination) await writeFile(destination, new Uint8Array(await blob.arrayBuffer()));
    return;
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

const pdfLabels = {
  it: { trainingSession: "Allenamento", card: "scheda", untitled: "Scheda senza titolo", durationMissing: "Durata da assegnare", minutes: "min", imageMissing: "Diagramma non disponibile", note: "Nota", objectives: "Obiettivi", organisation: "Organizzazione", execution: "Svolgimento", rules: "Regole", constraints: "Vincoli", sourceTiming: "Tempi originali e rotazioni", missing: "Dato non disponibile — richiede revisione", source: "Fonte", catalog: "Catalogo", total: "Totale allenamento", createdInApp: "Creata nell’app", coach: "Allenatore", participants: "Partecipanti", roles: ["P", "C", "O", "L", "Lib"] },
  en: { trainingSession: "Training session", card: "card", untitled: "Untitled card", durationMissing: "Duration not assigned", minutes: "min", imageMissing: "Diagram unavailable", note: "Note", objectives: "Objectives", organisation: "Organisation", execution: "Execution", rules: "Rules", constraints: "Constraints", sourceTiming: "Original timing and rotations", missing: "Data unavailable — review required", source: "Source", catalog: "Catalog", total: "Training total", createdInApp: "Created in the app", coach: "Coach", participants: "Participants", roles: ["S", "MB", "O", "OH", "L"] },
  zh: { trainingSession: "训练课程", card: "卡片", untitled: "无标题卡片", durationMissing: "时长待分配", minutes: "分钟", imageMissing: "示意图不可用", note: "备注", objectives: "目标", organisation: "组织方式", execution: "执行方式", rules: "规则", constraints: "限制", sourceTiming: "原始时间与轮转", missing: "数据不可用 — 需要审核", source: "来源", catalog: "目录", total: "训练总时长", createdInApp: "在应用中创建", coach: "教练", participants: "参与人数", roles: ["二传", "副攻", "接应", "主攻", "自由人"] },
} as const;

function sessionMeta(session: TrainingSession, labels: { coach: string; participants: string; roles: readonly string[] }) {
  const counts = Object.values(session.participantCounts);
  return [
    session.teamName,
    session.competition,
    session.coachName ? `${labels.coach}: ${session.coachName}` : null,
    session.scheduledAt ? new Date(session.scheduledAt).toLocaleString() : null,
    `${labels.participants}: ${counts.map((count, index) => `${labels.roles[index]} ${count}`).join(", ")}`,
  ].filter(Boolean).join(" · ");
}

function sourceLabel(card: TrainingCard, createdInApp: string) {
  return card.sourceLocator.kind === "workbook"
    ? `${card.sourceLocator.sheetName} · ${card.sourceLocator.cellRange}`
    : createdInApp;
}

function slug(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "allenamento";
}
