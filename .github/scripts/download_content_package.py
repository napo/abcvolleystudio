#!/usr/bin/env python3
"""Download the private content package from a GitHub Release asset.

The package is never committed to git. It is built locally with
`npm run content:build` and published as a release asset (see README),
then downloaded here at build/CI time via the GitHub CLI, authenticated
with the workflow's own GITHUB_TOKEN.
"""

import argparse
import pathlib
import subprocess
import sys
import tempfile
import zipfile


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--repo", required=True, help="owner/name")
    parser.add_argument("--tag", required=True, help="release tag, e.g. content-0.2.0")
    parser.add_argument("--asset", required=True, help="release asset file name")
    parser.add_argument("--dest", required=True, help="extraction directory")
    parser.add_argument("--version", required=True, help="content version, e.g. 0.2.0")
    args = parser.parse_args()

    dest = pathlib.Path(args.dest)
    dest.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp_name:
        tmp = pathlib.Path(tmp_name)
        subprocess.run(
            [
                "gh",
                "release",
                "download",
                args.tag,
                "--repo",
                args.repo,
                "--pattern",
                args.asset,
                "--dir",
                str(tmp),
                "--clobber",
            ],
            check=True,
        )
        with zipfile.ZipFile(tmp / args.asset) as archive:
            archive.extractall(dest)

    manifest = dest / args.version / "manifest.json"
    if not manifest.is_file():
        sys.exit(f"Expected manifest not found: {manifest}")


if __name__ == "__main__":
    main()
