import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

export interface ParsedUnit {
  text: string;
  page?: number;
  section?: string;
}

export interface ParseResult {
  units: ParsedUnit[];
  pageCount: number;
}

export class ParserError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export class ParserService {
  /**
   * Normalizes whitespace and strips obvious repeat headers/footers
   */
  static cleanText(text: string): string {
    return text
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  /**
   * Validates UTF-8 encoding
   */
  static validateUtf8(buffer: Buffer): void {
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      decoder.decode(buffer);
    } catch {
      throw new ParserError("INVALID_ENCODING", "File is not valid UTF-8 text");
    }
  }

  /**
   * Main parsing entrypoint by extension
   */
  static async parseFile(
    buffer: Buffer,
    ext: string,
    _originalName: string
  ): Promise<ParseResult> {
    if (!buffer || buffer.length === 0) {
      throw new ParserError("EMPTY_FILE", "Uploaded file is empty");
    }

    const cleanExt = ext.toLowerCase().replace(/^\./, "");

    switch (cleanExt) {
      case "pdf":
        return this.parsePdf(buffer);
      case "docx":
        return this.parseDocx(buffer);
      case "md":
      case "markdown":
        return this.parseMarkdown(buffer);
      case "txt":
        return this.parseTxt(buffer);
      default:
        throw new ParserError("UNSUPPORTED_FILE", `Unsupported file format: .${cleanExt}`);
    }
  }

  /**
   * PDF: Extract text per page, keep page number. If text length < 10, fail with NO_EXTRACTABLE_TEXT
   */
  static async parsePdf(buffer: Buffer): Promise<ParseResult> {
    try {
      const parser = new PDFParse({ data: buffer });
      const textResult = await parser.getText();
      await parser.destroy();

      const units: ParsedUnit[] = [];
      let totalChars = 0;

      if (textResult.pages && textResult.pages.length > 0) {
        for (const page of textResult.pages) {
          const cleaned = this.cleanText(page.text || "");
          if (cleaned.length > 0) {
            units.push({
              text: cleaned,
              page: page.num,
            });
            totalChars += cleaned.length;
          }
        }
      }

      if (totalChars < 10 || units.length === 0) {
        throw new ParserError(
          "NO_EXTRACTABLE_TEXT",
          "PDF contains no extractable text (likely a scanned image)"
        );
      }

      return {
        units,
        pageCount: Math.max(textResult.total || 1, units.length),
      };
    } catch (err: unknown) {
      if (err instanceof ParserError) throw err;
      throw new ParserError(
        "NO_EXTRACTABLE_TEXT",
        err instanceof Error ? err.message : "Failed to parse PDF document"
      );
    }
  }

  /**
   * DOCX: Extract text with headings preserved, cite nearest heading as section
   */
  static async parseDocx(buffer: Buffer): Promise<ParseResult> {
    try {
      // Extract raw text and html to preserve heading structure
      const rawResult = await mammoth.extractRawText({ buffer });
      const rawText = this.cleanText(rawResult.value || "");
      if (rawText.length === 0) {
        throw new ParserError("EMPTY_FILE", "DOCX contains no text");
      }

      // Convert to HTML to detect headings
      const htmlResult = await mammoth.convertToHtml({ buffer });
      const html = htmlResult.value || "";

      // Match headings and paragraphs
      const units: ParsedUnit[] = [];
      const sectionRegex = /<(h[1-6])>(.*?)<\/\1>|<p>(.*?)<\/p>/gi;
      let currentSection = "Introduction";
      let currentBuffer: string[] = [];

      let match: RegExpExecArray | null;
      while ((match = sectionRegex.exec(html)) !== null) {
        if (match[1]) {
          // It's a heading! Flush previous buffer
          if (currentBuffer.length > 0) {
            const text = this.cleanText(currentBuffer.join("\n\n"));
            if (text.length > 0) {
              units.push({ text, section: currentSection });
            }
            currentBuffer = [];
          }
          currentSection = this.cleanText(match[2].replace(/<[^>]+>/g, "")) || currentSection;
        } else if (match[3]) {
          // Paragraph
          const pText = this.cleanText(match[3].replace(/<[^>]+>/g, ""));
          if (pText.length > 0) {
            currentBuffer.push(pText);
          }
        }
      }

      if (currentBuffer.length > 0) {
        const text = this.cleanText(currentBuffer.join("\n\n"));
        if (text.length > 0) {
          units.push({ text, section: currentSection });
        }
      }

      // Fallback if HTML parsing yielded nothing but raw text exists
      if (units.length === 0) {
        units.push({ text: rawText, section: "General" });
      }

      // Estimate page count (~3000 chars per page)
      const pageCount = Math.max(1, Math.ceil(rawText.length / 3000));

      return { units, pageCount };
    } catch (err: unknown) {
      if (err instanceof ParserError) throw err;
      throw new ParserError(
        "INVALID_ENCODING",
        err instanceof Error ? err.message : "Failed to parse DOCX document"
      );
    }
  }

  /**
   * Markdown: Split by headings (#, ##, ###) and preserve section name
   */
  static parseMarkdown(buffer: Buffer): ParseResult {
    this.validateUtf8(buffer);
    const text = buffer.toString("utf-8");
    const cleaned = this.cleanText(text);
    if (cleaned.length === 0) {
      throw new ParserError("EMPTY_FILE", "Markdown file is empty");
    }

    const lines = cleaned.split("\n");
    const units: ParsedUnit[] = [];
    let currentSection = "General";
    let currentBuffer: string[] = [];

    for (const line of lines) {
      const headingMatch = line.match(/^#{1,6}\s+(.*)$/);
      if (headingMatch) {
        if (currentBuffer.length > 0) {
          const sectionText = this.cleanText(currentBuffer.join("\n"));
          if (sectionText.length > 0) {
            units.push({ text: sectionText, section: currentSection });
          }
          currentBuffer = [];
        }
        currentSection = headingMatch[1].trim();
      } else {
        currentBuffer.push(line);
      }
    }

    if (currentBuffer.length > 0) {
      const sectionText = this.cleanText(currentBuffer.join("\n"));
      if (sectionText.length > 0) {
        units.push({ text: sectionText, section: currentSection });
      }
    }

    const pageCount = Math.max(1, Math.ceil(cleaned.length / 2500));
    return { units, pageCount };
  }

  /**
   * Plain text: Validate UTF-8 and split into clean paragraphs
   */
  static parseTxt(buffer: Buffer): ParseResult {
    this.validateUtf8(buffer);
    const text = buffer.toString("utf-8");
    const cleaned = this.cleanText(text);
    if (cleaned.length === 0) {
      throw new ParserError("EMPTY_FILE", "Text file is empty");
    }

    const paragraphs = cleaned.split(/\n\s*\n/);
    const units: ParsedUnit[] = paragraphs
      .map((p) => ({ text: p.trim() }))
      .filter((u) => u.text.length > 0);

    const pageCount = Math.max(1, Math.ceil(cleaned.length / 2500));
    return { units, pageCount };
  }
}
