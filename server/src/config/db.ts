import mongoose from "mongoose";

export const connectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState >= 1) {
    return;
  }
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/deskab";
  try {
    await mongoose.connect(uri, { dbName: "deskab" });
    console.log("Connected to MongoDB successfully (database: deskab)");
  } catch (error) {
    console.warn("MongoDB connection failed or not configured:", (error as Error).message);
    console.warn("Server will continue running in offline/demo mode for development");
  }
};
