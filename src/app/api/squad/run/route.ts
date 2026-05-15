import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { NextResponse } from "next/server";

// O prompt base será montado dinamicamente dentro da função POST para incluir o squadContext

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    console.log("Raw Body:", JSON.stringify(rawBody, null, 2));
    const { messages, squadName, squadContext, model } = rawBody;

    if (!messages || messages.length === 0) {
      return NextResponse.json(
        { error: "Mensagens são obrigatórias." },
        { status: 400 }
      );
    }

    // Mapear as mensagens para remover propriedades extras do frontend e suportar partes de mensagens do assistant
    const coreMessages = messages.map((msg: any) => {
      let content = msg.content;
      // Se a mensagem vier com "parts" (novo padrão do useChat para assistants), precisamos extrair o texto
      if (!content && msg.parts && Array.isArray(msg.parts)) {
        content = msg.parts
          .filter((part: any) => part.type === "text")
          .map((part: any) => part.text)
          .join("");
      }
      return {
        role: msg.role,
        content: content || "",
      };
    });

    console.log("Core Messages Sent to AI:", JSON.stringify(coreMessages, null, 2));

    const selectedModel = model || "gemini-2.5-flash";
    const languageModel = selectedModel.startsWith("gpt") 
      ? openai(selectedModel) 
      : google(selectedModel);

    const systemPrompt = `
Você é o motor de execução do OpenSquad Web.
Sua missão é atuar como os agentes do Squad requisitado, respeitando suas instruções (system prompts) e a ordem de execução do pipeline.

Contexto e Instruções do Squad:
${squadContext || "Nenhum contexto fornecido."}

Instruções Adicionais: 
1. Pense etapa por etapa. Se o pipeline for sequencial, simule que o primeiro agente faz o trabalho dele, depois passa para o próximo, e assim por diante.
2. Forneça a resposta detalhada, estruturando claramente qual agente está atuando em cada momento.

Squad Atual Executando: ${squadName || "Genérico"}
    `;

    const result = streamText({
      model: languageModel,
      system: systemPrompt,
      messages: coreMessages,
      temperature: 0.7,
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Erro na execução do Squad:", error);
    return NextResponse.json(
      { error: "Erro interno no Pipeline Runner.", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
