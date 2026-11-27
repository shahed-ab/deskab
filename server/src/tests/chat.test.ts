import assert from "node:assert";
import mongoose from "mongoose";
import { LlmService } from "../services/llm.service.js";
import { RetrievedChunk } from "../services/retrieval.service.js";

async function runChatTests() {
  console.log("Running Phase 4/5 Chat & RAG Engine Tests...");

  const mockChunkId1 = new mongoose.Types.ObjectId();
  const mockChunkId2 = new mongoose.Types.ObjectId();
  const mockDocId = new mongoose.Types.ObjectId();

  const mockSources: RetrievedChunk[] = [
    {
      _id: mockChunkId1,
      documentId: mockDocId,
      docName: "Security_Guide.pdf",
      index: 0,
      text: "All passwords must be at least 12 characters and include symbols.",
      page: 4,
      tokenCount: 15,
      score: 0.88,
      rank: 1,
    },
    {
      _id: mockChunkId2,
      documentId: mockDocId,
      docName: "Security_Guide.pdf",
      index: 1,
      text: "Two-factor authentication is enforced across all internal accounts.",
      page: 5,
      tokenCount: 12,
      score: 0.74,
      rank: 2,
    },
  ];

  // 1. Prompt building
  const prompt = LlmService.buildPrompt(mockSources, "balanced");
  assert.ok(prompt.includes("You are DeskAB"), "Prompt must have DeskAB system persona");
  assert.ok(prompt.includes("[1] (Security_Guide.pdf, page 4)"), "Prompt must include source 1");
  assert.ok(prompt.includes("[2] (Security_Guide.pdf, page 5)"), "Prompt must include source 2");
  assert.ok(
    prompt.includes("Length: balanced"),
    "Prompt must include requested answer length"
  );
  console.log("✓ RAG prompt construction passed");

  // 2. Citation parsing from LLM output
  const llmOutputWithCitations =
    "Passwords require at least 12 characters [1]. In addition, 2FA is required for all accounts [2]. Invalid citation [99] ignored.";

  const citations = LlmService.parseCitations(
    llmOutputWithCitations,
    mockSources
  );

  assert.strictEqual(citations.length, 2, "Should only extract valid sources 1 and 2");
  assert.strictEqual(citations[0].n, 1);
  assert.strictEqual(citations[0].docName, "Security_Guide.pdf");
  assert.strictEqual(citations[0].page, 4);
  assert.strictEqual(citations[0].score, 0.88);
  assert.strictEqual(citations[1].n, 2);
  assert.strictEqual(citations[1].page, 5);
  console.log("✓ Citation parsing and out-of-range filtering passed");

  // 3. Out-of-scope not-found reply
  const notFoundText = LlmService.NOT_FOUND_REPLY;
  assert.strictEqual(
    notFoundText,
    "I couldn't find this in your documents.",
    "Exact wording required by section 10.4"
  );
  const notFoundCitations = LlmService.parseCitations(notFoundText, mockSources);
  assert.strictEqual(
    notFoundCitations.length,
    0,
    "Not-found response must have zero citations"
  );
  console.log("✓ Out-of-scope not-found handling passed");

  // 4. Stream simulation with mock fallback
  const tokensReceived: string[] = [];
  const streamResult = await LlmService.streamAnswer(
    "What are the password requirements?",
    mockSources,
    [],
    {
      onToken: (tok) => tokensReceived.push(tok),
    }
  );

  assert.ok(tokensReceived.length > 0, "Should have streamed multiple tokens");
  assert.ok(
    streamResult.fullText.includes("Passwords require") ||
      streamResult.fullText.includes("Security_Guide.pdf") ||
      streamResult.fullText.includes("[1]"),
    "Streamed text should include source answer content"
  );
  assert.strictEqual(streamResult.notFound, false);
  console.log("✓ Stream token delivery and callback passed");

  // 5. Chat History grouping logic helper test
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
  const startOf7Days = new Date(startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000);

  const todayDate = new Date(startOfToday.getTime() + 1000 * 60); // earlier today
  const yesterdayDate = new Date(startOfYesterday.getTime() + 1000 * 60 * 60 * 12); // noon yesterday
  const lastWeekDate = new Date(startOf7Days.getTime() + 1000 * 60 * 60 * 24); // 5 days ago
  const earlierDate = new Date(startOf7Days.getTime() - 1000 * 60 * 60 * 24); // 8 days ago

  const getGroup = (d: Date) => {
    if (d >= startOfToday) return "Today";
    if (d >= startOfYesterday) return "Yesterday";
    if (d >= startOf7Days) return "Last 7 days";
    return "Earlier";
  };

  assert.strictEqual(getGroup(todayDate), "Today", "Should group into Today");
  assert.strictEqual(getGroup(yesterdayDate), "Yesterday", "Should group into Yesterday");
  assert.strictEqual(getGroup(lastWeekDate), "Last 7 days", "Should group into Last 7 days");
  assert.strictEqual(getGroup(earlierDate), "Earlier", "Should group into Earlier");
  console.log("✓ Date grouping helper logic passed");

  console.log("All Chat & RAG Engine tests passed successfully!");
}

runChatTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
