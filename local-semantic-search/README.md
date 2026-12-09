# Local NLP and Semantic Search

A standalone Python learning project with two stages:

1. Classify text with a pretrained DistilBERT sentiment model.
2. Use the same concepts—tokenization, model inputs, inference, and scores—to
   understand semantic search over project documents.

This is a separate application beside the TKAM.PROJECTION browser app in the
same repository. The semantic search CLI can search the repository's documents
by passing its root `docs/` directory to `--docs`.

## Setup

Run from this project directory:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

The first model use downloads model files and requires an internet connection.
Models are cached locally for later runs. Use `--device cpu` to force CPU
inference; automatic mode uses the first CUDA GPU when PyTorch can access one.

## Stage 1: DistilBERT classification

```bash
python classify.py "I really enjoyed this book."
python classify.py --device cpu "This was a frustrating experience."
```

This uses a pretrained English sentiment model and returns `POSITIVE` or
`NEGATIVE` with a confidence score. It does not train a new classifier or
recognize arbitrary topics. The model is a focused example for learning how
text classification works. Inputs longer than the model limit are truncated.

## Stage 2: Semantic search

The current retrieval prototype is `search.py`:

```bash
python search.py "How can I check whether my graphics card works?"
python search.py "CUDA availability" --docs /path/to/tkamprojection/docs
```

It reads UTF-8 Markdown and plain-text files, combines paragraphs into passages
of roughly 800 characters, embeds passages and a query, then ranks passages by
cosine similarity. It prints source paths and passages rather than generating
answers. Search scores are ranking signals, not calibrated probabilities;
passage embeddings are recomputed for each query.

See [the project plan](docs/project-plan.md) for the learning sequence,
pseudocode, limitations, and later improvements.
