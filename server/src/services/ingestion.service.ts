import fs from "fs/promises";
import mongoose from "mongoose";
import { DocumentModel, IDocument } from "../models/document.model.js";
import { Chunk } from "../models/chunk.model.js";
import { ParserService, ParserError } from "./parser.service.js";
import { ChunkerService } from "./chunker.service.js";
import { EmbedderService } from "./embedder.service.js";

export class IngestionService {
  /**
   * Processes an uploaded document in the background:
   * parse -> chunk -> embed -> save chunks -> ready
   */
  static async processDocument(documentId: string | mongoose.Types.ObjectId): Promise<void> {
    const doc = await DocumentModel.findById(documentId);
    if (!doc) {
      console.error(`Ingestion: document ${documentId} not found`);
      return;
    }

    try {
      // 1. Stage: parsing (progress: 10%)
      doc.status = "processing";
      doc.stage = "parsing";
      doc.progress = 10;
      await doc.save();

      const buffer = await fs.readFile(doc.storageKey);
      const parseResult = await ParserService.parseFile(buffer, doc.ext, doc.originalName);

      doc.pageCount = parseResult.pageCount;
      doc.stage = "chunking";
      doc.progress = 35;
      await doc.save();

      // 2. Stage: chunking (progress: 40%)
      const chunkItems = ChunkerService.chunkUnits(parseResult.units, 500, 50);
      if (chunkItems.length === 0) {
        throw new ParserError("NO_EXTRACTABLE_TEXT", "Document generated 0 readable chunks");
      }

      doc.stage = "embedding";
      doc.progress = 65;
      await doc.save();

      // 3. Stage: embedding (progress: 70%)
      const chunkTexts = chunkItems.map((c) => c.text);
      const embeddingModel = process.env.EMBEDDING_MODEL || "text-embedding-004";
      const dimensions = parseInt(process.env.EMBEDDING_DIMENSIONS || "768", 10);

      const embeddings = await EmbedderService.embedChunks(
        chunkTexts,
        embeddingModel,
        dimensions
      );

      // Clean existing chunks for this document in case of retry
      await Chunk.deleteMany({ documentId: doc._id, userId: doc.userId });

      // 4. Save chunks
      const chunkDocs = chunkItems.map((item, idx) => ({
        userId: doc.userId,
        workspaceId: doc.workspaceId,
        documentId: doc._id,
        index: item.index,
        text: item.text,
        page: item.page,
        section: item.section,
        tokenCount: item.tokenCount,
        embedding: embeddings[idx],
        embeddingModel,
      }));

      await Chunk.insertMany(chunkDocs);

      // 5. Mark as ready
      doc.status = "ready";
      doc.stage = "completed";
      doc.progress = 100;
      doc.chunkCount = chunkDocs.length;
      doc.errorCode = undefined;
      doc.errorMessage = undefined;
      doc.processedAt = new Date();
      await doc.save();
    } catch (err: unknown) {
      console.error(`Ingestion error for ${doc.originalName}:`, err);
      doc.status = "failed";
      doc.stage = "error";
      doc.progress = 0;

      if (err instanceof ParserError) {
        doc.errorCode = err.code;
        doc.errorMessage = err.message;
      } else if (err instanceof Error) {
        doc.errorCode = "EMBEDDING_FAILED";
        doc.errorMessage = err.message;
      } else {
        doc.errorCode = "PROCESSING_ERROR";
        doc.errorMessage = "An unexpected error occurred during processing";
      }

      await doc.save();
    }
  }
}
