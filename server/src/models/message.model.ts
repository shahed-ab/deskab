import mongoose, { Document, Schema } from "mongoose";

export interface ICitation {
  n: number;
  chunkId: mongoose.Types.ObjectId;
  documentId: mongoose.Types.ObjectId;
  docName: string;
  page?: number;
  section?: string;
  score: number;
  rank: number;
  snippet: string;
}

export interface IMessage extends Omit<Document, "model"> {
  conversationId: mongoose.Types.ObjectId;
  userId: string;
  role: "user" | "assistant";
  content: string;
  citations: ICitation[];
  notFound: boolean;
  model?: string;
  firstTokenMs?: number;
  latencyMs?: number;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  feedback?: "up" | "down" | null;
  createdAt: Date;
  updatedAt: Date;
}

const CitationSchema = new Schema<ICitation>(
  {
    n: { type: Number, required: true },
    chunkId: { type: Schema.Types.ObjectId, ref: "Chunk", required: true },
    documentId: { type: Schema.Types.ObjectId, ref: "Document", required: true },
    docName: { type: String, required: true },
    page: { type: Number },
    section: { type: String },
    score: { type: Number, required: true },
    rank: { type: Number, required: true },
    snippet: { type: String, required: true },
  },
  { _id: false }
);

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    citations: {
      type: [CitationSchema],
      default: [],
    },
    notFound: {
      type: Boolean,
      default: false,
    },
    model: {
      type: String,
    },
    firstTokenMs: {
      type: Number,
    },
    latencyMs: {
      type: Number,
    },
    usage: {
      inputTokens: { type: Number, default: 0 },
      outputTokens: { type: Number, default: 0 },
    },
    feedback: {
      type: String,
      enum: ["up", "down", null],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
MessageSchema.index({ conversationId: 1, createdAt: 1 });
MessageSchema.index({ userId: 1, createdAt: 1 });
MessageSchema.index({ content: "text" });

export const Message = mongoose.model<IMessage>("Message", MessageSchema);
export const MessageModel = Message;
