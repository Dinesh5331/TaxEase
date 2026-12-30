"""Upload the backend to a Hugging Face Docker Space.

    python scripts/deploy_space.py <user>/<space> --dry-run     # list what would be uploaded
    python scripts/deploy_space.py <user>/<space>               # upload (needs `huggingface-cli login` first)

Only the files listed here are sent: never .env, the virtualenv, tests or demo data. A public Space makes these
files public. Secrets (DATABASE_URL, GROQ_API_KEY, SECRET_KEY) are set in the Space's settings, not uploaded.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

CODE_DIRS = ("api", "rag", "rules", "extractors", "services", "ocr")
CODE_SUFFIXES = (".py", ".yaml")
FILES = ("requirements.txt", "Dockerfile", ".dockerignore")
CORPUS = (("docs/eligibility", "*.txt"), ("docs/laws", "*.pdf"), ("docs/Guidelines", "*.pdf"))
SKIP_PARTS = {"__pycache__", "source"}

SPACE_README = """---
title: TaxEase API
sdk: docker
app_port: 7860
---

Backend API for TaxEase. Health check: `/api/health`.
"""


def files_to_upload() -> list:
    out = []
    for d in CODE_DIRS:
        for p in (ROOT / d).rglob("*"):
            rel = p.relative_to(ROOT)
            # api/rag/ is a gitignored leftover of an old download, not the rag package
            if (p.is_file() and p.suffix in CODE_SUFFIXES and not SKIP_PARTS & set(rel.parts)
                    and rel.parts[:2] != ("api", "rag")):
                out.append(rel)
    out += [Path(f) for f in FILES]
    for folder, pattern in CORPUS:
        out += [p.relative_to(ROOT) for p in sorted((ROOT / folder).glob(pattern))]
    current = ROOT / "vectorstore" / "CURRENT"
    if current.exists():                      # ship only the index version being served
        version = ROOT / "vectorstore" / "versions" / current.read_text(encoding="utf-8").strip()
        out += [current.relative_to(ROOT)] + [p.relative_to(ROOT) for p in sorted(version.iterdir())]
    return sorted(set(out))


def index_matches_corpus() -> str:
    """Empty if the local index can be reused by the build; otherwise why it cannot."""
    sys.path.insert(0, str(ROOT))
    import json
    from rag.config import DOCUMENT_SOURCES, INDEX_SCHEMA_VERSION, PROJECT_ROOT
    from rag.index_store import corpus_manifest
    try:
        version = (ROOT / "vectorstore" / "CURRENT").read_text(encoding="utf-8").strip()
        meta = json.loads((ROOT / "vectorstore" / "versions" / version / "meta.json").read_text(encoding="utf-8"))
    except OSError:
        return "no local index"
    if meta["schema_version"] != INDEX_SCHEMA_VERSION:
        return "index schema is out of date"
    indexed = {p: v["sha256"] for p, v in meta["documents"].items()}
    return "" if indexed == corpus_manifest(DOCUMENT_SOURCES, PROJECT_ROOT) else "corpus changed since the index was built"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("repo_id", help="<user>/<space name>")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args(argv)

    files = files_to_upload()
    total = sum((ROOT / f).stat().st_size for f in files)
    stale = index_matches_corpus()
    print(f"{len(files)} files, {total / 1e6:.0f} MB")
    print("search index: " + ("will be reused" if not stale else f"will be rebuilt during the build ({stale})"))
    if args.dry_run:
        for f in files:
            print("  ", f.as_posix())
        return 0

    from huggingface_hub import CommitOperationAdd, HfApi
    api = HfApi()
    api.create_repo(args.repo_id, repo_type="space", space_sdk="docker", exist_ok=True)
    operations = [CommitOperationAdd(path_in_repo=f.as_posix(), path_or_fileobj=str(ROOT / f)) for f in files]
    operations.append(CommitOperationAdd(path_in_repo="README.md", path_or_fileobj=SPACE_README.encode("utf-8")))
    api.create_commit(args.repo_id, operations, commit_message="Deploy TaxEase API", repo_type="space")
    print(f"Uploaded. Build logs: https://huggingface.co/spaces/{args.repo_id}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
