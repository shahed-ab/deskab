import { Request, Response } from "express";
import mongoose from "mongoose";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import { Chunk } from "../models/chunk.model.js";
import { Document as DocModel } from "../models/document.model.js";
import { RetrievalService } from "../services/retrieval.service.js";
import { LlmService } from "../services/llm.service.js";

export class ChatController {
  /**
   * POST /api/chat
   * SSE endpoint for asking a question and streaming answer
   */
  static async streamChat(req: Request, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { conversationId, question, scopeDocumentIds } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      res.status(400).json({ error: "question is required" });
      return;
    }

    // Set up SSE headers
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const sendSSE = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    let convDoc: any;
    try {
      if (conversationId) {
        convDoc = await Conversation.findOne({
          _id: conversationId,
          userId,
        });
        if (!convDoc) {
          sendSSE("error", {
            code: "CONVERSATION_NOT_FOUND",
            message: "Conversation not found",
          });
          res.end();
          return;
        }
      } else {
        const title = question.trim().slice(0, 60);
        convDoc = await Conversation.create({
          userId,
          title,
          scopeDocumentIds: scopeDocumentIds?.map(
            (id: string) => new mongoose.Types.ObjectId(id)
          ) || [],
          referencedDocumentIds: [],
        });
      }

      // Save user question
      await Message.create({
        conversationId: convDoc._id,
        userId,
        role: "user",
        content: question.trim(),
      });

      // 1. Retrieve chunks
      const effectiveScope =
        scopeDocumentIds ||
        (convDoc.scopeDocumentIds?.length > 0
          ? convDoc.scopeDocumentIds.map((id: any) => id.toString())
          : undefined);

      const retrieval = await RetrievalService.retrieveRelevantChunks(
        userId,
        question.trim(),
        effectiveScope
      );

      const minScore = parseFloat(process.env.MIN_SCORE || "0.6");

      // 2. Out-of-scope check (< MIN_SCORE)
      if (retrieval.chunks.length === 0 || retrieval.topScore < minScore) {
        const assistantMsg = await Message.create({
          conversationId: convDoc._id,
          userId,
          role: "assistant",
          content: LlmService.NOT_FOUND_REPLY,
          notFound: true,
          citations: [],
          latencyMs: 80,
          firstTokenMs: 80,
          usage: { inputTokens: 0, outputTokens: 0 },
        });

        convDoc.messageCount += 2;
        convDoc.lastMessageAt = new Date();
        await convDoc.save();

        sendSSE("meta", {
          conversationId: convDoc._id.toString(),
          messageId: assistantMsg._id.toString(),
        });
        sendSSE("token", { token: LlmService.NOT_FOUND_REPLY });
        sendSSE("citations", []);
        sendSSE("done", {
          latencyMs: 80,
          usage: { inputTokens: 0, outputTokens: 0 },
          notFound: true,
        });
        res.end();
        return;
      }

      // 3. In-scope answer generation
      // Fetch prior turns (last 6 messages)
      const priorMessages = await Message.find({
        conversationId: convDoc._id,
        userId,
      })
        .sort({ createdAt: -1 })
        .limit(7)
        .lean();

      // Reverse to chronological order and exclude the current question message
      const chronological = priorMessages
        .reverse()
        .slice(0, -1)
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      // Pre-create assistant message ID
      const assistantMsgId = new mongoose.Types.ObjectId();

      sendSSE("meta", {
        conversationId: convDoc._id.toString(),
        messageId: assistantMsgId.toString(),
      });

      // Stream answer
      const streamResult = await LlmService.streamAnswer(
        question.trim(),
        retrieval.chunks,
        chronological,
        {
          onToken: (token) => {
            sendSSE("token", { token });
          },
        }
      );

      // Save assistant message to DB
      await Message.create({
        _id: assistantMsgId,
        conversationId: convDoc._id,
        userId,
        role: "assistant",
        content: streamResult.fullText,
        citations: streamResult.citations,
        notFound: streamResult.notFound,
        model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
        firstTokenMs: streamResult.firstTokenMs,
        latencyMs: streamResult.latencyMs,
        usage: {
          inputTokens: streamResult.inputTokens,
          outputTokens: streamResult.outputTokens,
        },
      });

      // Update conversation referencedDocumentIds and timestamps
      const newRefIds = streamResult.citations.map(
        (c) => new mongoose.Types.ObjectId(c.documentId)
      );
      const existingRefIds = (convDoc.referencedDocumentIds || []).map(
        (id: any) => id.toString()
      );
      for (const ref of newRefIds) {
        if (!existingRefIds.includes(ref.toString())) {
          convDoc.referencedDocumentIds.push(ref);
        }
      }
      convDoc.messageCount += 2;
      convDoc.lastMessageAt = new Date();
      await convDoc.save();

      // Send citations and done events
      sendSSE("citations", streamResult.citations);
      sendSSE("done", {
        latencyMs: streamResult.latencyMs,
        usage: {
          inputTokens: streamResult.inputTokens,
          outputTokens: streamResult.outputTokens,
        },
        notFound: streamResult.notFound,
      });

      res.end();
    } catch (err: any) {
      console.error("Error in streamChat:", err);
      sendSSE("error", {
        code: "STREAM_ERROR",
        message: err?.message || "Failed to stream answer",
      });
      res.end();
    }
  }

  /**
   * GET /api/conversations
   */
  static async getConversations(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const {
        q,
        from,
        to,
        documentId,
        starred,
        sort = "newest",
        page = "1",
        limit = "20",
      } = req.query;

      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const skip = (pageNum - 1) * limitNum;

      const query: Record<string, unknown> = { userId };

      if (q && typeof q === "string" && q.trim()) {
        query.title = { $regex: q.trim(), $options: "i" };
      }

      if (starred === "true" || starred === "1") {
        query.starred = true;
      }

      if (documentId && typeof documentId === "string") {
        query.referencedDocumentIds = new mongoose.Types.ObjectId(documentId);
      }

      if (from || to) {
        const dateFilter: Record<string, unknown> = {};
        if (from) dateFilter.$gte = new Date(from as string);
        if (to) dateFilter.$lte = new Date(to as string);
        query.createdAt = dateFilter;
      }

      let sortOption: Record<string, 1 | -1> = { lastMessageAt: -1 };
      if (sort === "oldest") {
        sortOption = { createdAt: 1 };
      } else if (sort === "most_messages") {
        sortOption = { messageCount: -1 };
      }

      const [conversations, total] = await Promise.all([
        Conversation.find(query)
          .sort(sortOption)
          .skip(skip)
          .limit(limitNum)
          .lean(),
        Conversation.countDocuments(query),
      ]);

      res.status(200).json({
        conversations,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      });
    } catch (err: any) {
      console.error("Error fetching conversations:", err);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  }

  /**
   * GET /api/conversations/:id
   */
  static async getConversationById(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const conversation = await Conversation.findOne({ _id: id, userId }).lean();
      if (!conversation) {
        res.status(404).json({ error: "Conversation not found" });
        return;
      }

      const messages = await Message.find({ conversationId: id, userId })
        .sort({ createdAt: 1 })
        .lean();

      res.status(200).json({
        conversation,
        messages,
      });
    } catch (err: any) {
      console.error("Error fetching conversation:", err);
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  }

  /**
   * PATCH /api/conversations/:id
   */
  static async updateConversation(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { title, starred } = req.body;

      const updateData: Record<string, unknown> = {};
      if (typeof title === "string" && title.trim()) {
        updateData.title = title.trim();
      }
      if (typeof starred === "boolean") {
        updateData.starred = starred;
      }

      const conversation = await Conversation.findOneAndUpdate(
        { _id: id, userId },
        { $set: updateData },
        { new: true }
      ).lean();

      if (!conversation) {
        res.status(404).json({ error: "Conversation not found" });
        return;
      }

      res.status(200).json(conversation);
    } catch (err: any) {
      console.error("Error updating conversation:", err);
      res.status(500).json({ error: "Failed to update conversation" });
    }
  }

  /**
   * DELETE /api/conversations/:id
   */
  static async deleteConversation(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const conversation = await Conversation.findOneAndDelete({ _id: id, userId });
      if (!conversation) {
        res.status(404).json({ error: "Conversation not found" });
        return;
      }

      // Delete all messages belonging to conversation
      await Message.deleteMany({ conversationId: id, userId });

      res.status(200).json({ success: true, message: "Conversation deleted" });
    } catch (err: any) {
      console.error("Error deleting conversation:", err);
      res.status(500).json({ error: "Failed to delete conversation" });
    }
  }

  /**
   * POST /api/messages/:id/feedback
   */
  static async updateFeedback(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;
      const { feedback } = req.body;

      if (feedback !== "up" && feedback !== "down" && feedback !== null) {
        res
          .status(400)
          .json({ error: "feedback must be 'up', 'down', or null" });
        return;
      }

      const message = await Message.findOneAndUpdate(
        { _id: id, userId },
        { $set: { feedback } },
        { new: true }
      ).lean();

      if (!message) {
        res.status(404).json({ error: "Message not found" });
        return;
      }

      res.status(200).json(message);
    } catch (err: any) {
      console.error("Error updating feedback:", err);
      res.status(500).json({ error: "Failed to update message feedback" });
    }
  }

  /**
   * GET /api/chunks/:id
   * Passage data for Source Inspector
   */
  static async getChunkById(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user!.id;
      const { id } = req.params;

      const chunk = await Chunk.findOne({
        _id: id,
        userId: new mongoose.Types.ObjectId(userId),
      }).lean();

      if (!chunk) {
        res.status(404).json({ error: "Chunk not found or unauthorized" });
        return;
      }

      const doc = await DocModel.findOne({
        _id: chunk.documentId,
        userId: new mongoose.Types.ObjectId(userId),
      }).lean();

      // Fetch neighbouring chunks for surrounding grey context (P1 requirement)
      const [prevChunk, nextChunk] = await Promise.all([
        Chunk.findOne({
          documentId: chunk.documentId,
          index: chunk.index - 1,
        }).lean(),
        Chunk.findOne({
          documentId: chunk.documentId,
          index: chunk.index + 1,
        }).lean(),
      ]);

      res.status(200).json({
        chunk: {
          _id: chunk._id,
          index: chunk.index,
          text: chunk.text,
          page: chunk.page,
          section: chunk.section,
          tokenCount: chunk.tokenCount,
          createdAt: chunk.createdAt,
        },
        document: doc
          ? {
              _id: doc._id,
              originalName: doc.originalName,
              mimeType: doc.mimeType,
              ext: doc.ext,
              sizeBytes: doc.sizeBytes,
              pageCount: doc.pageCount,
            }
          : null,
        contextBefore: prevChunk?.text || null,
        contextAfter: nextChunk?.text || null,
      });
    } catch (err: any) {
      console.error("Error fetching chunk:", err);
      res.status(500).json({ error: "Failed to fetch chunk passage" });
    }
  }
}
