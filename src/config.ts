import "dotenv/config";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const promptsFolder = resolve(__dirname, "../prompts");

export const config = {
  neo4j: {
    url: process.env.NEO4J_URI ?? "bolt://localhost:7687",
    username: process.env.NEO4J_USER ?? "neo4j",
    password: process.env.NEO4J_PASSWORD ?? "password",
    indexName: "chunks_index",
    searchType: "vector" as const,
    textNodeProperties: ["text"] as string[],
    nodeLabel: "Chunk",
  },
  openRouter: {
    nlpModel: process.env.NLP_MODEL ?? "gpt-4o-mini",
    url: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY ?? "",
    temperature: 0.3,
    maxRetries: 2,
    defaultHeaders: {
      "HTTP-Referer": process.env.OPENROUTER_SITE_URL ?? "",
      "X-Title": process.env.OPENROUTER_SITE_NAME ?? "",
    },
  },
  embedding: {
    modelName: process.env.EMBEDDING_MODEL ?? "Xenova/all-MiniLM-L6-v2",
  },
  textSplitter: {
    chunkSize: 3000,
    chunkOverlap: 500,
  },
  similarity: {
    topK: 30,
  },
  pdf: {
    dir: process.env.PDF_DIR ?? "./pdfs",
  },
  promptConfig: JSON.parse(
    readFileSync(`${promptsFolder}/answerPrompt.json`, "utf-8"),
  ),
  templateText: readFileSync(`${promptsFolder}/template.txt`, "utf-8"),
  output: {
    answersFolder: "./respostas",
    fileName: "resposta",
  },
} as const;
