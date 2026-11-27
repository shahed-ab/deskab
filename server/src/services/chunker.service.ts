import { ParsedUnit } from "./parser.service.js";

export interface ChunkItem {
  index: number;
  text: string;
  page?: number;
  section?: string;
  tokenCount: number;
}

export class ChunkerService {
  /**
   * Estimates token count for English text (~4 chars per token)
   */
  static estimateTokenCount(text: string): number {
    return Math.max(1, Math.ceil(text.length / 4));
  }

  /**
   * Chunks text targeting ~500 tokens with ~50 tokens overlap.
   * Splitting on paragraph then sentence boundaries.
   * A chunk NEVER crosses a page boundary!
   */
  static chunkUnits(
    units: ParsedUnit[],
    targetTokens = 500,
    overlapTokens = 50
  ): ChunkItem[] {
    const chunks: ChunkItem[] = [];
    let globalIndex = 0;

    for (const unit of units) {
      const unitText = unit.text.trim();
      if (!unitText) continue;

      const unitTokenCount = this.estimateTokenCount(unitText);

      // If unit is within target token limit, keep as single chunk
      if (unitTokenCount <= targetTokens) {
        chunks.push({
          index: globalIndex++,
          text: unitText,
          page: unit.page,
          section: unit.section,
          tokenCount: unitTokenCount,
        });
        continue;
      }

      // Split unit into sentences / paragraphs
      const sentences = this.splitIntoSentences(unitText);
      let currentSentences: string[] = [];
      let currentTokens = 0;

      for (let i = 0; i < sentences.length; i++) {
        const sentence = sentences[i];
        const sTokens = this.estimateTokenCount(sentence);

        if (currentTokens + sTokens > targetTokens && currentSentences.length > 0) {
          const chunkText = currentSentences.join(" ").trim();
          chunks.push({
            index: globalIndex++,
            text: chunkText,
            page: unit.page,
            section: unit.section,
            tokenCount: this.estimateTokenCount(chunkText),
          });

          // Prepare overlap sentences
          const overlapList: string[] = [];
          let overlapCount = 0;
          for (let j = currentSentences.length - 1; j >= 0; j--) {
            const prev = currentSentences[j];
            const prevTokens = this.estimateTokenCount(prev);
            if (overlapCount + prevTokens <= overlapTokens) {
              overlapList.unshift(prev);
              overlapCount += prevTokens;
            } else {
              break;
            }
          }

          currentSentences = [...overlapList, sentence];
          currentTokens = overlapCount + sTokens;
        } else {
          currentSentences.push(sentence);
          currentTokens += sTokens;
        }
      }

      if (currentSentences.length > 0) {
        const chunkText = currentSentences.join(" ").trim();
        if (chunkText.length > 0) {
          chunks.push({
            index: globalIndex++,
            text: chunkText,
            page: unit.page,
            section: unit.section,
            tokenCount: this.estimateTokenCount(chunkText),
          });
        }
      }
    }

    return chunks;
  }

  /**
   * Split text on paragraph and sentence boundaries
   */
  private static splitIntoSentences(text: string): string[] {
    const rawParagraphs = text.split(/\n\n+/);
    const result: string[] = [];

    for (const para of rawParagraphs) {
      // Split on punctuation followed by whitespace (. ! ?)
      const sentenceParts = para
        .split(/(?<=[.?!])\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      if (sentenceParts.length > 0) {
        result.push(...sentenceParts);
      } else if (para.trim()) {
        result.push(para.trim());
      }
    }

    return result;
  }
}
