"""Explicit offline import/generation/validation/export. No downloads or services."""

import argparse
from importlib.metadata import version
from pathlib import Path
import json
from time import perf_counter

from .catalog import import_catalog, validate_catalog
from .common import ImportFailure
from .generation import generate, validate_generation
from .bundles import export_bundle, validate_bundle


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Matchbox offline catalog import and validation, deterministic generation and static export. No downloads or services."
    )
    parser.add_argument("--version", action="version", version=version("matchbox-data"))
    commands = parser.add_subparsers(dest="command")
    importer = commands.add_parser("import", help="Validate local inputs and build a new local-only catalog")
    importer.add_argument("--embedding", type=Path, required=True)
    importer.add_argument("--images", type=Path, required=True)
    importer.add_argument("--embedding-profile", type=Path, required=True)
    importer.add_argument("--rights", type=Path, required=True)
    importer.add_argument("--review", type=Path, required=True)
    importer.add_argument("--output", type=Path, required=True)
    validator = commands.add_parser("validate", help="Validate catalog, vectors, provenance and image references")
    targets = validator.add_mutually_exclusive_group(required=True)
    targets.add_argument("--catalog", type=Path)
    targets.add_argument("--generation", type=Path)
    targets.add_argument("--bundle", type=Path)
    validator.add_argument("--source-catalog", type=Path, help="Required with --generation; recomputes explanations with --bundle")
    validator.add_argument("--release-profile", choices=["local", "public"], default="local")
    generator = commands.add_parser("generate", help="Create a new deterministic private candidate batch")
    generator.add_argument("--catalog", type=Path, required=True)
    generator.add_argument("--config", type=Path, required=True)
    generator.add_argument("--output", type=Path, required=True)
    exporter = commands.add_parser("export", help="Export a minimal static bundle to a new directory")
    exporter.add_argument("--catalog", type=Path, required=True)
    exporter.add_argument("--generation", type=Path, required=True)
    exporter.add_argument("--output", type=Path, required=True)
    exporter.add_argument("--release-profile", choices=["local", "public"], default="local")
    exporter.add_argument("--approval", type=Path, help="Required explicit public candidate/asset allowlist")
    args = parser.parse_args()
    started = perf_counter()
    try:
        if args.command == "import":
            catalog = import_catalog(embedding_path=args.embedding, image_root=args.images,
                                     profile_path=args.embedding_profile, rights_path=args.rights,
                                     review_path=args.review, output=args.output,
                                     progress=lambda done, total: print(f"Processed {done}/{total} images", flush=True))
        elif args.command == "validate":
            if args.catalog:
                catalog = validate_catalog(args.catalog, args.release_profile)
            elif args.bundle:
                index = validate_bundle(args.bundle, args.release_profile, args.source_catalog)
                print(json.dumps({"bundleId": index["bundleId"], "puzzles": len(index["puzzles"]), "releaseProfile": index["releaseProfile"]}))
                return
            else:
                if not args.source_catalog or args.release_profile != "local":
                    raise ImportFailure("Generation validation requires --source-catalog and the local profile.")
                batch, _ = validate_generation(args.generation, args.source_catalog)
                print(json.dumps({"batchId": batch["batchId"], "candidates": len(batch["candidates"]), "selected": len(batch["reviewSelection"])}))
                return
        elif args.command == "generate":
            batch = generate(args.catalog, args.config, args.output)
            print(json.dumps({"batchId": batch["batchId"], "candidates": len(batch["candidates"]), "selected": len(batch["reviewSelection"]), "metricAudit": batch["metric"]["audit"], "elapsedSeconds": perf_counter() - started}))
            return
        elif args.command == "export":
            index = export_bundle(args.catalog, args.generation, args.output, args.release_profile, args.approval)
            print(json.dumps({"bundleId": index["bundleId"], "puzzles": len(index["puzzles"]), "releaseProfile": index["releaseProfile"], "elapsedSeconds": perf_counter() - started}))
            return
        else:
            parser.print_help()
            return
        print(json.dumps({"catalogId": catalog["catalogId"], "releaseProfile": catalog["releaseProfile"], "counts": catalog["counts"]}, sort_keys=True))
    except (ImportFailure, OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
