import mongoose, { Document, Schema, Model } from "mongoose";

export interface IUserPreferences {
  showCitations: boolean;
  answerLength: "short" | "balanced" | "detailed";
  saveHistory: boolean;
}

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  googleId?: string;
  avatarUrl?: string;
  jobTitle: string;
  department: string;
  timezone: string;
  preferences: IUserPreferences;
  tokenVersion: number;
  plan: "free" | "pro" | "enterprise";
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  subscriptionStatus: "active" | "canceled" | "past_due" | "incomplete" | "trialing" | "none";
  currentPeriodEnd?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    googleId: {
      type: String,
      default: undefined,
    },
    avatarUrl: {
      type: String,
      default: undefined,
    },
    jobTitle: {
      type: String,
      default: "CX Lead / Admin",
    },
    department: {
      type: String,
      default: "Customer Support",
    },
    timezone: {
      type: String,
      default: "UTC",
    },
    preferences: {
      showCitations: { type: Boolean, default: true },
      answerLength: {
        type: String,
        enum: ["short", "balanced", "detailed"],
        default: "balanced",
      },
      saveHistory: { type: Boolean, default: true },
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    plan: {
      type: String,
      enum: ["free", "pro", "enterprise"],
      default: "free",
    },
    stripeCustomerId: {
      type: String,
      default: undefined,
      index: true,
    },
    stripeSubscriptionId: {
      type: String,
      default: undefined,
    },
    subscriptionStatus: {
      type: String,
      enum: ["active", "canceled", "past_due", "incomplete", "trialing", "none"],
      default: "none",
    },
    currentPeriodEnd: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
