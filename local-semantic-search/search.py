"""Search TKAM.PROJECTION text documents using local semantic embeddings.

PURPOSE:
    Find passages in local Markdown and plain-text files that are semantically
    similar to a natural-language query.

RESPONSIBILITIES:
    Read supported files, split their text into passages, embed passages and a
    query, and print the highest-scoring passages with source paths.

EXCLUSIONS:
    Does not generate answers, persist an embedding index, or modify documents.

DEPENDENCIES:
    NumPy and Sentence Transformers; model weights are cached locally by the
    Sentence Transformers runtime after the first download.

ARCHITECTURAL ROLE:
    Standalone Python utility at the project root. It is separate from the
    TKAM.PROJECTION browser application.

CONSTRAINTS:
    Searches UTF-8 .txt and .md files. Scores are ranking signals, not
    calibrated probabilities. Default document directory is the project docs/.

MAINTENANCE:
    Keep the usage and behavior descriptions in the project plan synchronized
    with this module.
"""

from __future__ import annotations

import argparse
from pathlib import Path
import re
import sys
from typing import Sequence

import numpy as np
from sentence_transformers import SentenceTransformer


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
CHUNK_SIZE = 800
SUPPORTED_SUFFIXES = {".md", ".txt"}


def read_documents(directory: Path) -> list[tuple[str, str]]:
    """Read non-empty UTF-8 documents under a directory.

    Args:
        directory: Existing root directory to search recursively.

    Returns:
        Pairs of project-relative filename and document text. Files are read in
        sorted path order for repeatable result ordering.

    Side effects:
        Reads local files and writes warnings for unreadable files to stderr.
    """
    documents: list[tuple[str, str]] = []
    for path in sorted(directory.rglob("*")):
        if not path.is_file() or path.suffix.lower() not in SUPPORTED_SUFFIXES:
            continue

        try:
            text = path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as error:
            print(f"Skipping unreadable file {path}: {error}", file=sys.stderr)
            continue

        if text.strip():
            documents.append((path.as_posix(), text))

    return documents


def split_into_chunks(text: str, max_chars: int = CHUNK_SIZE) -> list[str]:
    """Group paragraphs into bounded passages while retaining their text.

    Args:
        text: Source document content.
        max_chars: Approximate maximum passage length; must be positive.

    Returns:
        Non-empty passages in source order.

    Raises:
        ValueError: If max_chars is not positive.
    """
    if max_chars < 1:
        raise ValueError("max_chars must be a positive integer")

    paragraphs = [
        paragraph.strip()
        for paragraph in re.split(r"\n\s*\n", text)
        if paragraph.strip()
    ]
    chunks: list[str] = []
    current = ""

    for paragraph in paragraphs:
        if len(paragraph) > max_chars:
            if current:
                chunks.append(current)
                current = ""
            chunks.extend(
                paragraph[start : start + max_chars]
                for start in range(0, len(paragraph), max_chars)
            )
            continue

        combined = f"{current}\n{paragraph}" if current else paragraph
        if current and len(combined) > max_chars:
            chunks.append(current)
            current = paragraph
        else:
            current = combined

    if current:
        chunks.append(current)
    return chunks


def build_passages(
    documents: Sequence[tuple[str, str]],
) -> list[tuple[str, str]]:
    """Pair each source filename with its non-empty text passages."""
    passages: list[tuple[str, str]] = []
    for filename, text in documents:
        passages.extend(
            (filename, chunk) for chunk in split_into_chunks(text)
        )
    return passages


def parse_arguments(argv: Sequence[str] | None = None) -> argparse.Namespace:
    """Parse and validate the command-line options."""
    parser = argparse.ArgumentParser(
        description="Search local Markdown and plain-text documents by meaning."
    )
    parser.add_argument("query", help="Question or phrase to search for")
    parser.add_argument(
        "--docs",
        type=Path,
        default=Path("docs"),
        help="Documents directory (default: docs/)",
    )
    parser.add_argument(
        "--top", type=int, default=5, help="Number of matches to show (default: 5)"
    )
    parser.add_argument(
        "--device",
        choices=("auto", "cpu"),
        default="auto",
        help="Embedding device selection (default: automatic)",
    )
    args = parser.parse_args(argv)

    if not args.query.strip():
        parser.error("query must contain non-whitespace text")
    if args.top < 1:
        parser.error("--top must be a positive integer")
    if not args.docs.exists():
        parser.error(f"documents directory does not exist: {args.docs}")
    if not args.docs.is_dir():
        parser.error(f"documents path is not a directory: {args.docs}")
    return args


def main(argv: Sequence[str] | None = None) -> int:
    """Run one local semantic search and return a process status code."""
    args = parse_arguments(argv)
    passages = build_passages(read_documents(args.docs))
    if not passages:
        print(
            f"No non-empty .txt or .md passages found under {args.docs}.",
            file=sys.stderr,
        )
        return 1

    try:
        model_options = {"device": "cpu"} if args.device == "cpu" else {}
        model = SentenceTransformer(MODEL_NAME, **model_options)
        print(f"Encoding {len(passages)} passages...", file=sys.stderr)
        passage_vectors = model.encode(
            [text for _, text in passages],
            normalize_embeddings=True,
            show_progress_bar=True,
        )
        query_vector = model.encode(
            [args.query], normalize_embeddings=True, show_progress_bar=False
        )[0]
    except Exception as error:
        print(f"Could not load the embedding model or encode text: {error}", file=sys.stderr)
        return 2

    scores = np.dot(np.asarray(passage_vectors), np.asarray(query_vector))
    best_indices = np.argsort(scores)[::-1][: min(args.top, len(passages))]
    for rank, index in enumerate(best_indices, start=1):
        filename, text = passages[int(index)]
        print(f"\n{rank}. {filename}  (score: {scores[index]:.3f})")
        print(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
