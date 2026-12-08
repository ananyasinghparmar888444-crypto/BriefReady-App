import type { EditableBriefState } from '../types/brief';

const TBC = 'To be confirmed';

export function formatOverviewSection(brief: EditableBriefState): string {
  const title = brief.overview.title.trim() || TBC;
  const summary = brief.overview.summary.trim() || TBC;
  const objective = brief.overview.objective.trim() || TBC;

  return [
    'A. OVERVIEW',
    `Title: ${title}`,
    `Summary: ${summary}`,
    `Objective: ${objective}`,
  ].join('\n');
}

export function formatConfirmedSection(brief: EditableBriefState): string {
  if (brief.confirmed.length === 0) {
    return 'B. CONFIRMED REQUIREMENTS\n- None explicitly confirmed in the client request.';
  }
  const lines = brief.confirmed.map((item) => {
    const req = item.requirement.trim() || TBC;
    const phrase = item.phrase.trim();
    return phrase ? `- ${req} (Client wording: "${phrase}")` : `- ${req}`;
  });
  return ['B. CONFIRMED REQUIREMENTS', ...lines].join('\n');
}

export function formatUnclearSection(brief: EditableBriefState): string {
  if (brief.unclear.length === 0) {
    return 'C. UNCLEAR WORDING\n- No ambiguous phrases flagged.';
  }
  const lines = brief.unclear.map((item) => {
    const phrase = item.phrase.trim();
    const issue = item.issue.trim() || 'Needs clarification.';
    return phrase ? `- "${phrase}" — ${issue}` : `- ${issue}`;
  });
  return ['C. UNCLEAR WORDING', ...lines].join('\n');
}

export function formatMissingSection(brief: EditableBriefState): string {
  if (brief.missing.length === 0) {
    return 'D. MISSING DECISIONS\n- No major gaps identified.';
  }
  const lines = brief.missing.map((item) => {
    const decision = item.decision.trim() || TBC;
    const why = item.why.trim();
    return why
      ? `- ${decision} [${TBC}] — ${why}`
      : `- ${decision} [${TBC}]`;
  });
  return ['D. MISSING DECISIONS (TO BE CONFIRMED)', ...lines].join('\n');
}

export function formatOriginalRequestSection(originalRequest: string): string {
  return ['E. ORIGINAL CLIENT REQUEST', `"${originalRequest.trim()}"`].join('\n');
}

export function formatDeliverablesSection(brief: EditableBriefState): string {
  if (brief.deliverables.length === 0) {
    return 'F. DELIVERABLES CHECKLIST\n- To be confirmed.';
  }
  const lines = brief.deliverables.map(
    (item) => `- [${item.checked ? 'x' : ' '}] ${item.text.trim() || TBC}`,
  );
  return ['F. DELIVERABLES CHECKLIST', ...lines].join('\n');
}

export function formatQuestionsSection(brief: EditableBriefState): string {
  if (brief.questions.length === 0) {
    return 'G. QUESTIONS FOR THE CLIENT\n- No follow-up questions.';
  }
  const lines = brief.questions.map(
    (item, idx) =>
      `${idx + 1}. [${item.priority.toUpperCase()}] ${item.question.trim()}`,
  );
  return ['G. QUESTIONS FOR THE CLIENT', ...lines].join('\n');
}

export function formatCompleteBrief(
  brief: EditableBriefState,
  originalRequest: string,
): string {
  return [
    'BRIEFREADY — EVIDENCE-BACKED PROJECT BRIEF',
    '==========================================',
    '',
    formatOverviewSection(brief),
    '',
    formatConfirmedSection(brief),
    '',
    formatUnclearSection(brief),
    '',
    formatMissingSection(brief),
    '',
    formatDeliverablesSection(brief),
    '',
    formatQuestionsSection(brief),
    '',
    formatOriginalRequestSection(originalRequest),
  ].join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
