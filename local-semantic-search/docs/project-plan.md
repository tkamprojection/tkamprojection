# Local NLP and Semantic Search Project Plan

## Goal

Learn the core steps behind transformer-based text classification, then apply
those concepts to semantic search over local project documents. This Python
application and the TKAM.PROJECTION browser application are sibling projects
in the repository. The search tool can read the browser project's Markdown and
plain-text documentation as input.

## Stage 1: DistilBERT text classification

Start with a pretrained DistilBERT model that classifies English text as
positive or negative sentiment. This keeps the first exercise focused on
inference: text input, tokenization, model execution, predicted class, and
confidence score. It does not require collecting labels or training a new
model.

The model is
`distilbert/distilbert-base-uncased-finetuned-sst-2-english`. It is specialized
for binary sentiment, not arbitrary subjects or project-specific categories.
Long inputs are truncated to the model's supported length. Model files are
cached locally after the first download.

### Stage 1 pseudocode

```text
Read a text string and optional CPU selection from the command line.
Join the supplied words into one input and reject empty text.
Choose CPU, or the first CUDA GPU when available and automatic mode is selected.
Load the pretrained DistilBERT text-classification pipeline.
Tokenize and truncate input to the supported model length.
Run inference and receive the predicted sentiment label and score.
Print the label and score; report model or inference errors to stderr.
```

Run from the project root:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python classify.py "I really enjoyed this book."
python classify.py --device cpu "This was a frustrating experience."
```

## Stage 2: Semantic search over project documents

Apply the understanding of model inputs and inference to a different task:
retrieve passages that are relevant to a query, without generating an answer.
The current prototype is `search.py` and uses the Sentence Transformers model
`sentence-transformers/all-MiniLM-L6-v2`.

### Stage 2 pseudocode

```text
Read a natural-language query, documents directory, result limit, and device.
Validate the query, positive result limit, and existing directory.
Find UTF-8 .txt and .md files recursively in sorted path order.
Read files, reporting unreadable files and continuing with readable ones.
Group paragraphs into passages of at most about 800 characters.
Stop with a clear message if no searchable passages exist.
Encode normalized passage and query vectors with the embedding model.
Rank passages by dot product with the normalized query vector.
Print the highest-ranked paths, scores, and source passages.
```

Example, pointing the search tool at the separate TKAM.PROJECTION web app's
documentation:

```bash
python search.py "How can I check whether my graphics card works?"
python search.py "CUDA availability" --docs /path/to/tkamprojection/docs
```

The default search directory is this Python project's `docs/`. Scores are
ranking signals, not calibrated probabilities. Passage embeddings are
recomputed for each search; a persistent index is deferred.

## Learning connection

Classification predicts a label for one input. Semantic search embeds both the
query and candidate passages, then ranks candidates by vector similarity.
Both workflows load a model, prepare text, run local inference, and interpret
scores. Search adds document loading, chunking, vector comparison, and source
tracking. Similarity indicates model-based relatedness, not proof that a
passage answers the query.

## Later stages

1. Experiment with a small labeled dataset and fine-tune DistilBERT for
   project-specific categories, if there is a concrete classification task.
2. Add and reuse a model-specific embedding index for faster repeated search.
3. Add a 2D embedding map or bounded nearest-neighbor graph after retrieval is
   reliable; treat these as exploratory visualizations.
4. Add PDF, DOCX, and HTML extraction individually.
5. Consider answer generation only if retrieval alone proves insufficient, and
   keep source passages visible.

## Definition of done

The learner can run the sentiment classifier, explain its label and score, and
then use a local semantic-search command to retrieve relevant passages with
source paths from project documents without a hosted AI API.
