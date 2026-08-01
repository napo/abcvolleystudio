import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const supportedLanguages = ["it", "en"] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

const it = {
  appName: "ABC Volley Studio",
  release: { eyebrow: "Knowledge base · Catalogo completo", cardCount: "schede nel catalogo", short: "Catalogo" },
  nav: { catalog: "Catalogo", sessions: "Allenamento", authoring: "Crea scheda", methodology: "Metodo ABC", review: "Revisione", settings: "Impostazioni", primary: "Navigazione principale", mobile: "Navigazione mobile" },
  language: { label: "Lingua", it: "Italiano", en: "English" },
  status: { online: "Pronto offline", offline: "Offline", catalog: "Catalogo {{version}}" },
  boot: { unavailable: "Catalogo non disponibile", openFailed: "Non è stato possibile aprire il knowledge package.", userSafe: "I contenuti utente non sono stati modificati.", loading: "Caricamento del catalogo offline…" },
  common: { pilot: "Catalogo completo", unknown: "Dato non disponibile — richiede revisione.", untitled: "Scheda senza titolo", noPreview: "Anteprima non disponibile", minutes: "min", source: "Fonte", sheet: "Foglio", range: "Intervallo", version: "Versione", confirm: "Conferma", reject: "Rifiuta" },
  reviewStatus: { pending: "Da revisionare", inReview: "In revisione", approved: "Approvata", needsReview: "Da ricontrollare", rejected: "Rifiutata" },
  catalog: {
    eyebrow: "Knowledge base · Catalogo completo", title: "Schede per allenare\ncon intenzione.", intro: "Esplora le proposte, confronta la fonte e costruisci il tuo allenamento.", count: "schede nel catalogo", toolbar: "Ricerca e filtri", searchLabel: "Cerca nel catalogo", searchPlaceholder: "Cerca titolo, obiettivo, regola…", clearSearch: "Cancella ricerca", allTypes: "Tutte le tipologie", allStatuses: "Ogni stato", sortLabel: "Ordinamento", sortAsc: "Titolo A–Z", sortDesc: "Titolo Z–A", sortSource: "Ordine fonte", viewType: "Tipo di vista", grid: "Vista griglia", list: "Vista lista", results: "{{count}} risultati", reset: "Azzera filtri", loading: "Caricamento schede…", emptyTitle: "Nessuna scheda trovata", emptyText: "Prova a rimuovere un filtro o a usare parole diverse.", typePending: "Tipologia da confermare", descriptionMissing: "Descrizione non disponibile: il campo richiede revisione." },
  detail: {
    loading: "Caricamento scheda…", unavailable: "Scheda non disponibile", back: "Torna al catalogo", catalog: "Catalogo", bundled: "Catalogo originale", personal: "Contenuto personale", noDescription: "Descrizione non presente nella fonte.", edit: "Modifica", duplicate: "Duplica", add: "Aggiungi", exporting: "Creo PDF…", export: "Esporta", copySuffix: "copia", draftSession: "Allenamento in composizione", diagramAlt: "Diagramma di {{title}}", diagramCaption: "Diagramma derivato dalla regione originale", objective: "Obiettivo", organisation: "Organizzazione", execution: "Svolgimento", rules: "Regole e vincoli", timing: "Tempi e rotazioni", duration: "Durata", undefined: "Non definita", rotations: "Rotazioni", reviewNeeded: "Da revisionare", participants: "Partecipanti", methodologyTags: "Tag metodologici", provenance: "Autore e provenienza", privateArchive: "Archivio privato", compare: "Confronta con la fonte", temporary: "Le modifiche del prototipo sono temporanee. Esportale da Impostazioni." },
  session: {
    eyebrow: "Session builder", title: "Componi l’allenamento", intro: "Scegli le schede, consultale, assegna i tempi e crea un unico PDF con una scheda per pagina.", planned: "minuti pianificati", cards: "Schede", addFromCatalog: "Aggiungi dal catalogo", addCard: "Aggiungi {{title}}", timeline: "Scaletta dell’allenamento", newTitle: "Nuovo allenamento", titleLabel: "Titolo allenamento", memory: "Salvataggio in memoria", emptyTitle: "Inizia dalla prima scheda", emptyText: "Seleziona una proposta dal catalogo a sinistra.", reorder: "Riordina", remove: "Rimuovi", pilotCatalog: "Catalogo completo", viewCard: "Vedi scheda", durationFor: "Durata in minuti per {{title}}", exportPdf: "PDF allenamento", exporting: "Creo il PDF…" },
  methodology: {
    eyebrow: "Il metodo", title: "Allenare è creare\nuno spazio per apprendere.", intro: "Una mappa metodologica derivata dal testo di Davide Mazzanti. Ogni definizione è sintetica, verificabile e collegata alla pagina originale.", responsibility: "Responsabilità", order: "Ordine", availability: "Disponibilità", page: "p.", groups: {
      abcPhase: { title: "Act · Breathe · Connect", intro: "Tre intenzioni che riportano persona, tecnica e tattica dentro lo stesso processo." },
      techniqueMoment: { title: "Prima · Durante · Dopo", intro: "Leggere il gesto nel suo processo, dalla preparazione alla valutazione." },
      proposalType: { title: "Tipi di proposta", intro: "Quattro forme ordinate per rappresentatività, non una progressione rigida." },
      trainingMethod: { title: "Metodi di allenamento", intro: "Modalità diverse per creare le condizioni migliori per percepire e agire." },
      coachingProcess: { title: "Guidare l’allenamento", intro: "Un ciclo essenziale per osservare prima di scegliere l’intervento." }
    }
  },
  authoring: {
    curvedArrow: "Freccia curva", bracket: "Parentesi grafica",
    eyebrow: "Studio visuale", title: "Crea una nuova scheda", editTitle: "Modifica la scheda", intro: "Componi il diagramma con campi, persone, attrezzi, traiettorie, testi e immagini. Ogni elemento rimane modificabile.", save: "Salva scheda", saving: "Salvataggio…", select: "Seleziona", draw: "Disegna", canvas: "Area di disegno", background: "Sfondo", drawHint: "Trascina sul canvas per disegnare a mano libera.", properties: "Proprietà", noSelection: "Seleziona un oggetto per modificarne dimensione, posizione, colore e testo.", duplicate: "Duplica", front: "Porta avanti", back: "Porta indietro", delete: "Elimina", label: "Testo o sigla", width: "Larghezza", height: "Altezza", rotation: "Rotazione", stroke: "Tratto", fill: "Riempimento", localAuthor: "Autore locale", createdInApp: "Creata in ABC Volley Studio", temporary: "La scheda viene salvata nel repository utente attivo. Nel prototipo in-memory resta disponibile fino alla chiusura dell’app.", fields: { title: "Titolo", duration: "Durata (min)", objectives: "Obiettivi, uno per riga", organisation: "Organizzazione", execution: "Svolgimento", rules: "Regole e vincoli, uno per riga" }, groups: { courts: "Campi e zone", people: "Persone e attrezzi", paths: "Linee e movimenti", annotations: "Testi e altri elementi" }, widgets: { fullCourt: "Campo intero", halfCourt: "Mezzo campo", doubleCourt: "Due campi", net: "Rete", player: "Giocatore", coach: "Allenatore", ball: "Pallone", cone: "Cono", ballCart: "Carrello palloni", targetZone: "Zona obiettivo", line: "Linea", arrow: "Freccia", dashedArrow: "Traiettoria", freehand: "Mano libera", text: "Testo", callout: "Callout", rotationTable: "Tabella rotazioni", rectangle: "Rettangolo", ellipse: "Ellisse", image: "Immagine" }
  },
  review: {
    quality: "Controllo qualità", title: "Revisione delle importazioni", intro: "Confronta ogni campo con la regione originale. Nulla diventa certo senza conferma.", export: "Esporta decisioni", cards: "{{count}} schede", visualSource: "Fonte visiva", originalRegion: "Regione originale {{range}}", structured: "Dato strutturato", normalized: "Campi normalizzati", temporary: "Memoria temporanea", fieldTitle: "Titolo", description: "Descrizione", organisation: "Organizzazione", execution: "Svolgimento", constraints: "Regole e vincoli", proposals: "Proposte metodologiche", originalValues: "Valori originali ({{count}})", unmapped: "non mappato", save: "Salva revisione", approve: "Approva scheda", select: "Seleziona una scheda", saved: "Revisione salvata in memoria.", approved: "Scheda approvata nella revisione locale." },
  settings: {
    system: "Sistema", title: "Impostazioni e backup", intro: "Controlla versioni, stato offline e contenuti personali.", package: "Knowledge package", bundled: "Catalogo bundled", contentVersion: "Content version", schemaVersion: "Schema version", mode: "Modalità", readOnly: "Sola lettura", noSources: "Le fonti originali non sono presenti nella build.", adapter: "Adapter", temporary: "Memoria temporanea", userCards: "Schede utente", revisions: "Revisioni", sessions: "Sessioni", futureAdapters: "IndexedDB e SQLite sono predisposti come adapter futuri.", portability: "Portabilità", backupTitle: "Backup dei tuoi contenuti", backupText: "Il file ZIP contiene esclusivamente revisioni, schede e sessioni create dall’utente.", export: "Esporta backup", import: "Importa backup", exported: "Backup esportato senza includere il catalogo o le fonti private.", imported: "Backup importato: {{cards}} schede, {{sessions}} sessioni.", importFailed: "Importazione non riuscita: {{error}}", missingPayload: "user-content.json mancante" }
} as const;

const en = {
  appName: "ABC Volley Studio",
  release: { eyebrow: "Knowledge base · Full catalog", cardCount: "cards in the catalog", short: "Catalog" },
  nav: { catalog: "Catalog", sessions: "Training", authoring: "Create card", methodology: "ABC Method", review: "Review", settings: "Settings", primary: "Main navigation", mobile: "Mobile navigation" },
  language: { label: "Language", it: "Italiano", en: "English" },
  status: { online: "Offline ready", offline: "Offline", catalog: "Catalog {{version}}" },
  boot: { unavailable: "Catalog unavailable", openFailed: "The knowledge package could not be opened.", userSafe: "User content was not modified.", loading: "Loading the offline catalog…" },
  common: { pilot: "Full catalog", unknown: "Data unavailable — review required.", untitled: "Untitled card", noPreview: "Preview unavailable", minutes: "min", source: "Source", sheet: "Sheet", range: "Range", version: "Version", confirm: "Confirm", reject: "Reject" },
  reviewStatus: { pending: "To review", inReview: "In review", approved: "Approved", needsReview: "Needs review", rejected: "Rejected" },
  catalog: {
    eyebrow: "Knowledge base · Full catalog", title: "Training cards built\nwith intention.", intro: "Explore proposals, compare the source and build your training session.", count: "cards in the catalog", toolbar: "Search and filters", searchLabel: "Search the catalog", searchPlaceholder: "Search title, objective, rule…", clearSearch: "Clear search", allTypes: "All proposal types", allStatuses: "All statuses", sortLabel: "Sort", sortAsc: "Title A–Z", sortDesc: "Title Z–A", sortSource: "Source order", viewType: "View type", grid: "Grid view", list: "List view", results: "{{count}} results", reset: "Clear filters", loading: "Loading cards…", emptyTitle: "No cards found", emptyText: "Try removing a filter or using different words.", typePending: "Proposal type to confirm", descriptionMissing: "Description unavailable: this field requires review." },
  detail: {
    loading: "Loading card…", unavailable: "Card unavailable", back: "Back to catalog", catalog: "Catalog", bundled: "Original catalog", personal: "Personal content", noDescription: "No description in the source.", edit: "Edit", duplicate: "Duplicate", add: "Add", exporting: "Creating PDF…", export: "Export", copySuffix: "copy", draftSession: "Training session in progress", diagramAlt: "Diagram for {{title}}", diagramCaption: "Diagram derived from the original region", objective: "Objective", organisation: "Organisation", execution: "Execution", rules: "Rules and constraints", timing: "Timing and rotations", duration: "Duration", undefined: "Undefined", rotations: "Rotations", reviewNeeded: "To review", participants: "Participants", methodologyTags: "Methodology tags", provenance: "Author and provenance", privateArchive: "Private archive", compare: "Compare with source", temporary: "Prototype changes are temporary. Export them from Settings." },
  session: {
    eyebrow: "Session builder", title: "Build the training session", intro: "Choose cards, review them, assign timing and create one PDF with one card per page.", planned: "planned minutes", cards: "Cards", addFromCatalog: "Add from catalog", addCard: "Add {{title}}", timeline: "Training plan", newTitle: "New training session", titleLabel: "Training title", memory: "Saved in memory", emptyTitle: "Start with the first card", emptyText: "Select a proposal from the catalog on the left.", reorder: "Reorder", remove: "Remove", pilotCatalog: "Full catalog", viewCard: "View card", durationFor: "Duration in minutes for {{title}}", exportPdf: "Training PDF", exporting: "Creating PDF…" },
  methodology: {
    eyebrow: "The method", title: "Coaching means creating\na space for learning.", intro: "A methodology map derived from Davide Mazzanti's text. Every definition is concise, verifiable and linked to its original page.", responsibility: "Responsibility", order: "Order", availability: "Availability", page: "p.", groups: {
      abcPhase: { title: "Act · Breathe · Connect", intro: "Three intentions that bring person, technique and tactics into the same process." },
      techniqueMoment: { title: "Before · During · After", intro: "Read the skill as a process, from preparation to evaluation." },
      proposalType: { title: "Proposal types", intro: "Four forms ordered by representativeness, not a rigid progression." },
      trainingMethod: { title: "Training methods", intro: "Different ways to create the best conditions for perceiving and acting." },
      coachingProcess: { title: "Guiding training", intro: "An essential cycle for observing before choosing an intervention." }
    }
  },
  authoring: {
    curvedArrow: "Curved arrow", bracket: "Graphic bracket",
    eyebrow: "Visual studio", title: "Create a new card", editTitle: "Edit card", intro: "Build the diagram with courts, people, equipment, paths, text and images. Every element remains editable.", save: "Save card", saving: "Saving…", select: "Select", draw: "Draw", canvas: "Drawing area", background: "Background", drawHint: "Drag on the canvas to draw freehand.", properties: "Properties", noSelection: "Select an object to edit its size, position, color and text.", duplicate: "Duplicate", front: "Bring forward", back: "Send backward", delete: "Delete", label: "Text or label", width: "Width", height: "Height", rotation: "Rotation", stroke: "Stroke", fill: "Fill", localAuthor: "Local author", createdInApp: "Created in ABC Volley Studio", temporary: "The card is saved in the active user repository. In the in-memory prototype it remains available until the app closes.", fields: { title: "Title", duration: "Duration (min)", objectives: "Objectives, one per line", organisation: "Organisation", execution: "Execution", rules: "Rules and constraints, one per line" }, groups: { courts: "Courts and zones", people: "People and equipment", paths: "Lines and movement", annotations: "Text and other elements" }, widgets: { fullCourt: "Full court", halfCourt: "Half court", doubleCourt: "Two courts", net: "Net", player: "Player", coach: "Coach", ball: "Ball", cone: "Cone", ballCart: "Ball cart", targetZone: "Target zone", line: "Line", arrow: "Arrow", dashedArrow: "Trajectory", freehand: "Freehand", text: "Text", callout: "Callout", rotationTable: "Rotation table", rectangle: "Rectangle", ellipse: "Ellipse", image: "Image" }
  },
  review: {
    quality: "Quality control", title: "Import review", intro: "Compare every field with the original region. Nothing becomes certain without confirmation.", export: "Export decisions", cards: "{{count}} cards", visualSource: "Visual source", originalRegion: "Original region {{range}}", structured: "Structured data", normalized: "Normalized fields", temporary: "Temporary memory", fieldTitle: "Title", description: "Description", organisation: "Organisation", execution: "Execution", constraints: "Rules and constraints", proposals: "Methodology proposals", originalValues: "Original values ({{count}})", unmapped: "unmapped", save: "Save review", approve: "Approve card", select: "Select a card", saved: "Review saved in memory.", approved: "Card approved in the local review." },
  settings: {
    system: "System", title: "Settings and backup", intro: "Check versions, offline status and personal content.", package: "Knowledge package", bundled: "Bundled catalog", contentVersion: "Content version", schemaVersion: "Schema version", mode: "Mode", readOnly: "Read only", noSources: "Original sources are not included in the build.", adapter: "Adapter", temporary: "Temporary memory", userCards: "User cards", revisions: "Revisions", sessions: "Sessions", futureAdapters: "IndexedDB and SQLite are prepared as future adapters.", portability: "Portability", backupTitle: "Back up your content", backupText: "The ZIP file contains only revisions, cards and sessions created by the user.", export: "Export backup", import: "Import backup", exported: "Backup exported without the catalog or private sources.", imported: "Backup imported: {{cards}} cards, {{sessions}} sessions.", importFailed: "Import failed: {{error}}", missingPayload: "user-content.json is missing" }
} as const;

const storedLanguage = typeof window === "undefined" ? null : window.localStorage.getItem("abc-language");

void i18n.use(initReactI18next).init({
  lng: storedLanguage === "en" ? "en" : "it",
  fallbackLng: "it",
  supportedLngs: supportedLanguages,
  interpolation: { escapeValue: false },
  resources: { it: { translation: it }, en: { translation: en } },
});

export async function setLanguage(language: SupportedLanguage) {
  window.localStorage.setItem("abc-language", language);
  await i18n.changeLanguage(language);
  document.documentElement.lang = language;
}

document.documentElement.lang = i18n.resolvedLanguage === "en" ? "en" : "it";

export default i18n;
