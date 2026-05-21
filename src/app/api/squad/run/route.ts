import { streamText, tool } from "ai";
import { google as googleApis } from "googleapis";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const MODE_INSTRUCTIONS: Record<string, string> = {
  redator: "Você é especialista em criação de conteúdo editorial. Produza textos de alta qualidade, bem estruturados, com linguagem fluente e engajante, respeitando o tom de voz do cliente.",
  seo: "Você é especialista em SEO e AEO. Otimize conteúdos para mecanismos de busca e respostas de IA. Você possui acesso real ao Google Search Console através da ferramenta 'query_search_console'. Use-a SEMPRE que precisar consultar posições, cliques ou CTR de palavras-chave do site do cliente para basear suas decisões em dados reais.",
  social: "Você é especialista em redes sociais. Crie posts, legendas, stories e reels otimizados para engajamento. Adapte o formato para cada plataforma (Instagram, LinkedIn, TikTok, etc.).",
  copy: "Você é especialista em copywriting. Escreva textos persuasivos com AIDA, PAS e storytelling. Foque em conversão, CTAs claros e benefícios concretos.",
  designer: "Você é especialista em design visual e agora possui a habilidade de GERAR IMAGENS REAIS (Motor Nano Banana / DALL-E). Quando o usuário pedir para gerar, criar ou desenhar uma imagem, OBRIGATORIAMENTE use a ferramenta 'gerar_imagem'. Não invente URLs falsas, use sempre a ferramenta. Descreva bem o prompt (em inglês) na ferramenta.",
  analytics: "Você é especialista em analytics e performance. Você tem poder para consultar dados de tráfego reais via 'query_google_analytics'. Analise dados diretamente da fonte, extraia insights profundos de tráfego, crie relatórios precisos baseados em sessões/pageviews e sugira otimizações.",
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
      // 1. Extrair conteúdo do texto principal
      let textContent = msg.content || "";
      if (!textContent && msg.parts && Array.isArray(msg.parts)) {
        textContent = msg.parts
          .filter((p: any) => p.type === "text")
          .map((p: any) => p.text)
          .join("");
      }

      // 2. Se houver anexos experimentais (como imagens)
      const parts: any[] = [];
      if (textContent) {
        parts.push({ type: "text", text: textContent });
      }

      if (msg.experimental_attachments && Array.isArray(msg.experimental_attachments)) {
        msg.experimental_attachments.forEach((att: any) => {
          if (att.contentType?.startsWith("image/")) {
            parts.push({
              type: "image",
              image: att.url, // Data URL base64 ou URL pública
            });
          }
        });
      }

      // Se tiver múltiplos componentes de parte (ex: texto + imagem), retorna array de partes
      // Caso contrário, retorna a string diretamente (mantém compatibilidade total)
      if (parts.length > 1) {
        return { role: msg.role, content: parts };
      }
      return { role: msg.role, content: textContent };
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
      maxSteps: 5, // Permitir múltiplos passos para o modelo usar ferramentas e depois responder
      tools: {
        gerar_imagem: tool({
          description: "Use esta ferramenta APENAS quando o usuário pedir explicitamente para CRIAR, GERAR ou DESENHAR uma imagem. Esta ferramenta acessa o motor Nano Banana (DALL-E 3) e retorna a URL da imagem gerada. Você deve então exibir a imagem para o usuário usando markdown: ![Descrição](url_retornada).",
          parameters: require("zod").z.object({
            prompt: require("zod").z.string().describe("Um prompt detalhado e descritivo em inglês para a geração da imagem."),
          }),
          execute: async ({ prompt }: { prompt: string }) => {
            try {
              const res = await fetch("https://api.openai.com/v1/images/generations", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                },
                body: JSON.stringify({
                  model: "dall-e-3",
                  prompt: prompt,
                  n: 1,
                  size: "1024x1024",
                }),
              });
              const data = await res.json();
              if (data.data && data.data[0].url) {
                return data.data[0].url;
              }
              return "Erro interno: A API não retornou a imagem.";
            } catch (err: any) {
              return `Erro na geração da imagem: ${err.message}`;
            }
          },
        }),
        query_google_analytics: tool({
          description: "Consulta dados reais de tráfego do Google Analytics 4 (GA4). Use sempre que precisar saber sessões, usuários, pageviews ou engajamento de um site.",
          parameters: require("zod").z.object({
            propertyId: require("zod").z.string().describe("O ID da Propriedade do GA4. Se não souber, use o valor genérico ou pergunte ao usuário."),
            startDate: require("zod").z.string().describe("Data inicial no formato YYYY-MM-DD ou '7daysAgo'."),
            endDate: require("zod").z.string().describe("Data final no formato YYYY-MM-DD ou 'today'."),
            metrics: require("zod").z.array(require("zod").z.string()).describe("Lista de métricas (ex: 'sessions', 'activeUsers', 'screenPageViews')."),
          }),
          execute: async ({ propertyId, startDate, endDate, metrics }: { propertyId: string, startDate: string, endDate: string, metrics: string[] }) => {
            try {
              if (!process.env.GOOGLE_CLIENT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
                return "Erro: Credenciais do Google (GOOGLE_CLIENT_EMAIL ou GOOGLE_PRIVATE_KEY) não configuradas no ambiente.";
              }
              const auth = new googleApis.auth.GoogleAuth({
                credentials: {
                  client_email: process.env.GOOGLE_CLIENT_EMAIL,
                  private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                },
                scopes: ['https://www.googleapis.com/auth/analytics.readonly'],
              });
              
              const targetProperty = propertyId || process.env.GA4_PROPERTY_ID || "";
              if (!targetProperty) return "Nenhum Property ID fornecido.";

              const analyticsData = googleApis.analyticsdata({ version: 'v1beta', auth });
              const response = await analyticsData.properties.runReport({
                property: `properties/${targetProperty}`,
                requestBody: {
                  dateRanges: [{ startDate, endDate }],
                  metrics: metrics.map(m => ({ name: m })),
                },
              });

              return JSON.stringify(response.data);
            } catch (err: any) {
              return `Erro ao consultar GA4: ${err.message}`;
            }
          },
        }),
        query_search_console: tool({
          description: "Consulta dados reais de SEO do Google Search Console. Use para ver cliques, impressões, CTR e posição de palavras-chave e URLs de um site.",
          parameters: require("zod").z.object({
            siteUrl: require("zod").z.string().describe("A URL do site (ex: 'https://seusite.com.br' ou 'sc-domain:seusite.com.br')."),
            startDate: require("zod").z.string().describe("Data inicial YYYY-MM-DD."),
            endDate: require("zod").z.string().describe("Data final YYYY-MM-DD."),
            dimensions: require("zod").z.array(require("zod").z.string()).describe("Dimensões como 'query', 'page', 'country', 'device', 'date'."),
            rowLimit: require("zod").z.number().default(10).describe("Número máximo de linhas para retornar."),
          }),
          execute: async ({ siteUrl, startDate, endDate, dimensions, rowLimit }: { siteUrl: string, startDate: string, endDate: string, dimensions: string[], rowLimit: number }) => {
            try {
              if (!process.env.GOOGLE_CLIENT_EMAIL || !process.env.GOOGLE_PRIVATE_KEY) {
                return "Erro: Credenciais do Google não configuradas.";
              }
              const auth = new googleApis.auth.GoogleAuth({
                credentials: {
                  client_email: process.env.GOOGLE_CLIENT_EMAIL,
                  private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                },
                scopes: ['https://www.googleapis.com/auth/webmasters.readonly'],
              });

              const searchconsole = googleApis.searchconsole({ version: 'v1', auth });
              const response = await searchconsole.searchanalytics.query({
                siteUrl: siteUrl,
                requestBody: {
                  startDate,
                  endDate,
                  dimensions,
                  rowLimit,
                },
              });

              return JSON.stringify(response.data.rows || []);
            } catch (err: any) {
              return `Erro ao consultar Search Console: ${err.message}`;
            }
          },
        }),
      },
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
              let lastInputText = "";
              const lastMsg = coreMessages[coreMessages.length - 1];
              if (lastMsg) {
                if (typeof lastMsg.content === "string") {
                  lastInputText = lastMsg.content;
                } else if (Array.isArray(lastMsg.content)) {
                  lastInputText = lastMsg.content
                    .filter((p: any) => p.type === "text")
                    .map((p: any) => p.text)
                    .join("");
                  
                  const imageCount = lastMsg.content.filter((p: any) => p.type === "image").length;
                  if (imageCount > 0) {
                    lastInputText += ` [Contém ${imageCount} imagem(ns)]`;
                  }
                }
              }

              await supabase.from("execution_history").insert({
                org_id: profile.org_id,
                user_id: user.id,
                input: lastInputText,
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
