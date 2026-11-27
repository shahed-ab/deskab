import React from "react";
import { UploadCloud, FileText } from "lucide-react";

export const DocumentsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Documents</h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload and manage PDFs, DOCX, Markdown, and text files.
          </p>
        </div>
      </div>

      {/* Upload Box */}
      <div className="border-2 border-dashed border-slate-200 rounded-2xl bg-white p-10 text-center hover:border-indigo-400 transition-colors cursor-pointer">
        <div className="flex justify-center mb-3">
          <div className="h-12 w-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
            <UploadCloud className="h-6 w-6" />
          </div>
        </div>
        <h3 className="font-semibold text-slate-900">Click to upload or drag and drop</h3>
        <p className="text-xs text-slate-500 mt-1">PDF, DOCX, TXT, or MD up to 10 MB each</p>
      </div>

      {/* Table Placeholder */}
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-sm">
        <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
        <h4 className="font-semibold text-slate-800">Document table</h4>
        <p className="text-xs text-slate-500 mt-1">
          Table with status, chunks, and actions will appear here.
        </p>
      </div>
    </div>
  );
};
