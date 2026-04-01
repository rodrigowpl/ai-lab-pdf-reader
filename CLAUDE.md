# CLAUDE.md

## Overview

RAG (Retrieval-Augmented Generation) pipeline that ingests PDF documents into a Neo4j vector store and answers natural language questions grounded in the document content. Built with LangChain.js and TypeScript.

## Commands

```bash
yarn install          # Install dependencies
yarn build            # Compile TypeScript
yarn start:dev        # Run with watch mode
yarn ingest <file>    # Ingest a PDF into Neo4j
yarn query            # Interactive Q&A REPL
yarn docker:up        # Start Neo4j container
yarn docker:down      # Stop Neo4j container
```

## Architecture

Two-phase RAG pipeline:

1. **Ingestion**: PDF → page extraction → recursive text chunking (1000 chars, 200 overlap) → local HuggingFace embeddings → Neo4j vector store
2. **Query**: User question → embed with same model → similarity search (top-K, score > 0.5) → inject context into prompt template → LLM response via OpenRouter

The LLM never sees the full document — only the most relevant chunks.

## Tech Stack

- **Runtime**: Node.js >= 20, TypeScript (ES2022, NodeNext modules), tsx
- **Orchestration**: LangChain.js (`@langchain/core`, `@langchain/community`, `@langchain/openai`)
- **LLM**: OpenAI-compatible models via OpenRouter (default: `gpt-4o-mini`)
- **Embeddings**: HuggingFace Transformers local (`Xenova/all-MiniLM-L6-v2`)
- **Vector Store**: Neo4j 5.26 Community with vector search index
- **PDF Parsing**: `pdf-parse` via LangChain `PDFLoader`
- **Infra**: Docker Compose for Neo4j

## Project Structure

```
ai/
├── src/
│   ├── index.ts              # CLI entry point (ingest / query commands)
│   ├── config.ts             # Centralized config (env vars + defaults)
│   ├── documentProcessor.ts  # PDF loading + text chunking
│   └── ai.ts                 # RAG chain: vector retrieval → prompt → LLM
├── prompts/
│   ├── answerPrompt.json     # Prompt config (role, instructions, constraints)
│   └── template.txt          # LangChain prompt template with placeholders
├── pdfs/                     # Input PDF files
├── docker-compose.yml        # Neo4j container
└── .env.example              # Environment variable template
```

## Key Files

| File | Responsibility |
|------|---------------|
| `src/index.ts` | CLI dispatcher — creates embeddings, vector store, and routes to `ingest` or `query` |
| `src/config.ts` | Loads `.env`, reads prompt files, exports typed config object |
| `src/documentProcessor.ts` | `DocumentProcessor` class — loads PDF with `PDFLoader`, splits with `RecursiveCharacterTextSplitter` |
| `src/ai.ts` | `AI` class — `retrieveVectorSearchResults()` does similarity search, `generateNLPResponse()` builds prompt and calls LLM, `answerQuestion()` chains both via `RunnableSequence` |
| `prompts/answerPrompt.json` | Externalized prompt configuration (role, task, instructions, constraints) |
| `prompts/template.txt` | LangChain template with `{role}`, `{task}`, `{context}`, `{question}` placeholders |

## Conventions

- ESM modules (`"type": "module"`, `.js` extensions in imports)
- No test framework configured yet
- Config is a single exported `config` object — not class-based, not dependency-injected
- Prompt engineering is externalized in `prompts/` — change behavior without touching code
- Neo4j stores chunks as `Chunk` nodes with an `embedding` property and a `chunks_index` vector index

## Environment Variables

See `.env.example`. Key variables:
- `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD` — Neo4j connection
- `OPENROUTER_API_KEY` — required for LLM calls
- `NLP_MODEL` — LLM model name (default: `gpt-4o-mini`)
- `EMBEDDING_MODEL` — HuggingFace model (default: `Xenova/all-MiniLM-L6-v2`)
- `PDF_DIR` — directory for PDF files
