# BriefReady

**Turn vague requests into clear project briefs.**

BriefReady is a full-stack web application built for freelancers, agencies, and small teams. Paste any vague client email, chat message, or one-liner, and BriefReady produces an editable, evidence-backed project brief that strictly separates what the client **confirmed**, what is **unclear**, and what is **missing** — without turning assumptions into facts.

---

## Architecture

```
+-------------------------------------------------------------+
|  Browser (React + Vite + Tailwind CSS — "Scientific Atlas") |
|  • Specimen No. 001 welcome overlay (accessible dialog)     |
|  • Ruled-paper input + 5 labelled sample requests           |
|  • Live-editable brief (Sections A–G) + checklist + copy    |
+------------------------------+------------------------------+
                               |  POST /api/brief
                               |  { "request": string }
                               v
+-------------------------------------------------------------+
|  Express Backend (server.ts + server/)                      |
|  • helmet security headers                                  |
|  • Origin-restricted CORS                                   |
|  • Rate limiter: 10 requests / minute / IP                  |
|  • JSON body limit: 20 kB · Length check: 20–6,000 chars    |
|  • Zero logging of client request text                      |
|  • Zod schema parsing (automatic retry-once on failure)     |
|  • Evidence check: case-insensitive substring verification  |
+------------------------------+------------------------------+
                               |  @google/genai (server-only)
                               |  responseMimeType: application/json
                               |  + responseSchema
                               v
+-------------------------------------------------------------+
|  Google Gemini API (GEMINI_API_KEY + GEMINI_MODEL env vars) |
+-------------------------------------------------------------+
```

### Project Tree

```
.
├── server.ts                  # Main Node/Express entry point (Vite dev middleware & prod static serving)
├── server/
│   ├── app.ts                 # Express security middleware, rate limiter, POST /api/brief, GET /api/health
│   ├── briefService.ts        # Server-only @google/genai call with JSON responseSchema & retry-once logic
│   └── schema.ts              # Zod validation & verbatim substring evidence verifier
├── src/
│   ├── App.tsx                # Single continuous paper sheet, watercolor hero, input, theme toggle
│   ├── index.css              # Scientific Atlas palette, light/dark tokens, ruled paper, highlighter strokes
│   ├── components/
│   │   ├── AtlasIllustrations.tsx  # Swaying line-art neuron, wavy watercolor edge, hand-drawn dividers
│   │   ├── AutoResizeTextarea.tsx  # Borderless auto-growing inline editor
│   │   ├── BriefResults.tsx        # Sections A–G, staggered columns, checklist, copy actions
│   │   ├── SectionHeading.tsx      # Giant Cormorant Garamond headings with oversized faint plate letters
│   │   └── SpecimenModal.tsx       # "Specimen No. 001" full-screen watercolor onboarding dialog
│   ├── data/
│   │   └── samples.ts         # 5 labelled test requests (very vague, one-liner, detailed, long, non-English)
│   ├── types/
│   │   └── brief.ts           # Shared TypeScript interfaces for the API contract
│   └── utils/
│       ├── formatBrief.ts     # Plain-text formatters for Copy section / Copy everything
│       └── highlight.ts       # Safe React segment highlighter for Section E (no dangerouslySetInnerHTML)
├── index.html                 # Google Fonts (Cormorant Garamond, Pinyon Script, PT Sans) & meta tags
├── .env.example               # Environment variable template (committed; .env is gitignored)
└── package.json               # Scripts & dependencies
```

---

## Setup & Environment Variables

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in your server-side Gemini credentials:
   ```bash
   cp .env.example .env
   ```

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Google Gemini API key. Used exclusively on the server and never bundled into the browser. |
| `GEMINI_MODEL` | Recommended | Gemini model identifier (e.g. `gemini-4-hydrogen`). Defaults to `gemini-4-hydrogen` if omitted. |
| `APP_URL` | Optional | Public URL of the deployed app (added to the CORS allowlist). |
| `FRONTEND_ORIGIN` | Optional | Comma-separated frontend origins allowed by CORS when deploying frontend and backend separately. |
| `PORT` | Optional | HTTP port for the Express server (default `3000`). |

---

## Running Locally

```bash
# Full-stack development server (Express API + Vite HMR/middleware on port 3000)
npm run dev

# Type-check without emitting
npm run lint

# Build production frontend bundle into dist/
npm run build

# Run production server (serves dist/ and /api/* on PORT)
NODE_ENV=production npm start
```

---

## Deploying

### Option 1: Single Service (Render, Railway, Cloud Run, Fly.io)
1. Build command: `npm install && npm run build`
2. Start command: `NODE_ENV=production npm start`
3. Set environment variables: `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-4-hydrogen`, `APP_URL=https://your-service-url`

### Option 2: Split Frontend (Vercel / Netlify) + Backend (Render / Railway)
1. Deploy the Express server (`server.ts`) to Render or Railway with `GEMINI_API_KEY`, `GEMINI_MODEL`, and `FRONTEND_ORIGIN=https://your-frontend.vercel.app`.
2. Deploy the Vite frontend (`npm run build`, output `dist/`) to Vercel or Netlify and configure a rewrite/proxy rule forwarding `/api/*` to your backend service URL.

---

## Privacy & External AI Processing

- **External AI Processing**: Text pasted into BriefReady is sent from the Express backend to the **Google Gemini API** solely to generate the structured brief response. Do not paste confidential credentials, payment details, or sensitive personal data unless permitted by your organization's AI policy.
- **No Request Logging or Storage**: The backend never logs client request text or generated brief content to stdout or disk, and BriefReady stores no database records of submitted briefs.
- **Evidence Enforcement**: Every `confirmed` quote is verified on the server as a case-insensitive substring of the original request; claims without verbatim evidence are automatically dropped before reaching the browser.

---

## Limitations

- Single-session editing: edits made to a brief live in browser memory until copied; refreshing clears the active brief.
- Evidence verification uses exact case-insensitive substring matching, so paraphrased model quotes are conservatively dropped (for `confirmed`) or blanked (for `unclear`) rather than accepted.
- Non-English requests keep verbatim quotes in their original language while returning English analysis for broad readability.
- Rate limited to 10 requests per minute per IP address and 20–6,000 characters per request.

---

## Verified Sample Requests

BriefReady includes 5 built-in sample requests ready to load from the input section:
1. **Very vague**: *"Build a modern website quickly for our business. Make it look clean, professional, and better than our competitors."*
2. **One-liner**: *"Build a modern website quickly"*
3. **Detailed**: Specialty coffee roastery Shopify brief with mixed confirmed specs, budget, and hidden gaps.
4. **Long brief**: Multi-paragraph clinic website refresh email with optional wishlist features and vague timing.
5. **Non-English (Spanish)**: Bakery mobile app request preserving exact Spanish verbatim phrases under Confirmed and Unclear.
