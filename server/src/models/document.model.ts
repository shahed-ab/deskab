import mongoose, { Document, Schema } from "mongoose";

export type DocumentStatus = "uploading" | "processing" | "ready" | "failed";
export type DocumentStage =
  | "uploading"
  | "parsing"
  | "chunking"
  | "embedding"
  | "completed"
  | "error";

export interface IDocument extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  originalName: string;
  storageKey: string;
  mimeType: string;
  ext: string;
  sizeBytes: number;
  pageCount: number;
  tag?: string;
  status: DocumentStatus;
  stage: DocumentStage;
  progress: number;
  chunkCount: number;
  errorCode?: string;
  errorMessage?: string;
  createdAt: Date;
  processedAt?: Date;
}

const DocumentSchema = new Schema<IDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    ext: {
      type: String,
      required: true,
      lowercase: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    pageCount: {
      type: Number,
      default: 1,
    },
    tag: {
      type: String,
      trim: true,
      default: undefined,
    },
    status: {
      type: String,
      enum: ["uploading", "processing", "ready", "failed"],
      default: "processing",
      index: true,
    },
    stage: {
      type: String,
      enum: ["uploading", "parsing", "chunking", "embedding", "completed", "error"],
      default: "parsing",
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    errorCode: {
      type: String,
      default: undefined,
    },
    errorMessage: {
      type: String,
      default: undefined,
    },
    processedAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

DocumentSchema.index({ userId: 1, createdAt: -1 });
DocumentSchema.index({ userId: 1, status: 1 });

export const DocumentModel = mongoose.model<IDocument>("Document", DocumentSchema);
