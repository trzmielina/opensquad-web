import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

// Polyfills para rodar pdf-parse sem dar crash no ambiente do Next.js
if (typeof global !== "undefined") {
  if (!(global as any).DOMMatrix) (global as any).DOMMatrix = class DOMMatrix {};
  if (!(global as any).ImageData) (global as any).ImageData = class ImageData {};
  if (!(global as any).Path2D) (global as any).Path2D = class Path2D {};
}

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookieValues) {
          try {
            cookieValues.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch (e) {
            // Ignorar erros em Middleware ou Server Actions caso ocorram
          }
        },
      },
    });

    // 1. Validar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    // 2. Extrair FormData
    const formData = await req.formData();
    const clientId = formData.get("clientId") as string;
    const type = formData.get("type") as string;
    const url = formData.get("url") as string | null;
    const file = formData.get("file") as File | null;

    if (!clientId || !type) {
      return NextResponse.json({ error: "clientId e type são obrigatórios." }, { status: 400 });
    }

    // 3. Validar se o cliente pertence à mesma organização do usuário (segurança multi-tenant)
    const { data: profile } = await supabase
      .from("profiles")
      .select("org_id")
      .eq("id", user.id)
      .single();

    if (!profile?.org_id) {
      return NextResponse.json({ error: "Usuário não associado a uma organização." }, { status: 403 });
    }

    const { data: client, error: clientError } = await supabase
      .from("clients")
      .select("name, website, industry")
      .eq("id", clientId)
      .eq("org_id", profile.org_id)
      .single();

    if (clientError || !client) {
      return NextResponse.json({ error: "Cliente não encontrado ou acesso não autorizado." }, { status: 404 });
    }

    let parsedTitle = "";
    let parsedContent = "";
    let metadata: any = {
      processedAt: new Date().toISOString(),
      sourceType: "file",
    };

    // 4. Processamento de Link Externo
    if (url) {
      metadata.sourceType = "link";
      metadata.originalUrl = url;
      console.log(`[Crawler] Processando URL: ${url}`);

      try {
        const response = await fetch(url, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
          }
        });

        if (!response.ok) {
          throw new Error(`Falha ao carregar página externa: ${response.statusText}`);
        }

        const html = await response.text();

        // Extrair Título
        const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
        parsedTitle = titleMatch ? titleMatch[1].trim() : "Link Externo";
        parsedTitle = parsedTitle.replace(/[\n\r]+/g, " ").replace(/\s+/g, " ");

        // Limpar HTML
        let bodyContent = html;
        const bodyMatch = html.match(/<body[\s\S]*?>([\s\S]*?)<\/body>/i);
        if (bodyMatch) bodyContent = bodyMatch[1];

        parsedContent = bodyContent
          .replace(/<script[\s\S]*?<\/script>/gi, "")
          .replace(/<style[\s\S]*?<\/style>/gi, "")
          .replace(/<svg[\s\S]*?<\/svg>/gi, "")
          .replace(/<header[\s\S]*?<\/header>/gi, "")
          .replace(/<footer[\s\S]*?<\/footer>/gi, "")
          .replace(/<nav[\s\S]*?<\/nav>/gi, "")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();

        if (!parsedContent) {
          throw new Error("Não foi possível extrair conteúdo textual deste link.");
        }

        metadata.characterCount = parsedContent.length;
        metadata.wordCount = parsedContent.split(/\s+/).length;
      } catch (err: any) {
        return NextResponse.json({ error: `Erro no processamento da URL: ${err.message}` }, { status: 422 });
      }
    } 
    // 5. Processamento de Arquivo Anexo (PDF, Excel, Word)
    else if (file) {
      metadata.fileName = file.name;
      metadata.fileSize = file.size;
      metadata.fileType = file.type;
      parsedTitle = file.name;

      console.log(`[File Parser] Processando arquivo: ${file.name} (${file.size} bytes)`);

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const lowerName = file.name.toLowerCase();

        // A) Processar PDF
        if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
          const pdf = require("pdf-parse");
          const pdfData = await pdf(buffer);
          parsedContent = pdfData.text || "";
          metadata.pdfVersion = pdfData.version;
          metadata.pdfPageCount = pdfData.numpages;
        } 
        // B) Processar Excel (.xlsx, .xls)
        else if (
          lowerName.endsWith(".xlsx") || 
          lowerName.endsWith(".xls") || 
          file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
          file.type === "application/vnd.ms-excel"
        ) {
          const workbook = XLSX.read(buffer, { type: "buffer" });
          let excelText = "";
          workbook.SheetNames.forEach((sheetName) => {
            const worksheet = workbook.Sheets[sheetName];
            excelText += `--- Planilha: ${sheetName} ---\n`;
            excelText += XLSX.utils.sheet_to_txt(worksheet) + "\n\n";
          });
          parsedContent = excelText.trim();
          metadata.sheets = workbook.SheetNames;
        } 
        // C) Processar Word (.docx)
        else if (
          lowerName.endsWith(".docx") || 
          file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ) {
          const result: any = await mammoth.extractRawText({ buffer });
          parsedContent = result.value || "";
          metadata.warnings = result.warnings;
        } 
        // D) Formato não suportado
        else {
          return NextResponse.json(
            { error: "Formato de arquivo não suportado. Use apenas PDF, Excel (.xls, .xlsx) ou Word (.docx)." },
            { status: 400 }
          );
        }

        parsedContent = parsedContent.trim();
        if (!parsedContent) {
          throw new Error("Nenhum conteúdo textual pôde ser extraído do documento.");
        }

        metadata.characterCount = parsedContent.length;
        metadata.wordCount = parsedContent.split(/\s+/).length;
      } catch (err: any) {
        return NextResponse.json({ error: `Falha no processamento do arquivo: ${err.message}` }, { status: 422 });
      }
    } 
    // Nenhum dado recebido
    else {
      return NextResponse.json({ error: "Nenhum arquivo ou URL foi fornecido." }, { status: 400 });
    }

    // 6. Buscar todo o conhecimento existente do cliente para enriquecer o contexto do Agente
    let clientContext = "Nenhum conhecimento prévio cadastrado ainda para este cliente.";
    try {
      const { data: existingKnowledge } = await supabase
        .from("client_knowledge")
        .select("type, title, content")
        .eq("client_id", clientId);

      if (existingKnowledge && existingKnowledge.length > 0) {
        clientContext = existingKnowledge
          .map(k => `[Categoria: ${k.type}] - Título: ${k.title}\n${k.content.slice(0, 800)}...`)
          .join("\n\n");
      }
    } catch (ctxError) {
      console.warn("[Process Route Warning] Não foi possível carregar contexto prévio:", ctxError);
    }

    // 7. Configurar Prompt do Agente IA
    const systemPrompt = `Você é o agente especialista em estruturação de conhecimento de marca e inteligência de clientes da OpenSquad (GH).
Sua tarefa é analisar dados textuais brutos extraídos de documentos (PDF, Word, Excel) ou links e transformá-los em itens de conhecimento perfeitamente estruturados e otimizados para squads de IA utilizarem como contexto.

CLIENTE: ${client.name}
${client.industry ? `SETOR: ${client.industry}` : ""}
${client.website ? `WEBSITE: ${client.website}` : ""}

CONTEXTO GERAL JÁ EXISTENTE DO CLIENTE (Use para alinhamento e tom de voz):
---
${clientContext}
---

CATEGORIA ALVO DO CONTEÚDO A SER ADICIONADO: "${type}"
Diretrizes de processamento para a categoria "${type}":
${
  type === "brandbook"
    ? "- Brandbook: Extraia a missão, visão, valores, história da marca, pilares e manifesto. Estruture em seções claras usando markdown elegante."
    : type === "voice"
    ? "- Tom de Voz: Defina as diretrizes de escrita, traços de personalidade linguística, regras gramaticais preferidas, palavras recomendadas e proibidas, e exemplos de frases corretas/incorretas."
    : type === "style"
    ? "- Estilo Criativo: Extraia códigos visuais, cores primárias/secundárias (com códigos HEX), tipografia, tom visual das imagens, moodboards descritos e regras de design."
    : type === "competitor"
    ? "- Concorrentes: Crie análises detalhadas de concorrentes identificados. Se houver mais de um concorrente no texto, retorne múltiplos itens (um para cada concorrente na lista de itens)."
    : type === "audience"
    ? `- Personas (Audience): Extraia um perfil de persona rico. Se houver mais de uma persona bem definida no texto, retorne múltiplas personas distintas na lista de itens.
Para cada persona, você DEVE extrair e preencher os metadados abaixo rigorosamente:
  * papel: "Decisor" ou "Influenciador"
  * cargo: Cargo exato (ex: Diretor de TI, Compradora de Moda, etc.)
  * area: Área de atuação (ex: Industrial, Vendas, Administrativo)
  * segmento: Segmento (ex: B2B, B2C, D2C)
  * subsegmento: Subsegmento específico ou "N/A"
  * unidade_negocio: Unidade de negócio ou "N/A"
  * dores: Um objeto contendo:
    - t1: Dor Sangrante (o maior problema urgente que tira o sono da persona)
    - t2: Dor Aguda (um problema recorrente mas não fatal)
    - t3: Dor Consciente (algo que ela sabe que precisa resolver no futuro)
    - t4: Dor Inconsciente (uma oportunidade que ela ainda não percebeu)
  * objetivos: Um objeto contendo:
    - t1: Objetivo Principal
    - t2: Objetivo Secundário
    - t3: Outro Alvo
  * gatilho: O gatilho mental ou de negócio que faz ela buscar a solução
  * produtos: Produtos recomendados separados por barra vertical "|" (ex: Licença Pro | Consultoria Premium)`
    : "- Outros: Organize os dados extraídos de forma limpa, sintetizando as informações cruciais e eliminando ruídos."
}

INSTRUÇÕES DO OUTPUT:
1. Retorne as informações estritamente estruturadas no formato JSON abaixo.
2. Não adicione textos explicativos ou blocos markdown fora do formato JSON.
3. Garanta que o campo "content" de cada item seja escrito em português, no tom adequado do cliente, usando Markdown limpo, direto e profissional para formatação.
4. Para o campo "title", crie um título cativante e descritivo para o item de conhecimento (ex: se for Brandbook, "Diretrizes Fundamentais da Marca", se for Persona, o nome do cargo da persona).
5. Assuma e incorpore o contexto atual do cliente para garantir coerência.

Estrutura JSON esperada:
{
  "items": [
    {
      "title": "Título descritivo do item",
      "content": "Conteúdo formatado em Markdown sintetizado a partir do texto original...",
      "metadata": {
        // Se a categoria for "audience" (Personas), inclua obrigatoriamente estes campos:
        "papel": "Decisor" | "Influenciador",
        "cargo": "...",
        "area": "...",
        "segmento": "...",
        "subsegmento": "...",
        "unidade_negocio": "...",
        "dores": {
          "t1": "...",
          "t2": "...",
          "t3": "...",
          "t4": "..."
        },
        "objetivos": {
          "t1": "...",
          "t2": "...",
          "t3": "..."
        },
        "gatilho": "...",
        "produtos": "..."
      }
    }
  ]
}`;

    let itemsToInsert: any[] = [];

    try {
      console.log(`[AI Agent] Processando conteúdo com Gemini para a categoria: ${type}`);
      
      const { text: aiResponseText } = await generateText({
        model: google("gemini-2.5-flash"),
        system: systemPrompt,
        prompt: `Texto extraído bruto a ser processado:\n\n${parsedContent.slice(0, 50000)}`,
        temperature: 0.2,
      });

      let cleanText = aiResponseText.trim();
      if (cleanText.startsWith("```json")) {
        cleanText = cleanText.substring(7);
      } else if (cleanText.startsWith("```")) {
        cleanText = cleanText.substring(3);
      }
      if (cleanText.endsWith("```")) {
        cleanText = cleanText.substring(0, cleanText.length - 3);
      }
      cleanText = cleanText.trim();

      const parsedJson = JSON.parse(cleanText);
      
      if (parsedJson && Array.isArray(parsedJson.items) && parsedJson.items.length > 0) {
        itemsToInsert = parsedJson.items.map((item: any) => {
          // Unir metadados técnicos do crawler/arquivo com metadados do agente (ex: personas)
          const itemMeta = {
            ...metadata,
            ...item.metadata,
            aiProcessed: true,
            originalTitle: parsedTitle,
          };
          return {
            client_id: clientId,
            type,
            title: item.title || parsedTitle,
            content: item.content || parsedContent,
            metadata: itemMeta,
            created_by: user.id,
          };
        });
      } else {
        throw new Error("Nenhum item válido retornado pelo agente IA.");
      }
    } catch (aiErr) {
      console.error("[AI Agent Error] Erro ao processar via IA. Usando fallback bruto:", aiErr);
      itemsToInsert = [
        {
          client_id: clientId,
          type,
          title: parsedTitle,
          content: parsedContent,
          metadata: {
            ...metadata,
            aiProcessed: false,
            aiError: aiErr instanceof Error ? aiErr.message : String(aiErr),
          },
          created_by: user.id,
        }
      ];
    }

    // 8. Salvar todos os itens processados no banco de dados
    const { data: insertedItems, error: insertError } = await supabase
      .from("client_knowledge")
      .insert(itemsToInsert)
      .select();

    if (insertError) {
      console.error("[Database Error] Falha ao salvar no banco:", insertError);
      return NextResponse.json({ error: `Erro ao armazenar dados extraídos: ${insertError.message}` }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: itemsToInsert.length > 1
        ? `${itemsToInsert.length} itens de conhecimento foram processados e armazenados com sucesso pela inteligência artificial!`
        : `Item de conhecimento "${itemsToInsert[0]?.title || parsedTitle}" processado e armazenado com sucesso!`,
      data: insertedItems,
    });

  } catch (error) {
    console.error("[Process Route Error] Erro interno:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor.", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
