import type { Neo4jVectorStore } from "@langchain/community/vectorstores/neo4j_vector";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import type { ChatOpenAI } from "@langchain/openai";

interface AIParams {
  vectorStore: Neo4jVectorStore;
  nlpModel: ChatOpenAI;
  promptConfig: {
    role: string;
    task: string;
    instructions: string[];
    constraints: {
      tone: string;
      language: string;
      format: string;
    };
  };
  templateText: string;
  topK: number;
}

interface ChainState {
  question: string;
  context?: string;
  topScore?: number;
  error?: string;
  answer?: string;
}

export class AI {
  private params: AIParams;

  constructor(params: AIParams) {
    this.params = params;
  }

  async retrieveVectorSearchResults(input: ChainState): Promise<ChainState> {
    console.log("🔍 Buscando no vector store do Neo4j...");

    const vectorResults =
      await this.params.vectorStore.similaritySearchWithScore(
        input.question,
        this.params.topK,
      );

    if (!vectorResults.length) {
      console.log("⚠️  Nenhum resultado encontrado no vector store.");
      return {
        ...input,
        error: "Desculpe, não encontrei informações relevantes sobre essa pergunta na base de conhecimento.",
      };
    }

    const topScore = vectorResults[0]![1];
    console.log(
      `✅ Encontrados ${vectorResults.length} resultados relevantes (melhor score: ${topScore.toFixed(3)})`,
    );

    const contexts = vectorResults
      .filter(([, score]) => score > 0.5)
      .map(([doc]) => doc.pageContent)
      .join("\n\n---\n\n");

    return {
      ...input,
      context: contexts,
      topScore,
    };
  }

  async generateNLPResponse(input: ChainState): Promise<ChainState> {
    if (input.error) return input;

    console.log("🤖 Gerando resposta com IA...");

    const responsePrompt = ChatPromptTemplate.fromTemplate(
      this.params.templateText,
    );

    const responseChain = responsePrompt
      .pipe(this.params.nlpModel)
      .pipe(new StringOutputParser());

    const rawResponse = await responseChain.invoke({
      role: this.params.promptConfig.role,
      task: this.params.promptConfig.task,
      tone: this.params.promptConfig.constraints.tone,
      language: this.params.promptConfig.constraints.language,
      format: this.params.promptConfig.constraints.format,
      instructions: this.params.promptConfig.instructions
        .map((instruction: string, idx: number) => `${idx + 1}. ${instruction}`)
        .join("\n"),
      question: input.question,
      context: input.context,
    });

    return {
      ...input,
      answer: rawResponse,
    };
  }

  async answerQuestion(
    question: string,
  ): Promise<ChainState> {
    const chain = RunnableSequence.from([
      this.retrieveVectorSearchResults.bind(this),
      this.generateNLPResponse.bind(this),
    ]);

    const result = await chain.invoke({ question });
    return result;
  }
}
