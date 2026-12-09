"""Classify text with a pretrained DistilBERT sentiment model.

PURPOSE:
    Demonstrate transformer-based text classification from a local CLI.

RESPONSIBILITIES:
    Accept one text input, run a pretrained binary sentiment classifier, and
    display its predicted label and confidence score.

EXCLUSIONS:
    Does not train a model, define custom categories, or classify project files.

DEPENDENCIES:
    PyTorch and Hugging Face Transformers. The model is downloaded and cached
    locally on first use.

ARCHITECTURAL ROLE:
    First hands-on learning milestone in the standalone Local NLP project.

CONSTRAINTS:
    The selected model predicts positive or negative English sentiment. It is
    not a general-purpose topic classifier. Long inputs are truncated to the
    model's supported token length.

MAINTENANCE:
    Keep the model scope and CLI examples synchronized with project-plan.md.
"""

from __future__ import annotations

import argparse
import sys

import torch
from transformers import pipeline


MODEL_NAME = "distilbert/distilbert-base-uncased-finetuned-sst-2-english"


def parse_arguments() -> argparse.Namespace:
    """Read text and runtime selection from command-line arguments."""
    parser = argparse.ArgumentParser(
        description="Classify English text as positive or negative sentiment."
    )
    parser.add_argument("text", nargs="+", help="Text to classify")
    parser.add_argument(
        "--device",
        choices=("auto", "cpu"),
        default="auto",
        help="Use an available CUDA GPU automatically or force CPU (default: auto)",
    )
    return parser.parse_args()


def main() -> int:
    """Run the pretrained classifier and print its predicted sentiment."""
    args = parse_arguments()
    text = " ".join(args.text).strip()
    if not text:
        print("Text must contain non-whitespace characters.", file=sys.stderr)
        return 2

    device = -1
    if args.device == "auto" and torch.cuda.is_available():
        device = 0

    try:
        classifier = pipeline(
            "text-classification",
            model=MODEL_NAME,
            device=device,
        )
        result = classifier(text, truncation=True)[0]
    except Exception as error:
        print(f"Could not load the model or classify the text: {error}", file=sys.stderr)
        return 1

    print(f"Label: {result['label']}")
    print(f"Confidence: {result['score']:.3f}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
