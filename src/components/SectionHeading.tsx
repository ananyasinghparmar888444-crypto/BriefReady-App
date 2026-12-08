import { Check, Copy } from 'lucide-react';
import type { FC } from 'react';

interface SectionHeadingProps {
  letter: string;
  title: string;
  subtitle?: string;
  id?: string;
  onCopy?: () => void;
  copied?: boolean;
  compact?: boolean;
}

export const SectionHeading: FC<SectionHeadingProps> = ({
  letter,
  title,
  subtitle,
  id,
  onCopy,
  copied = false,
  compact = false,
}) => (
  <div className="relative mb-6 sm:mb-8">
    {/* Oversized faint plate letter nestled behind the heading */}
    <span
      aria-hidden="true"
      className={`font-atlas-display font-bold uppercase select-none pointer-events-none absolute -left-2 sm:-left-4 leading-none text-[var(--atlas-letter-ghost)] ${
        compact
          ? '-top-6 text-[5.25rem] sm:text-[6.5rem]'
          : '-top-8 sm:-top-11 text-[6.5rem] sm:text-[8.5rem]'
      }`}
    >
      {letter}
    </span>

    <div className="relative z-10 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-2">
      <div>
        <h2
          id={id}
          className={`font-atlas-display font-bold uppercase tracking-[0.04em] leading-[0.95] text-[var(--atlas-heading)] ${
            compact
              ? 'text-3xl sm:text-4xl'
              : 'text-4xl sm:text-5xl md:text-[3.5rem]'
          }`}
        >
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1.5 text-sm text-[var(--atlas-ink-muted)] max-w-prose">
            {subtitle}
          </p>
        )}
      </div>

      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center gap-1.5 text-sm atlas-text-action py-1.5 cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
          aria-label={`Copy ${title} section`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy section</span>
            </>
          )}
        </button>
      )}
    </div>
  </div>
);
