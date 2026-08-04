/* eslint-disable react-refresh/only-export-components */
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { TrainingCard } from "../../domain/model";

const styles = StyleSheet.create({
  page: { padding: 36, fontSize: 10, color: "#18302f", fontFamily: "Helvetica" },
  eyebrow: { color: "#d65d34", fontSize: 8, textTransform: "uppercase", letterSpacing: 1.4 },
  title: { fontSize: 25, marginTop: 7, marginBottom: 16, fontFamily: "Helvetica-Bold" },
  image: { width: "100%", height: 245, objectFit: "contain", backgroundColor: "#f1eee5" },
  grid: { display: "flex", flexDirection: "row", gap: 18, marginTop: 18 },
  column: { flex: 1 },
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 8,
    color: "#d65d34",
    textTransform: "uppercase",
    marginBottom: 5,
    fontFamily: "Helvetica-Bold",
  },
  body: { lineHeight: 1.45 },
  footer: {
    position: "absolute",
    left: 36,
    right: 36,
    bottom: 25,
    borderTop: "1 solid #cdd5d0",
    paddingTop: 8,
    fontSize: 7,
    color: "#63706e",
  },
});

function CardPdfDocument({
  card,
  diagramUrl,
  contentVersion,
  language,
}: {
  card: TrainingCard;
  diagramUrl: string | null;
  contentVersion: string;
  language: "it" | "en" | "zh";
}) {
  const labels = pdfLabels[language];
  return (
    <Document title={card.title ?? labels.documentTitle} author="ABC Volley Studio">
      <Page size="A4" style={styles.page}>
        <Text style={styles.eyebrow}>ABC Volley Studio · {labels.trainingCard}</Text>
        <Text style={styles.title}>{card.title ?? labels.untitled}</Text>
        {diagramUrl ? <Image style={styles.image} src={diagramUrl} /> : null}
        <View style={styles.grid}>
          <View style={styles.column}>
            <Section title={labels.objectives} value={card.objectives?.join("\n") ?? null} missing={labels.missing} />
            <Section title={labels.organisation} value={card.organisation} missing={labels.missing} />
            <Section title={labels.execution} value={card.execution} missing={labels.missing} />
          </View>
          <View style={styles.column}>
            <Section title={labels.rules} value={card.rules?.join("\n") ?? null} missing={labels.missing} />
            <Section title={labels.constraints} value={card.constraints?.join("\n") ?? null} missing={labels.missing} />
            <Section
              title={labels.timing}
              value={
                card.timing?.workPattern ??
                (card.timing?.durationMinutes ? `${card.timing.durationMinutes} ${labels.minutes}` : null)
              }
              missing={labels.missing}
            />
          </View>
        </View>
        <Text style={styles.footer}>
          {labels.source} {sourceLabel(card, labels.createdInApp)} · {labels.catalog}{" "}
          {contentVersion} · {labels.attribution}: Davide Mazzanti
        </Text>
      </Page>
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

export async function exportCardPdf(
  card: TrainingCard,
  diagramUrl: string | null,
  contentVersion: string,
  language: "it" | "en" | "zh" = "it",
) {
  const blob = await pdf(
    <CardPdfDocument card={card} diagramUrl={diagramUrl} contentVersion={contentVersion} language={language} />,
  ).toBlob();
  const filename = `${slug(card.title ?? "scheda")}.pdf`;
  if (window.__TAURI_INTERNALS__) {
    const [{ save }, { writeFile }] = await Promise.all([
      import("@tauri-apps/plugin-dialog"),
      import("@tauri-apps/plugin-fs"),
    ]);
    const destination = await save({ defaultPath: filename, filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (destination) {
      await writeFile(destination, new Uint8Array(await blob.arrayBuffer()));
    }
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
  it: { documentTitle: "Scheda ABC Volley Studio", trainingCard: "Scheda di allenamento", untitled: "Scheda senza titolo", objectives: "Obiettivi", organisation: "Organizzazione", execution: "Svolgimento", rules: "Regole", constraints: "Vincoli", timing: "Tempi e rotazioni", minutes: "minuti", missing: "Dato non disponibile — richiede revisione", source: "Fonte", catalog: "Catalogo", attribution: "Autore e contenuti originali", createdInApp: "Creata nell’app" },
  en: { documentTitle: "ABC Volley Studio card", trainingCard: "Training card", untitled: "Untitled card", objectives: "Objectives", organisation: "Organisation", execution: "Execution", rules: "Rules", constraints: "Constraints", timing: "Timing and rotations", minutes: "minutes", missing: "Data unavailable — review required", source: "Source", catalog: "Catalog", attribution: "Original author and content", createdInApp: "Created in the app" },
  zh: { documentTitle: "ABC Volley Studio 卡片", trainingCard: "训练卡片", untitled: "无标题卡片", objectives: "目标", organisation: "组织方式", execution: "执行方式", rules: "规则", constraints: "限制", timing: "时间与轮转", minutes: "分钟", missing: "数据不可用 — 需要审核", source: "来源", catalog: "目录", attribution: "原作者与内容", createdInApp: "在应用中创建" },
} as const;

function sourceLabel(card: TrainingCard, createdInApp: string) {
  return card.sourceLocator.kind === "workbook"
    ? `${card.sourceLocator.sheetName} · ${card.sourceLocator.cellRange}`
    : createdInApp;
}

function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
