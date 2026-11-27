import assert from "node:assert";
import { ParserService, ParserError } from "../services/parser.service.js";
import { ChunkerService } from "../services/chunker.service.js";
import { EmbedderService } from "../services/embedder.service.js";

async function runDocumentTests() {
  console.log("Running Phase 3 Document & Ingestion Tests...");

  // 1. Text parsing
  const sampleTxt = Buffer.from(
    "DeskAB is an enterprise AI assistant for customer support.\n\nIt indexes internal documents and provides verifiable citations."
  );
  const txtResult = await ParserService.parseFile(sampleTxt, "txt", "sample.txt");
  assert.strictEqual(txtResult.units.length, 2, "TXT should be split into 2 paragraphs");
  assert.ok(txtResult.units[0].text.includes("DeskAB is an enterprise AI"));
  console.log("✓ Plain text parsing passed");

  // 2. Markdown parsing with headings as sections
  const sampleMd = Buffer.from(
    "# Introduction\nDeskAB helps support agents find answers.\n\n## Security Policy\nAll customer data is encrypted and isolated per user."
  );
  const mdResult = await ParserService.parseFile(sampleMd, "md", "policy.md");
  assert.strictEqual(mdResult.units.length, 2, "MD should have 2 section units");
  assert.strictEqual(mdResult.units[0].section, "Introduction");
  assert.strictEqual(mdResult.units[1].section, "Security Policy");
  console.log("✓ Markdown parsing with section headings passed");

  // 3. Error handling: empty file & unsupported file
  await assert.rejects(
    async () => {
      await ParserService.parseFile(Buffer.from(""), "txt", "empty.txt");
    },
    (err: unknown) => err instanceof ParserError && err.code === "EMPTY_FILE",
    "Empty file should throw EMPTY_FILE ParserError"
  );

  await assert.rejects(
    async () => {
      await ParserService.parseFile(Buffer.from("data"), "exe", "malicious.exe");
    },
    (err: unknown) => err instanceof ParserError && err.code === "UNSUPPORTED_FILE",
    "Unsupported file should throw UNSUPPORTED_FILE ParserError"
  );
  console.log("✓ Parser validation and error handling passed");

  // 4. Chunker: page boundary isolation and target size
  const pageUnits = [
    {
      page: 1,
      text: "Page 1 start. " + "This is a sentence describing product features. ".repeat(40),
    },
    {
      page: 2,
      text: "Page 2 start. " + "This is a sentence about compliance and safety. ".repeat(40),
    },
  ];

  const chunks = ChunkerService.chunkUnits(pageUnits, 200, 30);
  assert.ok(chunks.length >= 2, "Should have created multiple chunks");

  // Verify chunks never cross page boundaries
  for (const chunk of chunks) {
    if (chunk.text.includes("Page 1")) {
      assert.strictEqual(chunk.page, 1, "Page 1 text must belong to page 1");
      assert.strictEqual(chunk.text.includes("Page 2"), false, "Chunk must not cross into page 2");
    }
    if (chunk.text.includes("Page 2")) {
      assert.strictEqual(chunk.page, 2, "Page 2 text must belong to page 2");
      assert.strictEqual(chunk.text.includes("Page 1"), false, "Chunk must not cross into page 1");
    }
  }
  console.log("✓ Chunker strict page boundary isolation passed");

  // 5. Embedder vector dimensions and unit normalization (Google AI text-embedding-004)
  const sampleTexts = ["Customer support ticket policy", "Refund escalation guidelines"];
  const embeddings = await EmbedderService.embedChunks(sampleTexts, "text-embedding-004", 768);
  assert.strictEqual(embeddings.length, 2, "Should return 2 embedding vectors");
  assert.strictEqual(embeddings[0].length, 768, "Vector dimensions must match Google AI embedding (768)");

  // Verify unit normalization (norm ≈ 1.0)
  const norm = Math.sqrt(embeddings[0].reduce((sum, v) => sum + v * v, 0));
  assert.ok(Math.abs(norm - 1.0) < 1e-4, "Embedding must be unit normalized for cosine similarity");
  console.log("✓ Embedder vector dimensionality and normalization passed");

  console.log("All Document & Ingestion Tests Passed Successfully!");
}

runDocumentTests().catch((err) => {
  console.error("Document test failed:", err);
  process.exit(1);
});
