import type { AuthoredDiagram, AuthoringWidget, AuthoringWidgetKind } from "../../domain/model";

export interface DiagramTemplate {
  id: string;
  diagram: AuthoredDiagram;
}

function widget(
  kind: AuthoringWidgetKind,
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Partial<AuthoringWidget> = {},
): AuthoringWidget {
  const courtKind = kind === "fullCourt" || kind === "halfCourt" || kind === "doubleCourt";
  return {
    widgetId: "",
    kind,
    x,
    y,
    width,
    height,
    rotation: 0,
    label: "",
    color: "#173b3a",
    fillColor: courtKind ? "#e4e5e1" : kind === "targetZone" ? "#e89a62" : "#d9ed6f",
    points: kind === "freehand" ? [] : null,
    imageDataUrl: null,
    ...overrides,
  };
}

export const TEMPLATES: DiagramTemplate[] = [
  {
    id: "halfCourtAttack",
    diagram: {
      schemaVersion: "1.0.0",
      width: 1000,
      height: 620,
      backgroundColor: "#fffdf8",
      widgets: [
        widget("halfCourt", 290, 100, 350, 400),
        widget("net", 260, 100, 30, 400),
        widget("targetZone", 560, 130, 130, 110, { label: "Bersaglio" }),
        widget("player", 340, 420, 50, 50, { label: "4" }),
        widget("player", 460, 420, 50, 50, { label: "P" }),
        widget("ball", 430, 390, 28, 28),
        widget("dashedArrow", 340, 340, 170, 30, { rotation: -25 }),
        widget("arrow", 470, 250, 170, 24, { rotation: 25 }),
        widget("text", 560, 245, 130, 30, { label: "Zona 1" }),
      ],
    },
  },
  {
    id: "fullCourtRotations",
    diagram: {
      schemaVersion: "1.0.0",
      width: 1000,
      height: 620,
      backgroundColor: "#fffdf8",
      widgets: [
        widget("fullCourt", 90, 90, 560, 380, {}),
        widget("text", 90, 60, 300, 26, { label: "Rotazione base" }),
        widget("rotationTable", 690, 90, 280, 130, { label: "Rotazione 1" }),
        widget("player", 150, 110, 44, 44, { label: "4" }),
        widget("player", 330, 110, 44, 44, { label: "3" }),
        widget("player", 500, 110, 44, 44, { label: "2" }),
        widget("player", 150, 380, 44, 44, { label: "5" }),
        widget("player", 330, 380, 44, 44, { label: "6" }),
        widget("player", 500, 380, 44, 44, { label: "1" }),
      ],
    },
  },
  {
    id: "doubleCourtPairs",
    diagram: {
      schemaVersion: "1.0.0",
      width: 1000,
      height: 620,
      backgroundColor: "#fffdf8",
      widgets: [
        widget("doubleCourt", 60, 90, 880, 380, {}),
        widget("player", 200, 250, 46, 46, { label: "A" }),
        widget("player", 760, 250, 46, 46, { label: "B" }),
        widget("ball", 470, 260, 30, 30),
        widget("arrow", 250, 265, 500, 24),
        widget("text", 380, 500, 260, 30, { label: "Passaggio a coppie" }),
      ],
    },
  },
  {
    id: "attackRepetitions",
    diagram: {
      schemaVersion: "1.0.0",
      width: 1000,
      height: 620,
      backgroundColor: "#fffdf8",
      widgets: [
        widget("fullCourt", 140, 110, 720, 400, {}),
        widget("ballCart", 200, 460, 90, 76),
        widget("cone", 420, 470, 40, 50),
        widget("cone", 520, 470, 40, 50),
        widget("coach", 260, 420, 50, 70, { label: "C" }),
        widget("player", 430, 430, 48, 48, { label: "H" }),
        widget("targetZone", 760, 160, 90, 90),
        widget("dashedArrow", 290, 420, 140, 20, { rotation: -10 }),
        widget("arrow", 470, 350, 280, 24, { rotation: -15 }),
      ],
    },
  },
];
