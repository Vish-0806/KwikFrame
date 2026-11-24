import PostalMime from 'postal-mime';
import type { InboundEmailInput, ParsedEmailData } from './types.ts';

/**
 * Normalizes an email address:
 * - Trims whitespace
 * - Converts to lowercase
 * - Extracts address from "Name <addr@domain.com>" format
 * - Strips optional "+tag" subaddressing before the "@" domain
 *   e.g. "rohan.frames+bank@kwikframe.com" -> "rohan.frames@kwikframe.com"
 */
export function normalizeEmailAddress(rawAddress: string, stripSubaddress = true): string {
  if (!rawAddress) return '';
  let cleaned = rawAddress.trim().toLowerCase();

  // Extract from angle brackets if present: "Rohan Frames <rohan@kwikframe.com>"
  const angleMatch = cleaned.match(/<([^>]+)>/);
  if (angleMatch && angleMatch[1]) {
    cleaned = angleMatch[1].trim();
  }

  // Strip subaddress "+tag" if requested
  if (stripSubaddress) {
    cleaned = cleaned.replace(/\+[^@]+(?=@)/, '');
  }

  return cleaned;
}

/**
 * Extracts potential Bank Transaction ID / UTR and Amount in Paise from email text
 */
export function extractBankAlertDetails(text: string): {
  parsedTxnId: string | null;
  parsedAmountPaise: number | null;
} {
  if (!text) {
    return { parsedTxnId: null, parsedAmountPaise: null };
  }

  // 1. Extract Amount
  // Matches "Rs. 150.00", "Rs 150", "INR 150.00", "₹150", "credited with INR 150.00", etc.
  const amtMatch =
    text.match(/(?:Rs\.?|INR|₹)\s*([0-9]+(?:\.[0-9]{1,2})?)/i) ||
    text.match(/credited (?:with|by|for)?\s*(?:Rs\.?|INR|₹)?\s*([0-9]+(?:\.[0-9]{1,2})?)/i);

  let parsedAmountPaise: number | null = null;
  if (amtMatch && amtMatch[1]) {
    const rupees = parseFloat(amtMatch[1]);
    if (!isNaN(rupees) && rupees > 0) {
      parsedAmountPaise = Math.round(rupees * 100);
    }
  }

  // 2. Extract Transaction ID / UTR / Reference Number
  // Common bank patterns:
  // - "UTR: 432109876543", "UTR No. 432109876543", "UPI Ref no 432109876543"
  // - "Ref no: 432109876543", "Txn ID: 432109876543", "RRN: 432109876543"
  // - UPI URI descriptor: "UPI/P2A/432109876543/..." or "UPI/CR/432109876543"
  // - Or 12-digit UPI reference number
  const txnMatch =
    text.match(
      /(?:UTR|UPI Ref(?: No)?|Ref(?:erence)? (?:No|Number|ID)?|Txn ID|RRN)[:\s#.]*([A-Za-z0-9]{10,24})/i
    ) ||
    text.match(/UPI\/(?:[A-Za-z0-9]+\/)?([0-9]{12})/i) ||
    text.match(/\b(\d{12})\b/);

  let parsedTxnId: string | null = null;
  if (txnMatch && txnMatch[1]) {
    parsedTxnId = txnMatch[1].trim();
  }

  return { parsedTxnId, parsedAmountPaise };
}

/**
 * Parses raw email input using postal-mime into structured email data
 */
export async function parseInboundEmail(input: InboundEmailInput): Promise<ParsedEmailData> {
  const parser = new PostalMime();
  const parsed = await parser.parse(input.raw);

  const fromAddress = normalizeEmailAddress(parsed.from?.address || input.envelopeFrom || '', false);
  const fromName = parsed.from?.name || '';

  const toList: string[] = [];
  if (Array.isArray(parsed.to)) {
    for (const recipient of parsed.to) {
      if (recipient.address) {
        toList.push(normalizeEmailAddress(recipient.address, false));
      }
    }
  }
  if (input.envelopeTo) {
    const envTo = normalizeEmailAddress(input.envelopeTo, false);
    if (!toList.includes(envTo)) {
      toList.unshift(envTo);
    }
  }

  // Primary recipient for matching
  const primaryRecipient = toList[0] || '';
  const normalizedRecipient = normalizeEmailAddress(primaryRecipient, true);

  // Collect Authentication-Results headers
  const authenticationResults: string[] = [];
  if (Array.isArray(parsed.headers)) {
    for (const header of parsed.headers) {
      if (header.key === 'authentication-results') {
        authenticationResults.push(header.value);
      }
    }
  }

  const subject = parsed.subject || '';
  const textBody = parsed.text || '';
  const htmlBody = parsed.html || '';

  // Extract bank alert details from subject and text body
  const combinedContent = `${subject}\n${textBody}`;
  const { parsedTxnId, parsedAmountPaise } = extractBankAlertDetails(combinedContent);

  return {
    fromAddress,
    fromName,
    toAddresses: toList,
    normalizedRecipient,
    envelopeTo: input.envelopeTo,
    envelopeFrom: input.envelopeFrom,
    subject,
    textBody,
    htmlBody,
    authenticationResults,
    parsedTxnId,
    parsedAmountPaise,
  };
}
