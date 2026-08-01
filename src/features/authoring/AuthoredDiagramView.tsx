import { useId } from "react";
import type { AuthoredDiagram, AuthoringWidget } from "../../domain/model";

export function AuthoredDiagramView({
  diagram,
  className,
  title,
}: {
  diagram: AuthoredDiagram;
  className?: string;
  title?: string;
}) {
  const markerId = `arrow-${useId().replaceAll(":", "")}`;
  return <AuthoredDiagramSvg diagram={diagram} className={className} title={title} markerId={markerId} />;
}

export function AuthoredDiagramSvg({
  diagram,
  className,
  title,
  markerId = "abc-authoring-arrow",
}: {
  diagram: AuthoredDiagram;
  className?: string;
  title?: string;
  markerId?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${diagram.width} ${diagram.height}`}
      role={title ? "img" : undefined}
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <marker id={markerId} markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L0,6 L9,3 z" fill="context-stroke" />
        </marker>
      </defs>
      <rect width={diagram.width} height={diagram.height} fill={diagram.backgroundColor} />
      {diagram.widgets.map((widget) => <DiagramWidgetShape key={widget.widgetId} widget={widget} markerId={markerId} />)}
    </svg>
  );
}

export function DiagramWidgetShape({ widget, markerId }: { widget: AuthoringWidget; markerId: string }) {
  const transform = `translate(${widget.x} ${widget.y}) rotate(${widget.rotation} ${widget.width / 2} ${widget.height / 2})`;
  const common = { stroke: widget.color, strokeWidth: 3, vectorEffect: "non-scaling-stroke" as const };
  const label = widget.label;

  return (
    <g transform={transform}>
      {widget.kind === "fullCourt" && <Court width={widget.width} height={widget.height} half={false} color={widget.color} fill={widget.fillColor} />}
      {widget.kind === "halfCourt" && <Court width={widget.width} height={widget.height} half color={widget.color} fill={widget.fillColor} />}
      {widget.kind === "doubleCourt" && (
        <g>
          <Court width={widget.width * 0.46} height={widget.height} half={false} color={widget.color} fill={widget.fillColor} />
          <g transform={`translate(${widget.width * 0.54} 0)`}><Court width={widget.width * 0.46} height={widget.height} half={false} color={widget.color} fill={widget.fillColor} /></g>
        </g>
      )}
      {widget.kind === "net" && <line x1={widget.width / 2} y1="0" x2={widget.width / 2} y2={widget.height} {...common} strokeWidth={6} />}
      {widget.kind === "player" && (
        <g>
          <circle cx={widget.width / 2} cy={widget.height / 2} r={Math.min(widget.width, widget.height) * 0.42} fill={widget.fillColor} {...common} />
          <text x={widget.width / 2} y={widget.height / 2} dominantBaseline="central" textAnchor="middle" fill={widget.color} fontSize={Math.min(widget.width, widget.height) * 0.36} fontWeight="700">{label || "1"}</text>
        </g>
      )}
      {widget.kind === "coach" && (
        <g>
          <circle cx={widget.width / 2} cy={widget.height * 0.28} r={widget.height * 0.2} fill={widget.fillColor} {...common} />
          <path d={`M${widget.width * 0.18} ${widget.height} Q${widget.width * 0.5} ${widget.height * 0.48} ${widget.width * 0.82} ${widget.height}`} fill={widget.fillColor} {...common} />
          <text x={widget.width / 2} y={widget.height * 0.82} textAnchor="middle" fill={widget.color} fontSize={widget.height * 0.2} fontWeight="700">{label || "C"}</text>
        </g>
      )}
      {widget.kind === "ball" && (
        <g>
          <circle cx={widget.width / 2} cy={widget.height / 2} r={Math.min(widget.width, widget.height) * 0.44} fill={widget.fillColor} {...common} />
          <path d={`M${widget.width * .15} ${widget.height * .45} Q${widget.width * .5} ${widget.height * .3} ${widget.width * .82} ${widget.height * .48} M${widget.width * .47} ${widget.height * .08} Q${widget.width * .38} ${widget.height * .5} ${widget.width * .58} ${widget.height * .9}`} fill="none" {...common} strokeWidth={1.5} />
        </g>
      )}
      {widget.kind === "cone" && <path d={`M${widget.width / 2} 2 L${widget.width - 2} ${widget.height - 3} L2 ${widget.height - 3} Z`} fill={widget.fillColor} {...common} />}
      {widget.kind === "ballCart" && (
        <g>
          <rect x="2" y={widget.height * .2} width={widget.width - 4} height={widget.height * .58} rx="4" fill={widget.fillColor} {...common} />
          {[.22, .5, .78].map((x) => <circle key={x} cx={widget.width * x} cy={widget.height * .43} r={widget.height * .11} fill="#fff7cc" stroke={widget.color} />)}
          <circle cx={widget.width * .22} cy={widget.height * .9} r={widget.height * .08} fill={widget.color} />
          <circle cx={widget.width * .78} cy={widget.height * .9} r={widget.height * .08} fill={widget.color} />
        </g>
      )}
      {widget.kind === "targetZone" && <rect width={widget.width} height={widget.height} fill={widget.fillColor} fillOpacity="0.55" {...common} />}
      {widget.kind === "line" && <line x1="0" y1={widget.height / 2} x2={widget.width} y2={widget.height / 2} {...common} />}
      {(widget.kind === "arrow" || widget.kind === "dashedArrow") && <line x1="0" y1={widget.height / 2} x2={widget.width - 8} y2={widget.height / 2} {...common} strokeDasharray={widget.kind === "dashedArrow" ? "10 8" : undefined} markerEnd={`url(#${markerId})`} />}
      {widget.kind === "curvedArrow" && <path d={`M2 ${widget.height - 4} Q${widget.width / 2} ${-widget.height * .25} ${widget.width - 8} ${widget.height - 4}`} fill="none" {...common} markerEnd={`url(#${markerId})`} />}
      {widget.kind === "text" && <text x="0" y={widget.height * .72} fill={widget.color} fontSize={Math.max(14, widget.height * .7)} fontFamily="Inter, sans-serif">{label || "Testo"}</text>}
      {widget.kind === "callout" && (
        <g>
          <rect width={widget.width} height={widget.height * .82} rx="18" fill={widget.fillColor} {...common} />
          <path d={`M${widget.width * .3} ${widget.height * .78} L${widget.width * .38} ${widget.height} L${widget.width * .52} ${widget.height * .78}`} fill={widget.fillColor} {...common} />
          <text x={widget.width / 2} y={widget.height * .42} dominantBaseline="central" textAnchor="middle" fill={widget.color} fontSize={Math.max(12, widget.height * .18)}>{label || "Intenzione"}</text>
        </g>
      )}
      {widget.kind === "rotationTable" && <RotationTable widget={widget} />}
      {widget.kind === "rectangle" && <rect width={widget.width} height={widget.height} rx="3" fill={widget.fillColor} fillOpacity="0.35" {...common} />}
      {widget.kind === "ellipse" && <ellipse cx={widget.width / 2} cy={widget.height / 2} rx={widget.width / 2 - 2} ry={widget.height / 2 - 2} fill={widget.fillColor} fillOpacity="0.35" {...common} />}
      {widget.kind === "bracket" && <path d={`M${widget.width} 2 H${widget.width * .55} Q${widget.width * .18} 2 ${widget.width * .18} ${widget.height * .25} V${widget.height * .4} Q${widget.width * .18} ${widget.height / 2} 2 ${widget.height / 2} Q${widget.width * .18} ${widget.height / 2} ${widget.width * .18} ${widget.height * .6} V${widget.height * .75} Q${widget.width * .18} ${widget.height - 2} ${widget.width * .55} ${widget.height - 2} H${widget.width}`} fill="none" {...common} />}
      {widget.kind === "freehand" && <polyline points={(widget.points ?? []).map((point) => `${point.x},${point.y}`).join(" ")} fill="none" {...common} strokeLinecap="round" strokeLinejoin="round" />}
      {widget.kind === "image" && widget.imageDataUrl && <image href={widget.imageDataUrl} width={widget.width} height={widget.height} preserveAspectRatio="xMidYMid meet" />}
    </g>
  );
}

function Court({ width, height, half, color, fill }: { width: number; height: number; half: boolean; color: string; fill: string }) {
  return (
    <g stroke={color} fill="none" strokeWidth="3" vectorEffect="non-scaling-stroke">
      <rect width={width} height={height} fill={fill} />
      {!half && <line x1={width / 2} y1="0" x2={width / 2} y2={height} strokeWidth="6" />}
      {!half && <line x1={width * .33} y1="0" x2={width * .33} y2={height} strokeDasharray="9 7" />}
      {!half && <line x1={width * .67} y1="0" x2={width * .67} y2={height} strokeDasharray="9 7" />}
      {half && <line x1={width * .33} y1="0" x2={width * .33} y2={height} strokeDasharray="9 7" />}
      <line x1="0" y1={height / 2} x2={width} y2={height / 2} strokeOpacity=".18" />
    </g>
  );
}

function RotationTable({ widget }: { widget: AuthoringWidget }) {
  const columns = 4;
  const rows = 2;
  return (
    <g stroke={widget.color} fill={widget.fillColor} strokeWidth="2">
      <rect width={widget.width} height={widget.height} />
      {Array.from({ length: columns - 1 }, (_, index) => <line key={`c${index}`} x1={widget.width * (index + 1) / columns} y1="0" x2={widget.width * (index + 1) / columns} y2={widget.height} />)}
      <line x1="0" y1={widget.height / rows} x2={widget.width} y2={widget.height / rows} />
      <text x={widget.width / 2} y={widget.height * .3} textAnchor="middle" fill={widget.color} stroke="none" fontSize={widget.height * .22} fontWeight="700">{widget.label || "Rotazioni"}</text>
    </g>
  );
}
