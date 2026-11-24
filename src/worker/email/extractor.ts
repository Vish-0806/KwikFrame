import type { EpochMs, Paise } from '../../shared/types.ts';

export interface ExtractedBankDetails {
  ok: true;
  bankTxnId: string;
  amountPaise: Paise;
  txnTimestamp: EpochMs;
}

export interface ExtractedBankError {
  ok: false;
  error: string;
  partialBankTxnId?: string | null;
  partialAmountPaise?: Paise | null;
}

export type ExtractionResult = ExtractedBankDetails | ExtractedBankError;

/**
 * Converts currency text (e.g. "150.00", "150", "1,200.50") into integer paise
 * completely free of floating-point rounding errors.
 */
export function parseInrToPaise(amountStr: string): Paise | null {
  if (!amountStr) return null;
  const clean = amountStr.replace(/,/g, '').trim();
  // Validates standard numeric format with optional 1-2 decimal places
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;

  const parts = clean.split('.');
  const rupees = parseInt(parts[0], 10);
  if (isNaN(rupees) || rupees <= 0) return null;

  const paise = parts[1] ? parseInt(parts[1].padEnd(2, '0').slice(0, 2), 10) : 0;
  return rupees * 100 + paise;
}

/**
 * Extracts bank transaction ID / UTR and amount from email content
 */
export function extractBankTransactionDetails(
  subject: string,
  textBody: string,
  htmlBody?: string,
  receivedAt: EpochMs = Date.now()
): ExtractionResult {
  const combined = `${subject || ''}\n${textBody || ''}\n${htmlBody || ''}`;

  // 1. Amount Extraction
  // Matches patterns:
  // - "INR 150.00", "Rs. 150.00", "Rs 150", "₹150.00", "₹1,200.50"
  // - "credited with INR 150.00", "credited by Rs 150.00", "amount of Rs 150"
  const amtMatch =
    combined.match(/(?:Rs\.?|INR|₹)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    combined.match(/credited (?:with|by|for|of)?\s*(?:Rs\.?|INR|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    combined.match(/amount (?:of)?\s*(?:Rs\.?|INR|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i) ||
    combined.match(/received (?:Rs\.?|INR|₹)?\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);

  let amountPaise: Paise | null = null;
  if (amtMatch && amtMatch[1]) {
    amountPaise = parseInrToPaise(amtMatch[1]);
  }

  // 2. Bank Transaction ID / UTR / Reference Extraction
  // Matches patterns:
  // - "UTR: 432109876543", "UTR No. 432109876543", "UPI Ref no 432109876543"
  // - "Ref no: 432109876543", "Txn ID: 432109876543", "Transaction ID: 432109876543", "RRN: 432109876543"
  // - UPI URI descriptor: "UPI/P2A/432109876543/..." or "UPI/CR/432109876543"
  // - Or 12-digit UPI reference number
  const txnMatch =
    combined.match(
      /(?:UTR|UPI Ref(?: No)?|Ref(?:erence)? (?:No|Number|ID)?|Txn ID|Transaction ID|RRN)[:\s#.]*([A-Za-z0-9]{8,24})/i
    ) ||
    combined.match(/(?:UPI|IMPS)\/(?:[A-Za-z0-9]+\/)?([0-9]{10,22})/i) ||
    combined.match(/\b(\d{12})\b/);

  let bankTxnId: string | null = null;
  if (txnMatch && txnMatch[1]) {
    const cleanId = txnMatch[1].trim().toUpperCase();
    if (/^[A-Z0-9]{8,24}$/.test(cleanId)) {
      bankTxnId = cleanId;
    }
  }

  // 3. Timestamp Extraction
  // Look for date strings like "on 24-Nov-2026" or "on 2026-11-24"
  let txnTimestamp = receivedAt;
  const dateMatch =
    combined.match(/on\s+(\d{1,2}[-/][A-Za-z0-9]+[-/]\d{2,4})/i) ||
    combined.match(/date[:\s]+(\d{1,2}[-/][A-Za-z0-9]+[-/]\d{2,4})/i);

  if (dateMatch && dateMatch[1]) {
    const parsedTime = Date.parse(dateMatch[1]);
    if (!isNaN(parsedTime) && parsedTime > 1500000000000) {
      txnTimestamp = parsedTime;
    }
  }

  if (!bankTxnId) {
    return {
      ok: false,
      error: 'Failed to extract valid Bank Transaction ID / UTR from email content',
      partialBankTxnId: null,
      partialAmountPaise: amountPaise,
    };
  }

  if (!amountPaise || amountPaise <= 0) {
    return {
      ok: false,
      error: 'Failed to extract valid positive credited Amount from email content',
      partialBankTxnId: bankTxnId,
      partialAmountPaise: null,
    };
  }

  return {
    ok: true,
    bankTxnId,
    amountPaise,
    txnTimestamp,
  };
}
