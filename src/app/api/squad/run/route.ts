import { streamText } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const MODE_INSTRUCTIONS: Record<string, string> = {
  redator: "Você é especialista em criação de conteúdo editorial. Produza textos de alta qualidade, bem estruturados, com linguagem fluente e engajante, respeitando o tom de voz do cliente.",
  seo: "Você é especialista em SEO e AEO. Otimize conteúdos para mecanismos de busca e respostas de IA. Use palavras-chave naturalmente, estruture com H2/H3 e inclua dados relevantes.",
  social: "Você é especialista em redes sociais. Crie posts, legendas, stories e reels otimizados para engajamento. Adapte o formato para cada plataforma (Instagram, LinkedIn, TikTok, etc.).",
  copy: "Você é especialista em copywriting. Escreva textos persuasivos com AIDA, PAS e storytelling. Foque em conversão, CTAs claros e benefícios concretos.",
  designer: "Você é especialista em design e comunicação visual. Crie briefs detalhados, descreva composições, paletas de cores, tipografia e conceitos visuais alinhados ao brandbook.",
  analytics: "Você é especialista em analytics e performance. Analise dados, extraia insights, crie relatórios claros e sugira otimizações baseadas em evidências.",
  geral: "Você é um assistente criativo completo. Adapte sua abordagem conforme a necessidade do squad e do cliente.",
};

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    const { messages, squadName, squadContext, model, clientName, mode } = rawBody;

    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: "Mensagens são obrigatórias." }, { status: 400 });
    }

    // Normalizar mensagens
    const coreMessages = messages.map((msg: any) => {
      let content = msg.content;
      if (!content && msg.parts && Array.isArray(msg.parts)) {
        content = msg.parts.filter((p: any) => p.type === "text").map((p: any) => p.text).join("");
      }
      return { role: msg.role, content: content || "" };
    });

    // Selecionar modelo de IA
    const selectedModel = model || "gemini-2.5-flash";
    let languageModel;
    if (selectedModel.startsWith("gpt")) {
      languageModel = openai(selectedModel);
    } else if (selectedModel.startsWith("claude")) {
      languageModel = anthropic(selectedModel);
    } else {
      languageModel = google(selectedModel);
    }

    // Construir system prompt especializado
    const modeInstruction = MODE_INSTRUCTIONS[mode || "geral"] || MODE_INSTRUCTIONS.geral;
    const systemPrompt = `Você é o motor de inteligência da plataforma GH Squads.

MISSÃO: ${modeInstruction}

${clientName ? `CLIENTE ATIVO: ${clientName}\nTodos os outputs devem respeitar rigorosamente as diretrizes do cliente.` : ""}

${squadContext ? `CONFIGURAÇÃO DO SQUAD E CONTEXTO DO CLIENTE:\n${squadContext}` : ""}

INSTRUÇÕES DE EXECUÇÃO:
1. Se o pipeline for sequencial, simule cada agente em ordem, indicando claramente qual está atuando.
2. Respeite SEMPRE o tom de voz e brandbook do cliente quando disponíveis no contexto.
3. Entregue conteúdo pronto para uso, sem precisar de aprovação adicional.
4. Formate as respostas de forma clara e profissional usando markdown.
5. Responda em português do Brasil, salvo instrução explícita contrária.

Squad em execução: ${squadName || "GH Squads Motor Principal"}`;

    const startTime = Date.now();

    const result = streamText({
      model: languageModel,
      system: systemPrompt,
      messages: coreMessages,
      temperature: 0.7,
      onFinish: async ({ text, usage }) => {
        // Salvar no histórico de execuções (fire-and-forget)
        try {
          const cookieStore = await cookies();
          const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
              cookies: {
                getAll() { return cookieStore.getAll(); },
                setAll() {},
              },
            }
          );

          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const { data: profile } = await supabase
              .from("profiles")
              .select("org_id")
              .eq("id", user.id)
              .single();

            if (profile?.org_id) {
              await supabase.from("execution_history").insert({
                org_id: profile.org_id,
                user_id: user.id,
                input: coreMessages[coreMessages.length - 1]?.content || "",
                output: text,
                model: selectedModel,
                tokens_used: (usage?.inputTokens || 0) + (usage?.outputTokens || 0),
                duration_ms: Date.now() - startTime,
                status: "completed",
                metadata: { squadName, mode, clientName },
              });
            }
          }
        } catch (err) {
          console.error("Erro ao salvar histórico:", err);
        }
      },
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
