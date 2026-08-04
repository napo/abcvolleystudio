"""Build and validate the private-source ABC Volley Studio catalog package."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import uuid
from datetime import date, datetime, time as datetime_time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from openpyxl import load_workbook
from openpyxl.utils.cell import range_boundaries
from PIL import Image, ImageDraw, ImageFont

def find_project_root() -> Path:
    """Locate the repository when invoked either from source or as an installed CLI."""
    candidates = [Path.cwd(), *Path.cwd().parents, *Path(__file__).resolve().parents]
    for candidate in candidates:
        if (candidate / "tools" / "content_pipeline" / "config" / "catalog.json").is_file():
            return candidate
    raise RuntimeError("ABC Volley Studio project root not found")


PROJECT_ROOT = find_project_root()
CONFIG_ROOT = PROJECT_ROOT / "tools" / "content_pipeline" / "config"
DEFAULT_SOURCE_ROOT = PROJECT_ROOT / "sources"
DEFAULT_OUTPUT_ROOT = PROJECT_ROOT / ".content-cache"
UUID_NAMESPACE = uuid.UUID("72717d3e-3133-4b63-9ce8-393d7e87db4a")
WORKBOOK_FILENAME = "database_drills_mazzanti.xls"
METHODOLOGY_FILENAME = "arte_di_essere_allievo_davide_mazzanti.pdf"
TEAM_NAME_PATTERN = re.compile(r"\btrento\b", re.IGNORECASE)
TEAM_TEXT_RULES = (
    (re.compile(r"\btrento\s+non\s+cade\b", re.IGNORECASE), "NOI NON CADIAMO"),
    (re.compile(r"\btrento\s+e\s+lode\b", re.IGNORECASE), "NOI E LODE"),
)
ENGLISH_CONCEPT_NAMES = {
    "abc-act": "Act",
    "abc-breathe": "Breathe",
    "abc-connect": "Connect",
    "proposal-drill-to-feel": "Drill to Feel",
    "proposal-small-sided-games": "Small Sided Games",
    "proposal-game-like": "Game Like",
    "proposal-match": "Match",
    "method-analytic": "Analytic method",
    "method-constant": "Constant method",
    "method-serial": "Serial method",
    "method-random": "Random method",
    "method-alternated": "Alternated method",
    "method-constraint-led": "Constraint Led Approach",
    "method-error-amplification": "Error amplification",
    "method-new-and-old": "New and Old",
    "method-differential-learning": "Differential Learning",
    "method-free-play": "Free play",
}
CHINESE_CONCEPT_NAMES = {
    "abc-act": "Act（行动）",
    "abc-breathe": "Breathe（呼吸）",
    "abc-connect": "Connect（连接）",
    "proposal-drill-to-feel": "感知性训练",
    "proposal-small-sided-games": "小场地比赛",
    "proposal-game-like": "类比赛训练",
    "proposal-match": "正式比赛",
    "method-analytic": "分析法",
    "method-constant": "恒定法",
    "method-serial": "序列法",
    "method-random": "随机法",
    "method-alternated": "交替法",
    "method-constraint-led": "限制引导法",
    "method-error-amplification": "错误放大法",
    "method-new-and-old": "新旧结合法",
    "method-differential-learning": "差异化学习法",
    "method-free-play": "自由比赛法",
}


@dataclass(frozen=True)
class CardRegion:
    sheet_name: str
    cell_range: str
    expected_title: str
    normalization: dict[str, list[int]]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    subparsers = parser.add_subparsers(dest="command", required=True)

    build_parser = subparsers.add_parser("build", help="Build the official card catalog")
    build_parser.add_argument("--source-root", type=Path, default=DEFAULT_SOURCE_ROOT)
    build_parser.add_argument("--output-root", type=Path, default=DEFAULT_OUTPUT_ROOT)
    build_parser.add_argument(
        "--skip-libreoffice",
        action="store_true",
        help="Use the deterministic fallback renderer",
    )
    build_parser.add_argument(
        "--render-sheet",
        help="Render only one configured sheet and reuse the persistent render cache",
    )
    build_parser.add_argument(
        "--force-render",
        action="store_true",
        help="Replace cached renders for the selected sheet",
    )
    build_parser.add_argument(
        "--render-only",
        action="store_true",
        help="Populate the visual render cache without rebuilding the package",
    )

    validate_parser = subparsers.add_parser("validate", help="Validate an existing package")
    validate_parser.add_argument("--package", type=Path)

    args = parser.parse_args(argv)
    if args.command == "build":
        package_path = build_package(
            args.source_root.resolve(),
            args.output_root.resolve(),
            use_libreoffice=not args.skip_libreoffice,
            render_sheet=args.render_sheet,
            force_render=args.force_render,
            render_only=args.render_only,
        )
        print(package_path)
        return 0

    config = load_json(CONFIG_ROOT / "catalog.json")
    package_path = args.package or DEFAULT_OUTPUT_ROOT / config["contentVersion"]
    validate_package(package_path.resolve())
    print(f"Valid package: {package_path}")
    return 0


def build_package(
    source_root: Path,
    output_root: Path,
    *,
    use_libreoffice: bool,
    render_sheet: str | None,
    force_render: bool,
    render_only: bool = False,
) -> Path:
    config = load_json(CONFIG_ROOT / "catalog.json")
    methodology_seed = load_json(CONFIG_ROOT / "methodology_seed.json")
    workbook_path = source_root / WORKBOOK_FILENAME
    methodology_path = source_root / METHODOLOGY_FILENAME
    assert_source(workbook_path, config["expectedChecksums"]["workbook"])
    assert_source(methodology_path, config["expectedChecksums"]["methodology"])

    regions = discover_card_regions(workbook_path, config)
    package_path = output_root / config["contentVersion"]
    temporary_output = output_root / f".{config['contentVersion']}.building"
    if temporary_output.exists():
        shutil.rmtree(temporary_output)
    temporary_output.mkdir(parents=True)

    render_root = Path(tempfile.mkdtemp(prefix="abc-volley-render-"))
    render_cache = output_root / ".render-cache"
    render_cache.mkdir(parents=True, exist_ok=True)
    try:
        rendered: dict[tuple[str, str], Path] = {}
        for region in regions:
            cached_path = render_cache / render_cache_name(region)
            should_replace = force_render and (
                render_sheet is None or region.sheet_name == render_sheet
            )
            if cached_path.exists() and not should_replace:
                rendered[(region.sheet_name, region.cell_range)] = cached_path
        regions_to_render = [
            region
            for region in regions
            if (region.sheet_name, region.cell_range) not in rendered
            and (render_sheet is None or region.sheet_name == render_sheet)
        ]
        if use_libreoffice and regions_to_render:
            fresh = render_regions_with_libreoffice(
                workbook_path, regions_to_render, render_root
            )
            for region in regions_to_render:
                fresh_path = fresh.get((region.sheet_name, region.cell_range))
                if not fresh_path:
                    continue
                cached_path = render_cache / render_cache_name(region)
                shutil.copyfile(fresh_path, cached_path)
                rendered[(region.sheet_name, region.cell_range)] = cached_path
        if render_only:
            if not render_sheet:
                raise ValueError("--render-only requires --render-sheet")
            return package_path
        cards, assets = extract_cards(
            workbook_path,
            regions,
            config["workbookSourceDocumentId"],
            temporary_output,
            rendered,
        )
        write_package_documents(
            temporary_output,
            config,
            methodology_seed["concepts"],
            cards,
            assets,
        )
        validate_package(temporary_output)
        if package_path.exists():
            shutil.rmtree(package_path)
        temporary_output.rename(package_path)
    finally:
        shutil.rmtree(render_root, ignore_errors=True)
        if temporary_output.exists():
            shutil.rmtree(temporary_output, ignore_errors=True)
    return package_path


def discover_card_regions(
    workbook_path: Path, config: dict[str, Any]
) -> list[CardRegion]:
    regions: list[CardRegion] = []
    with workbook_path.open("rb") as workbook_file:
        workbook = load_workbook(workbook_file, read_only=True, data_only=False)
        for layout in config["sheetLayouts"]:
            sheet_name = layout["sheetName"]
            worksheet = workbook[sheet_name]
            title_offset = layout["normalization"]["title"]
            title_row = layout["firstRow"] + title_offset[0]
            width = layout["columnWidth"]
            title_values: tuple[Any, ...] | None = None
            for row_number, row in enumerate(
                worksheet.iter_rows(min_row=title_row, max_row=title_row, values_only=True),
                title_row,
            ):
                if row_number == title_row:
                    title_values = row
                    break
            if title_values is None:
                continue
            for start_col in range(1, len(title_values) + 1, width):
                title_index = start_col - 1 + title_offset[1]
                title = clean_value(
                    title_values[title_index] if title_index < len(title_values) else None
                )
                if not title:
                    continue
                end_col = start_col + width - 1
                cell_range = (
                    f"{column_name(start_col)}{layout['firstRow']}:"
                    f"{column_name(end_col)}{layout['lastRow']}"
                )
                regions.append(
                    CardRegion(sheet_name, cell_range, title, layout["normalization"])
                )
    if len(regions) != config["expectedCardCount"]:
        raise ValueError(
            f"Expected {config['expectedCardCount']} official cards, found {len(regions)}"
        )
    return regions


def render_cache_name(region: CardRegion) -> str:
    digest = hashlib.sha256(
        f"{region.sheet_name}|{region.cell_range}".encode("utf-8")
    ).hexdigest()[:20]
    return f"{digest}.png"


def extract_cards(
    workbook_path: Path,
    regions: list[CardRegion],
    source_document_id: str,
    package_root: Path,
    rendered: dict[tuple[str, str], Path],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    cards: list[dict[str, Any]] = []
    assets: list[dict[str, Any]] = []
    with workbook_path.open("rb") as workbook_file:
        workbook = load_workbook(workbook_file, read_only=True, data_only=False)
        for region in regions:
            worksheet = workbook[region.sheet_name]
            min_col, min_row, max_col, max_row = range_boundaries(region.cell_range)
            title = clean_value(worksheet.cell(min_row + 2, min_col).value)
            if title != region.expected_title:
                raise ValueError(
                    f"Unexpected title in {region.sheet_name}!{region.cell_range}: {title!r}"
                )
            locator = {
                "kind": "workbook",
                "sourceDocumentId": source_document_id,
                "sheetName": region.sheet_name,
                "cellRange": region.cell_range,
            }
            card_id = str(
                uuid.uuid5(
                    UUID_NAMESPACE,
                    f"{source_document_id}|{region.sheet_name}|{region.cell_range}",
                )
            )
            raw_values = collect_raw_values(
                worksheet, min_col, min_row, max_col, max_row, region.normalization
            )
            card = normalize_card(
                worksheet,
                min_col,
                min_row,
                card_id,
                locator,
                raw_values,
                region.normalization,
            )
            preview_path = rendered.get((region.sheet_name, region.cell_range))
            if preview_path and preview_path.exists():
                preview_image = Image.open(preview_path).convert("RGB")
            else:
                preview_image = render_fallback_preview(card, raw_values)
            card_assets = write_card_assets(
                package_root, card_id, locator, preview_image
            )
            card["mediaAssetIds"] = [
                asset["assetId"] for asset in card_assets if asset["kind"] == "diagram"
            ] + [
                asset["assetId"]
                for asset in card_assets
                if asset["kind"] == "sourcePreview"
            ]
            cards.append(card)
            assets.extend(card_assets)
    return cards, assets


def normalize_card(
    worksheet: Any,
    start_col: int,
    start_row: int,
    card_id: str,
    locator: dict[str, Any],
    raw_values: list[dict[str, Any]],
    normalization: dict[str, list[int]],
) -> dict[str, Any]:
    value = lambda row_offset, col_offset: clean_value(
        worksheet.cell(start_row + row_offset, start_col + col_offset).value
    )
    configured_value = lambda name: (
        value(*normalization[name]) if name in normalization else None
    )
    title, title_transformation = normalize_team_reference(configured_value("title"))
    legacy_classification = configured_value("classification")
    timing_pattern = configured_value("timingPattern")
    total_time = configured_value("totalTime")
    legacy_target = configured_value("legacyTarget")
    legacy_method = configured_value("legacyMethod")
    execution, execution_transformation = normalize_team_reference(
        configured_value("execution")
    )
    constraints, constraints_transformation = normalize_team_reference(
        configured_value("constraints")
    )

    transformations = {
        "title": title_transformation,
        "execution": execution_transformation,
        "constraints[0]": constraints_transformation,
    }
    for imported_value in raw_values:
        transformation = transformations.get(imported_value["normalizedPath"])
        if transformation:
            imported_value["transformation"] = transformation

    proposed_term = proposal_term(legacy_classification, worksheet.title)
    assignments: list[dict[str, Any]] = []
    if proposed_term:
        assignments.append(
            {
                "assignmentId": str(
                    uuid.uuid5(UUID_NAMESPACE, f"{card_id}|proposal|{proposed_term}")
                ),
                "termId": proposed_term,
                "status": "proposed",
                "origin": "importRule",
                "rationale": (
                    f"Proposto dal valore legacy {legacy_classification!r}"
                    if legacy_classification
                    else f"Proposto dal foglio {worksheet.title!r}; richiede conferma"
                ),
                "reviewedBy": None,
                "reviewedAt": None,
            }
        )
    method_term = training_method_term(legacy_method)
    if method_term:
        assignments.append(
            {
                "assignmentId": str(
                    uuid.uuid5(UUID_NAMESPACE, f"{card_id}|method|{method_term}")
                ),
                "termId": method_term,
                "status": "proposed",
                "origin": "importRule",
                "rationale": f"Proposto dal valore legacy {legacy_method!r}",
                "reviewedBy": None,
                "reviewedAt": None,
            }
        )
    if legacy_target:
        target_id = f"legacy-target-{slugify(legacy_target)}"
        assignments.append(
            {
                "assignmentId": str(
                    uuid.uuid5(UUID_NAMESPACE, f"{card_id}|target|{target_id}")
                ),
                "termId": target_id,
                "status": "proposed",
                "origin": "importRule",
                "rationale": f"Valore target legacy: {legacy_target}",
                "reviewedBy": None,
                "reviewedAt": None,
            }
        )

    duration = parse_duration(total_time or timing_pattern)
    timing = (
        {
            "durationMinutes": duration,
            "workPattern": timing_pattern,
            "legacyValue": total_time or timing_pattern,
        }
        if timing_pattern or total_time
        else None
    )
    field_review = {
        "title": field_state(title),
        "description": unknown_field(),
        "proposalTypeTermId": unknown_field(
            "È presente una proposta da confermare" if proposed_term else None
        ),
        "abcPhaseTermId": unknown_field(),
        "objectives": unknown_field(),
        "organisation": unknown_field(),
        "execution": field_state(execution),
        "rules": unknown_field(),
        "constraints": field_state(constraints),
        "timing": field_state(timing_pattern or total_time),
        "rotations": unknown_field(),
        "participants": unknown_field(),
        "roles": unknown_field(),
    }
    return {
        "cardId": card_id,
        "title": title,
        "description": None,
        "proposalTypeTermId": None,
        "abcPhaseTermId": None,
        "objectives": None,
        "organisation": None,
        "execution": execution,
        "rules": None,
        "constraints": [constraints] if constraints else None,
        "timing": timing,
        "rotations": None,
        "participants": None,
        "roles": None,
        "tagAssignments": assignments,
        "mediaAssetIds": [],
        "attributions": [
            {
                "contributorId": "davide-mazzanti",
                "role": "author",
                "sourceLocator": locator,
            }
        ],
        "sourceDocumentId": locator["sourceDocumentId"],
        "sourceLocator": locator,
        "originalImportedValues": raw_values,
        "fieldReview": field_review,
        "reviewStatus": "approved",
        "currentRevisionId": None,
    }


def normalize_team_reference(value: str | None) -> tuple[str | None, str | None]:
    """Replace the legacy team name in public fields while preserving raw audit values.

    Verb-bearing phrases require an explicit curated rule. This prevents a future import
    from publishing an agreement such as ``NOI NON CADE`` silently.
    """
    if value is None or not TEAM_NAME_PATTERN.search(value):
        return value, None
    normalized = value
    applied_rule = False
    for pattern, replacement in TEAM_TEXT_RULES:
        normalized, count = pattern.subn(replacement, normalized)
        applied_rule = applied_rule or count > 0
    if TEAM_NAME_PATTERN.search(normalized):
        if re.match(r"^\s*trento\s+", normalized, re.IGNORECASE) and not applied_rule:
            raise ValueError(
                f"Team reference needs a curated first-person-plural rewrite: {value!r}"
            )
        normalized = TEAM_NAME_PATTERN.sub("NOI", normalized)
    return normalized, "teamReference:Trento→NOI;grammar:firstPersonPlural"


def write_card_assets(
    package_root: Path,
    card_id: str,
    locator: dict[str, Any],
    preview_image: Image.Image,
) -> list[dict[str, Any]]:
    preview = preview_image.convert("RGB")
    diagram = preview.crop((0, int(preview.height * 0.22), preview.width, preview.height))
    thumbnail = diagram.copy()
    thumbnail.thumbnail((480, 320), Image.Resampling.LANCZOS)

    preview_variant = save_image_variant(
        package_root, preview, "assets/source-previews", "WEBP", "image/webp"
    )
    diagram_variant = save_image_variant(
        package_root, diagram, "assets/diagrams", "PNG", "image/png"
    )
    thumbnail_variant = save_image_variant(
        package_root, thumbnail, "assets/thumbnails", "WEBP", "image/webp"
    )
    preview_id = f"source-preview-{card_id}"
    diagram_id = f"diagram-{card_id}"
    return [
        {
            "assetId": diagram_id,
            "kind": "diagram",
            "thumbnail": thumbnail_variant,
            "full": diagram_variant,
            "sourceLocator": locator,
            "originalAssetReferences": [],
        },
        {
            "assetId": preview_id,
            "kind": "sourcePreview",
            "thumbnail": thumbnail_variant,
            "full": preview_variant,
            "sourceLocator": locator,
            "originalAssetReferences": [],
        },
    ]


def save_image_variant(
    package_root: Path,
    image: Image.Image,
    directory: str,
    image_format: str,
    media_type: str,
) -> dict[str, Any]:
    extension = "webp" if image_format == "WEBP" else "png"
    with tempfile.NamedTemporaryFile(suffix=f".{extension}", delete=False) as temporary:
        temporary_path = Path(temporary.name)
    try:
        save_options = {"quality": 88, "method": 6} if image_format == "WEBP" else {"optimize": True}
        image.save(temporary_path, image_format, **save_options)
        checksum = sha256_file(temporary_path)
        relative_path = f"{directory}/{checksum}.{extension}"
        destination = package_root / relative_path
        destination.parent.mkdir(parents=True, exist_ok=True)
        if not destination.exists():
            shutil.copyfile(temporary_path, destination)
    finally:
        temporary_path.unlink(missing_ok=True)
    return {
        "path": relative_path,
        "checksum": f"sha256:{checksum}",
        "mediaType": media_type,
        "width": image.width,
        "height": image.height,
    }


def write_package_documents(
    package_root: Path,
    config: dict[str, Any],
    seed_concepts: list[dict[str, Any]],
    cards: list[dict[str, Any]],
    assets: list[dict[str, Any]],
) -> None:
    schema_version = config["schemaVersion"]
    methodology_source_id = config["methodologySourceDocumentId"]
    concepts = [
        {
            **{
                key: value
                for key, value in concept.items()
                if key not in {"pageStart", "pageEnd", "section"}
            },
            "sourceLocator": {
                "kind": "pdf",
                "sourceDocumentId": methodology_source_id,
                "pageStart": concept["pageStart"],
                "pageEnd": concept["pageEnd"],
                "section": concept["section"],
            },
        }
        for concept in seed_concepts
    ]
    sources = [
        {
            "sourceDocumentId": config["workbookSourceDocumentId"],
            "title": "Archivio privato delle schede di allenamento",
            "sourceType": "workbook",
            "checksum": f"sha256:{config['expectedChecksums']['workbook']}",
            "contributorIds": ["davide-mazzanti"],
            "distributed": False,
        },
        {
            "sourceDocumentId": methodology_source_id,
            "title": "L’arte di essere allievo",
            "sourceType": "pdf",
            "checksum": f"sha256:{config['expectedChecksums']['methodology']}",
            "contributorIds": ["davide-mazzanti"],
            "distributed": False,
        },
    ]
    contributors = [
        {"contributorId": "davide-mazzanti", "displayName": "Davide Mazzanti"},
        {"contributorId": "maurizio-napolitano", "displayName": "Maurizio Napolitano"},
    ]
    taxonomy = build_taxonomy(concepts, cards, schema_version)
    card_index = {
        "schemaVersion": schema_version,
        "cards": [],
    }
    for card in cards:
        detail_path = f"cards/{card['cardId']}.json"
        write_json(package_root / detail_path, card)
        card_index["cards"].append(
            {
                "cardId": card["cardId"],
                "title": card["title"],
                "description": card["description"],
                "proposalTypeTermId": card["proposalTypeTermId"],
                "abcPhaseTermId": card["abcPhaseTermId"],
                "tagAssignments": card["tagAssignments"],
                "thumbnailAssetId": card["mediaAssetIds"][0] if card["mediaAssetIds"] else None,
                "reviewStatus": card["reviewStatus"],
                "detailPath": detail_path,
                "checksum": f"sha256:{sha256_file(package_root / detail_path)}",
            }
        )
    components = {
        "sources": "sources.json",
        "contributors": "contributors.json",
        "taxonomy": "taxonomy.json",
        "methodology": "methodology/concepts.json",
        "cardIndex": "cards/index.json",
        "assetIndex": "assets/index.json",
    }
    payloads = {
        "sources.json": sources,
        "contributors.json": contributors,
        "taxonomy.json": taxonomy,
        "methodology/concepts.json": {
            "schemaVersion": schema_version,
            "concepts": concepts,
        },
        "cards/index.json": card_index,
        "assets/index.json": {
            "schemaVersion": schema_version,
            "assets": assets,
        },
    }
    for relative_path, payload in payloads.items():
        write_json(package_root / relative_path, payload)
    manifest = {
        "contentVersion": config["contentVersion"],
        "schemaVersion": schema_version,
        "generatedAt": config["generatedAt"],
        "components": {
            name: {
                "path": relative_path,
                "checksum": f"sha256:{sha256_file(package_root / relative_path)}",
            }
            for name, relative_path in components.items()
        },
    }
    write_json(package_root / "manifest.json", manifest)


def build_taxonomy(
    concepts: list[dict[str, Any]],
    cards: list[dict[str, Any]],
    schema_version: str,
) -> dict[str, Any]:
    terms: list[dict[str, Any]] = []
    type_to_taxonomy = {
        "abcPhase": "abc-phase",
        "proposalType": "proposal-type",
        "trainingMethod": "training-method",
    }
    concept_to_term: dict[str, str] = {
        "abc-act": "abc-act",
        "abc-breathe": "abc-breathe",
        "abc-connect": "abc-connect",
        "proposal-drill-to-feel": "proposal-drill-to-feel",
        "proposal-small-sided-games": "proposal-small-sided-games",
        "proposal-game-like": "proposal-game-like",
        "proposal-match": "proposal-match",
    }
    for concept in concepts:
        taxonomy_id = type_to_taxonomy.get(concept["conceptType"])
        if not taxonomy_id:
            continue
        term_id = concept_to_term.get(concept["conceptId"], concept["conceptId"])
        terms.append(
            {
                "termId": term_id,
                "taxonomyId": taxonomy_id,
                "label": {
                    "it": concept["name"],
                    "en": ENGLISH_CONCEPT_NAMES.get(concept["conceptId"], concept["name"]),
                    "zh": CHINESE_CONCEPT_NAMES.get(concept["conceptId"], concept["name"]),
                },
                "parentTermId": None,
                "aliases": [],
                "sourceLocator": concept["sourceLocator"],
            }
        )
    existing = {term["termId"] for term in terms}
    for card in cards:
        for assignment in card["tagAssignments"]:
            if assignment["termId"] in existing:
                continue
            terms.append(
                {
                    "termId": assignment["termId"],
                    "taxonomyId": "legacy-import",
                    "label": {
                        "it": assignment["termId"].replace("-", " "),
                        "en": assignment["termId"].replace("-", " "),
                    },
                    "parentTermId": None,
                    "aliases": [],
                    "sourceLocator": None,
                }
            )
            existing.add(assignment["termId"])
    return {"schemaVersion": schema_version, "terms": terms}


def validate_package(package_root: Path) -> None:
    manifest = load_json(package_root / "manifest.json")
    if manifest["schemaVersion"].split(".")[0] != "1":
        raise ValueError("Unsupported schema major version")
    forbidden_extensions = {".xls", ".xlsx", ".xlsm", ".pdf", ".doc", ".docx"}
    for file_path in package_root.rglob("*"):
        if not file_path.is_file():
            continue
        if file_path.suffix.lower() in forbidden_extensions:
            raise ValueError(f"Forbidden source file in package: {file_path}")
        if file_path.suffix == ".json":
            text = file_path.read_text(encoding="utf-8")
            json.loads(text)
            forbidden_patterns = [
                r"[A-Za-z]:\\",
                r"file://",
                r"/home/",
                r"/Users/",
                re.escape(WORKBOOK_FILENAME),
                re.escape(METHODOLOGY_FILENAME),
            ]
            if any(re.search(pattern, text, re.IGNORECASE) for pattern in forbidden_patterns):
                raise ValueError(f"Private path or source filename in {file_path}")
    for component in manifest["components"].values():
        target = package_root / component["path"]
        if not target.exists():
            raise ValueError(f"Missing component: {component['path']}")
        if component["checksum"] != f"sha256:{sha256_file(target)}":
            raise ValueError(f"Component checksum mismatch: {component['path']}")
    card_index = load_json(package_root / manifest["components"]["cardIndex"]["path"])
    methodology = load_json(
        package_root / manifest["components"]["methodology"]["path"]
    )
    config = load_json(CONFIG_ROOT / "catalog.json")
    if len(card_index["cards"]) != config["expectedCardCount"]:
        raise ValueError(
            f"Catalog package must contain exactly {config['expectedCardCount']} cards"
        )
    if len(methodology["concepts"]) != 24:
        raise ValueError("Catalog package must contain exactly 24 methodology concepts")
    sheets: dict[str, int] = {}
    cards_by_id: dict[str, dict[str, Any]] = {}
    locators: set[tuple[str, str]] = set()
    for entry in card_index["cards"]:
        detail = package_root / entry["detailPath"]
        if entry["checksum"] != f"sha256:{sha256_file(detail)}":
            raise ValueError(f"Card checksum mismatch: {entry['cardId']}")
        card = load_json(detail)
        cards_by_id[card["cardId"]] = card
        locator = card["sourceLocator"]
        locator_key = (locator["sheetName"], locator["cellRange"])
        if locator_key in locators:
            raise ValueError(f"Duplicate source region: {locator_key}")
        locators.add(locator_key)
        sheets[locator["sheetName"]] = sheets.get(locator["sheetName"], 0) + 1
        if not card["attributions"] or not locator["cellRange"]:
            raise ValueError(f"Missing provenance: {entry['cardId']}")
        public_text = json.dumps(
            {
                key: card[key]
                for key in (
                    "title",
                    "description",
                    "objectives",
                    "organisation",
                    "execution",
                    "rules",
                    "constraints",
                    "timing",
                    "rotations",
                    "participants",
                    "roles",
                )
            },
            ensure_ascii=False,
        )
        if TEAM_NAME_PATTERN.search(public_text):
            raise ValueError(f"Unnormalized team reference in card {entry['cardId']}")
    if sheets != config["expectedCardsPerSheet"]:
        raise ValueError(
            f"Unexpected official-card distribution: expected "
            f"{config['expectedCardsPerSheet']}, got {sheets}"
        )
    asset_index = load_json(package_root / manifest["components"]["assetIndex"]["path"])
    assets_by_id = {asset["assetId"]: asset for asset in asset_index["assets"]}
    if len(assets_by_id) != config["expectedCardCount"] * 2:
        raise ValueError("Each card must have one diagram and one source-preview asset")
    for card in cards_by_id.values():
        resolved_assets = [assets_by_id.get(asset_id) for asset_id in card["mediaAssetIds"]]
        if any(asset is None for asset in resolved_assets):
            raise ValueError(f"Unresolved asset reference in card {card['cardId']}")
        if {asset["kind"] for asset in resolved_assets if asset} != {
            "diagram",
            "sourcePreview",
        }:
            raise ValueError(f"Incomplete visual provenance for card {card['cardId']}")
    for asset in asset_index["assets"]:
        for variant_name in ("thumbnail", "full"):
            variant = asset[variant_name]
            if not variant:
                continue
            target = package_root / variant["path"]
            if not target.exists():
                raise ValueError(f"Missing asset: {variant['path']}")
            if variant["checksum"] != f"sha256:{sha256_file(target)}":
                raise ValueError(f"Asset checksum mismatch: {variant['path']}")


def render_regions_with_libreoffice(
    workbook_path: Path,
    regions: list[CardRegion],
    output_root: Path,
) -> dict[tuple[str, str], Path]:
    try:
        import uno  # type: ignore[import-not-found]
        from com.sun.star.beans import PropertyValue  # type: ignore[import-not-found]
    except ImportError:
        return {}

    port = available_port()
    profile = output_root / "lo-profile"
    command = [
        "soffice",
        f"-env:UserInstallation={path_to_url(profile)}",
        "--headless",
        "--norestore",
        "--nodefault",
        f"--accept=socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext",
    ]
    process = subprocess.Popen(
        command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
    )
    rendered: dict[tuple[str, str], Path] = {}
    try:
        local_context = uno.getComponentContext()
        resolver = local_context.ServiceManager.createInstanceWithContext(
            "com.sun.star.bridge.UnoUrlResolver", local_context
        )
        context = None
        for _ in range(60):
            try:
                context = resolver.resolve(
                    f"uno:socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext"
                )
                break
            except Exception:
                time.sleep(0.25)
        if context is None:
            return {}
        desktop = context.ServiceManager.createInstanceWithContext(
            "com.sun.star.frame.Desktop", context
        )
        hidden = make_property(PropertyValue, "Hidden", True)
        grouped_regions: dict[str, list[CardRegion]] = {}
        for region in regions:
            grouped_regions.setdefault(region.sheet_name, []).append(region)
        document = None
        try:
            for index, (sheet_name, sheet_regions) in enumerate(grouped_regions.items()):
                document = desktop.loadComponentFromURL(
                    path_to_url(workbook_path), "_blank", 0, (hidden,)
                )
                if document is None:
                    continue
                sheets = document.getSheets()
                sheet_names = list(sheets.getElementNames())
                for name in sheet_names:
                    if name != sheet_name:
                        sheets.removeByName(name)
                target_sheet = sheets.getByName(sheet_name)
                controller = document.getCurrentController()
                if controller is not None and hasattr(controller, "setActiveSheet"):
                    controller.setActiveSheet(target_sheet)
                page_styles = document.getStyleFamilies().getByName("PageStyles")
                page_style = page_styles.getByName(target_sheet.PageStyle)
                if hasattr(page_style, "ScaleToPagesX"):
                    page_style.ScaleToPagesX = 1
                    page_style.ScaleToPagesY = 1
                for segment_index, region in enumerate(sheet_regions):
                    cell_range = target_sheet.getCellRangeByName(region.cell_range)
                    target_sheet.setPrintAreas((cell_range.getRangeAddress(),))
                    pdf_path = output_root / f"region-{index:02d}-{segment_index:03d}.pdf"
                    filter_data = (
                        make_property(PropertyValue, "Selection", cell_range),
                        make_property(PropertyValue, "SinglePageSheets", True),
                    )
                    export_properties = (
                        make_property(PropertyValue, "FilterName", "calc_pdf_Export"),
                        make_property(PropertyValue, "Overwrite", True),
                        make_property(PropertyValue, "FilterData", filter_data),
                    )
                    document.storeToURL(path_to_url(pdf_path), export_properties)
                    png_prefix = output_root / f"region-{index:02d}-{segment_index:03d}"
                    subprocess.run(
                        [
                            "pdftoppm",
                            "-f",
                            "1",
                            "-singlefile",
                            "-r",
                            "150",
                            "-png",
                            str(pdf_path),
                            str(png_prefix),
                        ],
                        check=True,
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                    )
                    png_path = png_prefix.with_suffix(".png")
                    if png_path.exists():
                        rendered[(region.sheet_name, region.cell_range)] = png_path
                document.close(True)
                document = None
        finally:
            if document is not None:
                document.close(True)
    except Exception as error:
        print(f"LibreOffice rendering fallback: {error}", file=sys.stderr)
        return {}
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()
    return rendered


def render_fallback_preview(
    card: dict[str, Any], raw_values: list[dict[str, Any]]
) -> Image.Image:
    image = Image.new("RGB", (1600, 1000), "#f7f4eb")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default(size=24)
    small = ImageFont.load_default(size=17)
    draw.rounded_rectangle((40, 40, 1560, 960), 24, fill="#ffffff", outline="#183c3b", width=4)
    draw.text((80, 75), card["title"] or "Senza titolo", fill="#102a2a", font=font)
    draw.text(
        (80, 130),
        f"{card['sourceLocator']['sheetName']} · {card['sourceLocator']['cellRange']}",
        fill="#60706f",
        font=small,
    )
    draw.line((80, 175, 1520, 175), fill="#d7ddd9", width=3)
    draw.text((80, 210), "PROCEDURE", fill="#d65d34", font=small)
    draw.multiline_text(
        (80, 250),
        wrap_text(card["execution"] or "Valore non disponibile", 95),
        fill="#1f302f",
        font=small,
        spacing=8,
    )
    draw.text((820, 210), "CONSTRAINTS", fill="#d65d34", font=small)
    draw.multiline_text(
        (820, 250),
        wrap_text(" ".join(card["constraints"] or []) or "Valore non disponibile", 65),
        fill="#1f302f",
        font=small,
        spacing=8,
    )
    draw.rectangle((260, 530, 1340, 900), fill="#e9b76a", outline="#ffffff", width=8)
    draw.line((800, 530, 800, 900), fill="#ffffff", width=8)
    draw.text((80, 920), f"{len(raw_values)} valori originali conservati", fill="#60706f", font=small)
    return image


def collect_raw_values(
    worksheet: Any,
    min_col: int,
    min_row: int,
    max_col: int,
    max_row: int,
    normalization: dict[str, list[int]],
) -> list[dict[str, Any]]:
    values = []
    for row in worksheet.iter_rows(
        min_row=min_row, max_row=max_row, min_col=min_col, max_col=max_col
    ):
        for cell in row:
            if cell.value is None or str(cell.value).strip() == "":
                continue
            raw_type = (
                "formula"
                if getattr(cell, "data_type", None) == "f"
                else "datetime"
                if isinstance(cell.value, datetime)
                else "date"
                if isinstance(cell.value, date)
                else "time"
                if isinstance(cell.value, datetime_time)
                else "boolean"
                if isinstance(cell.value, bool)
                else "number"
                if isinstance(cell.value, (int, float))
                else "string"
            )
            raw_value = (
                cell.value.isoformat()
                if isinstance(cell.value, (date, datetime, datetime_time))
                else cell.value
            )
            values.append(
                {
                    "cell": cell.coordinate,
                    "rawType": raw_type,
                    "rawValue": raw_value,
                    "normalizedPath": normalized_path_for_cell(
                        cell.row - min_row,
                        cell.column - min_col,
                        normalization,
                    ),
                    "transformation": None,
                }
            )
    return values


def normalized_path_for_cell(
    row_offset: int,
    col_offset: int,
    normalization: dict[str, list[int]],
) -> str | None:
    paths = {
        "title": "title",
        "classification": "proposalTypeTermId",
        "timingPattern": "timing.workPattern",
        "totalTime": "timing.durationMinutes",
        "execution": "execution",
        "constraints": "constraints[0]",
    }
    for name, path in paths.items():
        if normalization.get(name) == [row_offset, col_offset]:
            return path
    return None


def proposal_term(classification: str | None, sheet_name: str) -> str | None:
    normalized = slugify(classification or "")
    if normalized.startswith("drill"):
        return "proposal-drill-to-feel"
    if normalized in {"ssg", "small-sided-games"}:
        return "proposal-small-sided-games"
    if normalized.startswith("game-like"):
        return "proposal-game-like"
    sheet_mapping = {
        "DRILL uff.": "proposal-drill-to-feel",
        "SSG uff": "proposal-small-sided-games",
        "GAME LIKE uff.": "proposal-game-like",
        "GIOCO uff.": "proposal-match",
        "GAME LIKE": "proposal-game-like",
        "GAME LIKE 2": "proposal-game-like",
        "GIOCO": "proposal-match",
    }
    return sheet_mapping.get(sheet_name)


def training_method_term(value: str | None) -> str | None:
    normalized = slugify(value or "")
    mapping = {
        "costant": "method-constant",
        "constant": "method-constant",
        "random": "method-random",
        "serial": "method-serial",
        "analytic": "method-analytic",
        "rwr": None,
    }
    return mapping.get(normalized)


def parse_duration(value: str | None) -> int | None:
    if not value:
        return None
    numbers = [int(item) for item in re.findall(r"\d+", value)]
    if not numbers:
        return None
    if "x" in value.lower() and len(numbers) >= 2:
        return numbers[0] * numbers[1]
    return numbers[0]


def field_state(value: Any) -> dict[str, Any]:
    return {
        "state": "known" if value not in (None, "") else "unknown",
        "note": None,
    }


def unknown_field(note: str | None = None) -> dict[str, Any]:
    return {"state": "unknown", "note": note}


def clean_value(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def slugify(value: str) -> str:
    value = value.casefold()
    value = re.sub(r"[^a-z0-9]+", "-", value)
    return value.strip("-")


def wrap_text(value: str, width: int) -> str:
    words = value.split()
    lines: list[str] = []
    current: list[str] = []
    for word in words:
        if len(" ".join(current + [word])) > width and current:
            lines.append(" ".join(current))
            current = [word]
        else:
            current.append(word)
    if current:
        lines.append(" ".join(current))
    return "\n".join(lines)


def assert_source(path: Path, expected_checksum: str) -> None:
    if not path.exists():
        raise FileNotFoundError(f"Private source not found: {path}")
    actual = sha256_file(path)
    if actual != expected_checksum:
        raise ValueError(f"Source checksum mismatch for {path.name}: {actual}")


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def path_to_url(path: Path) -> str:
    return path.resolve().as_uri()


def available_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def column_name(column_number: int) -> str:
    result = ""
    while column_number:
        column_number, remainder = divmod(column_number - 1, 26)
        result = chr(65 + remainder) + result
    return result


def make_property(property_type: Any, name: str, value: Any) -> Any:
    prop = property_type()
    prop.Name = name
    prop.Value = value
    return prop


if __name__ == "__main__":
    raise SystemExit(main())
