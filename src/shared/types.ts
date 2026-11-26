/**
 * KwikFrame Standardization Constants & Types
 *
 * UNIFORM CONVENTIONS:
 * 1. TIME UNIT: Unix Epoch Milliseconds (INTEGER in DB, number in TS).
 *    All timestamps (created_at, expires_at, confirmed_at, txn_timestamp, received_at)
 *    are strictly stored as integer milliseconds since Jan 1, 1970 00:00:00 UTC.
 *    Example: Date.now() -> 1732438800000
 *
 * 2. CURRENCY UNIT: Indian Paise (INTEGER in DB, number in TS).
 *    All monetary amounts (photo_price_paise, expected_amount_paise, amount_paise)
 *    are strictly stored as integer paise to prevent floating-point rounding errors.
 *    Conversion: 1 Rupee (INR) = 100 Paise.
 *    Example: ₹150.00 = 15000 paise.
 */

export type EpochMs = number;
export type Paise = number;

export type PaymentRequestStatus =
  | 'PENDING'
  | 'SUCCESS'
  | 'EXPIRED'
  | 'LATE_PAYMENT_FLAGGED';

export type TransactionOutcome =
  | 'MATCHED'
  | 'DUPLICATE_IGNORED'
  | 'UNTRUSTED_REJECTED'
  | 'LATE_NO_UNLOCK'
  | 'UNMATCHED';

export interface Photographer {
  id: string;
  name: string;
  studio_name: string;
  upi_id: string;
  forward_email: string;
  allowed_senders_json: string;
  created_at: EpochMs;
}

export interface PhotographerWithCount extends Photographer {
  events_count: number;
  allowed_senders: string[];
}

export interface Event {
  id: string;
  photographer_id: string;
  title: string;
  event_type: string;
  photo_price_paise: Paise;
  created_at: EpochMs;
}

export interface EnrichedEvent extends Event {
  photographer_name: string;
  studio_name: string;
  upi_id: string;
  forward_email: string;
  photos_count: number;
}

export interface Photo {
  id: string;
  event_id: string;
  title: string;
  tag_or_bib: string;
  preview_url: string;
  highres_url: string;
  sort_order: number;
}

export interface EventDetailResponse {
  ok: true;
  event: Event;
  photographer: Photographer;
  photos: Photo[];
  timestamp: EpochMs;
}

export interface PaymentRequest {
  id: string;
  photographer_id: string;
  event_id: string;
  guest_session_id: string;
  short_ref: string;
  selected_photo_ids_json: string;
  expected_amount_paise: Paise;
  upi_uri: string;
  status: PaymentRequestStatus;
  matched_txn_id: string | null;
  created_at: EpochMs;
  expires_at: EpochMs;
  confirmed_at: EpochMs | null;
}

export interface ProcessedTransaction {
  bank_txn_id: string;
  photographer_id: string;
  matched_request_id: string | null;
  amount_paise: Paise;
  txn_timestamp: EpochMs;
  outcome: TransactionOutcome;
  raw_subject: string | null;
  sender_address: string | null;
  created_at: EpochMs;
}

export interface EmailAuditLog {
  id: string;
  recipient_address: string;
  sender_address: string;
  photographer_id: string | null;
  auth_check_passed: 0 | 1;
  auth_details: string;
  parsed_txn_id: string | null;
  parsed_amount_paise: Paise | null;
  decision: string;
  decision_reason: string;
  received_at: EpochMs;
}

export interface HealthResponse {
  ok: boolean;
  service: 'kwikframe';
  counts: {
    photographers: number;
    events: number;
    photos: number;
    paymentRequests: number;
    processedTransactions: number;
    emailAuditLogs: number;
  };
  timestamp: EpochMs;
}

export interface ApiErrorResponse {
  ok: false;
  error: string;
  message: string;
  timestamp: EpochMs;
}

// Phase 2 DTOs

export interface CreatePhotographerRequest {
  name: string;
  studioName?: string;
  studio_name?: string;
  upiId?: string;
  upi_id?: string;
  forwardEmail?: string;
  forward_email?: string;
  allowedSenders?: string[] | string;
  allowed_senders_json?: string[] | string;
}

export interface CreateEventRequest {
  photographerId?: string;
  photographer_id?: string;
  title: string;
  eventType?: string;
  event_type?: string;
  photoPricePaise?: number;
  photo_price_paise?: number;
  photos?: Array<{
    title: string;
    tagOrBib?: string;
    tag_or_bib?: string;
    previewUrl?: string;
    preview_url?: string;
    highresUrl?: string;
    highres_url?: string;
    sortOrder?: number;
    sort_order?: number;
  }>;
}

export interface CartQuoteRequest {
  eventId: string;
  selectedPhotoIds: string[];
}

export interface CartQuoteResponse {
  ok: true;
  eventId: string;
  eventTitle: string;
  photographer: {
    id: string;
    name: string;
    studioName: string;
    upiId: string;
  };
  photoCount: number;
  unitPricePaise: Paise;
  totalAmountPaise: Paise;
  formattedUnitPrice: string;
  formattedTotalAmount: string;
  photos: Photo[];
  timestamp: EpochMs;
}

// Phase 3 DTOs: 5-Minute Payment Requests & UPI Intent Flow

export interface UpiPaymentDetails {
  uri: string;
  payeeVpa: string;
  payeeName: string;
  amountPaise: Paise;
  formattedAmount: string;
  currency: 'INR';
  shortRef: string;
}

export interface CreatePaymentRequestDto {
  eventId: string;
  selectedPhotoIds: string[];
  guestSessionId?: string;
}

export interface CreatePaymentResponse {
  ok: true;
  request: PaymentRequest;
  remainingMs: number;
  upi: UpiPaymentDetails;
  selectedPhotos: Photo[];
  timestamp: EpochMs;
}

export interface PaymentRequestDetailResponse {
  ok: true;
  request: PaymentRequest & {
    event_title?: string;
    photographer_name?: string;
    studio_name?: string;
    photographer_upi_id?: string;
  };
  remainingMs: number;
  upi: UpiPaymentDetails;
  selectedPhotos: Array<Omit<Photo, 'highres_url'> & { highres_url?: string | null }>;
  unlockedPhotos: Photo[];
  timestamp: EpochMs;
}

// Phase 4 Types: Email Audit Logs & Inbound Email Verification

export interface EmailAuditLogsResponse {
  ok: true;
  logs: EmailAuditLog[];
  count: number;
  timestamp: EpochMs;
}

export interface InboundEmailSimulateRequest {
  rawEmail: string;
  envelopeTo?: string;
  envelopeFrom?: string;
  testBypassAuth?: boolean;
}

// Phase 6 Types: Demo Lab, Transactions & Scenarios

export interface EnrichedPaymentRequest extends PaymentRequest {
  event_title?: string;
  photographer_name?: string;
  studio_name?: string;
  photo_count?: number;
}

export interface PaymentRequestsListResponse {
  ok: true;
  requests: EnrichedPaymentRequest[];
  count: number;
  timestamp: EpochMs;
}

export interface EnrichedProcessedTransaction extends ProcessedTransaction {
  photographer_name?: string;
  studio_name?: string;
  matched_short_ref?: string | null;
  matched_amount_paise?: Paise | null;
}

export interface TransactionsListResponse {
  ok: true;
  transactions: EnrichedProcessedTransaction[];
  count: number;
  timestamp: EpochMs;
}

export type DemoScenarioType =
  | 'valid_payment'
  | 'spoofed_email'
  | 'duplicate_replay'
  | 'late_payment';

export interface DemoScenarioRequest {
  scenario: DemoScenarioType;
  photographerId?: string;
  eventId?: string;
}

export interface DemoScenarioResponse {
  ok: boolean;
  scenario: DemoScenarioType;
  description: string;
  photographerId: string;
  photographerName: string;
  requestId?: string;
  shortRef?: string;
  bankTxnId?: string;
  amountPaise?: Paise;
  formattedAmount?: string;
  status?: PaymentRequestStatus;
  outcome?: TransactionOutcome;
  auditDecision?: string;
  photosLocked: boolean;
  unlockedPhotos?: Photo[];
  message: string;
  timestamp: EpochMs;
}


