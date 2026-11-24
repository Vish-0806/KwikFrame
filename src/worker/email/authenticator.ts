import type { Photographer } from '../../shared/types.ts';
import type { AuthVerificationResult, ParsedEmailData, ProcessEmailOptions } from './types.ts';
import { normalizeEmailAddress } from './parser.ts';

/**
 * Evaluates SPF, DKIM, and DMARC status strings from Authentication-Results headers
 */
export function evaluateAuthenticationResults(authHeaders: string[]): {
  spf: string | null;
  dkim: string | null;
  dmarc: string | null;
  hasPass: boolean;
  hasExplicitFail: boolean;
  rawResults: string;
} {
  const combined = authHeaders.join('; ');

  const spfMatch = combined.match(/(?:^|[;\s])spf=([a-z]+)/i);
  const dkimMatch = combined.match(/(?:^|[;\s])dkim=([a-z]+)/i);
  const dmarcMatch = combined.match(/(?:^|[;\s])dmarc=([a-z]+)/i);

  const spf = spfMatch ? spfMatch[1].toLowerCase() : null;
  const dkim = dkimMatch ? dkimMatch[1].toLowerCase() : null;
  const dmarc = dmarcMatch ? dmarcMatch[1].toLowerCase() : null;

  const hasExplicitFail =
    spf === 'fail' ||
    spf === 'softfail' ||
    dkim === 'fail' ||
    dmarc === 'fail';

  // DKIM pass is the gold standard for domain signature authenticity; SPF pass validates IP envelope
  const hasPass = (dkim === 'pass' || spf === 'pass') && !hasExplicitFail;

  return {
    spf,
    dkim,
    dmarc,
    hasPass,
    hasExplicitFail,
    rawResults: combined,
  };
}

/**
 * Checks if a sender email address or domain is in the photographer's allowed senders list
 */
export function isSenderAllowlisted(senderAddress: string, allowedSendersJson: string): boolean {
  if (!senderAddress) return false;

  let allowedList: string[] = [];
  try {
    const parsed = JSON.parse(allowedSendersJson);
    if (Array.isArray(parsed)) {
      allowedList = parsed.map((s) => String(s).trim().toLowerCase());
    }
  } catch {
    return false;
  }

  const normalizedSender = normalizeEmailAddress(senderAddress, false);
  const senderDomain = normalizedSender.split('@')[1] || '';

  for (const entry of allowedList) {
    const cleanEntry = entry.trim().toLowerCase();
    // 1. Exact email match (e.g., "alerts@hdfcbank.net")
    if (normalizedSender === cleanEntry) {
      return true;
    }
    // 2. Domain match with leading '@' (e.g., "@hdfcbank.net")
    if (cleanEntry.startsWith('@') && normalizedSender.endsWith(cleanEntry)) {
      return true;
    }
    // 3. Plain domain match (e.g., "hdfcbank.net")
    if (cleanEntry === senderDomain || cleanEntry === `@${senderDomain}`) {
      return true;
    }
  }

  return false;
}

/**
 * Strict Anti-Spoofing & Trust Verification Gate
 *
 * Enforces:
 * 1. Sender allowlist: Sender email/domain MUST match photographer's allowed_senders_json.
 * 2. Cryptographic email authentication: Authentication-Results must confirm SPF/DKIM pass.
 *    Missing or failing SPF/DKIM results in REJECTED_UNTRUSTED.
 * 3. Safe test bypass flag supported strictly via internal structured test options.
 */
export function verifyEmailAuthenticity(
  email: ParsedEmailData,
  photographer: Photographer,
  options?: ProcessEmailOptions
): AuthVerificationResult {
  const sender = email.fromAddress;

  // 1. Check Sender Allowlist
  const senderAllowed = isSenderAllowlisted(sender, photographer.allowed_senders_json);
  if (!senderAllowed) {
    return {
      authCheckPassed: false,
      authDetails: {
        sender,
        allowedSenders: photographer.allowed_senders_json,
        reason: 'Sender address not present in photographer allowed_senders_json',
      },
      decision: 'REJECTED_UNTRUSTED',
      decisionReason: `Sender '${sender}' is not authorized in photographer allowed senders allowlist`,
    };
  }

  // 2. Check Cryptographic Authentication (SPF/DKIM/DMARC)
  // Handle test bypass flag (strictly via internal structured option, never headers)
  if (options?.testBypassAuth === true) {
    return {
      authCheckPassed: true,
      authDetails: {
        testBypass: true,
        sender,
        custom: options.testAuthDetails ?? {},
        evaluatedAt: Date.now(),
      },
      decision: 'TRUSTED_PENDING_MATCHING',
      decisionReason: 'Authentication accepted via internal test simulation bypass flag',
    };
  }

  // Production authentication evaluation
  if (email.authenticationResults.length === 0) {
    return {
      authCheckPassed: false,
      authDetails: {
        sender,
        error: 'Missing Authentication-Results header',
        evaluatedAt: Date.now(),
      },
      decision: 'REJECTED_UNTRUSTED',
      decisionReason: 'Email is missing Authentication-Results header (SPF/DKIM/DMARC required)',
    };
  }

  const authEvaluation = evaluateAuthenticationResults(email.authenticationResults);

  if (authEvaluation.hasExplicitFail) {
    return {
      authCheckPassed: false,
      authDetails: {
        sender,
        spf: authEvaluation.spf,
        dkim: authEvaluation.dkim,
        dmarc: authEvaluation.dmarc,
        rawResults: authEvaluation.rawResults,
        evaluatedAt: Date.now(),
      },
      decision: 'REJECTED_UNTRUSTED',
      decisionReason: `Email authentication failed explicitly: SPF=${authEvaluation.spf}, DKIM=${authEvaluation.dkim}, DMARC=${authEvaluation.dmarc}`,
    };
  }

  if (!authEvaluation.hasPass) {
    return {
      authCheckPassed: false,
      authDetails: {
        sender,
        spf: authEvaluation.spf,
        dkim: authEvaluation.dkim,
        dmarc: authEvaluation.dmarc,
        rawResults: authEvaluation.rawResults,
        evaluatedAt: Date.now(),
      },
      decision: 'REJECTED_UNTRUSTED',
      decisionReason: 'Email failed to present passing SPF or DKIM verification in Authentication-Results',
    };
  }

  // Both sender is allowlisted and email authentication passed
  return {
    authCheckPassed: true,
    authDetails: {
      sender,
      spf: authEvaluation.spf,
      dkim: authEvaluation.dkim,
      dmarc: authEvaluation.dmarc,
      evaluatedAt: Date.now(),
    },
    decision: 'TRUSTED_PENDING_MATCHING',
    decisionReason: `Email passed SPF/DKIM authentication and sender '${sender}' is verified in allowlist`,
  };
}
