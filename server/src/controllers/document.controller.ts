import { Request, Response } from "express";
import mongoose from "mongoose";
import fs from "fs/promises";
import path from "path";
import { DocumentModel } from "../models/document.model.js";
import { Chunk } from "../models/chunk.model.js";
import { IngestionService } from "../services/ingestion.service.js";

const DEFAULT_QUOTA_MB = 500;

export const uploadDocuments = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ message: "No files uploaded" });
      return;
    }

    // Check user quota
    const quotaBytes =
      (parseInt(process.env.USER_QUOTA_MB || `${DEFAULT_QUOTA_MB}`, 10)) * 1024 * 1024;
    const userObjId = new mongoose.Types.ObjectId(userId);

    const agg = await DocumentModel.aggregate([
      { $match: { userId: userObjId } },
      { $group: { _id: null, totalBytes: { $sum: "$sizeBytes" } } },
    ]);
    const currentUsage = agg[0]?.totalBytes || 0;
    const incomingSize = files.reduce((acc, f) => acc + f.size, 0);

    if (currentUsage + incomingSize > quotaBytes) {
      // Clean up uploaded files
      for (const f of files) {
        await fs.unlink(f.path).catch(() => {});
      }
      res.status(400).json({
        message: `Storage quota of ${process.env.USER_QUOTA_MB || DEFAULT_QUOTA_MB} MB exceeded.`,
      });
      return;
    }

    const createdDocs = [];

    for (const file of files) {
      const ext = path.extname(file.originalname).toLowerCase().replace(/^\./, "");
      const doc = new DocumentModel({
        userId: userObjId,
        workspaceId: userObjId,
        originalName: Buffer.from(file.originalname, "latin1").toString("utf-8"),
        storageKey: file.path,
        mimeType: file.mimetype,
        ext,
        sizeBytes: file.size,
        status: "processing",
        stage: "parsing",
        progress: 10,
        chunkCount: 0,
      });

      await doc.save();
      createdDocs.push(doc);

      // Trigger background ingestion (fire and forget locally, await on Vercel serverless)
      if (process.env.VERCEL) {
        await IngestionService.processDocument(doc._id).catch((err) =>
          console.error(`Ingestion error:`, err)
        );
      } else {
        IngestionService.processDocument(doc._id).catch((err) =>
          console.error(`Ingestion error:`, err)
        );
      }
    }

    res.status(201).json({
      message: `Uploaded ${createdDocs.length} document(s) successfully`,
      documents: createdDocs,
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to upload documents",
    });
  }
};

export const getDocuments = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const { type = "all", q, sort = "newest", page = "1", limit = "10" } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    // Base query scoped by userId
    const filterQuery: Record<string, unknown> = { userId: userObjId };

    // Search query on file name
    if (q && typeof q === "string" && q.trim()) {
      filterQuery.originalName = { $regex: q.trim(), $options: "i" };
    }

    // Type filter
    if (type === "pdf") {
      filterQuery.ext = "pdf";
    } else if (type === "docx") {
      filterQuery.ext = "docx";
    } else if (type === "markdown") {
      filterQuery.ext = { $in: ["md", "markdown"] };
    } else if (type === "failed") {
      filterQuery.status = "failed";
    }

    // Sort order
    const sortObj: Record<string, 1 | -1> = {};
    if (sort === "oldest") {
      sortObj.createdAt = 1;
    } else if (sort === "name") {
      sortObj.originalName = 1;
    } else if (sort === "size") {
      sortObj.sizeBytes = -1;
    } else {
      // Default: newest
      sortObj.createdAt = -1;
    }

    const [documents, totalCount, countsAgg] = await Promise.all([
      DocumentModel.find(filterQuery).sort(sortObj).skip(skip).limit(limitNum),
      DocumentModel.countDocuments(filterQuery),
      DocumentModel.aggregate([
        { $match: { userId: userObjId } },
        {
          $group: {
            _id: null,
            all: { $sum: 1 },
            pdf: { $sum: { $cond: [{ $eq: ["$ext", "pdf"] }, 1, 0] } },
            docx: { $sum: { $cond: [{ $eq: ["$ext", "docx"] }, 1, 0] } },
            markdown: {
              $sum: { $cond: [{ $in: ["$ext", ["md", "markdown"]] }, 1, 0] },
            },
            failed: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
          },
        },
      ]),
    ]);

    const counts = countsAgg[0] || {
      all: 0,
      pdf: 0,
      docx: 0,
      markdown: 0,
      failed: 0,
    };

    res.json({
      documents,
      total: totalCount,
      page: pageNum,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      counts,
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to fetch documents",
    });
  }
};

export const getDocumentStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const quotaBytes =
      (parseInt(process.env.USER_QUOTA_MB || `${DEFAULT_QUOTA_MB}`, 10)) * 1024 * 1024;

    const [docAgg, totalChunks] = await Promise.all([
      DocumentModel.aggregate([
        { $match: { userId: userObjId } },
        {
          $group: {
            _id: null,
            totalDocs: { $sum: 1 },
            totalBytes: { $sum: "$sizeBytes" },
            readyDocs: { $sum: { $cond: [{ $eq: ["$status", "ready"] }, 1, 0] } },
            processingDocs: {
              $sum: { $cond: [{ $eq: ["$status", "processing"] }, 1, 0] },
            },
            failedDocs: { $sum: { $cond: [{ $eq: ["$status", "failed"] }, 1, 0] } },
          },
        },
      ]),
      Chunk.countDocuments({ userId: userObjId }),
    ]);

    const stats = docAgg[0] || {
      totalDocs: 0,
      totalBytes: 0,
      readyDocs: 0,
      processingDocs: 0,
      failedDocs: 0,
    };

    res.json({
      totalDocuments: stats.totalDocs,
      readyDocuments: stats.readyDocs,
      processingDocuments: stats.processingDocs,
      failedDocuments: stats.failedDocs,
      totalChunksIndexed: totalChunks,
      storageUsedBytes: stats.totalBytes,
      storageQuotaBytes: quotaBytes,
    });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to fetch stats",
    });
  }
};

export const getDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const docId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(docId)) {
      res.status(400).json({ message: "Invalid document ID" });
      return;
    }

    const doc = await DocumentModel.findOne({
      _id: docId,
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!doc) {
      res.status(404).json({ message: "Document not found" });
      return;
    }

    res.json(doc);
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to fetch document",
    });
  }
};

export const streamDocumentFile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const docId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(docId)) {
      res.status(400).json({ message: "Invalid document ID" });
      return;
    }

    const doc = await DocumentModel.findOne({
      _id: docId,
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!doc) {
      res.status(404).json({ message: "Document not found" });
      return;
    }

    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${encodeURIComponent(doc.originalName)}"`
    );

    res.sendFile(path.resolve(doc.storageKey));
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to stream document file",
    });
  }
};

export const retryDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const docId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(docId)) {
      res.status(400).json({ message: "Invalid document ID" });
      return;
    }

    const doc = await DocumentModel.findOne({
      _id: docId,
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!doc) {
      res.status(404).json({ message: "Document not found" });
      return;
    }

    doc.status = "processing";
    doc.stage = "parsing";
    doc.progress = 10;
    doc.errorCode = undefined;
    doc.errorMessage = undefined;
    await doc.save();

    if (process.env.VERCEL) {
      await IngestionService.processDocument(doc._id).catch((err) =>
        console.error(`Retry ingestion error:`, err)
      );
    } else {
      IngestionService.processDocument(doc._id).catch((err) =>
        console.error(`Retry ingestion error:`, err)
      );
    }

    res.json({ message: "Ingestion retry started", document: doc });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to retry document",
    });
  }
};

export const deleteDocument = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const docId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(docId)) {
      res.status(400).json({ message: "Invalid document ID" });
      return;
    }

    const userObjId = new mongoose.Types.ObjectId(userId);
    const doc = await DocumentModel.findOne({
      _id: docId,
      userId: userObjId,
    });

    if (!doc) {
      res.status(404).json({ message: "Document not found" });
      return;
    }

    // Delete chunks
    await Chunk.deleteMany({ documentId: doc._id, userId: userObjId });

    // Delete disk file
    await fs.unlink(doc.storageKey).catch(() => {});

    // Delete document record
    await DocumentModel.deleteOne({ _id: doc._id, userId: userObjId });

    res.json({ message: "Document deleted successfully", id: docId });
  } catch (err: unknown) {
    res.status(500).json({
      message: err instanceof Error ? err.message : "Failed to delete document",
    });
  }
};
