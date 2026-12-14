"use client";

import { useState } from "react";
import { refresh } from "@/services/auth.service";

export default function TestRefreshPage() {
  const [result, setResult] = useState("");

  const handleTest = async () => {
    setResult("Testing...");

    try {
      const results = await Promise.all([
        refresh(),
        refresh(),
        refresh(),
        refresh(),
        refresh(),
      ]);

      const uniqueTokens = new Set(results);

      const passed =
        results.length === 5 &&
        uniqueTokens.size === 1 &&
        results.every((token) => token.length > 0);

      setResult(
        JSON.stringify(
          {
            totalCalls: results.length,
            uniqueTokens: uniqueTokens.size,
            singleFlight: passed ? "PASSED" : "FAILED",
          },
          null,
          2,
        ),
      );
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Unknown error");
    }
  };

  return (
    <main className="p-8">
      <h1 className="text-xl font-semibold">Single-flight Refresh Test</h1>

      <button
        onClick={handleTest}
        className="mt-4 rounded bg-black px-4 py-2 text-white"
      >
        Run Test
      </button>

      <pre className="mt-6 whitespace-pre-wrap">{result}</pre>
    </main>
  );
}
