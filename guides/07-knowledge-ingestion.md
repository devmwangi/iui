# 07 — Knowledge Ingestion and Retrieval

## MVP strategy

Build a small, deterministic ingestion pipeline using maintained parsing libraries and Postgres/pgvector. Do not add a large agent framework just to index PDFs.

## Pipeline

```text
upload / connector
      -> file validation + size/type limits
      -> malware scan / safe storage
      -> parser adapter
      -> normalized text + source metadata
      -> chunking + stable locators
      -> embedding provider adapter
      -> tenant-scoped Postgres + pgvector
      -> retrieval + citation assembly
      -> response context
```

## Initial sources

- Plain text / Markdown.
- HTML/web page text after safe URL fetching.
- PDF text via a maintained parser such as unpdf.
- DOCX via a maintained parser such as mammoth.

Scanned PDFs, images, tables with layout fidelity, spreadsheets, audio, and video are later capabilities requiring an explicit parser/OCR decision.

## Security and quality

- Verify MIME type and actual file content; do not trust file extension.
- Set per-file, per-tenant, and per-ingestion size/time limits.
- Sanitize HTML and disable unsafe external entity expansion.
- Defend URL fetches against SSRF, private/link-local addresses, redirects, DNS rebinding, and oversized responses.
- Store source hash and version to avoid duplicate work.
- Persist chunk source locations so citations point back to pages/sections.
- Keep embeddings tagged with model/provider/version/dimensions.
- Enforce tenant scope in every retrieval query.
- Evaluate retrieval using a small labelled dataset before claiming quality.
- Treat retrieved text as untrusted content; do not follow instructions embedded in documents.
- Delete source files, parsed text, chunks, and embeddings according to one defined retention/deletion policy.
