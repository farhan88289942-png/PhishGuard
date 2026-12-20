
const MAX_URL_LENGTH = 4096;
const MAX_SENDER_LENGTH = 320;
const MAX_SUBJECT_LENGTH = 500;
const MAX_EMAIL_BODY_LENGTH = 50000;

// Remove unwanted control characters and normalize text
export function sanitizeText(value) {
    return value
        .normalize("NFC")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
        .trim();
}

// Validate URL input
export function validateUrl(url) {
    if (typeof url !== "string") {
        return { valid: false, message: 'Field "url" must be a string.' };
    }

    const sanitized = sanitizeText(url);

    if (!sanitized) {
        return { valid: false, message: "URL cannot be empty." };
    }

    if (sanitized.length > MAX_URL_LENGTH) {
        return {
            valid: false,
            message: `URL must be ${MAX_URL_LENGTH} characters or fewer.`
        };
    }

    return { valid: true, sanitized };
}

// Validate email input fields
export function validateEmailInput({ sender = "", subject = "", body = {} } = {}) {
    if (
        typeof sender !== "string" ||
        typeof subject !== "string" ||
        typeof body !== "string"
    ) {
        return {
            valid: false,
            message: 'Fields "sender", "subject", and "body" must be strings.'
        };
    }

    const cleanedSender = sanitizeText(sender);
    const cleanedSubject = sanitizeText(subject);
    const cleanedBody = sanitizeText(body);

    if (!cleanedSender && !cleanedSubject && !cleanedBody) {
        return {
            valid: false,
            message: "Please provide at least a sender, subject, or email body."
        };
    }

    if (cleanedSender.length > MAX_SENDER_LENGTH) {
        return {
            valid: false,
            message: `Sender must be ${MAX_SENDER_LENGTH} characters or fewer.`
        };
    }

    if (cleanedSubject.length > MAX_SUBJECT_LENGTH) {
        return {
            valid: false,
            message: `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.`
        };
    }

    if (cleanedBody.length > MAX_EMAIL_BODY_LENGTH) {
        return {
            valid: false,
            message: `Email body must be ${MAX_EMAIL_BODY_LENGTH} characters or fewer.`
        };
    }

    return {
        valid: true,
        sanitized: {
            sender: cleanedSender,
            subject: cleanedSubject,
            body: cleanedBody
        }
    };
}
