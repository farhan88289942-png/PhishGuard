
const FREE_EMAIL_PROVIDERS = new Set([
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "icloud.com",
    "proton.me"
]);

const SUSPICIOUS_TLDS = new Set([
    "xyz", "top", "click", "buzz", "cam", "cfd", "icu"
]);

export function analyzeSenderSecurity(sender) {
    const triggeredRules = [];

    if (typeof sender !== "string" || !sender.trim()) {
        return {
            triggeredRules,
            warning: null
        };
    }

    const emailMatch = sender.match(
        /[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/
    );

    if (!emailMatch) {
        return {
            triggeredRules,
            warning: null
        };
    }

    const domain = emailMatch[1].toLowerCase();
    const tld = domain.split(".").pop();

    if (SUSPICIOUS_TLDS.has(tld)) {
        triggeredRules.push({
            name: "Unusual Sender Domain",
            reason: `Sender uses a domain with a potentially risky extension: .${tld}`
        });
    }

    if (FREE_EMAIL_PROVIDERS.has(domain)) {
        triggeredRules.push({
            name: "Free Email Provider",
            reason: "Sender uses a public email provider. This alone does not indicate phishing."
        });
    }

    if (/paypa1|amaz0n|micros0ft|g00gle|app1e/i.test(domain)) {
        triggeredRules.push({
            name: "Possible Brand Impersonation",
            reason: "Sender domain contains characters commonly used to imitate well-known brands."
        });
    }

    return {
        triggeredRules,
        warning: triggeredRules.length
            ? "Review the sender address carefully."
            : null
    };
}
