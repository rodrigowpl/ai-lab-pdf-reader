import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { HuggingFaceTransformersEmbeddings } from "@langchain/community/embeddings/huggingface_transformers";
import { Neo4jVectorStore } from "@langchain/community/vectorstores/neo4j_vector";
import { ChatOpenAI } from "@langchain/openai";
import { config } from "./config.js";
import { DocumentProcessor } from "./documentProcessor.js";
import { AI } from "./ai.js";

function createEmbeddings() {
  return new HuggingFaceTransformersEmbeddings({
    model: config.embedding.modelName,
  });
}

function createNlpModel() {
  return new ChatOpenAI({
    temperature: config.openRouter.temperature,
    maxRetries: config.openRouter.maxRetries,
    model: config.openRouter.nlpModel,
    apiKey: config.openRouter.apiKey,
    configuration: {
      baseURL: config.openRouter.url,
      defaultHeaders: config.openRouter.defaultHeaders,
    },
  });
}

async function createVectorStore(
  embeddings: HuggingFaceTransformersEmbeddings,
) {
  return Neo4jVectorStore.fromExistingGraph(embeddings, config.neo4j);
}

async function clearAll(
  vectorStore: Neo4jVectorStore,
  nodeLabel: string,
): Promise<void> {
  console.log("🗑️  Removendo documentos existentes...");
  await vectorStore.query(`MATCH (n:\`${nodeLabel}\`) DETACH DELETE n`);
  console.log("✅ Documentos removidos com sucesso\n");
}

async function ingest(filePath: string): Promise<void> {
  const absolutePath = resolve(filePath);
  console.log(`\n📄 Processando: ${absolutePath}\n`);

  // Passo 1: Carrega PDF e faz chunking
  console.log("── Passo 1/2: Carregando PDF e criando chunks...");
  const documentProcessor = new DocumentProcessor(
    absolutePath,
    config.textSplitter,
  );
  const documents = await documentProcessor.loadAndSplit();

  // Passo 2: Gera embeddings e salva no Neo4j
  console.log("\n── Passo 2/2: Gerando embeddings e salvando no Neo4j...");
  const embeddings = createEmbeddings();
  const vectorStore = await createVectorStore(embeddings);

  await clearAll(vectorStore, config.neo4j.nodeLabel);

  for (const [index, doc] of documents.entries()) {
    console.log(
      `  ✅ Adicionando chunk ${index + 1}/${documents.length}`,
    );
    await vectorStore.addDocuments([doc]);
  }

  console.log(
    `\n✅ Ingestão completa! ${documents.length} chunks salvos no Neo4j.\n`,
  );
  await vectorStore.close();
}

async function query(): Promise<void> {
  console.log("\n🔍 Modo de consulta — faça perguntas sobre seus documentos");
  console.log(
    '   Exemplos: "quanto gastei de uber", "quais foram meus ganhos"',
  );
  console.log("   Digite 'sair' para encerrar.\n");

  const embeddings = createEmbeddings();
  const vectorStore = await createVectorStore(embeddings);
  const nlpModel = createNlpModel();

  const ai = new AI({
    nlpModel,
    vectorStore,
    promptConfig: config.promptConfig,
    templateText: config.templateText,
    topK: config.similarity.topK,
  });

  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (): void => {
    rl.question("💬 Pergunta: ", async (input) => {
      const trimmed = input.trim();

      if (!trimmed || trimmed.toLowerCase() === "sair") {
        console.log("\n👋 Até mais!\n");
        rl.close();
        await vectorStore.close();
        return;
      }

      try {
        const result = await ai.answerQuestion(trimmed);

        if (result.error) {
          console.log(`\n❌ ${result.error}\n`);
        } else {
          console.log(`\n📝 Resposta:\n${result.answer}\n`);
        }
      } catch (error) {
        console.error("❌ Erro ao processar pergunta:", error);
      }

      askQuestion();
    });
  };

  askQuestion();
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case "ingest": {
      const filePath = args[0];
      if (!filePath) {
        console.error("Uso: yarn ingest <caminho-do-pdf>");
        process.exit(1);
      }
      await ingest(filePath);
      break;
    }

    case "query": {
      await query();
      break;
    }

    default: {
      console.log(`
AI PDF Reader — RAG com Embeddings + Neo4j

Comandos:
  yarn ingest <arquivo.pdf>   Processa um PDF (chunking + embeddings) e salva no Neo4j
  yarn query                  Modo interativo de perguntas

Exemplos:
  yarn ingest ./pdfs/fatura-nb.pdf
  yarn query
      `);
    }
  }
}

main().catch((error) => {
  console.error("Erro fatal:", error);
  process.exit(1);
});
