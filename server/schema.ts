import { z } from 'zod';
import type { BriefPayload, BriefVerificationMeta, QuestionPriority } from '../src/types/brief.ts';

export const MIN_REQUEST_LENGTH = 20;
export const MAX_REQUEST_LENGTH = 6000;
export const MAX_QUESTIONS = 8;

export const BriefRequestBodySchema = z.object({
  request: z.string({
    error: 'Please provide a client request as text.',
  }),
});

export const BriefResponseSchema = z.object({
  overview: z.object({
    title: z.string(),
    summary: z.string(),
    objective: z.string(),
  }),
  confirmed: z.array(
    z.object({
      requirement: z.string(),
      phrase: z.string(),
    }),
  ),
  unclear: z.array(
    z.object({
      phrase: z.string(),
      issue: z.string(),
    }),
  ),
  missing: z.array(
    z.object({
      decision: z.string(),
      why: z.string(),
    }),
  ),
  deliverables: z.array(z.string()),
  questions: z.array(
    z.object({
      priority: z.enum(['high', 'medium', 'low']),
      question: z.string(),
    }),
  ),
});

const PRIORITY_RANK: Record<QuestionPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function isCaseInsensitiveSubstring(haystack: string, needle: string): boolean {
  const trimmed = needle.trim();
  if (!trimmed) {
    return false;
  }
  return haystack.toLowerCase().includes(trimmed.toLowerCase());
}

export function verifyAndNormalizeBrief(
  raw: BriefPayload,
  originalRequest: string,
): { brief: BriefPayload; meta: BriefVerificationMeta } {
  let droppedConfirmedCount = 0;
  let blankedUnclearCount = 0;

  const confirmed = raw.confirmed
    .map((item) => ({
      requirement: item.requirement.trim(),
      phrase: item.phrase.trim(),
    }))
    .filter((item) => {
      if (!item.requirement || !isCaseInsensitiveSubstring(originalRequest, item.phrase)) {
        droppedConfirmedCount += 1;
        return false;
      }
      return true;
    });

  const unclear = raw.unclear
    .map((item) => {
      const phrase = item.phrase.trim();
      const issue = item.issue.trim();
      if (!phrase) {
        return { phrase: '', issue };
      }
      if (!isCaseInsensitiveSubstring(originalRequest, phrase)) {
        blankedUnclearCount += 1;
        return { phrase: '', issue };
      }
      return { phrase, issue };
    })
    .filter((item) => item.issue.length > 0 || item.phrase.length > 0);

  const missing = raw.missing
    .map((item) => ({
      decision: item.decision.trim(),
      why: item.why.trim(),
    }))
    .filter((item) => item.decision.length > 0);

  const deliverables = raw.deliverables
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  const questions = raw.questions
    .map((item) => ({
      priority: item.priority,
      question: item.question.trim(),
    }))
    .filter((item) => item.question.length > 0)
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority])
    .slice(0, MAX_QUESTIONS);

  const overview = {
    title: raw.overview.title.trim(),
    summary: raw.overview.summary.trim(),
    objective: raw.overview.objective.trim(),
  };

  const partial =
    droppedConfirmedCount > 0 ||
    blankedUnclearCount > 0 ||
    (confirmed.length === 0 && unclear.length === 0 && missing.length === 0);

  return {
    brief: {
      overview,
      confirmed,
      unclear,
      missing,
      deliverables,
      questions,
    },
    meta: {
      droppedConfirmedCount,
      blankedUnclearCount,
      partial,
    },
  };
}
