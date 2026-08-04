import {
  ArrowDownToLine,
  ArrowUpToLine,
  Copy,
  ImagePlus,
  LayoutTemplate,
  MousePointer2,
  Pencil,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";
import { useTranslation } from "react-i18next";
import { useServices } from "../../app/services";
import type { AuthoredDiagram, AuthoringWidget, AuthoringWidgetKind, TrainingCard } from "../../domain/model";
import { DiagramWidgetShape } from "./AuthoredDiagramView";
import { TEMPLATES, type DiagramTemplate } from "./templates";
import { downscaleImage } from "./imageUtils";

type EditorMode = "select" | "draw";

const palette: Array<{ group: "courts" | "people" | "paths" | "annotations"; kinds: AuthoringWidgetKind[] }> = [
  { group: "courts", kinds: ["fullCourt", "halfCourt", "doubleCourt", "net", "targetZone"] },
  { group: "people", kinds: ["player", "coach", "ball", "cone", "ballCart"] },
  { group: "paths", kinds: ["line", "arrow", "dashedArrow", "curvedArrow", "freehand"] },
  { group: "annotations", kinds: ["text", "callout", "rotationTable", "rectangle", "ellipse", "bracket", "image"] },
];

const initialDiagram: AuthoredDiagram = {
  schemaVersion: "1.0.0",
  width: 1000,
  height: 620,
  backgroundColor: "#fffdf8",
  widgets: [createWidget("fullCourt", 140, 110)],
};

export function AuthoringPage() {
  const { t } = useTranslation();
  const { user } = useServices();
  const { cardId } = useParams();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ widgetId: string; offsetX: number; offsetY: number } | null>(null);
  const drawingRef = useRef<string | null>(null);
  const [mode, setMode] = useState<EditorMode>("select");
  const [diagram, setDiagram] = useState<AuthoredDiagram>(() => structuredClone(initialDiagram));
  const [selectedId, setSelectedId] = useState<string | null>(diagram.widgets[0]?.widgetId ?? null);
  const [title, setTitle] = useState("");
  const [objectives, setObjectives] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [execution, setExecution] = useState("");
  const [rules, setRules] = useState("");
  const [duration, setDuration] = useState("");
  const [saving, setSaving] = useState(false);
  const [existingCard, setExistingCard] = useState<TrainingCard | null>(null);
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const templateMenuRef = useRef<HTMLDivElement>(null);
  const selected = diagram.widgets.find((widget) => widget.widgetId === selectedId) ?? null;

  useEffect(() => {
    if (!isTemplateMenuOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!templateMenuRef.current?.contains(event.target as Node)) setIsTemplateMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isTemplateMenuOpen]);

  useEffect(() => {
    if (!cardId) return;
    let active = true;
    void user.getUserCard(cardId).then((card) => {
      if (!active || !card?.authoredDiagram) return;
      setExistingCard(card);
      setTitle(card.title ?? "");
      setObjectives(card.objectives?.join("\n") ?? "");
      setOrganisation(card.organisation ?? "");
      setExecution(card.execution ?? "");
      setRules([...(card.rules ?? []), ...(card.constraints ?? [])].join("\n"));
      setDuration(card.timing?.durationMinutes?.toString() ?? "");
      setDiagram(structuredClone(card.authoredDiagram));
      setSelectedId(card.authoredDiagram.widgets[0]?.widgetId ?? null);
    });
    return () => { active = false; };
  }, [cardId, user]);

  function addWidget(kind: AuthoringWidgetKind, imageDataUrl: string | null = null) {
    if (kind === "freehand") {
      setMode("draw");
      return;
    }
    if (kind === "image" && !imageDataUrl) return;
    const widget = createWidget(kind, 390 + (diagram.widgets.length % 5) * 14, 245 + (diagram.widgets.length % 4) * 12);
    widget.imageDataUrl = imageDataUrl;
    setDiagram((current) => ({ ...current, widgets: [...current.widgets, widget] }));
    setSelectedId(widget.widgetId);
    setMode("select");
  }

  function updateSelected(patch: Partial<AuthoringWidget>) {
    if (!selectedId) return;
    setDiagram((current) => ({
      ...current,
      widgets: current.widgets.map((widget) => widget.widgetId === selectedId ? { ...widget, ...patch } : widget),
    }));
  }

  function removeSelected() {
    if (!selectedId) return;
    setDiagram((current) => ({ ...current, widgets: current.widgets.filter((widget) => widget.widgetId !== selectedId) }));
    setSelectedId(null);
  }

  function duplicateSelected() {
    if (!selected) return;
    const copy = { ...structuredClone(selected), widgetId: uuidv4(), x: selected.x + 24, y: selected.y + 24 };
    setDiagram((current) => ({ ...current, widgets: [...current.widgets, copy] }));
    setSelectedId(copy.widgetId);
  }

  function moveLayer(direction: "front" | "back") {
    if (!selectedId) return;
    setDiagram((current) => {
      const widget = current.widgets.find((candidate) => candidate.widgetId === selectedId);
      if (!widget) return current;
      const rest = current.widgets.filter((candidate) => candidate.widgetId !== selectedId);
      return { ...current, widgets: direction === "front" ? [...rest, widget] : [widget, ...rest] };
    });
  }

  function canvasPoint(event: ReactPointerEvent<SVGSVGElement>) {
    const bounds = svgRef.current?.getBoundingClientRect();
    if (!bounds) return { x: 0, y: 0 };
    return {
      x: (event.clientX - bounds.left) * diagram.width / bounds.width,
      y: (event.clientY - bounds.top) * diagram.height / bounds.height,
    };
  }

  function handlePointerDown(event: ReactPointerEvent<SVGSVGElement>) {
    const point = canvasPoint(event);
    if (mode === "draw") {
      const widget = createWidget("freehand", point.x, point.y);
      widget.width = 1;
      widget.height = 1;
      widget.points = [{ x: 0, y: 0 }];
      drawingRef.current = widget.widgetId;
      setDiagram((current) => ({ ...current, widgets: [...current.widgets, widget] }));
      setSelectedId(widget.widgetId);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    const element = (event.target as Element).closest<SVGGElement>("[data-widget-id]");
    const widgetId = element?.dataset.widgetId ?? null;
    setSelectedId(widgetId);
    if (!widgetId) return;
    const widget = diagram.widgets.find((candidate) => candidate.widgetId === widgetId);
    if (!widget) return;
    dragRef.current = { widgetId, offsetX: point.x - widget.x, offsetY: point.y - widget.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: ReactPointerEvent<SVGSVGElement>) {
    const point = canvasPoint(event);
    if (drawingRef.current) {
      const widgetId = drawingRef.current;
      setDiagram((current) => ({
        ...current,
        widgets: current.widgets.map((widget) => widget.widgetId === widgetId ? {
          ...widget,
          width: Math.max(widget.width, point.x - widget.x, 1),
          height: Math.max(widget.height, point.y - widget.y, 1),
          points: [...(widget.points ?? []), { x: point.x - widget.x, y: point.y - widget.y }],
        } : widget),
      }));
      return;
    }
    if (!dragRef.current) return;
    const drag = dragRef.current;
    setDiagram((current) => ({
      ...current,
      widgets: current.widgets.map((widget) => widget.widgetId === drag.widgetId ? {
        ...widget,
        x: clamp(point.x - drag.offsetX, 0, diagram.width - widget.width),
        y: clamp(point.y - drag.offsetY, 0, diagram.height - widget.height),
      } : widget),
    }));
  }

  function handlePointerUp(event: ReactPointerEvent<SVGSVGElement>) {
    dragRef.current = null;
    if (drawingRef.current) {
      drawingRef.current = null;
      setMode("select");
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void downscaleImage(file).then((dataUrl) => addWidget("image", dataUrl));
  }

  function applyTemplate(template: DiagramTemplate) {
    if (!window.confirm(t("authoring.templates.confirmReplace"))) return;
    const cloned = structuredClone(template.diagram);
    cloned.widgets = cloned.widgets.map((widget) => ({ ...widget, widgetId: uuidv4() }));
    setDiagram(cloned);
    setSelectedId(cloned.widgets[0]?.widgetId ?? null);
    setMode("select");
    setIsTemplateMenuOpen(false);
  }

  function handleBackgroundImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void downscaleImage(file).then((dataUrl) => {
      const background = createWidget("image", 0, 0);
      background.width = diagram.width;
      background.height = diagram.height;
      background.imageDataUrl = dataUrl;
      background.label = file.name;
      setDiagram((current) => ({ ...current, widgets: [background, ...current.widgets] }));
      setSelectedId(background.widgetId);
      setIsTemplateMenuOpen(false);
    });
  }

  async function saveCard() {
    if (!title.trim()) return;
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const card: TrainingCard = {
        ...(existingCard ?? {} as TrainingCard),
        cardId: existingCard?.cardId ?? uuidv4(),
        title: title.trim(),
        description: null,
        proposalTypeTermId: null,
        abcPhaseTermId: null,
        objectives: splitLines(objectives),
        organisation: organisation.trim() || null,
        execution: execution.trim() || null,
        rules: splitLines(rules),
        constraints: null,
        timing: { durationMinutes: duration ? Number(duration) : null, workPattern: null, legacyValue: null },
        rotations: null,
        participants: null,
        roles: null,
        tagAssignments: [],
        mediaAssetIds: [],
        attributions: [{ contributorId: "local-user", role: "author" }],
        sourceDocumentId: "user-authoring",
        sourceLocator: existingCard?.sourceLocator.kind === "user"
          ? existingCard.sourceLocator
          : { kind: "user", sourceDocumentId: "user-authoring", createdAt: now },
        originalImportedValues: [],
        fieldReview: {
          title: { state: "known", note: null },
          objectives: { state: objectives.trim() ? "known" : "unknown", note: null },
          organisation: { state: organisation.trim() ? "known" : "unknown", note: null },
          execution: { state: execution.trim() ? "known" : "unknown", note: null },
        },
        reviewStatus: "approved",
        currentRevisionId: null,
        authoredDiagram: structuredClone(diagram),
      };
      await user.saveUserCard(card);
      await queryClient.invalidateQueries({ queryKey: ["cards"] });
      navigate(`/cards/${card.cardId}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="page authoring-page">
      <header className="page-header authoring-header">
        <div>
          <p className="eyebrow">{t("authoring.eyebrow")}</p>
          <h1>{t(existingCard ? "authoring.editTitle" : "authoring.title")}</h1>
          <p className="page-intro">{t("authoring.intro")}</p>
        </div>
        <button type="button" className="button button--primary" disabled={!title.trim() || saving} onClick={saveCard}>
          <Save size={17} /> {saving ? t("authoring.saving") : t("authoring.save")}
        </button>
      </header>

      <section className="authoring-meta panel">
        <label><span>{t("authoring.fields.title")}</span><input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
        <label><span>{t("authoring.fields.duration")}</span><input type="number" min="0" value={duration} onChange={(event) => setDuration(event.target.value)} /></label>
        <label><span>{t("authoring.fields.objectives")}</span><textarea value={objectives} onChange={(event) => setObjectives(event.target.value)} /></label>
        <label><span>{t("authoring.fields.organisation")}</span><textarea value={organisation} onChange={(event) => setOrganisation(event.target.value)} /></label>
        <label><span>{t("authoring.fields.execution")}</span><textarea value={execution} onChange={(event) => setExecution(event.target.value)} /></label>
        <label><span>{t("authoring.fields.rules")}</span><textarea value={rules} onChange={(event) => setRules(event.target.value)} /></label>
      </section>

      <div className="authoring-workspace">
        <aside className="authoring-palette panel">
          <div className="authoring-mode-switch">
            <button className={mode === "select" ? "is-active" : ""} type="button" onClick={() => setMode("select")}><MousePointer2 size={16} /> {t("authoring.select")}</button>
            <button className={mode === "draw" ? "is-active" : ""} type="button" onClick={() => setMode("draw")}><Pencil size={16} /> {t("authoring.draw")}</button>
          </div>
          {palette.map((section) => (
            <section key={section.group}>
              <h2>{t(`authoring.groups.${section.group}`)}</h2>
              <div className="widget-palette-grid">
                {section.kinds.map((kind) => kind === "image" ? (
                  <label key={kind} className="widget-button" tabIndex={0}>
                    <ImagePlus size={19} /><span>{widgetLabel(kind, t)}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleImage} />
                  </label>
                ) : (
                  <button key={kind} type="button" className="widget-button" onClick={() => addWidget(kind)}>
                    <WidgetGlyph kind={kind} /><span>{widgetLabel(kind, t)}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </aside>

        <section className={`authoring-canvas-panel panel ${mode === "draw" ? "is-drawing" : ""}`}>
          <div className="canvas-toolbar">
            <span>{t("authoring.canvas")}</span>
            <div className="template-menu" ref={templateMenuRef}>
              <button type="button" className="button" onClick={() => setIsTemplateMenuOpen((open) => !open)}>
                <LayoutTemplate size={16} /> {t("authoring.templates.button")}
              </button>
              {isTemplateMenuOpen && (
                <div className="template-menu-panel" role="menu">
                  <p className="template-menu-heading">{t("authoring.templates.presetsHeading")}</p>
                  {TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      role="menuitem"
                      className="template-menu-item"
                      onClick={() => applyTemplate(template)}
                    >
                      {t(`authoring.templates.items.${template.id}.name`)}
                    </button>
                  ))}
                  <hr />
                  <label className="template-menu-item" role="menuitem" tabIndex={0}>
                    <ImagePlus size={16} /> {t("authoring.templates.importBackground")}
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleBackgroundImage} />
                  </label>
                </div>
              )}
            </div>
            <label>{t("authoring.background")} <input type="color" value={diagram.backgroundColor} onChange={(event) => setDiagram((current) => ({ ...current, backgroundColor: event.target.value }))} /></label>
          </div>
          <svg
            ref={svgRef}
            className="authoring-canvas"
            viewBox={`0 0 ${diagram.width} ${diagram.height}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <defs>
              <marker id="authoring-editor-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="context-stroke" /></marker>
              <pattern id="authoring-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#dfe4df" strokeWidth="1" /></pattern>
            </defs>
            <rect width={diagram.width} height={diagram.height} fill={diagram.backgroundColor} />
            <rect width={diagram.width} height={diagram.height} fill="url(#authoring-grid)" />
            {diagram.widgets.map((widget) => (
              <g key={widget.widgetId} data-widget-id={widget.widgetId} className={widget.widgetId === selectedId ? "is-selected" : ""}>
                <DiagramWidgetShape widget={widget} markerId="authoring-editor-arrow" />
                {widget.widgetId === selectedId && (
                  <rect x={widget.x - 5} y={widget.y - 5} width={widget.width + 10} height={widget.height + 10} fill="none" stroke="#d65d34" strokeWidth="3" strokeDasharray="9 6" pointerEvents="none" />
                )}
              </g>
            ))}
          </svg>
          {mode === "draw" && <p className="canvas-hint">{t("authoring.drawHint")}</p>}
        </section>

        <aside className="authoring-properties panel">
          <h2>{t("authoring.properties")}</h2>
          {!selected ? <p className="muted-copy">{t("authoring.noSelection")}</p> : (
            <>
              <strong>{widgetLabel(selected.kind, t)}</strong>
              <div className="object-actions">
                <button type="button" onClick={duplicateSelected} aria-label={t("authoring.duplicate")}><Copy size={16} /></button>
                <button type="button" onClick={() => moveLayer("front")} aria-label={t("authoring.front")}><ArrowUpToLine size={16} /></button>
                <button type="button" onClick={() => moveLayer("back")} aria-label={t("authoring.back")}><ArrowDownToLine size={16} /></button>
                <button type="button" onClick={removeSelected} aria-label={t("authoring.delete")}><Trash2 size={16} /></button>
              </div>
              <label><span>{t("authoring.label")}</span><input value={selected.label} onChange={(event) => updateSelected({ label: event.target.value })} /></label>
              <div className="property-grid">
                <NumberProperty label="X" value={selected.x} onChange={(x) => updateSelected({ x })} />
                <NumberProperty label="Y" value={selected.y} onChange={(y) => updateSelected({ y })} />
                <NumberProperty label={t("authoring.width")} value={selected.width} min={1} onChange={(width) => updateSelected({ width })} />
                <NumberProperty label={t("authoring.height")} value={selected.height} min={1} onChange={(height) => updateSelected({ height })} />
                <NumberProperty label={t("authoring.rotation")} value={selected.rotation} onChange={(rotation) => updateSelected({ rotation })} />
              </div>
              <div className="color-properties">
                <label><span>{t("authoring.stroke")}</span><input type="color" value={selected.color} onChange={(event) => updateSelected({ color: event.target.value })} /></label>
                <label><span>{t("authoring.fill")}</span><input type="color" value={selected.fillColor} onChange={(event) => updateSelected({ fillColor: event.target.value })} /></label>
              </div>
            </>
          )}
          <p className="temporary-note">{t("authoring.temporary")}</p>
        </aside>
      </div>
    </main>
  );
}

function NumberProperty({ label, value, min, onChange }: { label: string; value: number; min?: number; onChange: (value: number) => void }) {
  return <label><span>{label}</span><input type="number" min={min} value={Math.round(value)} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}

function WidgetGlyph({ kind }: { kind: AuthoringWidgetKind }) {
  if (kind === "player") return <span className="widget-glyph widget-glyph--player">1</span>;
  if (kind === "ball") return <span className="widget-glyph widget-glyph--ball">◉</span>;
  if (kind === "cone") return <span className="widget-glyph">▲</span>;
  if (kind === "arrow" || kind === "dashedArrow" || kind === "curvedArrow") return <span className="widget-glyph">→</span>;
  if (kind === "text") return <span className="widget-glyph">T</span>;
  return <span className="widget-glyph">▧</span>;
}

function widgetLabel(kind: AuthoringWidgetKind, translate: (key: string) => string) {
  if (kind === "curvedArrow") return translate("authoring.curvedArrow");
  if (kind === "bracket") return translate("authoring.bracket");
  return translate(`authoring.widgets.${kind}`);
}

function createWidget(kind: AuthoringWidgetKind, x: number, y: number): AuthoringWidget {
  const dimensions: Partial<Record<AuthoringWidgetKind, [number, number]>> = {
    fullCourt: [720, 400], halfCourt: [350, 400], doubleCourt: [800, 340], net: [30, 410], player: [56, 56], coach: [62, 82], ball: [38, 38], cone: [38, 48], ballCart: [80, 70], targetZone: [180, 150], line: [180, 20], arrow: [190, 24], dashedArrow: [190, 24], curvedArrow: [190, 100], text: [220, 34], callout: [230, 100], rotationTable: [330, 120], rectangle: [180, 120], ellipse: [160, 100], bracket: [70, 180], freehand: [1, 1], image: [220, 160],
  };
  const [width, height] = dimensions[kind] ?? [100, 100];
  const courtKind = kind === "fullCourt" || kind === "halfCourt" || kind === "doubleCourt";
  return {
    widgetId: uuidv4(), kind, x, y, width, height, rotation: 0, label: "",
    color: "#173b3a",
    fillColor: courtKind ? "#e4e5e1" : kind === "targetZone" ? "#e89a62" : "#d9ed6f",
    points: kind === "freehand" ? [] : null,
    imageDataUrl: null,
  };
}

function splitLines(value: string) {
  const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines.length ? lines : null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
