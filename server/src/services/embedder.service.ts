export interface EmbeddingsBatchResponse {
  data: {
    embedding: number[];
    index: number;
  }[];
  model: string;
}

export class EmbedderService {
  private static readonly VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";

  /**
   * Embeds chunks in batches with exponential backoff on rate limits.
   * If VOYAGE_API_KEY is not set or placeholder, produces deterministic normalized embeddings.
   */
  static async embedChunks(
    texts: string[],
    model = process.env.EMBEDDING_MODEL || "voyage-3",
    dimensions = parseInt(process.env.EMBEDDING_DIMENSIONS || "1024", 10)
  ): Promise<number[][]> {
    const apiKey = process.env.VOYAGE_API_KEY;
    const isRealKey =
      apiKey &&
      apiKey.trim() !== "" &&
      !apiKey.startsWith("your_") &&
      !apiKey.includes("placeholder");

    if (!isRealKey) {
      // Deterministic fallback for dev/testing
      return texts.map((t) => this.generateMockEmbedding(t, dimensions));
    }

    const batchSize = 32;
    const allEmbeddings: number[][] = [];

    for (let i = 0; i < texts.length; i += batchSize) {
      const batch = texts.slice(i, i + batchSize);
      const batchEmbeddings = await this.callVoyageWithRetry(batch, model, apiKey!);
      allEmbeddings.push(...batchEmbeddings);
    }

    return allEmbeddings;
  }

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
            model,
            input_type: "document",
          }),
        });

        if (response.status === 429) {
          attempt++;
          const waitMs = Math.pow(2, attempt) * 1000;
          await new Promise((resolve) => setTimeout(resolve, waitMs));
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

        const json = (await response.json()) as EmbeddingsBatchResponse;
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
