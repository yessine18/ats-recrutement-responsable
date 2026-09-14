async function testFailureCases() {
  console.log("==================================================");
  console.log("🧪 Step 8 — Failure Cases Testing");
  console.log("==================================================");

  // 1. Unsupported File Test (e.g. text/plain or image/png)
  console.log("\n[Test 1] Testing Unsupported File Format (.exe / image/png)...");
  const unsuppBlob = new Blob([Buffer.from("malicious binary executable")], { type: "application/x-msdownload" });
  const unsuppForm = new FormData();
  unsuppForm.append("cvFile", unsuppBlob, "malware.exe");

  const unsuppRes = await fetch("http://localhost:3000/api/candidates", {
    method: "POST",
    body: unsuppForm,
  });
  const unsuppData = await unsuppRes.json();
  console.log(`Status: ${unsuppRes.status}`);
  console.log("Response:", unsuppData);
  const pass1 = unsuppRes.status === 400 && unsuppData.error?.includes("non pris en charge");
  console.log("Result Test 1:", pass1 ? "✅ PASS (Properly rejected with 400)" : "❌ FAIL");

  // 2. Empty / Corrupted File Test
  console.log("\n[Test 2] Testing Empty / Corrupted Document...");
  const emptyBlob = new Blob([Buffer.from("")], { type: "application/pdf" });
  const emptyForm = new FormData();
  emptyForm.append("cvFile", emptyBlob, "empty_scanned.pdf");

  const emptyRes = await fetch("http://localhost:3000/api/candidates", {
    method: "POST",
    body: emptyForm,
  });
  const emptyData = await emptyRes.json();
  console.log(`Status: ${emptyRes.status}`);
  console.log("Response warning:", emptyData.warning);
  console.log("Response parsingStatus:", emptyData.candidate?.document?.parsingStatus);
  const pass2 = emptyRes.status === 201 &&
    emptyData.candidate?.document?.parsingStatus === "FAILED_EMPTY" &&
    emptyData.warning?.includes("Document non extractible");
  console.log("Result Test 2:", pass2 ? "✅ PASS (Gracefully degraded to FAILED_EMPTY without crashing)" : "❌ FAIL");

  // 3. Gemini API Failure / Invalid API Key Handling Test
  console.log("\n[Test 3] Testing Gemini API Failure Handling...");
  const { GeminiService, GeminiConfigurationError, GeminiApiError } = await import("../src/services/ai/gemini.service");
  const brokenService = new GeminiService("INVALID_TEST_KEY_THAT_DOES_NOT_EXIST");
  let caughtError: any = null;
  try {
    await brokenService.generateText("ping");
  } catch (err: any) {
    caughtError = err;
  }
  console.log("Caught error type:", caughtError?.name);
  console.log("Caught error message (sanitized):", caughtError?.message);
  const pass3 = caughtError instanceof GeminiApiError &&
    !caughtError.message.includes("INVALID_TEST_KEY_THAT_DOES_NOT_EXIST");
  console.log("Result Test 3:", pass3 ? "✅ PASS (Error properly caught, typed as GeminiApiError, key masked)" : "❌ FAIL");

  console.log("\n==================================================");
  if (pass1 && pass2 && pass3) {
    console.log("🎉 All 3 Failure Cases Passed Successfully!");
  } else {
    console.error("❌ Some failure cases did not pass!");
    process.exit(1);
  }
}

testFailureCases().catch((err) => {
  console.error("Fatal failure test error:", err);
  process.exit(1);
});
