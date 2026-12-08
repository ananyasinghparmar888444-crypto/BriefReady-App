import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import type { BriefApiError } from '../src/types/brief.ts';
import { BriefServiceError, generateValidatedBrief } from './briefService.ts';
import {
  BriefRequestBodySchema,
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
} from './schema.ts';

function buildAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ]);

  const rawEnvOrigins = [process.env.APP_URL, process.env.FRONTEND_ORIGIN]
    .filter((v): v is string => Boolean(v && v.trim()))
    .flatMap((v) => v.split(','))
    .map((v) => v.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  for (const origin of rawEnvOrigins) {
    origins.add(origin);
  }

  return origins;
}

export function createApiApp(): express.Express {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const normalizeHost = (rawHost: string): string =>
    rawHost
      .trim()
      .toLowerCase()
      .replace(/:(80|443)$/, '');

  const allowedOrigins = buildAllowedOrigins();
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const isSameOriginFetch = req.headers['sec-fetch-site'] === 'same-origin';
    const forwardedHostHeader = req.headers['x-forwarded-host'];
    const forwardedHost = Array.isArray(forwardedHostHeader)
      ? forwardedHostHeader[0]
      : forwardedHostHeader?.split(',')[0]?.trim();
    const requestHosts = new Set(
      [req.headers.host, forwardedHost]
        .filter((h): h is string => Boolean(h))
        .map(normalizeHost),
    );

    const corsMiddleware = cors({
      origin(origin, callback) {
        if (!origin || isSameOriginFetch) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has(normalized)) {
          callback(null, true);
          return;
        }
        try {
          const parsed = new URL(normalized);
          if (requestHosts.has(normalizeHost(parsed.host))) {
            callback(null, true);
            return;
          }
        } catch {
          // Malformed origin rejected below
        }
        callback(new Error('CORS_ORIGIN_NOT_ALLOWED'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    });

    corsMiddleware(req, res, (err) => {
      if (err) {
        const body: BriefApiError = {
          error: 'Requests from this origin are not permitted.',
          code: 'BAD_REQUEST',
        };
        res.status(403).json(body);
        return;
      }
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  });

  app.use(express.json({ limit: '20kb' }));

  const briefRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    handler(_req: Request, res: Response) {
      const body: BriefApiError = {
        error: 'You have reached the rate limit (10 requests per minute). Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      };
      res.status(429).json(body);
    },
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/brief', briefRateLimiter, async (req: Request, res: Response) => {
    const parsedBody = BriefRequestBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      const body: BriefApiError = {
        error: 'Please paste a client request as plain text before generating a brief.',
        code: 'BAD_REQUEST',
      };
      res.status(400).json(body);
      return;
    }

    const originalRequest = parsedBody.data.request;
    const trimmed = originalRequest.trim();

    if (trimmed.length === 0) {
      const body: BriefApiError = {
        error: 'Please paste a client request before generating a brief.',
        code: 'EMPTY_REQUEST',
      };
      res.status(400).json(body);
      return;
    }

    if (trimmed.length < MIN_REQUEST_LENGTH) {
      const body: BriefApiError = {
        error: `Please provide at least ${MIN_REQUEST_LENGTH} characters so BriefReady has enough text to examine (currently ${trimmed.length}).`,
        code: 'TOO_SHORT',
      };
      res.status(400).json(body);
      return;
    }

    if (trimmed.length > MAX_REQUEST_LENGTH) {
      const body: BriefApiError = {
        error: `This request is ${trimmed.length.toLocaleString()} characters long. Please shorten it to ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
        code: 'TOO_LONG',
      };
      res.status(400).json(body);
      return;
    }

    try {
      const result = await generateValidatedBrief(originalRequest);
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof BriefServiceError) {
        const body: BriefApiError = {
          error: err.message,
          code: err.code,
        };
        res.status(err.statusCode).json(body);
        return;
      }

      const body: BriefApiError = {
        error: 'An unexpected server error occurred while examining the request. Please try again.',
        code: 'UPSTREAM_ERROR',
      };
      res.status(500).json(body);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      typeof err === 'object' &&
      err !== null &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      const body: BriefApiError = {
        error: 'Request payload exceeds the 20 kB limit. Please shorten your text and try again.',
        code: 'PAYLOAD_TOO_LARGE',
      };
      res.status(413).json(body);
      return;
    }

    if (err instanceof SyntaxError && 'body' in err) {
      const body: BriefApiError = {
        error: 'Invalid JSON request body.',
        code: 'BAD_REQUEST',
      };
      res.status(400).json(body);
      return;
    }

    next(err);
  });

  return app;
}
