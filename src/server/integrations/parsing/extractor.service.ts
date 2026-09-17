import mammoth from "mammoth";
// eslint-disable-next-line
const pdfParseModule = require("pdf-parse");
const PDFParseClass = pdfParseModule.PDFParse || pdfParseModule;

export class UnreadableDocumentError extends Error {
  constructor(message = "Document sans contenu textuel exploitable (image scannée ou vide).") {
    super(message);
    this.name = "UnreadableDocumentError";
  }
}

export class UnsupportedFormatError extends Error {
  constructor(format: string) {
    super(`Format de fichier non pris en charge: ${format}. Veuillez fournir un PDF ou un DOCX.`);
    this.name = "UnsupportedFormatError";
  }
}

export interface ExtractionResult {
  text: string;
  pageCount?: number;
}

export interface IDocumentExtractorService {
  extractText(buffer: Buffer, mimeType: string, filename: string): Promise<ExtractionResult>;
}

export class DocumentExtractorService implements IDocumentExtractorService {
  async extractText(buffer: Buffer, mimeType: string, filename: string): Promise<ExtractionResult> {
    const isPdf =
      mimeType === "application/pdf" ||
      filename.toLowerCase().endsWith(".pdf");

    const isDocx =
      mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      mimeType === "application/docx" ||
      filename.toLowerCase().endsWith(".docx");

    if (!isPdf && !isDocx) {
      throw new UnsupportedFormatError(mimeType || filename);
    }

    let extractedText = "";
    let pageCount: number | undefined;

    try {
      if (isPdf) {
        if (typeof PDFParseClass === "function" && PDFParseClass.prototype?.getText) {
          const parser = new PDFParseClass({ data: buffer });
          await parser.load();
          const parsed = await parser.getText();
          extractedText = parsed?.text || "";
          pageCount = parsed?.total;
          if (typeof parser.destroy === "function") {
            await parser.destroy();
          }
        } else if (typeof pdfParseModule === "function") {
          const parsed = await pdfParseModule(buffer);
          extractedText = parsed.text || "";
          pageCount = parsed.numpages;
        } else {
          throw new Error("Moteur d'extraction PDF non compatible.");
        }
      } else if (isDocx) {
        const result = await mammoth.extractRawText({ buffer });
        extractedText = result.value || "";
      }
    } catch (err: any) {
      throw new UnreadableDocumentError(
        `Échec de lecture du document : ${err.message || "Fichier corrompu ou illisible."}`
      );
    }

    // Clean and normalize whitespace
    const normalized = extractedText
      .replace(/\r\n/g, "\n")
      .replace(/\t/g, " ")
      .trim();

    if (!normalized || normalized.length < 15) {
      throw new UnreadableDocumentError();
    }

    return {
      text: normalized,
      pageCount,
    };
  }
}

let extractorInstance: IDocumentExtractorService | null = null;

export function getDocumentExtractorService(): IDocumentExtractorService {
  if (!extractorInstance) {
    extractorInstance = new DocumentExtractorService();
  }
  return extractorInstance;
}
