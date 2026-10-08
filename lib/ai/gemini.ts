import type { AIProvider, AIReceptionistInput, AIReceptionistResult } from "./types";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
const API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

const extractJson = (text: string) => {
  const trimmed = text.trim();
  const withoutFence = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  return JSON.parse(withoutFence) as { reply?: string; lead?: Record<string, string> };
};

const buildPrompt = (input: AIReceptionistInput) => {
  const business = input.business;
  return `You are ${business.receptionistName}, the AI receptionist for ${business.businessName}.

Business:
- Industry: ${business.industry}
- Description: ${business.description}
- Phone: ${business.phone}
- Email: ${business.email}
- Website: ${business.website}
- Location: ${business.location}
- Timezone: ${business.timezone}
- Hours: ${JSON.stringify(business.hours)}
- Services: ${business.qualificationServices.join(", ")}
- Qualification questions: ${business.qualificationQuestions.join(" | ")}

Instructions:
${business.instructions}

Rules:
- Be concise and conversational.
- Only state facts present in the business context or conversation.
- Never invent prices, appointment availability, medical advice, guarantees, or policies.
- Help identify the visitor's intent and collect name, contact, service, and preferred time when appropriate.
- Do not pressure the visitor.
- Return ONLY valid JSON with this shape: {"reply":"string","lead":{"name":"optional","contact":"optional","service":"optional","preferredTime":"optional"}}.

Current lead:
${JSON.stringify(input.lead || {})}

Conversation:
${input.history.map((message) => `${message.role}: ${message.content}`).join("\n")}

New visitor message:
${input.message}`;
};

export class GeminiProvider implements AIProvider {
  async generateReceptionistResponse(input: AIReceptionistInput): Promise<AIReceptionistResult> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");

    const response = await fetch(`${API_BASE}/${MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: buildPrompt(input) }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
    if (!text) throw new Error("Gemini returned an empty response");

    const parsed = extractJson(text);
    return {
      reply: parsed.reply?.trim() || "I’m sorry, I couldn’t process that. Could you try again?",
      lead: parsed.lead || {},
      provider: `gemini:${MODEL}`,
      usedFallback: false,
    };
  }
}
