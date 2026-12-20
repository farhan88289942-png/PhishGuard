import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import 'dotenv/config';
import mongoose from 'mongoose';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_BODY_SIZE = '100kb';
const MAX_URL_LENGTH = 4096;
const MAX_SENDER_LENGTH = 320;
const MAX_SUBJECT_LENGTH = 500;
const MAX_EMAIL_BODY_LENGTH = 50000;
const MAX_EXTRACTED_URLS = 20;

const DISCLAIMER =
  'Low risk does not guarantee safety. Static rule-based checks cannot detect every phishing attempt, newly registered domain, or compromised legitimate account. Always verify unexpected requests through an official, independent channel.';

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com',
  'hotmail.com', 'outlook.com', 'live.com', 'msn.com',
  'aol.com', 'icloud.com', 'me.com', 'proton.me',
  'protonmail.com', 'mail.com', 'gmx.com', 'yandex.com',
  'zoho.com',
]);

const URL_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly',
  'is.gd', 'buff.ly', 'cutt.ly', 'rb.gy', 'shorturl.at',
  'tiny.cc', 'rebrand.ly', 'lnkd.in', 's.id', 'v.gd',
]);

const SUSPICIOUS_TLDS = new Set([
  'tk', 'ml', 'ga', 'cf', 'gq', 'zip', 'mov', 'xyz',
  'top', 'click', 'link', 'buzz', 'icu', 'cam', 'cfd',
  'sbs', 'cyou', 'rest', 'work', 'loan', 'download',
  'win', 'bid', 'party', 'racing',
]);

const KNOWN_BRANDS = [
  { name: 'PayPal', token: 'paypal', domains: ['paypal.com'] },
  { name: 'Amazon', token: 'amazon', domains: ['amazon.com', 'amazon.co.uk', 'amazon.ca', 'amazon.de'] },
  { name: 'Apple', token: 'apple', domains: ['apple.com', 'icloud.com'] },
  { name: 'Microsoft', token: 'microsoft', domains: ['microsoft.com', 'outlook.com', 'live.com', 'office.com'] },
  { name: 'Google', token: 'google', domains: ['google.com', 'gmail.com'] },
  { name: 'Netflix', token: 'netflix', domains: ['netflix.com'] },
  { name: 'Chase', token: 'chase', domains: ['chase.com'] },
  { name: 'Wells Fargo', token: 'wellsfargo', domains: ['wellsfargo.com'] },
  { name: 'Bank of America', token: 'bankofamerica', domains: ['bankofamerica.com'] },
  { name: 'Citibank', token: 'citibank', domains: ['citi.com', 'citibank.com'] },
  { name: 'Stripe', token: 'stripe', domains: ['stripe.com'] },
  { name: 'LinkedIn', token: 'linkedin', domains: ['linkedin.com'] },
  { name: 'Facebook', token: 'facebook', domains: ['facebook.com', 'meta.com'] },
  { name: 'Instagram', token: 'instagram', domains: ['instagram.com'] },
  { name: 'Dropbox', token: 'dropbox', domains: ['dropbox.com'] },
  { name: 'DocuSign', token: 'docusign', domains: ['docusign.com', 'docusign.net'] },
  { name: 'FedEx', token: 'fedex', domains: ['fedex.com'] },
  { name: 'UPS', token: 'ups', domains: ['ups.com'] },
  { name: 'DHL', token: 'dhl', domains: ['dhl.com'] },
  { name: 'USPS', token: 'usps', domains: ['usps.com'] },
  { name: 'IRS', token: 'irs', domains: ['irs.gov'] },
  { name: 'Coinbase', token: 'coinbase', domains: ['coinbase.com'] },
  { name: 'Binance', token: 'binance', domains: ['binance.com'] },
  { name: 'GitHub', token: 'github', domains: ['github.com'] },
  { name: 'Adobe', token: 'adobe', domains: ['adobe.com'] },
];

const OFFICIAL_ROLE_PATTERN =
  /\b(support|security|billing|admin|administrator|helpdesk|service|department|team|accounts?|verification|payroll|hr|human resources|compliance|fraud|alert|alerts|bank|banking|tax)\b/i;

const URGENCY_PATTERNS = [
  { label: 'urgent', regex: /\burgent\b/i },
  { label: 'immediately', regex: /\bimmediately\b/i },
  { label: 'act now', regex: /\bact now\b/i },
  { label: 'action required', regex: /\baction required\b/i },
  { label: 'within 24/48 hours', regex: /\bwithin\s+(?:12|24|48)\s+hours?\b/i },
  { label: 'final notice/warning', regex: /\bfinal\s+(?:notice|warning|reminder)\b/i },
  { label: 'account suspended/locked', regex: /\b(?:account|access)\s+(?:has been|will be|is)\s+(?:suspended|locked|closed|restricted|disabled|terminated)\b/i },
  { label: 'suspended/terminated', regex: /\b(?:suspended|deactivated|terminated|permanently locked)\b/i },
  { label: 'unauthorized/unusual activity', regex: /\b(?:unauthorized|unusual|suspicious)\s+(?:access|activity|login|sign-?in|transaction)\b/i },
  { label: 'security alert', regex: /\bsecurity\s+(?:alert|warning|breach|notice)\b/i },
  { label: 'legal action', regex: /\blegal\s+action\b/i },
  { label: 'expires today/soon', regex: /\bexpires?\s+(?:today|soon|shortly|tonight)\b/i },
  { label: 'compromised', regex: /\bcompromised\b/i },
  { label: 'overdue', regex: /\boverdue\b/i },
  { label: 'failure to comply', regex: /\bfailure to (?:comply|verify|respond|update)\b/i },
];

const CREDENTIAL_PATTERNS = [
  { label: 'password', regex: /\bpassword\b/i },
  { label: 'passcode/PIN', regex: /\b(?:passcode|enter your pin|security pin)\b/i },
  { label: 'one-time code/OTP/2FA', regex: /\b(?:one-?time\s+(?:code|password)|otp|2fa\s+code|mfa\s+code|verification\s+code)\b/i },
  { label: 'verify your account', regex: /\b(?:verify|confirm|validate|reactivate)\s+your\s+(?:account|identity|email|details|information|wallet)\b/i },
  { label: 'login credentials', regex: /\b(?:login|sign-?in|account)\s+credentials\b/i },
  { label: 'reset your password', regex: /\breset\s+your\s+password\b/i },
  { label: 'update billing/payment', regex: /\b(?:update|confirm|verify)\s+your\s+(?:billing|payment|card)\b/i },
  { label: 'credit/debit card', regex: /\b(?:credit|debit)\s+card(?:\s+number)?\b/i },
  { label: 'CVV/CVC', regex: /\b(?:cvv|cvc|security code)\b/i },
  { label: 'SSN/tax ID', regex: /\b(?:social security(?:\s+number)?|ssn|tax\s*id)\b/i },
  { label: 'bank account/routing', regex: /\b(?:bank account(?:\s+number)?|routing number|wire transfer)\b/i },
  { label: 'click here to verify/sign in', regex: /\bclick\s+(?:here|the\s+link|below)\s+to\s+(?:verify|login|log\s+in|sign\s+in|confirm|update|unlock|reset)\b/i },
];

const RISKY_URL_KEYWORDS = [
  'login', 'log-in', 'signin', 'sign-in', 'verify',
  'verification', 'secure', 'security', 'account', 'update',
  'confirm', 'password', 'passwd', 'credential', 'billing',
  'invoice', 'payment', 'suspend', 'suspended', 'unlock',
  'wallet', 'webscr', 'reset', 'urgent', 'alert', 'auth',
  '2fa', 'otp', 'banking',
];

const DANGEROUS_SCHEMES = new Set([
  'javascript:', 'data:', 'vbscript:', 'file:',
]);

function clampScore(score) {
  return Math.min(100, Math.max(0, Math.round(score)));
}

function classifyRisk(score) {
  if (score <= 33) return 'Low';
  if (score <= 66) return 'Medium';
  return 'High';
}

function matchesDomainOrSubdomain(hostname, domain) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function isIpHostname(hostname) {
  const cleaned = hostname.replace(/^\[|\]$/g, '');
  if (!cleaned) return false;

  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(cleaned)) {
    return cleaned.split('.').every(
      (octet) => Number(octet) >= 0 && Number(octet) <= 255
    );
  }

  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(cleaned)) {
    return true;
  }

  if (cleaned.includes(':') && /^[0-9a-f:.]+$/i.test(cleaned)) {
    return true;
  }

  return false;
}

function parseSubmittedUrl(rawInput) {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return { error: 'Please enter a URL to analyze.' };
  }

  if (trimmed.length > MAX_URL_LENGTH) {
    return { error: `URL must be ${MAX_URL_LENGTH} characters or fewer.` };
  }

  if (/\s/.test(trimmed)) {
    return { error: 'URL cannot contain spaces or line breaks.' };
  }

  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  const hasExplicitScheme = Boolean(schemeMatch);

  if (hasExplicitScheme) {
    const scheme = `${schemeMatch[1].toLowerCase()}:`;

    if (DANGEROUS_SCHEMES.has(scheme)) {
      return {
        nonWebScheme: scheme,
        hasExplicitScheme: true,
        raw: trimmed,
      };
    }

    try {
      const parsed = new URL(trimmed);

      return {
        url: parsed,
        hasExplicitScheme: true,
        raw: trimmed,
      };
    } catch {
      return {
        error: 'Invalid URL format. Please check the address and try again.',
      };
    }
  }

  const hostCandidate = trimmed.split(/[/?#]/)[0].split('@').pop() || '';

  if (
    !hostCandidate ||
    (!hostCandidate.includes('.') &&
      !hostCandidate.startsWith('[') &&
      hostCandidate.toLowerCase() !== 'localhost')
  ) {
    return {
      error: 'Please enter a valid URL or domain name (for example, https://example.com).',
    };
  }

  try {
    const parsed = new URL(`https://${trimmed}`);

    return {
      url: parsed,
      hasExplicitScheme: false,
      raw: trimmed,
    };
  } catch {
    return {
      error: 'Invalid URL format. Please check the address and try again.',
    };
  }
}

function getEffectiveTld(hostname) {
  const parts = hostname.split('.').filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 1] : '';
}

function detectBrandInText(text) {
  const lower = text.toLowerCase();
  const compact = lower.replace(/[^a-z0-9]/g, '');

  return KNOWN_BRANDS.filter((brand) => {
    if (brand.token.length <= 3) {
      return new RegExp(`\\b${brand.token}\\b`, 'i').test(text);
    }

    return compact.includes(brand.token);
  });
}

function domainMatchesBrand(hostname, brand) {
  return brand.domains.some(
    (domain) => matchesDomainOrSubdomain(hostname, domain)
  );
}

function buildUrlRecommendations(riskLevel, ruleNames) {
  const recs = new Set();

  if (riskLevel === 'High') {
    recs.add('Do not open this link, sign in, or download anything from it.');
  } else if (riskLevel === 'Medium') {
    recs.add('Treat this link with caution and verify it independently before clicking.');
  }

  if (ruleNames.has('URL shortener detected')) {
    recs.add('Use a reputable link previewer or ask the sender for the full destination URL before visiting.');
  }

  if (
    ruleNames.has('Insecure HTTP protocol') ||
    ruleNames.has('Suspicious non-web URL scheme')
  ) {
    recs.add('Avoid entering sensitive details on non-HTTPS or non-standard URL schemes.');
  }

  if (ruleNames.has('IP address used as host')) {
    recs.add('Legitimate services rarely direct users to raw IP addresses instead of domain names.');
  }

  if (ruleNames.has('Punycode / IDN homograph risk')) {
    recs.add('Inspect the domain carefully for lookalike international characters mimicking a known brand.');
  }

  if (ruleNames.has('Contains @ symbol')) {
    recs.add('Check everything after the "@" symbol — browsers treat the preceding text as ignored user info.');
  }

  if (ruleNames.has('Brand name mismatch')) {
    recs.add('Navigate directly to the official website by typing its known address into your browser.');
  }

  recs.add('When unsure, confirm the link with the organization through a trusted phone number or official site.');

  return Array.from(recs);
}

function buildEmailRecommendations(riskLevel, ruleNames) {
  const recs = new Set();

  if (riskLevel === 'High') {
    recs.add('Do not click links, open attachments, or reply with personal or financial information.');
    recs.add('Report the email as phishing to your email provider or IT security team.');
  } else if (riskLevel === 'Medium') {
    recs.add('Verify the sender independently before acting on any requests or links in this message.');
  }

  if (ruleNames.has('Credential or financial request')) {
    recs.add('Never share passwords, one-time codes, card details, or SSNs over email.');
  }

  if (ruleNames.has('Urgent or fear-based language')) {
    recs.add('Pause when an email pressures you to act immediately — urgency is a common phishing tactic.');
  }

  if (
    ruleNames.has('Brand impersonation via sender domain') ||
    ruleNames.has('Official-sounding sender using free email') ||
    ruleNames.has('Free email sender with brand mentions')
  ) {
    recs.add('Check the full email address behind the display name, not just the friendly sender label.');
  }

  if (
    ruleNames.has('Embedded URL shortener') ||
    ruleNames.has('Suspicious embedded link')
  ) {
    recs.add('Go directly to the official website or app instead of following links inside the email.');
  }

  recs.add('If the message relates to an existing account, sign in through your own bookmark or official app.');

  return Array.from(recs);
}

function analyzeUrl(rawInput) {
  const parsedResult = parseSubmittedUrl(rawInput);

  if (parsedResult.error) {
    return { error: parsedResult.error };
  }

  const triggeredRules = [];

  const addRule = (name, points, reason) => {
    triggeredRules.push({ name, points, reason });
  };

  if (parsedResult.nonWebScheme) {
    addRule(
      'Suspicious non-web URL scheme',
      75,
      `Uses "${parsedResult.nonWebScheme}", which can execute scripts or access local/embedded data instead of a normal webpage.`
    );

    const score = clampScore(
      triggeredRules.reduce((sum, rule) => sum + rule.points, 0)
    );

    const riskLevel = classifyRisk(score);

    return {
      score,
      riskLevel,
      triggeredRules,
      recommendations: buildUrlRecommendations(
        riskLevel,
        new Set(triggeredRules.map((r) => r.name))
      ),
      disclaimer: DISCLAIMER,
    };
  }

  const { url, hasExplicitScheme, raw } = parsedResult;
  const hostname = url.hostname.toLowerCase().replace(/\.+$/, '');
  const fullNormalized =
    `${url.username} ${hostname}${url.pathname}${url.search}`.toLowerCase();

  // 1. Protocol check
  if (!hasExplicitScheme) {
    addRule(
      'Missing URL scheme',
      5,
      'No "https://" or "http://" prefix was included, so transport security could not be confirmed from the text alone.'
    );
  } else if (url.protocol === 'http:') {
    addRule(
      'Insecure HTTP protocol',
      15,
      'Uses unencrypted HTTP instead of HTTPS, leaving traffic exposed and commonly seen on low-effort phishing pages.'
    );
  } else if (url.protocol !== 'https:') {
    addRule(
      'Unusual URL protocol',
      35,
      `Uses non-standard protocol "${url.protocol}" rather than HTTPS.`
    );
  }

  // 2. IP address host
  const hostIsIp = isIpHostname(hostname);

  if (hostIsIp) {
    addRule(
      'IP address used as host',
      30,
      `Links directly to numeric IP host "${hostname}" instead of a recognizable domain name.`
    );
  }

  // 3. URL shortener
  if (
    !hostIsIp &&
    Array.from(URL_SHORTENERS).some(
      (shortener) => matchesDomainOrSubdomain(hostname, shortener)
    )
  ) {
    addRule(
      'URL shortener detected',
      20,
      `Uses shortening service "${hostname}", which hides the true destination without visiting it.`
    );
  }

  // 4. Excessive subdomains
  const hostLabels = hostname.split('.').filter(Boolean);

  if (!hostIsIp && hostLabels.length >= 4) {
    const extraPoints = hostLabels.length >= 5 ? 20 : 12;

    addRule(
      'Excessive subdomains',
      extraPoints,
      `Hostname has ${hostLabels.length} dot-separated labels ("${hostname}"), which is often used to obscure the real domain.`
    );
  }

  // 5. Excessive URL length
  if (raw.length > 150) {
    addRule(
      'Excessive URL length',
      18,
      `URL is ${raw.length} characters long; very long links are often used to hide misleading paths or tracking tokens.`
    );
  } else if (raw.length > 75) {
    addRule(
      'Long URL',
      10,
      `URL is ${raw.length} characters long, exceeding the typical concise link threshold (75 characters).`
    );
  }

  // 6. @ symbol in URL
  const authorityPart = raw.split('?')[0].split('#')[0];

  if (url.username || url.password || authorityPart.includes('@')) {
    addRule(
      'Contains @ symbol',
      25,
      'Includes an "@" symbol before the query string, which can disguise the real host by showing a fake domain beforehand.'
    );
  } else if (raw.includes('@')) {
    addRule(
      'Contains @ symbol in parameters',
      10,
      'Includes an "@" symbol in the URL parameters, which can sometimes confuse readers or carry embedded email data.'
    );
  }

  // 7. Punycode
  if (hostname.includes('xn--') || raw.toLowerCase().includes('xn--')) {
    addRule(
      'Punycode / IDN homograph risk',
      25,
      `Contains punycode encoding ("xn--") in "${hostname}", which attackers use to spoof visually similar characters.`
    );
  }

  // 8. Suspicious TLDs
  if (!hostIsIp) {
    const tld = getEffectiveTld(hostname);

    if (tld && SUSPICIOUS_TLDS.has(tld)) {
      addRule(
        'Suspicious top-level domain',
        18,
        `Uses the ".${tld}" top-level domain, which has a higher association with spam and phishing campaigns.`
      );
    }
  }

  // 9. Risky keywords
  const matchedKeywords = RISKY_URL_KEYWORDS.filter(
    (keyword) => fullNormalized.includes(keyword)
  );

  if (matchedKeywords.length >= 2) {
    addRule(
      'Multiple risky keywords',
      18,
      `Contains multiple sensitive or lure-oriented terms: ${matchedKeywords.slice(0, 6).join(', ')}.`
    );
  } else if (matchedKeywords.length === 1) {
    addRule(
      'Risky keyword in URL',
      10,
      `Contains sensitive or lure-oriented term: "${matchedKeywords[0]}".`
    );
  }

  // 10. Brand name mismatch
  if (!hostIsIp) {
    const hostWithoutTld = hostLabels.slice(0, -1).join('.');
    const mentionedBrands = detectBrandInText(
      `${url.username} ${hostWithoutTld} ${url.pathname}`
    );

    const mismatchedBrand = mentionedBrands.find(
      (brand) => !domainMatchesBrand(hostname, brand)
    );

    if (mismatchedBrand) {
      addRule(
        'Brand name mismatch',
        20,
        `Mentions "${mismatchedBrand.name}" in the URL, but "${hostname}" is not an official ${mismatchedBrand.name} domain.`
      );
    }
  }

  // 11. Excessively hyphenated hostname
  const hyphenCount = (hostname.match(/-/g) || []).length;

  if (!hostIsIp && hyphenCount >= 3) {
    addRule(
      'Heavily hyphenated hostname',
      12,
      `Hostname contains ${hyphenCount} hyphens, a common pattern in hastily generated impersonation domains.`
    );
  }

  const score = clampScore(
    triggeredRules.reduce((sum, rule) => sum + rule.points, 0)
  );

  const riskLevel = classifyRisk(score);

  return {
    score,
    riskLevel,
    triggeredRules,
    recommendations: buildUrlRecommendations(
      riskLevel,
      new Set(triggeredRules.map((r) => r.name))
    ),
    disclaimer: DISCLAIMER,
  };
}

function parseSender(senderRaw) {
  const trimmed = senderRaw.trim();

  if (!trimmed) {
    return {
      empty: true,
      displayName: '',
      email: '',
      domain: '',
    };
  }

  const angleMatch = trimmed.match(/^(.*?)<([^<>]+)>$/);

  if (angleMatch) {
    const displayName = angleMatch[1].trim().replace(/^["']|["']$/g, '');
    const email = angleMatch[2].trim().toLowerCase();
    const atIndex = email.lastIndexOf('@');
    const domain = atIndex > 0 ? email.slice(atIndex + 1) : '';

    return {
      empty: false,
      displayName,
      email,
      domain,
      validEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    };
  }

  const lower = trimmed.toLowerCase();

  if (lower.includes('@') && !/\s/.test(lower)) {
    const domain = lower.slice(lower.lastIndexOf('@') + 1);

    return {
      empty: false,
      displayName: '',
      email: lower,
      domain,
      validEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lower),
    };
  }

  return {
    empty: false,
    displayName: trimmed,
    email: '',
    domain: '',
    validEmail: false,
  };
}

function extractUrlsFromText(text) {
  const matches = text.match(/https?:\/\/[^\s<>"')\]}]+/gi) || [];
  const cleaned = matches.map((match) => match.replace(/[.,;:!?]+$/, ''));

  return Array.from(new Set(cleaned)).slice(0, MAX_EXTRACTED_URLS);
}

function analyzeEmail({ sender, subject, body }) {
  const triggeredRules = [];

  const addRule = (name, points, reason) => {
    triggeredRules.push({ name, points, reason });
  };

  const combinedText = `${subject}\n${body}`.trim();
  const parsedSender = parseSender(sender);

  // 1. Sender checks
  if (!parsedSender.empty) {
    if (!parsedSender.validEmail) {
      addRule(
        'Malformed sender address',
        15,
        `Sender value "${sender}" does not contain a valid email address.`
      );
    } else {
      const { displayName, domain } = parsedSender;
      const isFreeDomain = FREE_EMAIL_DOMAINS.has(domain);
      const senderBrands = displayName ? detectBrandInText(displayName) : [];
      const contentBrands = detectBrandInText(combinedText);

      const impersonatedBrand = senderBrands.find(
        (brand) => !domainMatchesBrand(domain, brand)
      );

      if (impersonatedBrand) {
        addRule(
          'Brand impersonation via sender domain',
          28,
          `Display name references "${impersonatedBrand.name}", but the sender domain is "${domain}".`
        );
      } else if (isFreeDomain && displayName && OFFICIAL_ROLE_PATTERN.test(displayName)) {
        addRule(
          'Official-sounding sender using free email',
          22,
          `Uses an official-sounding display name ("${displayName}") from free email provider "${domain}".`
        );
      } else if (
        isFreeDomain &&
        contentBrands.some((brand) => !domainMatchesBrand(domain, brand))
      ) {
        const mentioned = contentBrands.find(
          (brand) => !domainMatchesBrand(domain, brand)
        );

        addRule(
          'Free email sender with brand mentions',
          18,
          `Message references "${mentioned.name}" while coming from free email domain "${domain}".`
        );
      } else if (isFreeDomain) {
        addRule(
          'Free email provider',
          8,
          `Sent from free webmail domain "${domain}". This alone is common, but unexpected business requests from free accounts merit extra care.`
        );
      }

      if (domain.includes('xn--')) {
        addRule(
          'Punycode sender domain',
          25,
          `Sender domain "${domain}" uses punycode ("xn--"), a potential homograph spoofing attempt.`
        );
      }

      const senderTld = getEffectiveTld(domain);

      if (isIpHostname(domain)) {
        addRule(
          'IP address sender domain',
          25,
          `Sender domain "${domain}" is a raw IP address instead of a normal domain.`
        );
      } else if (senderTld && SUSPICIOUS_TLDS.has(senderTld)) {
        addRule(
          'Suspicious sender TLD',
          18,
          `Sender domain "${domain}" ends with the higher-risk ".${senderTld}" TLD.`
        );
      }
    }
  }

  // 2. Urgent / fear-based wording
  const urgencyMatches = URGENCY_PATTERNS
    .filter((item) => item.regex.test(combinedText))
    .map((item) => item.label);

  if (urgencyMatches.length >= 3) {
    addRule(
      'Urgent or fear-based language',
      28,
      `Contains multiple pressure phrases: ${urgencyMatches.slice(0, 6).join(', ')}.`
    );
  } else if (urgencyMatches.length === 2) {
    addRule(
      'Urgent or fear-based language',
      20,
      `Contains pressure phrases: ${urgencyMatches.join(', ')}.`
    );
  } else if (urgencyMatches.length === 1) {
    addRule(
      'Urgent or fear-based language',
      12,
      `Contains pressure phrase: "${urgencyMatches[0]}".`
    );
  }

  // 3. Credential / password / financial requests
  const credentialMatches = CREDENTIAL_PATTERNS
    .filter((item) => item.regex.test(combinedText))
    .map((item) => item.label);

  if (credentialMatches.length >= 2) {
    addRule(
      'Credential or financial request',
      30,
      `Requests sensitive information or verification: ${credentialMatches.slice(0, 6).join(', ')}.`
    );
  } else if (credentialMatches.length === 1) {
    addRule(
      'Credential or financial request',
      18,
      `References sensitive information or verification: "${credentialMatches[0]}".`
    );
  }

  // 4. Embedded URLs
  const extractedUrls = extractUrlsFromText(combinedText);
  let foundShortener = null;
  let foundInsecureLink = null;
  let suspiciousLinkReason = null;
  let suspiciousLinkPoints = 0;

  for (const link of extractedUrls) {
    const linkReport = analyzeUrl(link);

    if (linkReport.error) continue;

    for (const rule of linkReport.triggeredRules) {
      if (rule.name === 'URL shortener detected' && !foundShortener) {
        foundShortener = link;
      } else if (
        rule.name === 'Insecure HTTP protocol' &&
        !foundInsecureLink
      ) {
        foundInsecureLink = link;
      } else if (
        [
          'IP address used as host',
          'Punycode / IDN homograph risk',
          'Suspicious top-level domain',
          'Contains @ symbol',
          'Brand name mismatch',
          'Suspicious non-web URL scheme',
        ].includes(rule.name)
      ) {
        if (rule.points > suspiciousLinkPoints) {
          suspiciousLinkPoints = rule.points;
          suspiciousLinkReason =
            `${rule.name} in embedded link "${link.slice(0, 90)}"`;
        }
      }
    }
  }

  if (foundShortener) {
    addRule(
      'Embedded URL shortener',
      18,
      `Body includes shortened link "${foundShortener.slice(0, 90)}", obscuring its destination.`
    );
  }

  if (suspiciousLinkReason) {
    addRule(
      'Suspicious embedded link',
      Math.min(28, suspiciousLinkPoints),
      suspiciousLinkReason
    );
  } else if (foundInsecureLink) {
    addRule(
      'Insecure HTTP link in body',
      10,
      `Body includes unencrypted HTTP link "${foundInsecureLink.slice(0, 90)}".`
    );
  }

  const score = clampScore(
    triggeredRules.reduce((sum, rule) => sum + rule.points, 0)
  );

  const riskLevel = classifyRisk(score);

  return {
    score,
    riskLevel,
    triggeredRules,
    recommendations: buildEmailRecommendations(
      riskLevel,
      new Set(triggeredRules.map((r) => r.name))
    ),
    disclaimer: DISCLAIMER,
  };
}

const app = express();

// MongoDB analysis schema
const analysisSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['url', 'email'],
      required: true,
    },
    input: {
      url: String,
      sender: String,
      subject: String,
      body: String,
    },
    score: {
      type: Number,
      required: true,
    },
    riskLevel: {
      type: String,
      required: true,
    },
    triggeredRules: [
      {
        name: String,
        points: Number,
        reason: String,
      },
    ],
    recommendations: [String],
    disclaimer: String,
  },
  { timestamps: true }
);

const Analysis =
  mongoose.models.Analysis ||
  mongoose.model('Analysis', analysisSchema);

app.disable('x-powered-by');

// Improved security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"
  );

  // HSTS is enabled only in production when HTTPS is configured.
  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains'
    );
  }

  next();
});

app.use(express.json({
  limit: MAX_BODY_SIZE,
  strict: true,
  type: 'application/json',
}));

app.use(express.static(path.join(__dirname, 'public'), {
  dotfiles: 'ignore',
  index: 'index.html',
  fallthrough: true,
}));

// Input sanitization
function sanitizeText(value) {
  return value
    .normalize('NFC')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
}

// API field validation
function hasOnlyAllowedKeys(body, allowedKeys) {
  return Object.keys(body).every((key) => allowedKeys.includes(key));
}

function requireJsonObject(req, res) {
  if (!req.is('application/json')) {
    res.status(415).json({
      error: 'Content-Type must be application/json.',
    });

    return false;
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({
      error: 'Request body must be a JSON object.',
    });

    return false;
  }

  return true;
}

// URL Analyzer API
app.post('/api/analyze/url', async (req, res) => {
  try {
    if (!requireJsonObject(req, res)) return;

    if (!hasOnlyAllowedKeys(req.body, ['url'])) {
      return res.status(400).json({
        error: 'Request contains unsupported fields.',
      });
    }

    const { url } = req.body;

    if (typeof url !== 'string') {
      return res.status(400).json({
        error: 'Field "url" must be a string.',
      });
    }

    const cleanedUrl = sanitizeText(url);

    const result = analyzeUrl(cleanedUrl);

    if (result.error) {
      return res.status(400).json({
        error: result.error,
      });
    }

    await Analysis.create({
      type: 'url',
      input: {
        url: cleanedUrl,
      },
      score: result.score,
      riskLevel: result.riskLevel,
      triggeredRules: result.triggeredRules,
      recommendations: result.recommendations,
      disclaimer: result.disclaimer,
    });

    return res.json(result);
  } catch (error) {
    console.error('URL analysis error:', error);

    return res.status(500).json({
      error: 'Unable to save URL analysis.',
    });
  }
});

// Email Analyzer API
app.post('/api/analyze/email', async (req, res) => {
  try {
    if (!requireJsonObject(req, res)) return;

    if (!hasOnlyAllowedKeys(req.body, ['sender', 'subject', 'body'])) {
      return res.status(400).json({
        error: 'Request contains unsupported fields.',
      });
    }

    const {
      sender = '',
      subject = '',
      body = '',
    } = req.body;

    if (
      typeof sender !== 'string' ||
      typeof subject !== 'string' ||
      typeof body !== 'string'
    ) {
      return res.status(400).json({
        error: 'Fields "sender", "subject", and "body" must be strings.',
      });
    }

    const trimmedSender = sanitizeText(sender);
    const trimmedSubject = sanitizeText(subject);
    const trimmedBody = sanitizeText(body);

    if (!trimmedSender && !trimmedSubject && !trimmedBody) {
      return res.status(400).json({
        error: 'Please provide at least a sender, subject, or email body.',
      });
    }

    if (trimmedSender.length > MAX_SENDER_LENGTH) {
      return res.status(400).json({
        error: `Sender must be ${MAX_SENDER_LENGTH} characters or fewer.`,
      });
    }

    if (trimmedSubject.length > MAX_SUBJECT_LENGTH) {
      return res.status(400).json({
        error: `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.`,
      });
    }

    if (trimmedBody.length > MAX_EMAIL_BODY_LENGTH) {
      return res.status(400).json({
        error: `Email body must be ${MAX_EMAIL_BODY_LENGTH} characters or fewer.`,
      });
    }

    const result = analyzeEmail({
      sender: trimmedSender,
      subject: trimmedSubject,
      body: trimmedBody,
    });

    await Analysis.create({
      type: 'email',
      input: {
        sender: trimmedSender,
        subject: trimmedSubject,
        body: trimmedBody,
      },
      score: result.score,
      riskLevel: result.riskLevel,
      triggeredRules: result.triggeredRules,
      recommendations: result.recommendations,
      disclaimer: result.disclaimer,
    });

    return res.json(result);
  } catch (error) {
    console.error('Email analysis error:', error);

    return res.status(500).json({
      error: 'Unable to save email analysis.',
    });
  }
});

// Analysis History API - pagination, search and filters
app.get('/api/analyses', async (req, res) => {
  try {
    if (['page', 'limit', 'search', 'type', 'riskLevel'].some(
      (key) => req.query[key] !== undefined && typeof req.query[key] !== 'string'
    )) {
      return res.status(400).json({
        error: 'Invalid query parameter format.',
      });
    }

    const requestedPage = Number.parseInt(req.query.page, 10) || 1;
    const page = Math.min(1000000, Math.max(1, requestedPage));

    const limit = Math.min(
      50,
      Math.max(
        1,
        Number.parseInt(req.query.limit, 10) || 10
      )
    );

    const search = sanitizeText(String(req.query.search || ''));
    const type = String(req.query.type || '').trim().toLowerCase();
    const riskLevel = String(req.query.riskLevel || '').trim();

    if (search.length > 100) {
      return res.status(400).json({
        error: 'Search must be 100 characters or fewer.',
      });
    }

    if (type && !['email', 'url'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid analysis type.',
      });
    }

    if (riskLevel && !['Low', 'Medium', 'High'].includes(riskLevel)) {
      return res.status(400).json({
        error: 'Invalid risk level.',
      });
    }

    const filter = {};

    if (type) {
      filter.type = type;
    }

    if (riskLevel) {
      filter.riskLevel = riskLevel;
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      const searchRegex = new RegExp(escapedSearch, 'i');

      filter.$or = [
        { 'input.url': searchRegex },
        { 'input.sender': searchRegex },
        { 'input.subject': searchRegex },
      ];
    }

    const skip = (page - 1) * limit;

    const [analyses, totalRecords] = await Promise.all([
      Analysis.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select(
          'type input.url input.sender input.subject score riskLevel createdAt'
        )
        .lean(),

      Analysis.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalRecords / limit);

    return res.json({
      analyses,
      pagination: {
        currentPage: page,
        limit,
        totalRecords,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });

  } catch (error) {
    console.error('Analysis history fetch error:', error);

    return res.status(500).json({
      error: 'Unable to load analysis history.',
    });
  }
});

// Get complete details of one saved analysis
app.get('/api/analyses/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid analysis ID.',
      });
    }

    const analysis = await Analysis.findById(id).lean();

    if (!analysis) {
      return res.status(404).json({
        error: 'Analysis record not found.',
      });
    }

    return res.json({ analysis });
  } catch (error) {
    console.error('Analysis details fetch error:', error);

    return res.status(500).json({
      error: 'Unable to load analysis details.',
    });
  }
});

// Dashboard Statistics API
app.get('/api/statistics', async (req, res) => {
  try {
    const [
      totalAnalyses,
      highRisk,
      mediumRisk,
      lowRisk,
      emailAnalyses,
      urlAnalyses,
    ] = await Promise.all([
      Analysis.countDocuments({}),
      Analysis.countDocuments({ riskLevel: 'High' }),
      Analysis.countDocuments({ riskLevel: 'Medium' }),
      Analysis.countDocuments({ riskLevel: 'Low' }),
      Analysis.countDocuments({ type: 'email' }),
      Analysis.countDocuments({ type: 'url' }),
    ]);

    return res.json({
      totalAnalyses,
      highRisk,
      mediumRisk,
      lowRisk,
      emailAnalyses,
      urlAnalyses,
      riskDistribution: {
        High: highRisk,
        Medium: mediumRisk,
        Low: lowRisk,
      },
    });
  } catch (error) {
    console.error('Dashboard statistics error:', error);

    return res.status(500).json({
      error: 'Unable to load dashboard statistics.',
    });
  }
});

// Delete Analysis API
app.delete('/api/analyses/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        error: 'Invalid analysis ID.',
      });
    }

    const deletedAnalysis = await Analysis.findByIdAndDelete(id);

    if (!deletedAnalysis) {
      return res.status(404).json({
        error: 'Analysis record not found.',
      });
    }

    return res.json({
      success: true,
      message: 'Analysis deleted successfully.',
      deletedId: id,
    });

  } catch (error) {
    console.error('Analysis deletion error:', error);

    return res.status(500).json({
      error: 'Unable to delete analysis.',
    });
  }
});

// Clean JSON 404 for unknown API routes
app.use('/api', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found.',
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      error: `Request payload exceeds the ${MAX_BODY_SIZE} limit.`,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON in request body.',
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON in request body.',
    });
  }

  console.error('Unhandled server error:', err);

  return res.status(500).json({
    error: 'An unexpected server error occurred. Please try again later.',
  });
});

// Start server after MongoDB connection
async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error(
        'MONGODB_URI is missing. Add it to your .env file.'
      );
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log('MongoDB connected successfully!');

    app.listen(PORT, () => {
      console.log(
        `PhishGuard running at http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error('Server startup failed:', error.message);
    process.exit(1);
  }
}

startServer();