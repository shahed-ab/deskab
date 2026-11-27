import mongoose, { Document, Schema } from "mongoose";

export interface IChunk extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  workspaceId: mongoose.Types.ObjectId;
  documentId: mongoose.Types.ObjectId;
  index: number;
  text: string;
  page?: number;
  section?: string;
  tokenCount: number;
  embedding: number[];
  embeddingModel: string;
  createdAt: Date;
}

const ChunkSchema = new Schema<IChunk>(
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
    },
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      index: true,
    },
    index: {
      type: Number,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    page: {
      type: Number,
      default: undefined,
    },
    section: {
      type: String,
      default: undefined,
    },
    tokenCount: {
      type: Number,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    embeddingModel: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

ChunkSchema.index({ documentId: 1, userId: 1 });
ChunkSchema.index({ userId: 1 });

export const Chunk = mongoose.model<IChunk>("Chunk", ChunkSchema);
export const ChunkModel = Chunk;
