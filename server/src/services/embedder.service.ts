import { GoogleGenAI } from "@google/genai";

export class EmbedderService {
  private static readonly VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";

  /**
   * Embeds chunks in batches.
   * Prioritizes Google AI API (`text-embedding-004`) when GEMINI_API_KEY / GOOGLE_AI_API_KEY is present.
   * Supports Voyage AI as alternative.
   * Produces deterministic normalized embeddings when keys are not configured or offline.
   */
  static async embedChunks(
    texts: string[],
    model = process.env.EMBEDDING_MODEL || "gemini-embedding-001",
    dimensions = parseInt(process.env.EMBEDDING_DIMENSIONS || "768", 10)
  ): Promise<number[][]> {
    const geminiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_AI_API_KEY ||
      process.env.GOOGLE_API_KEY;

    const isRealGemini =
      geminiKey &&
      geminiKey.trim() !== "" &&
      !geminiKey.startsWith("your_") &&
      !geminiKey.includes("placeholder");

    // 1. Google AI API
    if (isRealGemini) {
      return this.embedWithGoogleGenAI(texts, model, geminiKey!, dimensions);
    }

    // 2. Voyage AI API fallback if explicitly configured
    const voyageKey = process.env.VOYAGE_API_KEY;
    const isRealVoyage =
      voyageKey &&
      voyageKey.trim() !== "" &&
      !voyageKey.startsWith("your_") &&
      !voyageKey.includes("placeholder");

    if (isRealVoyage) {
      const batchSize = 32;
      const allEmbeddings: number[][] = [];
      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        const batchEmbeddings = await this.callVoyageWithRetry(batch, model, voyageKey!);
        allEmbeddings.push(...batchEmbeddings);
      }
      return allEmbeddings;
    }

    // 3. Deterministic normalized unit embeddings for dev/testing
    return texts.map((t) => this.generateMockEmbedding(t, dimensions));
  }

  /**
   * Embeds texts using official @google/genai SDK
   */
  private static async embedWithGoogleGenAI(
    texts: string[],
    model: string,
    apiKey: string,
    dimensions = 768
  ): Promise<number[][]> {
    const ai = new GoogleGenAI({ apiKey });
    const targetModel = model || "gemini-embedding-001";
    const embeddings: number[][] = [];

    for (const text of texts) {
      let attempts = 0;
      let success = false;
      while (attempts < 3 && !success) {
        try {
          const response = await ai.models.embedContent({
            model: targetModel,
            contents: text,
            config: {
              outputDimensionality: dimensions,
            },
          });

          const respAny = response as unknown as {
            embedding?: { values?: number[] };
            embeddings?: Array<{ values?: number[] }>;
          };
          const values = respAny.embedding?.values || respAny.embeddings?.[0]?.values;
          if (values && values.length > 0) {
            embeddings.push(values);
            success = true;
          } else {
            throw new Error("No embedding values in Google AI response");
          }
        } catch (err) {
          attempts++;
          if (attempts >= 3) {
            console.error(`Google AI embedContent failed after 3 attempts, falling back:`, err);
            embeddings.push(this.generateMockEmbedding(text, dimensions));
            success = true;
          } else {
            await new Promise((r) => setTimeout(r, Math.pow(2, attempts) * 1000));
          }
        }
      }
    }

    return embeddings;
  }

  /**
   * Voyage API caller with exponential backoff
   */
  private static async callVoyageWithRetry(
    texts: string[],
    model: string,
    apiKey: string,
    maxRetries = 3
  ): Promise<number[][]> {
    let attempt = 0;
    while (attempt < maxRetries) {
      try {
        const response = await fetch(this.VOYAGE_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            input: texts,
            model: model.startsWith("voyage") ? model : "voyage-3",
            input_type: "document",
          }),
        });

        if (response.status === 429) {
          attempt++;
          await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
          continue;
        }

        if (!response.ok) {
          const errorJson = (await response.json().catch(() => ({}))) as {
            detail?: string;
            message?: string;
          };
          throw new Error(
            errorJson.detail || errorJson.message || `Voyage API error: ${response.statusText}`
          );
        }

        const json = (await response.json()) as { data: { embedding: number[] }[] };
        return json.data.map((item) => item.embedding);
      } catch (err: unknown) {
        attempt++;
        if (attempt >= maxRetries) {
          throw err;
        }
        await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }

    throw new Error("Exceeded max retries calling Voyage API");
  }

  /**
   * Generates a deterministic, normalized vector for testing and offline environments
   */
  static generateMockEmbedding(text: string, dimensions: number): number[] {
    const vector = new Array(dimensions).fill(0);
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }

    for (let i = 0; i < dimensions; i++) {
      const val = Math.sin(hash + i * 1.618);
      vector[i] = val;
    }

    // Unit normalize (cosine similarity requirement)
    const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
    return vector.map((v) => (norm > 0 ? v / norm : 0));
  }
}
