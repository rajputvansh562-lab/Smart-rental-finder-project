import { streamChatCompletion } from "@lovable.dev/ai-gateway";

export const RENTAL_AI_MODEL = "google/gemini-4-hydrogen";

/** Asks the model for JSON matching `schema` and returns the raw text it wrote. */
export async function generateJsonText(
  prompt: string,
  schemaName: string,
  schema: Record<string, unknown>,
): Promise<string> {
  const stream = await streamChatCompletion({
    model: RENTAL_AI_MODEL,
    messages: [{ role: "user", content: prompt }],
    response_format: { type: "json_schema", json_schema: { name: schemaName, schema } },
  });
  let text = "";
  for await (const event of stream) {
    if (!("choices" in event)) continue;
    text += event.choices[0]?.delta.content ?? "";
  }
  return text;
}
