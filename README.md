# ai-pdf-reader

Pipeline RAG (Retrieval-Augmented Generation) que ingere documentos PDF em um vector store Neo4j e responde perguntas em linguagem natural com base no conteudo dos documentos.

O LLM nunca ve o documento completo — apenas os chunks mais relevantes sao injetados como contexto no prompt.

## Tech Stack

| Tecnologia | Uso | Docs |
|---|---|---|
| [TypeScript](https://www.typescriptlang.org/) | Linguagem principal | [Docs](https://www.typescriptlang.org/docs/) |
| [LangChain.js](https://js.langchain.com/) | Orquestracao da pipeline RAG | [Docs](https://js.langchain.com/docs/) |
| [Neo4j](https://neo4j.com/) | Vector store com vector search index | [Docs](https://neo4j.com/docs/) |
| [OpenRouter](https://openrouter.ai/) | Gateway para LLMs (default: `gpt-4o-mini`) | [Docs](https://openrouter.ai/docs) |
| [HuggingFace Transformers.js](https://huggingface.co/docs/transformers.js/) | Embeddings locais (`Xenova/all-MiniLM-L6-v2`) | [Docs](https://huggingface.co/docs/transformers.js/) |
| [Docker](https://www.docker.com/) | Container Neo4j via Docker Compose | [Docs](https://docs.docker.com/) |

## Pre-requisitos

- Node.js >= 20
- Docker e Docker Compose
- Chave de API do [OpenRouter](https://openrouter.ai/)

## Rodando em dev

```bash
# 1. Instale as dependencias
yarn install

# 2. Configure as variaveis de ambiente
cp .env.example .env
# Edite o .env com sua OPENROUTER_API_KEY

# 3. Suba o Neo4j
yarn docker:up
# UI disponivel em http://localhost:7474 (user: neo4j / password: password)

# 4. Ingira um PDF
yarn ingest ./pdfs/seu-documento.pdf

# 5. Faca perguntas sobre o documento
yarn query
```

## Scripts

| Comando | Descricao |
|---|---|
| `yarn build` | Compila TypeScript |
| `yarn start:dev` | Roda com watch mode |
| `yarn ingest <file>` | Ingere um PDF no Neo4j |
| `yarn query` | REPL interativo de perguntas |
| `yarn docker:up` | Sobe o container Neo4j |
| `yarn docker:down` | Para o container Neo4j |
| `yarn db:reset` | Reseta o banco de dados |
