import type {
  ContentManifest,
  ContentPackage,
  Contributor,
  MediaAsset,
  MethodologyConcept,
  SourceDocument,
  Taxonomy,
  TrainingCard,
} from "../../domain/model";
import { contentPackageSchema } from "../../domain/schemas";

const CONTENT_BASE = `${import.meta.env.BASE_URL}content/${__ABC_CONTENT_VERSION__}`;

export async function loadContentPackage(baseUrl = CONTENT_BASE): Promise<ContentPackage> {
  const manifest = await getJson<ContentManifest>(`${baseUrl}/manifest.json`);
  ensureCompatibleSchema(manifest.schemaVersion);

  const [sources, contributors, taxonomy, concepts, cardIndex, assetIndex] = await Promise.all([
    getJson<SourceDocument[]>(`${baseUrl}/${componentPath(manifest, "sources")}`),
    getJson<Contributor[]>(`${baseUrl}/${componentPath(manifest, "contributors")}`),
    getJson<Taxonomy>(`${baseUrl}/${componentPath(manifest, "taxonomy")}`),
    getJson<{ schemaVersion: string; concepts: MethodologyConcept[] }>(
      `${baseUrl}/${componentPath(manifest, "methodology")}`,
    ),
    getJson<{ schemaVersion: string; cards: Array<{ detailPath: string }> }>(
      `${baseUrl}/${componentPath(manifest, "cardIndex")}`,
    ),
    getJson<{ schemaVersion: string; assets: MediaAsset[] }>(
      `${baseUrl}/${componentPath(manifest, "assetIndex")}`,
    ),
  ]);

  const cards = await Promise.all(
    cardIndex.cards.map((entry) => getJson<TrainingCard>(`${baseUrl}/${entry.detailPath}`)),
  );

  return contentPackageSchema.parse({
    manifest,
    sources,
    contributors,
    taxonomy,
    concepts: concepts.concepts,
    cards,
    assets: assetIndex.assets,
  });
}

function componentPath(manifest: ContentManifest, component: string): string {
  const entry = manifest.components[component];
  if (!entry) throw new Error(`Componente richiesto assente: ${component}`);
  return entry.path;
}

function ensureCompatibleSchema(schemaVersion: string) {
  if (schemaVersion.split(".")[0] !== "1") {
    throw new Error(`Schema del catalogo non supportato: ${schemaVersion}`);
  }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Impossibile caricare ${url} (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function contentAssetUrl(path: string): string {
  return `${CONTENT_BASE}/${path}`;
}
