import type { EpochMs, Paise, Photographer, PaymentRequest, TransactionOutcome } from '../../shared/types.ts';

export interface InboundEmailInput {
  raw: string | ArrayBuffer | Uint8Array | ReadableStream;
  envelopeTo?: string;
  envelopeFrom?: string;
  headers?: Headers | Record<string, string> | Array<{ key: string; value: string }>;
}

export interface ProcessEmailOptions {
  testBypassAuth?: boolean;
  testAuthDetails?: Record<string, unknown>;
  skipMatching?: boolean;
}

export interface ParsedEmailData {
  fromAddress: string;
  fromName: string;
  toAddresses: string[];
  normalizedRecipient: string;
  envelopeTo?: string;
  envelopeFrom?: string;
  subject: string;
  textBody: string;
  htmlBody: string;
  authenticationResults: string[];
  parsedTxnId: string | null;
  parsedAmountPaise: Paise | null;
}

export interface AuthVerificationResult {
  authCheckPassed: boolean;
  authDetails: Record<string, unknown>;
  decision: 'TRUSTED_PENDING_MATCHING' | 'REJECTED_UNTRUSTED' | 'REJECTED_UNKNOWN_RECIPIENT';
  decisionReason: string;
}

export interface ProcessEmailResult {
  ok: boolean;
  auditLogId: string;
  decision: string;
  decisionReason: string;
  authCheckPassed: 0 | 1;
  photographerId: string | null;
  parsedTxnId: string | null;
  parsedAmountPaise: Paise | null;
  matchedRequestId?: string | null;
  matchedRequest?: PaymentRequest;
  outcome?: TransactionOutcome;
  photographer?: Photographer;
  timestamp: EpochMs;
}
