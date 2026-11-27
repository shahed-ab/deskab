import mongoose from "mongoose";
import { Chunk, IChunk } from "../models/chunk.model.js";
import { DocumentModel as DocModel } from "../models/document.model.js";
import { EmbedderService } from "./embedder.service.js";

export interface RetrievedChunk {
  _id: mongoose.Types.ObjectId;
  documentId: mongoose.Types.ObjectId;
  docName: string;
  index: number;
  text: string;
  page?: number;
  section?: string;
  tokenCount: number;
  score: number;
  rank: number;
}

export interface RetrievalResult {
  chunks: RetrievedChunk[];
  topScore: number;
  queryEmbedding: number[];
}

export class RetrievalService {
  /**
   * Retrieves top relevant chunks for a question, scoped by user and optional documents.
   */
  static async retrieveRelevantChunks(
    userId: string,
    question: string,
    scopeDocumentIds?: string[]
  ): Promise<RetrievalResult> {
    const minScore = parseFloat(process.env.MIN_SCORE || "0.6");
    const limit = 5;

    // 1. Embed query
    const embeddings = await EmbedderService.embedChunks([question]);
    const queryVector = embeddings[0];

    const userObjectId = new mongoose.Types.ObjectId(userId);
    const scopeObjectIds =
      scopeDocumentIds && scopeDocumentIds.length > 0
        ? scopeDocumentIds.map((id) => new mongoose.Types.ObjectId(id))
        : undefined;

    let retrieved: Array<Partial<IChunk> & { score: number }> = [];

    // 2. Try Atlas Vector Search
    try {
      const vectorSearchStage: Record<string, unknown> = {
        index: "vector_index",
        path: "embedding",
        queryVector,
        numCandidates: 100,
        limit,
        filter: {
          userId: userObjectId,
          ...(scopeObjectIds ? { documentId: { $in: scopeObjectIds } } : {}),
        },
      };

      const results = await Chunk.aggregate([
        { $vectorSearch: vectorSearchStage } as mongoose.PipelineStage,
        {
          $project: {
            _id: 1,
            documentId: 1,
            userId: 1,
            index: 1,
            text: 1,
            page: 1,
            section: 1,
            tokenCount: 1,
            score: { $meta: "vectorSearchScore" },
          },
        },
      ]);

      if (results && results.length > 0) {
        retrieved = results;
      }
    } catch {
      // Atlas $vectorSearch failed or vector index doesn't exist yet -> use in-memory cosine fallback
      retrieved = [];
    }

    // 3. Fallback to in-memory cosine similarity if Atlas search returned no results or failed
    if (retrieved.length === 0) {
      const query: Record<string, unknown> = { userId: userObjectId };
      if (scopeObjectIds && scopeObjectIds.length > 0) {
        query.documentId = { $in: scopeObjectIds };
      }

      const candidateChunks = await Chunk.find(query).lean();

      if (candidateChunks.length > 0) {
        const scored = candidateChunks.map((chunk) => {
          const score = this.cosineSimilarity(queryVector, chunk.embedding);
          return {
            ...chunk,
            score,
          };
        });

        // Sort descending by similarity score
        scored.sort((a, b) => b.score - a.score);
        retrieved = scored.slice(0, limit);
      }
    }

    if (retrieved.length === 0) {
      return {
        chunks: [],
        topScore: 0,
        queryEmbedding: queryVector,
      };
    }

    // 4. Attach document names
    const documentIds = Array.from(
      new Set(retrieved.map((c) => c.documentId!.toString()))
    );
    const docs = await DocModel.find({
      _id: { $in: documentIds.map((id) => new mongoose.Types.ObjectId(id)) },
    }).lean();

    const docMap = new Map<string, string>();
    for (const doc of docs) {
      docMap.set(doc._id.toString(), doc.originalName);
    }

    const topScore = retrieved[0]?.score || 0;

    const rankedChunks: RetrievedChunk[] = retrieved.map((item, idx) => ({
      _id: item._id as mongoose.Types.ObjectId,
      documentId: item.documentId as mongoose.Types.ObjectId,
      docName: docMap.get(item.documentId!.toString()) || "Document",
      index: item.index ?? 0,
      text: item.text ?? "",
      page: item.page,
      section: item.section,
      tokenCount: item.tokenCount ?? 0,
      score: item.score,
      rank: idx + 1,
    }));

    return {
      chunks: rankedChunks,
      topScore,
      queryEmbedding: queryVector,
    };
  }

  /**
   * Cosine similarity between two vectors
   */
  private static cosineSimilarity(a: number[], b: number[]): number {
    if (!a || !b || a.length === 0 || b.length === 0 || a.length !== b.length) {
      return 0;
    }
    let dot = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}
