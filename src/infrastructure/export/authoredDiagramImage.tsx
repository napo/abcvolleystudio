import { renderToStaticMarkup } from "react-dom/server";
import type { AuthoredDiagram } from "../../domain/model";
import { AuthoredDiagramSvg } from "../../features/authoring/AuthoredDiagramView";

export async function authoredDiagramToPng(diagram: AuthoredDiagram): Promise<string> {
  const markup = renderToStaticMarkup(<AuthoredDiagramSvg diagram={diagram} markerId="abc-export-arrow" />);
  const svg = new Blob([markup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svg);
  try {
    const image = await loadImage(url);
    const canvas = document.createElement("canvas");
    canvas.width = diagram.width;
    canvas.height = diagram.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D unavailable");
    context.drawImage(image, 0, 0, diagram.width, diagram.height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Unable to render authored diagram"));
    image.src = source;
  });
}
