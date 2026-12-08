export type QuestionPriority = 'high' | 'medium' | 'low';

export interface BriefOverview {
  title: string;
  summary: string;
  objective: string;
}

export interface ConfirmedItem {
  requirement: string;
  phrase: string;
}

export interface UnclearItem {
  phrase: string;
  issue: string;
}

export interface MissingItem {
  decision: string;
  why: string;
}

export interface QuestionItem {
  priority: QuestionPriority;
  question: string;
}

export interface BriefPayload {
  overview: BriefOverview;
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  deliverables: string[];
  questions: QuestionItem[];
}

export interface BriefVerificationMeta {
  droppedConfirmedCount: number;
  blankedUnclearCount: number;
  partial: boolean;
}

export interface BriefApiResponse {
  brief: BriefPayload;
  originalRequest: string;
  meta: BriefVerificationMeta;
}

export interface BriefApiError {
  error: string;
  code:
    | 'EMPTY_REQUEST'
    | 'TOO_SHORT'
    | 'TOO_LONG'
    | 'PAYLOAD_TOO_LARGE'
    | 'RATE_LIMITED'
    | 'INVALID_AI_OUTPUT'
    | 'API_KEY_MISSING'
    | 'UPSTREAM_ERROR'
    | 'BAD_REQUEST';
}

export interface EditableDeliverable {
  id: string;
  text: string;
  checked: boolean;
}

export interface EditableBriefState {
  overview: BriefOverview;
  confirmed: Array<ConfirmedItem & { id: string }>;
  unclear: Array<UnclearItem & { id: string }>;
  missing: Array<MissingItem & { id: string }>;
  deliverables: EditableDeliverable[];
  questions: Array<QuestionItem & { id: string }>;
}
