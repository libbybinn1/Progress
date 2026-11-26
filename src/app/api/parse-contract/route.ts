// POST /api/parse-contract — multipart `file` (PDF or .txt) → template fields (INTERFACES.md).
// Always answers 200 with { data, source, error? }; on any failure serves fixtures/contract.parsed.json.

import { extractText, getDocumentProxy } from "unpdf";
import { AZURE_OPENAI_ENV, chatJSON } from "@/lib/ai/azureOpenAI";
import { withFallback } from "@/lib/demo/fallbackServer";
import { buildParseContractPrompt, parsedContractSchema, type ParsedContract } from "@/lib/ai/prompts/parseContract";
import { serviceTemplate } from "@/data/mockData";
import fixtureJson from "../../../../fixtures/contract.parsed.json";

const fixture: ParsedContract = fixtureJson;

async function fileToText(file: File): Promise<string> {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (isPdf) {
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }
  return await file.text();
}

export async function POST(req: Request) {
  let file: File | null = null;
  try {
    const form = await req.formData();
    const f = form.get("file");
    if (f instanceof File && f.size > 0) file = f;
  } catch {
    // Malformed body → fall through; the live call below throws and the fixture is served.
  }

  const result = await withFallback(
    req,
    async () => {
      if (!file) throw new Error("no file uploaded");
      const text = (await fileToText(file)).trim();
      if (text.length < 50) throw new Error("contract text is empty or unreadable");
      // DECISION: the server has no store, so the quota keys come from the seed template.
      // The template's quota types are fixed (3 keys); only labels are editable in the UI.
      const { system, user } = buildParseContractPrompt(serviceTemplate.quotaTypes, text);
      return chatJSON({ system, user, schema: parsedContractSchema });
    },
    fixture,
    { requiredEnv: AZURE_OPENAI_ENV },
  );

  return Response.json(result);
}
