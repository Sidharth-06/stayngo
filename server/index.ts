import "dotenv/config";
import express from "express";

const app = express();
const port = Number(process.env.PORT ?? 8787);

app.use(express.json({ limit: "8mb" }));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true });
});

app.post("/api/ask", async (request, response) => {
  const apiKey = process.env.OPENCODE_ZEN_API_KEY;
  const model = process.env.OPENCODE_ZEN_MODEL ?? "deepseek-v4-flash-free";
  const { question, dataset, insights } = request.body ?? {};

  if (!apiKey) {
    response.status(400).json({ error: "Set OPENCODE_ZEN_API_KEY in .env before using AI questions." });
    return;
  }

  if (!question || !dataset) {
    response.status(400).json({ error: "Question and dataset are required." });
    return;
  }

  try {
    const zenResponse = await fetch("https://opencode.ai/zen/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a data analyst for a travel marketplace onboarding hotels and restaurants. Answer from the uploaded dataset only. Highlight missing fields, duplicates, suspicious values, and clear next actions. If the data is insufficient, say what is missing."
          },
          {
            role: "user",
            content: [
              `Question: ${question}`,
              "",
              `Computed insights: ${JSON.stringify(insights)}`,
              "",
              `Dataset sample JSON: ${dataset}`
            ].join("\n")
          }
        ],
        temperature: 0.2
      })
    });

    const payload = await zenResponse.json();
    if (!zenResponse.ok) {
      response.status(zenResponse.status).json({ error: payload?.error?.message ?? "OpenCode Zen request failed." });
      return;
    }

    response.json({ answer: payload?.choices?.[0]?.message?.content ?? "No answer returned." });
  } catch (error) {
    response.status(500).json({ error: error instanceof Error ? error.message : "Unexpected API error." });
  }
});

app.listen(port, () => {
  console.log(`StaynGo API listening on http://localhost:${port}`);
});
