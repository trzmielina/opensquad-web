import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import mammoth from "mammoth";

// Polyfills para rodar pdf-parse sem dar crash no ambiente do Next.js
if (typeof global !== "undefined") {
  if (!(global as any).DOMMatrix) (global as any).DOMMatrix = class DOMMatrix {};
  if (!(global as any).ImageData) (global as any).ImageData = class ImageData {};
  if (!(global as any).Path2D) (global as any).Path2D = class Path2D {};
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Nenhum arquivo enviado." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type;
    const fileName = file.name.toLowerCase();

    let parsedContent = "";

    // 1. PDF
    if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) {
      try {
        const pdf = await import("pdf-parse");
        // @ts-ignore
        const data = await pdf.default(buffer);
        parsedContent = data.text || "";
      } catch (err) {
        console.error("Erro ao parsear PDF:", err);
        return NextResponse.json({ error: "Erro ao ler o arquivo PDF." }, { status: 500 });
      }
    }
    // 2. Excel (XLSX, XLS)
    else if (
      mimeType === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" ||
      mimeType === "application/vnd.ms-excel" ||
      fileName.endsWith(".xlsx") ||
      fileName.endsWith(".xls") ||
      fileName.endsWith(".csv")
    ) {
      try {
        const workbook = XLSX.read(buffer, { type: "buffer" });
        let excelText = "";
        workbook.SheetNames.forEach((sheetName) => {
          excelText += `### Aba: ${sheetName}\n`;
          const worksheet = workbook.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(worksheet);
          excelText += `${csv}\n\n`;
        });
        parsedContent = excelText;
      } catch (err) {
        console.error("Erro ao parsear Excel:", err);
        return NextResponse.json({ error: "Erro ao ler a planilha Excel." }, { status: 500 });
      }
    }
    // 3. Word (DOCX)
    else if (
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx")
    ) {
      try {
        const result = await mammoth.extractRawText({ buffer });
        parsedContent = result.value || "";
      } catch (err) {
        console.error("Erro ao parsear Word:", err);
        return NextResponse.json({ error: "Erro ao ler o documento Word." }, { status: 500 });
      }
    }
    // 4. Texto Plano (TXT, JSON, MD)
    else {
      try {
        parsedContent = buffer.toString("utf-8");
      } catch (err) {
        console.error("Erro ao parsear arquivo de texto:", err);
        parsedContent = buffer.toString("binary");
      }
    }

    return NextResponse.json({
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      content: parsedContent.trim(),
    });
  } catch (error) {
    console.error("Erro geral no parser de anexo:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar o arquivo.", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
