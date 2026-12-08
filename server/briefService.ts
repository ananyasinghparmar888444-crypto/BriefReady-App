import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { BriefApiResponse } from '../src/types/brief.ts';
import { BriefResponseSchema, verifyAndNormalizeBrief } from './schema.ts';

const DEFAULT_FALLBACK_MODEL = 'gemini-4-hydrogen';

const SYSTEM_INSTRUCTION = `You are BriefReady, a rigorous, evidence-based project analyst for freelancers, agencies, and small teams.

Your job is to dissect a raw client request into a structured project brief WITHOUT ever inventing facts or turning assumptions into confirmed requirements.

Strict rules:
1. Use ONLY what the client request explicitly states. Never invent budgets, deadlines, page counts, tech stacks, audiences, integrations, branding details, or extra features.
2. Copy every "phrase" strictly VERBATIM from the original client request (exact contiguous substring, preserving original language and spelling). Never paraphrase, translate, or alter "phrase".
3. "overview":
   - "title": concise neutral project title grounded only in stated words (leave "" if not clearly identifiable).
   - "summary": 1–2 factual sentences summarizing strictly what the client wrote (leave "" if too minimal to summarize without guessing).
   - "objective": the business or user goal ONLY if the client actually stated an objective (leave "" if no goal/objective is stated).
4. "confirmed": ONLY concrete, actionable facts or deliverables explicitly stated by the client. Every item MUST include the exact verbatim "phrase" from the request that proves it. Never place vague adjectives ("modern", "clean", "simple") or vague urgency ("ASAP", "quickly", "soon") under confirmed.
5. "unclear": words or phrases the client DID mention, but that are too vague, subjective, or ambiguous to act on without definition (e.g., "modern", "simple", "ASAP", "quickly", "nice", "good", "soon", "affordable", "mobile-friendly"). Pair each verbatim "phrase" with a clear "issue" explaining what must be clarified.
6. "missing": critical project decisions the request never mentions at all (e.g., page count/scope, core features, content & copy ownership, target audience, exact deadline/launch date, budget range, hosting/platform, design assets, success criteria). For each, give the "decision" needed and "why" it matters before quoting or building.
7. "deliverables": concrete deliverables directly grounded in the confirmed request only. Do not invent unrequested pages, dashboards, or extra services.
8. "questions": specific, practical follow-up questions for the client targeting the exact unclear phrases and missing decisions found above. Prioritize "high" first, then "medium", then "low". Maximum 8 questions.
9. If the client request is in a non-English language, keep every "phrase" strictly VERBATIM in the original language so substring matching succeeds, and write clear explanations/questions in English (or concise bilingual clarity).
10. Return valid JSON matching the schema only. No markdown fences or extra commentary.`;

const BRIEF_GEMINI_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    overview: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        summary: { type: Type.STRING },
        objective: { type: Type.STRING },
      },
      required: ['title', 'summary', 'objective'],
    },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: { type: Type.STRING },
          phrase: { type: Type.STRING },
        },
        required: ['requirement', 'phrase'],
      },
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phrase: { type: Type.STRING },
          issue: { type: Type.STRING },
        },
        required: ['phrase', 'issue'],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          decision: { type: Type.STRING },
          why: { type: Type.STRING },
        },
        required: ['decision', 'why'],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          priority: {
            type: Type.STRING,
            enum: ['high', 'medium', 'low'],
          },
          question: { type: Type.STRING },
        },
        required: ['priority', 'question'],
      },
    },
  },
  required: ['overview', 'confirmed', 'unclear', 'missing', 'deliverables', 'questions'],
};

export class BriefServiceError extends Error {
  readonly statusCode: number;
  readonly code:
    | 'API_KEY_MISSING'
    | 'INVALID_AI_OUTPUT'
    | 'UPSTREAM_ERROR';

  constructor(
    message: string,
    statusCode: number,
    code: 'API_KEY_MISSING' | 'INVALID_AI_OUTPUT' | 'UPSTREAM_ERROR',
  ) {
    super(message);
    this.name = 'BriefServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new BriefServiceError(
      'The AI analysis service is not configured yet. Please ensure GEMINI_API_KEY is set on the server.',
      503,
      'API_KEY_MISSING',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function resolveModelName(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_FALLBACK_MODEL;
}

function supportsLowThinkingLevel(model: string): boolean {
  const lower = model.toLowerCase();
  if (lower.includes('flash-lite')) {
    return false;
  }
  return lower.startsWith('gemini-4') || lower.startsWith('gemini-3');
}

function extractJsonText(rawText: string | undefined): string {
  const text = (rawText ?? '').trim();
  if (text.startsWith('```')) {
    return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return text;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiOnce(
  ai: GoogleGenAI,
  model: string,
  originalRequest: string,
  isRetry: boolean,
  allowThinking: boolean,
): Promise<unknown> {
  const userPrompt = isRetry
    ? `Analyze the client request below and return strictly valid JSON matching the required schema. Copy every "phrase" strictly verbatim as an exact substring of the client request. Do not wrap in markdown.\n\nCLIENT REQUEST:\n"""\n${originalRequest}\n"""`
    : `Analyze the following client request and produce the evidence-backed project brief JSON.\n\nCLIENT REQUEST:\n"""\n${originalRequest}\n"""`;

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: BRIEF_GEMINI_SCHEMA,
      ...(allowThinking && supportsLowThinkingLevel(model)
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
    },
  });

  const jsonText = extractJsonText(response.text);
  if (!jsonText) {
    throw new Error('EMPTY_JSON_TEXT');
  }
  return JSON.parse(jsonText);
}

export async function generateValidatedBrief(originalRequest: string): Promise<BriefApiResponse> {
  const ai = getGeminiClient();
  const model = resolveModelName();

  let lastValidationFailed = false;
  let allowThinking = true;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt > 0) {
      await sleep(750);
    }

    try {
      const parsedJson = await callGeminiOnce(
        ai,
        model,
        originalRequest,
        attempt > 0,
        allowThinking,
      );
      const validated = BriefResponseSchema.safeParse(parsedJson);

      if (validated.success) {
        const { brief, meta } = verifyAndNormalizeBrief(validated.data, originalRequest);
        return {
          brief,
          originalRequest,
          meta,
        };
      }

      lastValidationFailed = true;
    } catch (err) {
      if (err instanceof BriefServiceError) {
        throw err;
      }

      const isParseError =
        err instanceof SyntaxError ||
        (err instanceof Error && err.message === 'EMPTY_JSON_TEXT');

      if (isParseError) {
        lastValidationFailed = true;
        continue;
      }

      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;

      // Log operational status code only — never log client request text
      console.error(`BriefReady Gemini call failed (attempt ${attempt + 1}, status: ${status ?? 'unknown'})`);

      if (status === 400 && allowThinking) {
        allowThinking = false;
        continue;
      }

      if (status === 429) {
        throw new BriefServiceError(
          'The AI service is currently busy (rate limit reached). Please pause a moment and try again.',
          429,
          'UPSTREAM_ERROR',
        );
      }

      if (status === 401 || status === 403) {
        throw new BriefServiceError(
          'The server could not authenticate with the Gemini API. Please verify GEMINI_API_KEY in server secrets.',
          503,
          'API_KEY_MISSING',
        );
      }

      if (status === 404) {
        throw new BriefServiceError(
          'The configured Gemini model could not be found. Check GEMINI_MODEL on the server.',
          502,
          'UPSTREAM_ERROR',
        );
      }

      if (attempt === 1) {
        throw new BriefServiceError(
          'We could not reach the analysis service right now. Please try again in a moment.',
          502,
          'UPSTREAM_ERROR',
        );
      }
    }
  }

  if (lastValidationFailed) {
    throw new BriefServiceError(
      'We received an incomplete or malformed brief from the model after retrying. Please try examining your request again.',
      502,
      'INVALID_AI_OUTPUT',
    );
  }

  throw new BriefServiceError(
    'Unable to examine this request right now. Please try again.',
    502,
    'UPSTREAM_ERROR',
  );
}
