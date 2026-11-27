import mongoose, { Document, Schema } from "mongoose";

export interface IConversation extends Document {
  userId: string;
  workspaceId?: string;
  title: string;
  starred: boolean;
  messageCount: number;
  lastMessageAt: Date;
  scopeDocumentIds: mongoose.Types.ObjectId[];
  referencedDocumentIds: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    workspaceId: {
      type: String,
      default: undefined,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    starred: {
      type: Boolean,
      default: false,
      index: true,
    },
    messageCount: {
      type: Number,
      default: 0,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    scopeDocumentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    ],
    referencedDocumentIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "Document",
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
ConversationSchema.index({ userId: 1, lastMessageAt: -1 });
ConversationSchema.index({ title: "text" });

export const Conversation = mongoose.model<IConversation>(
  "Conversation",
  ConversationSchema
);
export const ConversationModel = Conversation;
