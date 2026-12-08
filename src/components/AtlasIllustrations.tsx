import type { FC } from 'react';

interface NeuronIllustrationProps {
  className?: string;
}

export const NeuronIllustration: FC<NeuronIllustrationProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 360 360"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`animate-neuron-sway select-none pointer-events-none ${className}`}
  >
    <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M180 172 C178 144, 183 116, 176 88 C172 72, 165 56, 152 38" strokeWidth="1.75" opacity="0.88" />
      <path d="M179 124 C196 106, 212 92, 232 66 C240 55, 248 45, 258 36" strokeWidth="1.35" opacity="0.82" />
      <path d="M178 138 C160 120, 141 112, 118 94 C104 83, 92 70, 82 54" strokeWidth="1.3" opacity="0.78" />
      <path d="M167 66 C181 52, 193 42, 206 24" strokeWidth="1.0" opacity="0.72" />
      <path d="M161 52 C146 48, 134 40, 122 28" strokeWidth="0.95" opacity="0.68" />
      <path d="M214 88 C229 88, 246 84, 266 74" strokeWidth="1.0" opacity="0.7" />
      <path d="M234 64 C236 49, 239 36, 246 22" strokeWidth="0.85" opacity="0.62" />
      <path d="M144 114 C138 98, 134 85, 130 68" strokeWidth="0.95" opacity="0.66" />
      <path d="M116 92 C98 95, 82 96, 64 90" strokeWidth="0.9" opacity="0.62" />
      <path d="M192 40 C200 39, 210 38, 220 34" strokeWidth="0.7" opacity="0.54" />
      <path d="M148 44 C145 34, 144 25, 146 16" strokeWidth="0.7" opacity="0.5" />
      <path d="M251 81 C264 85, 275 91, 286 98" strokeWidth="0.7" opacity="0.52" />
      <path d="M98 76 C88 73, 76 72, 65 73" strokeWidth="0.7" opacity="0.5" />
      <path d="M166 190 C142 186, 118 192, 92 184 C74 179, 58 171, 44 158" strokeWidth="1.35" opacity="0.8" />
      <path d="M116 188 C100 202, 86 212, 66 220" strokeWidth="1.0" opacity="0.68" />
      <path d="M84 182 C76 168, 68 158, 62 142" strokeWidth="0.85" opacity="0.58" />
      <path d="M138 190 C125 174, 112 162, 94 150" strokeWidth="0.9" opacity="0.6" />
      <path d="M194 190 C220 185, 245 190, 272 178 C292 170, 308 159, 322 146" strokeWidth="1.35" opacity="0.8" />
      <path d="M242 186 C260 198, 276 208, 298 214" strokeWidth="1.0" opacity="0.68" />
      <path d="M276 176 C286 162, 294 148, 300 132" strokeWidth="0.85" opacity="0.58" />
      <path d="M222 187 C235 172, 248 160, 264 148" strokeWidth="0.9" opacity="0.6" />
      <path d="M170 204 C152 220, 134 236, 112 254 C100 264, 88 271, 74 276" strokeWidth="1.2" opacity="0.76" />
      <path d="M140 231 C138 248, 134 264, 126 280" strokeWidth="0.9" opacity="0.6" />
      <path d="M192 204 C210 220, 228 238, 250 256 C263 266, 276 274, 292 278" strokeWidth="1.2" opacity="0.76" />
      <path d="M224 234 C232 250, 238 265, 242 282" strokeWidth="0.9" opacity="0.6" />
      <path d="M180 208 C182 236, 177 264, 183 292 C187 310, 195 326, 208 342" strokeWidth="1.6" opacity="0.86" />
      <path d="M181 268 C166 282, 152 296, 136 314 C128 323, 120 331, 112 338" strokeWidth="1.05" opacity="0.7" />
      <path d="M183 290 C198 300, 214 308, 232 318 C242 323, 252 327, 262 330" strokeWidth="1.0" opacity="0.68" />
      <path d="M158 290 C156 306, 155 320, 158 336" strokeWidth="0.8" opacity="0.56" />
      <path d="M188 308 C182 322, 177 334, 174 346" strokeWidth="0.8" opacity="0.56" />
      <path
        d="M180 166 C188 176, 197 187, 194 198 C191 207, 186 211, 180 211 C174 211, 169 207, 166 198 C163 187, 172 176, 180 166 Z"
        strokeWidth="1.7"
        fill="currentColor"
        fillOpacity="0.12"
        opacity="0.92"
      />
      <circle cx="180" cy="192" r="6.2" strokeWidth="1.1" opacity="0.84" />
      <circle cx="180" cy="192" r="2.1" fill="currentColor" opacity="0.85" />
      <circle cx="152" cy="38" r="1.8" fill="currentColor" opacity="0.7" />
      <circle cx="258" cy="36" r="1.7" fill="currentColor" opacity="0.68" />
      <circle cx="82" cy="54" r="1.6" fill="currentColor" opacity="0.62" />
      <circle cx="44" cy="158" r="1.7" fill="currentColor" opacity="0.65" />
      <circle cx="322" cy="146" r="1.7" fill="currentColor" opacity="0.65" />
      <circle cx="208" cy="342" r="1.8" fill="currentColor" opacity="0.68" />
      <circle cx="112" cy="338" r="1.5" fill="currentColor" opacity="0.58" />
      <circle cx="262" cy="330" r="1.5" fill="currentColor" opacity="0.58" />
      <circle cx="180" cy="186" r="126" strokeWidth="0.55" strokeDasharray="2 6" opacity="0.26" />
    </g>
  </svg>
);

export const WavyWatercolorEdge: FC = () => (
  <div className="relative w-full overflow-hidden leading-none -mt-1" aria-hidden="true">
    <svg
      viewBox="0 0 1440 110"
      preserveAspectRatio="none"
      className="block w-full h-14 sm:h-20 md:h-24"
    >
      <path
        d="M0,26 C180,78 340,6 540,48 C760,94 940,18 1160,54 C1290,74 1380,44 1440,32 L1440,110 L0,110 Z"
        fill="var(--atlas-paper)"
        fillOpacity="0.34"
      />
      <path
        d="M0,48 C220,16 390,92 640,56 C860,24 1060,88 1280,46 C1360,31 1410,42 1440,48 L1440,110 L0,110 Z"
        fill="var(--atlas-paper)"
        fillOpacity="0.62"
      />
      <path
        d="M0,62 C190,104 410,36 670,74 C900,108 1120,44 1320,76 C1385,86 1420,74 1440,68 L1440,110 L0,110 Z"
        fill="var(--atlas-paper)"
      />
    </svg>
  </div>
);

interface HandDrawnDividerProps {
  className?: string;
}

export const HandDrawnDivider: FC<HandDrawnDividerProps> = ({ className = '' }) => (
  <div className={`w-full my-12 sm:my-16 flex items-center justify-center ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 640 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-2xl h-4 text-[var(--atlas-heading)] opacity-45"
      preserveAspectRatio="none"
    >
      <path
        d="M4 9.5 C90 8.2, 195 10.6, 304 9.0"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d="M320 4.5 L325.5 9 L320 13.5 L314.5 9 Z"
        stroke="currentColor"
        strokeWidth="0.9"
        fill="none"
      />
      <path
        d="M336 9.0 C445 7.8, 550 10.4, 636 8.8"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  </div>
);
