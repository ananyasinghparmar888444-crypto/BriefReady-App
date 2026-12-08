import { Check, Copy, Plus, RotateCcw, X } from 'lucide-react';
import { useMemo, useState, type FC } from 'react';
import type {
  BriefVerificationMeta,
  EditableBriefState,
  QuestionPriority,
} from '../types/brief';
import {
  copyToClipboard,
  formatCompleteBrief,
  formatConfirmedSection,
  formatDeliverablesSection,
  formatMissingSection,
  formatOriginalRequestSection,
  formatOverviewSection,
  formatQuestionsSection,
  formatUnclearSection,
} from '../utils/formatBrief';
import { buildHighlightSegments } from '../utils/highlight';
import { HandDrawnDivider } from './AtlasIllustrations';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { SectionHeading } from './SectionHeading';

interface BriefResultsProps {
  brief: EditableBriefState;
  originalRequest: string;
  meta: BriefVerificationMeta;
  onChange: (next: EditableBriefState) => void;
  onNewRequest: () => void;
}

const PRIORITY_CYCLE: Record<QuestionPriority, QuestionPriority> = {
  high: 'medium',
  medium: 'low',
  low: 'high',
};

const PRIORITY_LABEL: Record<QuestionPriority, string> = {
  high: 'High priority',
  medium: 'Medium priority',
  low: 'Low priority',
};

function priorityTextClass(priority: QuestionPriority): string {
  if (priority === 'high') return 'text-[var(--atlas-oxblood)] font-bold';
  if (priority === 'medium') return 'text-[var(--atlas-heading)] font-bold';
  return 'text-[var(--atlas-ink-muted)]';
}

function makeClientId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const BriefResults: FC<BriefResultsProps> = ({
  brief,
  originalRequest,
  meta,
  onChange,
  onNewRequest,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyStatusText, setCopyStatusText] = useState('');

  const highlightSegments = useMemo(
    () => buildHighlightSegments(originalRequest, brief.confirmed, brief.unclear),
    [originalRequest, brief.confirmed, brief.unclear],
  );

  const handleCopy = async (key: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setCopyStatusText(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    } else {
      setCopyStatusText('Could not access clipboard. Please select and copy manually.');
    }
  };

  // --- Updaters ---
  const updateOverview = (field: 'title' | 'summary' | 'objective', value: string) => {
    onChange({
      ...brief,
      overview: { ...brief.overview, [field]: value },
    });
  };

  const updateConfirmed = (id: string, field: 'requirement' | 'phrase', value: string) => {
    onChange({
      ...brief,
      confirmed: brief.confirmed.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    });
  };

  const removeConfirmed = (id: string) => {
    onChange({
      ...brief,
      confirmed: brief.confirmed.filter((item) => item.id !== id),
    });
  };

  const updateUnclear = (id: string, field: 'phrase' | 'issue', value: string) => {
    onChange({
      ...brief,
      unclear: brief.unclear.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    });
  };

  const removeUnclear = (id: string) => {
    onChange({
      ...brief,
      unclear: brief.unclear.filter((item) => item.id !== id),
    });
  };

  const updateMissing = (id: string, field: 'decision' | 'why', value: string) => {
    onChange({
      ...brief,
      missing: brief.missing.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    });
  };

  const addMissing = () => {
    onChange({
      ...brief,
      missing: [
        ...brief.missing,
        { id: makeClientId('missing'), decision: '', why: '' },
      ],
    });
  };

  const removeMissing = (id: string) => {
    onChange({
      ...brief,
      missing: brief.missing.filter((item) => item.id !== id),
    });
  };

  const toggleDeliverable = (id: string) => {
    onChange({
      ...brief,
      deliverables: brief.deliverables.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    });
  };

  const updateDeliverable = (id: string, text: string) => {
    onChange({
      ...brief,
      deliverables: brief.deliverables.map((item) =>
        item.id === id ? { ...item, text } : item,
      ),
    });
  };

  const addDeliverable = () => {
    onChange({
      ...brief,
      deliverables: [
        ...brief.deliverables,
        { id: makeClientId('deliv'), text: '', checked: false },
      ],
    });
  };

  const removeDeliverable = (id: string) => {
    onChange({
      ...brief,
      deliverables: brief.deliverables.filter((item) => item.id !== id),
    });
  };

  const updateQuestion = (id: string, question: string) => {
    onChange({
      ...brief,
      questions: brief.questions.map((item) =>
        item.id === id ? { ...item, question } : item,
      ),
    });
  };

  const cycleQuestionPriority = (id: string) => {
    onChange({
      ...brief,
      questions: brief.questions.map((item) =>
        item.id === id
          ? { ...item, priority: PRIORITY_CYCLE[item.priority] }
          : item,
      ),
    });
  };

  const addQuestion = () => {
    onChange({
      ...brief,
      questions: [
        ...brief.questions,
        { id: makeClientId('q'), priority: 'medium', question: '' },
      ],
    });
  };

  const removeQuestion = (id: string) => {
    onChange({
      ...brief,
      questions: brief.questions.filter((item) => item.id !== id),
    });
  };

  const completedDeliverables = brief.deliverables.filter((d) => d.checked).length;

  return (
    <div className="animate-atlas-fade-up">
      {/* Screen-reader live region for clipboard announcements */}
      <div className="sr-only" role="status" aria-live="polite">
        {copyStatusText}
      </div>

      {/* Editorial action bar — sits cleanly on the paper with zero box */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-[var(--atlas-rule)] mb-14">
        <div className="text-sm text-[var(--atlas-ink-muted)] flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
          <span>{brief.confirmed.length} confirmed</span>
          <span aria-hidden="true">&middot;</span>
          <span>{brief.unclear.length} unclear</span>
          <span aria-hidden="true">&middot;</span>
          <span>{brief.missing.length} missing</span>
          <span aria-hidden="true">&middot;</span>
          <span>{brief.questions.length} client questions</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() =>
              handleCopy(
                'all',
                formatCompleteBrief(brief, originalRequest),
                'Complete project brief',
              )
            }
            className="atlas-pill-btn inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold tracking-wide cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            {copiedKey === 'all' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied everything</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy everything</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNewRequest}
            className="inline-flex items-center gap-1.5 text-sm font-bold atlas-text-action py-2 cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New request</span>
          </button>
        </div>
      </div>

      {/* Partial-result / evidence-verification disclosure when phrases were pruned */}
      {meta.partial && (meta.droppedConfirmedCount > 0 || meta.blankedUnclearCount > 0) && (
        <p className="mb-12 text-sm leading-relaxed text-[var(--atlas-ink-muted)] max-w-2xl italic">
          Evidence audit note:{' '}
          {meta.droppedConfirmedCount > 0 && (
            <>
              {meta.droppedConfirmedCount} unverified confirmed{' '}
              {meta.droppedConfirmedCount === 1 ? 'claim was' : 'claims were'} removed because{' '}
              {meta.droppedConfirmedCount === 1 ? 'its quote did' : 'their quotes did'} not appear
              verbatim in the client&rsquo;s text.{' '}
            </>
          )}
          {meta.blankedUnclearCount > 0 && (
            <>
              {meta.blankedUnclearCount} unclear{' '}
              {meta.blankedUnclearCount === 1 ? 'quote was' : 'quotes were'} cleared because the
              exact wording was not present verbatim.
            </>
          )}
        </p>
      )}

      {/* SECTION A — OVERVIEW */}
      <section id="section-overview" aria-labelledby="heading-overview" className="mb-16 sm:mb-24">
        <SectionHeading
          letter="A"
          title="Overview"
          subtitle="Click any line to refine. Unstated fields remain explicitly marked to be confirmed."
          id="heading-overview"
          onCopy={() => handleCopy('overview', formatOverviewSection(brief), 'Overview section')}
          copied={copiedKey === 'overview'}
        />

        <div className="space-y-8 max-w-3xl">
          <div>
            <div className="flex items-baseline justify-between gap-4 mb-1">
              <label
                htmlFor="brief-overview-title"
                className="text-xs uppercase tracking-[0.18em] text-[var(--atlas-ink-muted)]"
              >
                Project Title
              </label>
              {!brief.overview.title.trim() && (
                <span className="text-xs italic text-[var(--atlas-oxblood)]">
                  To be confirmed
                </span>
              )}
            </div>
            <input
              id="brief-overview-title"
              type="text"
              value={brief.overview.title}
              onChange={(e) => updateOverview('title', e.target.value)}
              placeholder="To be confirmed"
              className="atlas-inline-field w-full font-atlas-display text-2xl sm:text-3xl font-semibold text-[var(--atlas-navy)] placeholder:italic placeholder:text-[var(--atlas-oxblood)] py-1"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4 mb-1">
              <label
                htmlFor="brief-overview-summary"
                className="text-xs uppercase tracking-[0.18em] text-[var(--atlas-ink-muted)]"
              >
                Summary
              </label>
              {!brief.overview.summary.trim() && (
                <span className="text-xs italic text-[var(--atlas-oxblood)]">
                  To be confirmed
                </span>
              )}
            </div>
            <AutoResizeTextarea
              id="brief-overview-summary"
              value={brief.overview.summary}
              onChange={(e) => updateOverview('summary', e.target.value)}
              placeholder="To be confirmed"
              className="atlas-inline-field text-base sm:text-lg leading-relaxed text-[var(--atlas-ink)] placeholder:italic placeholder:text-[var(--atlas-oxblood)] py-1"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-4 mb-1">
              <label
                htmlFor="brief-overview-objective"
                className="text-xs uppercase tracking-[0.18em] text-[var(--atlas-ink-muted)]"
              >
                Objective
              </label>
              {!brief.overview.objective.trim() && (
                <span className="text-xs italic text-[var(--atlas-oxblood)]">
                  To be confirmed
                </span>
              )}
            </div>
            <AutoResizeTextarea
              id="brief-overview-objective"
              value={brief.overview.objective}
              onChange={(e) => updateOverview('objective', e.target.value)}
              placeholder="To be confirmed"
              className="atlas-inline-field text-base sm:text-lg leading-relaxed text-[var(--atlas-ink)] placeholder:italic placeholder:text-[var(--atlas-oxblood)] py-1"
            />
          </div>
        </div>
      </section>

      <HandDrawnDivider />

      {/* SECTIONS B, C, D — STAGGERED COLUMNS ON DESKTOP, STACKED ON MOBILE */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-y-16 lg:gap-x-12 xl:gap-x-16 mb-16 sm:mb-24 items-start">
        {/* SECTION B — CONFIRMED */}
        <section
          id="section-confirmed"
          aria-labelledby="heading-confirmed"
          className="lg:mt-0"
        >
          <SectionHeading
            letter="B"
            title="Confirmed"
            subtitle="Directly backed by exact client wording."
            id="heading-confirmed"
            compact
            onCopy={() =>
              handleCopy('confirmed', formatConfirmedSection(brief), 'Confirmed section')
            }
            copied={copiedKey === 'confirmed'}
          />

          {brief.confirmed.length === 0 ? (
            <p className="text-sm sm:text-base italic text-[var(--atlas-ink-muted)] leading-relaxed">
              No concrete requirements were stated verbatim without ambiguity. Everything else
              belongs under Unclear or Missing.
            </p>
          ) : (
            <ul className="space-y-7 list-none p-0 m-0">
              {brief.confirmed.map((item, idx) => (
                <li key={item.id} className="group relative pl-5">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 text-[10px] text-[var(--atlas-heading)]"
                  >
                    &#9632;
                  </span>

                  <div className="flex items-start justify-between gap-2">
                    <AutoResizeTextarea
                      aria-label={`Confirmed requirement ${idx + 1}`}
                      value={item.requirement}
                      onChange={(e) => updateConfirmed(item.id, 'requirement', e.target.value)}
                      className="atlas-inline-field text-base font-bold leading-snug text-[var(--atlas-navy)]"
                    />
                    <button
                      type="button"
                      onClick={() => removeConfirmed(item.id)}
                      aria-label={`Remove confirmed item ${idx + 1}`}
                      className="opacity-40 hover:opacity-100 focus-visible:opacity-100 text-[var(--atlas-ink-muted)] hover:text-[var(--atlas-oxblood)] p-1 cursor-pointer shrink-0 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-2 text-sm leading-relaxed text-[var(--atlas-ink-muted)]">
                    <span className="text-xs uppercase tracking-[0.14em] mr-1.5">Evidence:</span>
                    <mark className="atlas-mark-confirmed font-atlas-display italic text-base">
                      &ldquo;{item.phrase}&rdquo;
                    </mark>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* SECTION C — UNCLEAR (staggered slightly lower on desktop) */}
        <section
          id="section-unclear"
          aria-labelledby="heading-unclear"
          className="lg:mt-10"
        >
          <SectionHeading
            letter="C"
            title="Unclear"
            subtitle="Mentioned by the client, but too vague to act on."
            id="heading-unclear"
            compact
            onCopy={() => handleCopy('unclear', formatUnclearSection(brief), 'Unclear section')}
            copied={copiedKey === 'unclear'}
          />

          {brief.unclear.length === 0 ? (
            <p className="text-sm sm:text-base italic text-[var(--atlas-ink-muted)] leading-relaxed">
              No vague phrases were detected in this request.
            </p>
          ) : (
            <ul className="space-y-7 list-none p-0 m-0">
              {brief.unclear.map((item, idx) => (
                <li key={item.id} className="group relative pl-5">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 text-[11px] text-[var(--atlas-heading)]"
                  >
                    &#9670;
                  </span>

                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    {item.phrase ? (
                      <div className="leading-snug">
                        <mark className="atlas-mark-unclear font-atlas-display italic text-lg font-semibold">
                          &ldquo;{item.phrase}&rdquo;
                        </mark>
                      </div>
                    ) : (
                      <span className="text-xs italic text-[var(--atlas-ink-muted)]">
                        General wording ambiguity
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => removeUnclear(item.id)}
                      aria-label={`Remove unclear item ${idx + 1}`}
                      className="opacity-40 hover:opacity-100 focus-visible:opacity-100 text-[var(--atlas-ink-muted)] hover:text-[var(--atlas-oxblood)] p-1 cursor-pointer shrink-0 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <AutoResizeTextarea
                    aria-label={`Clarification needed for unclear item ${idx + 1}`}
                    value={item.issue}
                    onChange={(e) => updateUnclear(item.id, 'issue', e.target.value)}
                    placeholder="Describe what needs clarification"
                    className="atlas-inline-field text-sm sm:text-base leading-relaxed text-[var(--atlas-ink)]"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* SECTION D — MISSING (staggered further down on desktop) */}
        <section
          id="section-missing"
          aria-labelledby="heading-missing"
          className="lg:mt-20"
        >
          <SectionHeading
            letter="D"
            title="Missing"
            subtitle="Essential decisions omitted from the request."
            id="heading-missing"
            compact
            onCopy={() => handleCopy('missing', formatMissingSection(brief), 'Missing section')}
            copied={copiedKey === 'missing'}
          />

          {brief.missing.length === 0 ? (
            <p className="text-sm sm:text-base italic text-[var(--atlas-ink-muted)] leading-relaxed">
              No major omitted decisions were flagged.
            </p>
          ) : (
            <ul className="space-y-7 list-none p-0 m-0">
              {brief.missing.map((item, idx) => (
                <li key={item.id} className="group relative pl-5">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 text-[11px] text-[var(--atlas-oxblood)]"
                  >
                    &#9670;
                  </span>

                  <div className="flex items-start justify-between gap-2">
                    <AutoResizeTextarea
                      aria-label={`Missing decision ${idx + 1}`}
                      value={item.decision}
                      onChange={(e) => updateMissing(item.id, 'decision', e.target.value)}
                      placeholder="Missing decision"
                      className="atlas-inline-field text-base font-bold leading-snug text-[var(--atlas-navy)]"
                    />
                    <button
                      type="button"
                      onClick={() => removeMissing(item.id)}
                      aria-label={`Remove missing item ${idx + 1}`}
                      className="opacity-40 hover:opacity-100 focus-visible:opacity-100 text-[var(--atlas-ink-muted)] hover:text-[var(--atlas-oxblood)] p-1 cursor-pointer shrink-0 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--atlas-oxblood)]">
                    To be confirmed
                  </p>

                  <AutoResizeTextarea
                    aria-label={`Why missing decision ${idx + 1} matters`}
                    value={item.why}
                    onChange={(e) => updateMissing(item.id, 'why', e.target.value)}
                    placeholder="Why this decision matters before starting"
                    className="atlas-inline-field mt-1 text-sm sm:text-base leading-relaxed text-[var(--atlas-ink-muted)]"
                  />
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={addMissing}
            className="mt-6 inline-flex items-center gap-1.5 text-sm atlas-text-action py-1.5 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add missing decision</span>
          </button>
        </section>
      </div>

      {/* SECTION E — ORIGINAL REQUEST WITH HIGHLIGHTED EVIDENCE */}
      <section
        id="section-original"
        aria-labelledby="heading-original"
        className="atlas-paper-wash-soft py-12 sm:py-16 -mx-6 px-6 sm:-mx-10 sm:px-10 mb-14"
      >
        <div className="max-w-4xl mx-auto">
          <SectionHeading
            letter="E"
            title="Original Request"
            subtitle="The client's exact words preserved verbatim with verified evidence strokes."
            id="heading-original"
            onCopy={() =>
              handleCopy(
                'original',
                formatOriginalRequestSection(originalRequest),
                'Original request',
              )
            }
            copied={copiedKey === 'original'}
          />

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-[var(--atlas-ink-muted)] mb-6">
            <span>
              <mark className="atlas-mark-confirmed">Blue stroke</mark> &mdash; Confirmed fact
            </span>
            <span>
              <mark className="atlas-mark-unclear">Ochre stroke</mark> &mdash; Unclear wording
            </span>
          </div>

          <blockquote className="m-0 p-0 font-atlas-display italic text-2xl sm:text-3xl md:text-[2.15rem] leading-[1.48] text-[var(--atlas-navy)] whitespace-pre-wrap break-words">
            <span aria-hidden="true" className="opacity-45 mr-1">
              &ldquo;
            </span>
            {highlightSegments.map((seg, idx) => {
              if (seg.kind === 'confirmed') {
                return (
                  <mark key={idx} className="atlas-mark-confirmed">
                    {seg.text}
                  </mark>
                );
              }
              if (seg.kind === 'unclear') {
                return (
                  <mark key={idx} className="atlas-mark-unclear">
                    {seg.text}
                  </mark>
                );
              }
              return <span key={idx}>{seg.text}</span>;
            })}
            <span aria-hidden="true" className="opacity-45 ml-1">
              &rdquo;
            </span>
          </blockquote>
        </div>
      </section>

      <HandDrawnDivider />

      {/* SECTIONS F & G — DELIVERABLES CHECKLIST & PRIORITISED QUESTIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-16 lg:gap-x-14 items-start mb-16">
        {/* SECTION F — DELIVERABLES CHECKLIST */}
        <section
          id="section-deliverables"
          aria-labelledby="heading-deliverables"
          className="lg:col-span-5"
        >
          <SectionHeading
            letter="F"
            title="Deliverables"
            subtitle={
              brief.deliverables.length > 0
                ? `${completedDeliverables} of ${brief.deliverables.length} ticked — edit or tick items as scope settles.`
                : 'Only concrete deliverables grounded in the request appear here.'
            }
            id="heading-deliverables"
            compact
            onCopy={() =>
              handleCopy(
                'deliverables',
                formatDeliverablesSection(brief),
                'Deliverables checklist',
              )
            }
            copied={copiedKey === 'deliverables'}
          />

          {brief.deliverables.length === 0 ? (
            <p className="text-sm sm:text-base italic text-[var(--atlas-oxblood)] mb-4">
              To be confirmed &mdash; clarify missing scope before locking deliverables.
            </p>
          ) : (
            <ul className="space-y-4 list-none p-0 m-0">
              {brief.deliverables.map((item, idx) => (
                <li key={item.id} className="flex items-start gap-2">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={item.checked}
                    aria-label={`Mark deliverable ${idx + 1} as ${item.checked ? 'incomplete' : 'complete'}`}
                    onClick={() => toggleDeliverable(item.id)}
                    className="w-10 h-10 -ml-2 -mt-1.5 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <span
                      className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors ${
                        item.checked
                          ? 'bg-[var(--atlas-heading)] border-[var(--atlas-heading)] text-[var(--atlas-paper)]'
                          : 'border-[var(--atlas-heading)] bg-transparent'
                      }`}
                    >
                      {item.checked && <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />}
                    </span>
                  </button>

                  <AutoResizeTextarea
                    aria-label={`Deliverable ${idx + 1}`}
                    value={item.text}
                    onChange={(e) => updateDeliverable(item.id, e.target.value)}
                    placeholder="Describe deliverable"
                    className={`atlas-inline-field text-base leading-snug pt-0.5 ${
                      item.checked
                        ? 'line-through text-[var(--atlas-ink-muted)] opacity-75'
                        : 'text-[var(--atlas-ink)]'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => removeDeliverable(item.id)}
                    aria-label={`Remove deliverable ${idx + 1}`}
                    className="opacity-40 hover:opacity-100 focus-visible:opacity-100 text-[var(--atlas-ink-muted)] hover:text-[var(--atlas-oxblood)] p-1.5 cursor-pointer shrink-0 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={addDeliverable}
            className="mt-5 inline-flex items-center gap-1.5 text-sm atlas-text-action py-1.5 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add deliverable</span>
          </button>
        </section>

        {/* SECTION G — QUESTIONS FOR THE CLIENT */}
        <section
          id="section-questions"
          aria-labelledby="heading-questions"
          className="lg:col-span-7"
        >
          <SectionHeading
            letter="G"
            title="Questions for the Client"
            subtitle="Prioritised to resolve gaps before quoting. Click a priority label to change its rank."
            id="heading-questions"
            compact
            onCopy={() =>
              handleCopy('questions', formatQuestionsSection(brief), 'Questions for the client')
            }
            copied={copiedKey === 'questions'}
          />

          {brief.questions.length === 0 ? (
            <p className="text-sm sm:text-base italic text-[var(--atlas-ink-muted)] mb-4">
              No follow-up questions generated.
            </p>
          ) : (
            <ol className="space-y-6 list-none p-0 m-0">
              {brief.questions.map((item, idx) => (
                <li
                  key={item.id}
                  className="pb-5 border-b border-[var(--atlas-rule)] last:border-b-0"
                >
                  <div className="flex items-center justify-between gap-4 mb-1.5">
                    <div className="flex items-center gap-3 text-xs tracking-[0.14em] uppercase">
                      <span className="tabular-nums text-[var(--atlas-ink-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true" className="text-[var(--atlas-ink-muted)]">
                        &middot;
                      </span>
                      <button
                        type="button"
                        onClick={() => cycleQuestionPriority(item.id)}
                        className={`cursor-pointer hover:underline ${priorityTextClass(item.priority)}`}
                        title="Click to cycle priority"
                      >
                        {PRIORITY_LABEL[item.priority]}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeQuestion(item.id)}
                      aria-label={`Remove question ${idx + 1}`}
                      className="opacity-40 hover:opacity-100 focus-visible:opacity-100 text-[var(--atlas-ink-muted)] hover:text-[var(--atlas-oxblood)] p-1 cursor-pointer shrink-0 transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <AutoResizeTextarea
                    aria-label={`Client question ${idx + 1}`}
                    value={item.question}
                    onChange={(e) => updateQuestion(item.id, e.target.value)}
                    placeholder="Write a follow-up question for the client"
                    className="atlas-inline-field text-base leading-relaxed text-[var(--atlas-navy)]"
                  />
                </li>
              ))}
            </ol>
          )}

          <button
            type="button"
            onClick={addQuestion}
            className="mt-4 inline-flex items-center gap-1.5 text-sm atlas-text-action py-1.5 cursor-pointer min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add question</span>
          </button>
        </section>
      </div>

      {/* Bottom repeat actions so users never have to scroll back to top after reading G */}
      <div className="pt-8 border-t border-[var(--atlas-rule)] flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm italic text-[var(--atlas-ink-muted)]">
          All fields above are live-editable and reflected in every Copy action.
        </p>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() =>
              handleCopy(
                'all-bottom',
                formatCompleteBrief(brief, originalRequest),
                'Complete project brief',
              )
            }
            className="atlas-pill-btn inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold tracking-wide cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            {copiedKey === 'all-bottom' ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Copied everything</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy everything</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onNewRequest}
            className="inline-flex items-center gap-1.5 text-sm font-bold atlas-text-action py-2 cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New request</span>
          </button>
        </div>
      </div>
    </div>
  );
};
