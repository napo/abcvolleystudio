# Content package specification

Questa specifica definisce lo schema `1.0.0` del knowledge package distribuito
da ABC Volley Studio. Nomi di file, tipi e proprietà sono in inglese; i
contenuti iniziali sono in italiano.

## Confine di distribuzione

Il workbook e il PDF originali sono fonti private. Il package non deve
contenere gli originali, Office XML, nomi file privati, percorsi locali o URL
verso le fonti. Contiene soltanto dati normalizzati, asset web derivati,
checksum e locator sanitizzati.

Il package è un artefatto separato dal repository AGPL. La build seleziona una
versione tramite `ABC_CONTENT_PACKAGE_DIR`, la valida e la copia senza
modificarla nelle risorse web/Tauri.

## Layout

```text
content/{contentVersion}/
  manifest.json
  sources.json
  contributors.json
  taxonomy.json
  methodology/concepts.json
  cards/index.json
  cards/{cardId}.json
  assets/index.json
  assets/thumbnails/{checksum}.webp
  assets/full/{checksum}.png
  assets/diagrams/{checksum}.png
  assets/source-previews/{checksum}.webp
```

I percorsi JSON sono relativi alla directory della versione, usano `/`, non
iniziano con `/` e non contengono `..`, schemi URL o separatori Windows. Una
directory pubblicata è immutabile.

## Versioning e manifest

`contentVersion` e `schemaVersion` seguono Semantic Versioning. La prima cambia
quando cambiano dati o asset; la seconda quando cambia il contratto JSON. Il
catalogo completo usa `0.2.0` e schema `1.0.0`.

```json
{
  "contentVersion": "0.2.0",
  "schemaVersion": "1.0.0",
  "generatedAt": "2026-07-23T00:00:00Z",
  "components": {
    "sources": {
      "path": "sources.json",
      "checksum": "sha256:1111111111111111111111111111111111111111111111111111111111111111"
    },
    "contributors": {
      "path": "contributors.json",
      "checksum": "sha256:2222222222222222222222222222222222222222222222222222222222222222"
    },
    "taxonomy": {
      "path": "taxonomy.json",
      "checksum": "sha256:3333333333333333333333333333333333333333333333333333333333333333"
    },
    "methodology": {
      "path": "methodology/concepts.json",
      "checksum": "sha256:4444444444444444444444444444444444444444444444444444444444444444"
    },
    "cardIndex": {
      "path": "cards/index.json",
      "checksum": "sha256:5555555555555555555555555555555555555555555555555555555555555555"
    },
    "assetIndex": {
      "path": "assets/index.json",
      "checksum": "sha256:6666666666666666666666666666666666666666666666666666666666666666"
    }
  }
}
```

I checksum sono SHA-256 lowercase con prefisso `sha256:`. Il checksum del
manifest appartiene ai metadati dell’artefatto esterno.

## Fonti e locator

`sources.json` pubblica soltanto metadati sanitizzati:

```json
[
  {
    "sourceDocumentId": "src-workbook-mazzanti-drills",
    "title": "Archivio privato delle schede di allenamento",
    "sourceType": "workbook",
    "checksum": "sha256:7777777777777777777777777777777777777777777777777777777777777777",
    "contributorIds": ["davide-mazzanti"],
    "distributed": false
  }
]
```

Un locator workbook contiene `sheetName` e `cellRange`; un locator PDF contiene
`pageStart`, `pageEnd` e `section`. Gli ID fonte sono opachi e non sono percorsi.

## Concetti e tassonomia

`MethodologyConcept` rappresenta fasi ABC, momenti tecnici, tipi di proposta,
metodi e processo di coaching. Ogni concetto ha definizione sintetica, locator
PDF e relazioni tipizzate. Il PDF non genera `TrainingCard`.

`TaxonomyTerm` usa ID stabili, label localizzate, gerarchie, alias e locator.
Una scheda riferisce sempre gli ID, mai le label come chiavi.

`TagAssignment.status` è uno tra:

- `proposed`: inferenza di importazione da verificare;
- `confirmed`: relazione approvata e usata nei filtri normali;
- `rejected`: proposta conservata per audit ma esclusa dai filtri.

## Training cards

Ogni dettaglio scheda mantiene stable ID UUIDv5, campi normalizzati, stati dei
campi, raw values, attribution e locator workbook.

```json
{
  "cardId": "11e80775-5a2e-5ccd-9223-8e393b23e924",
  "title": "Scheda dimostrativa",
  "description": null,
  "proposalTypeTermId": null,
  "abcPhaseTermId": null,
  "objectives": null,
  "organisation": null,
  "execution": "Testo dimostrativo.",
  "rules": null,
  "constraints": ["Vincolo dimostrativo."],
  "timing": {
    "durationMinutes": 12,
    "workPattern": "3 x 4 min",
    "legacyValue": "12'"
  },
  "rotations": null,
  "participants": null,
  "roles": null,
  "tagAssignments": [
    {
      "assignmentId": "assignment-demo",
      "termId": "proposal-drill-to-feel",
      "status": "proposed",
      "origin": "importRule",
      "rationale": "Proposto da un valore legacy.",
      "reviewedBy": null,
      "reviewedAt": null
    }
  ],
  "mediaAssetIds": ["diagram-demo", "source-preview-demo"],
  "attributions": [
    {
      "contributorId": "davide-mazzanti",
      "role": "author"
    }
  ],
  "sourceDocumentId": "src-workbook-mazzanti-drills",
  "sourceLocator": {
    "kind": "workbook",
    "sourceDocumentId": "src-workbook-mazzanti-drills",
    "sheetName": "Example sheet",
    "cellRange": "A1:P53"
  },
  "originalImportedValues": [],
  "fieldReview": {
    "description": {
      "state": "unknown",
      "note": null
    }
  },
  "reviewStatus": "pending",
  "currentRevisionId": null
}
```

Uno scalare non osservato è `null`. Una collezione è `null` se non valutata e
`[]` solo se verificata vuota. Lo stato separato è `known`, `unknown` o
`notApplicable`.

### Lingue e normalizzazione dei riferimenti alla squadra

Le label della tassonomia contengono almeno `it` ed `en`. L’interfaccia e i
testi metodologici curati sono disponibili in entrambe le lingue; il testo
delle schede derivato dal workbook conserva invece la lingua della fonte finché
non esiste una traduzione revisionata.

Nei campi pubblici normalizzati il nome legacy `Trento` è sostituito con `NOI`.
Quando funge da soggetto, la pipeline accetta soltanto una regola linguistica
esplicita che coniughi il verbo alla prima persona plurale. Per esempio,
`TRENTO NON CADE` diventa `NOI NON CADIAMO`; una forma non curata interrompe
l’estrazione invece di produrre testo scorretto. Il valore esatto della fonte
rimane in `originalImportedValues`, con la regola applicata registrata in
`transformation`. La preview della regione resta intenzionalmente invariata
perché è una prova visiva dell’originale, non contenuto editoriale normalizzato.

L’indice contiene i campi necessari per elenco, ricerca e filtri, il path del
dettaglio e il suo checksum.

## Asset

`assets/index.json` descrive asset logici e varianti. I nomi fisici sono
content-addressed. Il catalogo conserva per ogni scheda:

- preview completa della regione originale;
- diagramma derivato;
- miniatura WebP;
- locator e riferimenti agli oggetti originali quando disponibili.

La web app precarica JSON e miniature; carica i full asset on demand e li
mantiene nella runtime cache. Tauri incorpora l’intero package.

Un asset mancante produce un placeholder e una diagnostica, senza rendere
inutilizzabile il testo. Un componente JSON mancante o con checksum errato
invalida il catalogo bundled.

## Review e release

Il package `0.2.0` può contenere schede `pending`. Le decisioni di
review vivono nel `UserContentRepository` e vengono esportate come artefatto
separato. La pipeline privata le applica per creare una successiva versione
patch del catalogo.

Una release non prerelease deve essere bloccata se:

- esistono schede non approvate;
- mancano attribution o locator;
- riferimenti a termini, card o asset non si risolvono;
- un checksum non coincide;
- sono presenti formati Office, PDF originali, path privati o payload grezzi.

Le revisioni utente non appartengono al package. Conservano `baseCardId`,
`baseContentVersion` e `baseCardChecksum`; un aggiornamento della base le marca
`needsReview` senza eliminarle.

La versione `0.2.0` contiene 261 `TrainingCard`: 86 dai quattro cataloghi
ufficiali e 175 dai cinque fogli legacy riconosciuti come layout di scheda.
Fogli di programma, sessione e appunti non vengono convertiti in schede.
