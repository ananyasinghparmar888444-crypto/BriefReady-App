import { Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  HandDrawnDivider,
  NeuronIllustration,
  WavyWatercolorEdge,
} from './components/AtlasIllustrations';
import { BriefResults } from './components/BriefResults';
import { SectionHeading } from './components/SectionHeading';
import { SpecimenModal } from './components/SpecimenModal';
import { SAMPLE_REQUESTS } from './data/samples';
import type {
  BriefApiError,
  BriefApiResponse,
  BriefPayload,
  BriefVerificationMeta,
  EditableBriefState,
} from './types/brief';

const MIN_CHARS = 20;
const MAX_CHARS = 6000;
const SPECIMEN_SEEN_KEY = 'briefready_specimen_001_seen';
const THEME_STORAGE_KEY = 'briefready_theme';

function toEditableState(payload: BriefPayload): EditableBriefState {
  return {
    overview: { ...payload.overview },
    confirmed: payload.confirmed.map((item, i) => ({ ...item, id: `c-${i}` })),
    unclear: payload.unclear.map((item, i) => ({ ...item, id: `u-${i}` })),
    missing: payload.missing.map((item, i) => ({ ...item, id: `m-${i}` })),
    deliverables: payload.deliverables.map((text, i) => ({
      id: `d-${i}`,
      text,
      checked: false,
    })),
    questions: payload.questions.map((item, i) => ({ ...item, id: `q-${i}` })),
  };
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [requestText, setRequestText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCanRetry, setErrorCanRetry] = useState(false);

  const [editableBrief, setEditableBrief] = useState<EditableBriefState | null>(null);
  const [originalRequest, setOriginalRequest] = useState<string>('');
  const [verificationMeta, setVerificationMeta] = useState<BriefVerificationMeta>({
    droppedConfirmedCount: 0,
    blankedUnclearCount: 0,
    partial: false,
  });

  const [isSpecimenOpen, setIsSpecimenOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultsAnchorRef = useRef<HTMLDivElement>(null);
  const tourButtonRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  // Apply light / dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }, [theme]);

  // Show Specimen No. 001 once per browser session
  useEffect(() => {
    try {
      const seen = window.sessionStorage.getItem(SPECIMEN_SEEN_KEY);
      if (!seen) {
        setIsSpecimenOpen(true);
        window.sessionStorage.setItem(SPECIMEN_SEEN_KEY, '1');
      }
    } catch {
      setIsSpecimenOpen(true);
    }
  }, []);

  const handleOpenTour = () => {
    lastTriggerRef.current = tourButtonRef.current;
    setIsSpecimenOpen(true);
  };

  const handleCloseTour = () => {
    setIsSpecimenOpen(false);
    window.setTimeout(() => {
      if (lastTriggerRef.current) {
        lastTriggerRef.current.focus();
      } else {
        tourButtonRef.current?.focus();
      }
    }, 20);
  };

  const handleBeginExamination = () => {
    setIsSpecimenOpen(false);
    window.setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      textareaRef.current?.focus();
    }, 40);
  };

  const trimmedLength = requestText.trim().length;

  const submitRequest = async (textToAnalyze: string) => {
    const trimmed = textToAnalyze.trim();

    if (trimmed.length === 0) {
      setErrorMessage('Paste a client request on the lines above before generating a brief.');
      setErrorCanRetry(false);
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length < MIN_CHARS) {
      setErrorMessage(
        `Please add a few more words — requests need at least ${MIN_CHARS} characters (currently ${trimmed.length}).`,
      );
      setErrorCanRetry(false);
      textareaRef.current?.focus();
      return;
    }

    if (trimmed.length > MAX_CHARS) {
      setErrorMessage(
        `This request is ${trimmed.length.toLocaleString()} characters long. Please trim it to ${MAX_CHARS.toLocaleString()} characters or fewer.`,
      );
      setErrorCanRetry(false);
      textareaRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setErrorCanRetry(false);
    setIsLoading(true);

    const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
    const endpoint = `${apiBase}/api/brief`;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 65_000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        credentials: 'same-origin',
        signal: controller.signal,
        body: JSON.stringify({ request: textToAnalyze }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      let body: unknown = null;
      if (contentType.includes('application/json')) {
        try {
          body = await response.json();
        } catch {
          body = null;
        }
      }

      if (!response.ok) {
        const apiError = body as BriefApiError | null;
        if (response.status === 429) {
          setErrorMessage(
            apiError?.error ||
              'You have reached the rate limit (10 briefs per minute). Pause briefly and try again.',
          );
          setErrorCanRetry(true);
        } else if (response.status === 400 || response.status === 413) {
          setErrorMessage(
            apiError?.error || 'Please check the length of your request and try again.',
          );
          setErrorCanRetry(false);
        } else {
          setErrorMessage(
            apiError?.error ||
              `The analysis service returned an error (${response.status}). Please try again.`,
          );
          setErrorCanRetry(true);
        }
        return;
      }

      const data = body as BriefApiResponse;
      if (!data || !data.brief || typeof data.originalRequest !== 'string') {
        setErrorMessage(
          'The API endpoint did not return a valid brief payload. Verify the BriefReady server is running and try again.',
        );
        setErrorCanRetry(true);
        return;
      }

      setEditableBrief(toEditableState(data.brief));
      setOriginalRequest(data.originalRequest);
      setVerificationMeta(
        data.meta ?? {
          droppedConfirmedCount: 0,
          blankedUnclearCount: 0,
          partial: false,
        },
      );

      window.setTimeout(() => {
        resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage(
          'The examination took too long and timed out. Please try again.',
        );
      } else {
        setErrorMessage(
          'Could not reach the BriefReady server. Check your connection and try again.',
        );
      }
      setErrorCanRetry(true);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitRequest(requestText);
  };

  const handleNewRequest = () => {
    setEditableBrief(null);
    setOriginalRequest('');
    setRequestText('');
    setErrorMessage(null);
    setErrorCanRetry(false);
    window.setTimeout(() => {
      textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      textareaRef.current?.focus();
    }, 50);
  };

  const handleApplySample = (sampleText: string) => {
    setRequestText(sampleText);
    setErrorMessage(null);
    setErrorCanRetry(false);
    textareaRef.current?.focus();
  };

  return (
    <div className="min-h-screen atlas-paper-sheet text-[var(--atlas-ink)] selection:bg-[#ecd896] selection:text-[#22344a]">
      {/* Skip link for keyboard navigation */}
      <a
        href="#section-input"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#2f4560] focus:text-[#f3ead4]"
      >
        Skip to client request input
      </a>

      {/* Welcome modal ("Specimen No. 001") */}
      <SpecimenModal
        isOpen={isSpecimenOpen}
        onBeginExamination={handleBeginExamination}
        onClose={handleCloseTour}
      />

      {/* HERO — FULL-BLEED DUSTY-BLUE WATERCOLOR WASH */}
      <header className="relative atlas-watercolor-wash text-[var(--atlas-hero-ink)] overflow-hidden">
        {/* Clean single-row top navigation */}
        <div className="max-w-6xl mx-auto px-6 sm:px-10 pt-6 pb-2 flex items-center justify-between gap-8">
          <a
            href="#top"
            id="top"
            className="font-atlas-display text-xl sm:text-2xl font-bold uppercase tracking-[0.14em] text-[var(--atlas-hero-ink)] whitespace-nowrap shrink-0"
          >
            BriefReady
          </a>

          <nav
            aria-label="Brief sections"
            className="hidden md:flex items-center gap-7 text-sm text-[var(--atlas-hero-ink-soft)]"
          >
            <a
              href="#section-input"
              className="hover:text-white border-b border-transparent hover:border-white/70 pb-0.5 transition-colors whitespace-nowrap shrink-0"
            >
              Request
            </a>
            {editableBrief && (
              <>
                <a
                  href="#section-overview"
                  className="hover:text-white border-b border-transparent hover:border-white/70 pb-0.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Overview
                </a>
                <a
                  href="#section-confirmed"
                  className="hover:text-white border-b border-transparent hover:border-white/70 pb-0.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Findings
                </a>
                <a
                  href="#section-original"
                  className="hover:text-white border-b border-transparent hover:border-white/70 pb-0.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Original
                </a>
                <a
                  href="#section-questions"
                  className="hover:text-white border-b border-transparent hover:border-white/70 pb-0.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Questions
                </a>
              </>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            className="inline-flex items-center gap-2 text-sm text-[var(--atlas-hero-ink-soft)] hover:text-white py-2 px-1 cursor-pointer whitespace-nowrap shrink-0 min-h-[44px]"
            aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-4 h-4" aria-hidden="true" />
                <span>Dark paper</span>
              </>
            ) : (
              <>
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>Aged cream</span>
              </>
            )}
          </button>
        </div>

        {/* Hero centerpiece: Giant condensed serif title + script subtitle + swaying neuron */}
        <div className="max-w-6xl mx-auto px-6 sm:px-10 pt-10 sm:pt-14 pb-12 sm:pb-16 grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
          <div className="lg:col-span-8 relative z-10">
            <h1 className="font-atlas-display font-bold uppercase tracking-[0.06em] leading-[0.86] text-[clamp(3.35rem,9.5vw,7.5rem)] text-[var(--atlas-hero-ink)]">
              BRIEFREADY
            </h1>

            <p className="font-atlas-script text-3xl sm:text-4xl md:text-[2.75rem] leading-snug text-[var(--atlas-hero-ink)] mt-3 sm:mt-4 opacity-95">
              Turn vague requests into clear project briefs.
            </p>

            <p className="mt-5 text-sm sm:text-base leading-relaxed text-[var(--atlas-hero-ink-soft)] max-w-xl">
              Paste any messy email, message, or one-liner. BriefReady separates what the client{' '}
              <strong className="text-white font-bold">confirmed</strong>, what is{' '}
              <strong className="text-[#ecd896] font-bold">unclear</strong>, and what is{' '}
              <strong className="text-white font-bold">missing</strong> &mdash; without ever
              inventing facts.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-6">
              <button
                ref={tourButtonRef}
                type="button"
                onClick={handleOpenTour}
                className="px-5 py-2.5 rounded-full bg-[#f3ead4]/18 hover:bg-[#f3ead4]/28 text-[var(--atlas-hero-ink)] text-sm font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                The 20-second tour
              </button>

              <a
                href="#section-input"
                className="text-sm text-[var(--atlas-hero-ink-soft)] hover:text-white border-b border-white/40 hover:border-white pb-0.5 transition-colors whitespace-nowrap py-2"
              >
                Begin examining below &darr;
              </a>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center lg:justify-end">
            <NeuronIllustration className="w-56 h-56 sm:w-68 sm:h-68 lg:w-80 lg:h-80 text-[var(--atlas-hero-ink)] opacity-90" />
          </div>
        </div>

        {/* Wavy organic bottom edge melting directly into the cream paper */}
        <WavyWatercolorEdge />
      </header>

      {/* ONE CONTINUOUS SHEET OF PAPER */}
      <main className="max-w-6xl mx-auto px-6 sm:px-10 pt-10 sm:pt-14 pb-24">
        {/* SECTION I — CLIENT REQUEST INPUT */}
        <section id="section-input" aria-labelledby="heading-input" className="max-w-4xl">
          <SectionHeading
            letter="I"
            title="The Client Request"
            subtitle="Paste the client's raw email, Slack message, or note directly onto the sheet below."
            id="heading-input"
          />

          <form onSubmit={handleFormSubmit} noValidate>
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm text-[var(--atlas-ink-muted)]">
              <label htmlFor="client-request-input" className="font-bold text-[var(--atlas-heading)]">
                Raw client text
              </label>
              <span
                className={`tabular-nums ${
                  trimmedLength > MAX_CHARS ? 'text-[var(--atlas-oxblood)] font-bold' : ''
                }`}
              >
                {trimmedLength.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
                {trimmedLength > 0 && trimmedLength < MIN_CHARS && ` (minimum ${MIN_CHARS})`}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="client-request-input"
              value={requestText}
              onChange={(e) => {
                setRequestText(e.target.value);
                if (errorMessage) {
                  setErrorMessage(null);
                  setErrorCanRetry(false);
                }
              }}
              disabled={isLoading}
              rows={6}
              placeholder="e.g. Build a modern website quickly for our studio — needs to look clean and launch soon..."
              aria-describedby="sample-request-bar input-error-msg"
              className="atlas-ruled-textarea w-full text-base sm:text-lg text-[var(--atlas-ink)] placeholder:text-[var(--atlas-ink-muted)]/70 placeholder:italic resize-y min-h-[13.5rem] disabled:opacity-65"
            />

            {/* Labelled sample inputs — plain text links separated by typographic dots */}
            <div
              id="sample-request-bar"
              className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[var(--atlas-ink-muted)]"
            >
              <span className="italic mr-1">Try a sample request:</span>
              {SAMPLE_REQUESTS.map((sample, index) => (
                <span key={sample.id} className="inline-flex items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleApplySample(sample.text)}
                    className="atlas-text-action py-1 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    title={sample.note}
                  >
                    {sample.label}
                  </button>
                  {index < SAMPLE_REQUESTS.length - 1 && (
                    <span aria-hidden="true" className="opacity-50">
                      &middot;
                    </span>
                  )}
                </span>
              ))}
            </div>

            {/* Primary CTA & subtle loading scan */}
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <button
                type="submit"
                disabled={isLoading}
                className="atlas-pill-btn px-8 py-3.5 text-sm sm:text-base font-bold tracking-wide cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                {isLoading ? 'Examining\u2026' : 'Generate My Brief'}
              </button>

              {requestText.trim().length > 0 && !isLoading && (
                <button
                  type="button"
                  onClick={() => {
                    setRequestText('');
                    setErrorMessage(null);
                    setErrorCanRetry(false);
                    textareaRef.current?.focus();
                  }}
                  className="text-sm atlas-text-action py-2 cursor-pointer whitespace-nowrap min-h-[44px]"
                >
                  Clear text
                </button>
              )}
            </div>

            {/* Loading state feedback */}
            {isLoading && (
              <div className="mt-6 max-w-md" role="status" aria-live="polite">
                <p className="text-sm italic text-[var(--atlas-heading)] mb-2">
                  Examining phrases against the client&rsquo;s exact wording&hellip;
                </p>
                <div className="h-[2px] w-full bg-[var(--atlas-rule)] overflow-hidden">
                  <div className="h-full w-full bg-[var(--atlas-heading)] animate-ink-scan" />
                </div>
              </div>
            )}

            {/* Clear inline error state with direct retry path (no heavy box) */}
            {errorMessage && (
              <div
                id="input-error-msg"
                role="alert"
                className="mt-7 py-3.5 border-y border-[var(--atlas-oxblood)]/40 text-sm sm:text-base text-[var(--atlas-oxblood)] flex flex-wrap items-center justify-between gap-4"
              >
                <p className="m-0 leading-relaxed">{errorMessage}</p>
                {errorCanRetry && !isLoading && (
                  <button
                    type="button"
                    onClick={() => void submitRequest(requestText)}
                    className="font-bold border-b border-current pb-0.5 cursor-pointer whitespace-nowrap min-h-[40px]"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}
          </form>
        </section>

        {/* RESULTS WORKSPACE (SECTIONS A–G) */}
        <div ref={resultsAnchorRef} className="scroll-mt-8">
          {editableBrief && (
            <>
              <HandDrawnDivider />
              <BriefResults
                brief={editableBrief}
                originalRequest={originalRequest}
                meta={verificationMeta}
                onChange={setEditableBrief}
                onNewRequest={handleNewRequest}
              />
            </>
          )}
        </div>
      </main>

      {/* Quiet editorial colophon footer */}
      <footer className="max-w-6xl mx-auto px-6 sm:px-10 py-10 border-t border-[var(--atlas-rule)] text-xs sm:text-sm text-[var(--atlas-ink-muted)] flex flex-wrap items-center justify-between gap-4">
        <p className="m-0">
          <strong className="font-atlas-display uppercase tracking-[0.12em] text-base text-[var(--atlas-heading)] mr-2">
            BriefReady
          </strong>
          Evidence-backed project briefs without invented assumptions.
        </p>
        <p className="m-0">
          Submitted text is examined via Google Gemini on the server and is never logged or stored.
        </p>
      </footer>
    </div>
  );
}
