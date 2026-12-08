import { useEffect, useRef, useState, type FC } from 'react';
import { NeuronIllustration } from './AtlasIllustrations';

interface SpecimenModalProps {
  isOpen: boolean;
  onBeginExamination: () => void;
  onClose: () => void;
}

const SAMPLE_SENTENCE = 'Build me a modern website, ASAP.';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const SpecimenModal: FC<SpecimenModalProps> = ({
  isOpen,
  onBeginExamination,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const beginButtonRef = useRef<HTMLButtonElement>(null);

  const [typedCount, setTypedCount] = useState(0);
  const [highlightsVisible, setHighlightsVisible] = useState(false);
  const [summariesVisible, setSummariesVisible] = useState(false);

  // Sequence animation (or instant display under prefers-reduced-motion)
  useEffect(() => {
    if (!isOpen) return;

    const reduced = prefersReducedMotion();
    if (reduced) {
      setTypedCount(SAMPLE_SENTENCE.length);
      setHighlightsVisible(true);
      setSummariesVisible(true);
      return;
    }

    setTypedCount(0);
    setHighlightsVisible(false);
    setSummariesVisible(false);

    let charIdx = 0;
    let highlightTimer: number | undefined;
    let summaryTimer: number | undefined;

    const typingInterval = window.setInterval(() => {
      charIdx += 1;
      setTypedCount(charIdx);
      if (charIdx >= SAMPLE_SENTENCE.length) {
        window.clearInterval(typingInterval);
        highlightTimer = window.setTimeout(() => {
          setHighlightsVisible(true);
          summaryTimer = window.setTimeout(() => {
            setSummariesVisible(true);
          }, 520);
        }, 380);
      }
    }, 46);

    return () => {
      window.clearInterval(typingInterval);
      if (highlightTimer) window.clearTimeout(highlightTimer);
      if (summaryTimer) window.clearTimeout(summaryTimer);
    };
  }, [isOpen]);

  // Body scroll lock, Escape handling, and keyboard focus trap
  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move initial focus inside dialog
    const focusTimer = window.setTimeout(() => {
      beginButtonRef.current?.focus();
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const typedText = SAMPLE_SENTENCE.slice(0, typedCount);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="specimen-modal-title"
      aria-describedby="specimen-modal-desc"
      className="fixed inset-0 z-50 atlas-watercolor-wash text-[var(--atlas-hero-ink)] overflow-y-auto flex items-center justify-center px-6 py-12"
    >
      {/* Subtle floating antique neuron silhouette behind the specimen */}
      <NeuronIllustration className="fixed right-[-60px] bottom-[-40px] w-72 sm:w-96 text-[var(--atlas-hero-ink)] opacity-15" />

      <div className="relative z-10 w-full max-w-3xl mx-auto text-center">
        {/* Step 1: Caption & Headline */}
        <p className="text-xs sm:text-sm tracking-[0.26em] uppercase text-[var(--atlas-hero-ink-soft)] mb-4">
          PLATE I &middot; SPECIMEN No. 001
        </p>

        <h2
          id="specimen-modal-title"
          className="font-atlas-display text-4xl sm:text-5xl md:text-6xl font-bold uppercase tracking-[0.04em] leading-[1.02] text-[var(--atlas-hero-ink)] mb-8"
        >
          Every vague request hides a clear brief.
        </h2>

        {/* Step 2 & 3: Typed & highlighted specimen sentence */}
        <div
          id="specimen-modal-desc"
          className="min-h-[4.5rem] sm:min-h-[5.5rem] flex items-center justify-center mb-10"
        >
          <p className="font-atlas-display italic text-2xl sm:text-4xl leading-snug text-[var(--atlas-hero-ink)]">
            <span aria-hidden="true">&ldquo;</span>
            {highlightsVisible ? (
              <>
                Build me a{' '}
                <mark className="atlas-modal-mark-unclear">modern</mark>{' '}
                <mark className="atlas-modal-mark-confirmed">website</mark>,{' '}
                <mark className="atlas-modal-mark-unclear">ASAP</mark>.
              </>
            ) : (
              <>
                {typedText}
                {typedCount < SAMPLE_SENTENCE.length && (
                  <span
                    aria-hidden="true"
                    className="inline-block w-[2px] h-[0.9em] align-middle ml-1 bg-[var(--atlas-hero-ink)] opacity-80"
                  />
                )}
              </>
            )}
            <span aria-hidden="true">&rdquo;</span>
          </p>
        </div>

        {/* Step 4: Three unboxed typographic specimen readings */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-10 text-left max-w-2xl mx-auto mb-12 transition-opacity duration-500 ${
            summariesVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          aria-hidden={!summariesVisible}
        >
          <div>
            <p className="font-atlas-display text-xl font-bold uppercase tracking-[0.08em] text-[var(--atlas-hero-ink)] mb-1.5">
              <span className="inline-block mr-2 text-xs align-middle" aria-hidden="true">
                &#9632;
              </span>
              Confirmed
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--atlas-hero-ink-soft)]">
              A website — directly stated in the client&rsquo;s own words.
            </p>
          </div>

          <div>
            <p className="font-atlas-display text-xl font-bold uppercase tracking-[0.08em] text-[#ecd896] mb-1.5">
              <span className="inline-block mr-2 text-xs align-middle" aria-hidden="true">
                &#9670;
              </span>
              Unclear
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--atlas-hero-ink-soft)]">
              <em>Modern</em> how? <em>ASAP</em> by which date?
            </p>
          </div>

          <div>
            <p className="font-atlas-display text-xl font-bold uppercase tracking-[0.08em] text-[#f5c2c8] mb-1.5">
              <span className="inline-block mr-2 text-xs align-middle" aria-hidden="true">
                &#9670;
              </span>
              Missing
            </p>
            <p className="text-sm sm:text-base leading-relaxed text-[var(--atlas-hero-ink-soft)]">
              Pages, content, budget: <span className="italic">to be confirmed</span>.
            </p>
          </div>
        </div>

        {/* Step 5: Soft pill CTA & plain text Skip */}
        <div className="flex flex-wrap items-center justify-center gap-6">
          <button
            ref={beginButtonRef}
            type="button"
            onClick={onBeginExamination}
            className="px-7 py-3.5 rounded-full bg-[#f3ead4] text-[#22344a] font-bold text-sm sm:text-base tracking-wide hover:bg-white transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            Begin the examination
          </button>

          <button
            type="button"
            onClick={onClose}
            className="py-2 px-3 text-sm sm:text-base text-[var(--atlas-hero-ink-soft)] hover:text-white border-b border-transparent hover:border-white/70 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
};
