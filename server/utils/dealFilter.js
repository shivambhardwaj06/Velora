import crypto from "crypto";

export const TRUSTED_PLATFORM_RULES = [
    { name: "Flipkart", keywords: ["flipkart"], domains: ["flipkart.com"] },
    { name: "Amazon.in", keywords: ["amazon"], domains: ["amazon.in", "amazon.com"] },
    { name: "Meesho", keywords: ["meesho"], domains: ["meesho.com"] },
    { name: "Croma", keywords: ["croma"], domains: ["croma.com"] },
    { name: "Reliance Digital", keywords: ["reliance digital", "reliancedigital"], domains: ["reliancedigital.in"] },
    { name: "Vijay Sales", keywords: ["vijay sales", "vijaysales"], domains: ["vijaysales.com"] },
    { name: "Tata CLiQ", keywords: ["tata cliq", "tatacliq"], domains: ["tatacliq.com"] },
    { name: "JioMart", keywords: ["jiomart", "jio mart"], domains: ["jiomart.com"] }
];

const CATEGORY_RULES = [
    {
        category: "Laptops",
        patterns: [/\blaptop\b/i, /\bmacbook\b/i, /\bnotebook\b/i, /\bchromebook\b/i, /\bultrabook\b/i]
    },
    {
        category: "Smartphones",
        patterns: [/\bsmartphone\b/i, /\biphone\b/i, /\bmobile phone\b/i, /\b5g phone\b/i, /\boneplus\b/i, /\bpixel\b/i, /\bgalaxy s\d/i, /\bgalaxy m\d/i, /\bgalaxy a\d/i, /\bredmi\b/i, /\brealme\b/i]
    },
    {
        category: "Audio",
        patterns: [/\bearbuds\b/i, /\bearphones\b/i, /\bheadphones\b/i, /\bheadset\b/i, /\bairpods\b/i, /\bspeaker\b/i, /\bsoundbar\b/i, /\btws\b/i, /\bneckband\b/i]
    },
    {
        category: "Smartwatches",
        patterns: [/\bsmartwatch\b/i, /\bsmart watch\b/i, /\bfitness band\b/i, /\bfitness tracker\b/i, /\bapple watch\b/i, /\bgalaxy watch\b/i]
    },
    {
        category: "Tablets",
        patterns: [/\btablet\b/i, /\bipad\b/i, /\bkindle\b/i, /\bgalaxy tab\b/i]
    },
    {
        category: "TV & Monitors",
        patterns: [/\bsmart tv\b/i, /\boled tv\b/i, /\bqled\b/i, /\bled tv\b/i, /\bmonitor\b/i, /\bprojector\b/i, /\bfire tv\b/i]
    },
    {
        category: "Cameras & Gaming",
        patterns: [/\bcamera\b/i, /\bdslr\b/i, /\bmirrorless\b/i, /\bgopro\b/i, /\bdrone\b/i, /\bplaystation\b/i, /\bps5\b/i, /\bxbox\b/i, /\bnintendo\b/i, /\bgaming console\b/i]
    },
    {
        category: "Electronics",
        patterns: [/\bpower bank\b/i, /\bpowerbank\b/i, /\bssd\b/i, /\brouter\b/i, /\bprinter\b/i, /\bkeyboard\b/i, /\bmouse\b/i, /\bwebcam\b/i, /\btrimmer\b/i, /\bgaming\b/i]
    }
];

const NON_ELECTRONICS_PATTERNS = [
    /\bback cover\b/i,
    /\bphone cover\b/i,
    /\bcase cover\b/i,
    /\btempered glass\b/i,
    /\bscreen guard\b/i,
    /\bscreen protector\b/i,
    /\bsticker\b/i,
    /\bskin\b/i,
    /\bpouch\b/i,
    /\bsleeve\b/i,
    /\bbackpack\b/i,
    /\bt-shirt\b/i,
    /\bshirt\b/i,
    /\bshoes\b/i,
    /\bkurti\b/i,
    /\bsaree\b/i,
    /\bjeans\b/i,
    /\bperfume\b/i,
    /\blipstick\b/i,
    /\bbook\b/i,
    /\bstand only\b/i,
    /\bstrap only\b/i,
    /\bwatch strap\b/i
];

export const parseNumericPrice = (value) => {
    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }
    if (!value) return null;
    const cleaned = String(value).replace(/,/g, "");
    const match = cleaned.match(/\d+(\.\d+)?/);
    if (!match) return null;
    const parsed = Number(match[0]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getHostname = (url = "") => {
    try {
        return new URL(url).hostname.toLowerCase();
    } catch {
        return "";
    }
};

/**
 * Matches only trusted Indian e-commerce / electronics platforms.
 * Returns canonical platform name or null.
 */
export const matchTrustedPlatform = (source = "", link = "") => {
    const normalizedSource = String(source).trim().toLowerCase();
    const hostname = getHostname(link);

    for (const rule of TRUSTED_PLATFORM_RULES) {
        const sourceMatched = rule.keywords.some((kw) => normalizedSource.includes(kw));
        const domainMatched = rule.domains.some(
            (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
        );

        if (sourceMatched || domainMatched) {
            return rule.name;
        }
    }

    return null;
};

/**
 * Verifies the product is an actual electronics device (not apparel or cheap case/guard clutter)
 * and returns its normalized electronics category, or null if excluded.
 */
export const classifyElectronicsCategory = (title = "") => {
    const cleanTitle = String(title).trim();
    if (!cleanTitle) return null;

    if (NON_ELECTRONICS_PATTERNS.some((pattern) => pattern.test(cleanTitle))) {
        return null;
    }

    for (const rule of CATEGORY_RULES) {
        if (rule.patterns.some((pattern) => pattern.test(cleanTitle))) {
            return rule.category;
        }
    }

    return null;
};

/**
 * Extracts discount % from price difference or promotional badges/extensions.
 */
export const extractDiscountInfo = (shoppingProduct, extractedPrice, extractedOriginalPrice) => {
    const hints = [
        shoppingProduct.tag,
        shoppingProduct.badge,
        ...(Array.isArray(shoppingProduct.extensions) ? shoppingProduct.extensions : [])
    ]
        .filter(Boolean)
        .map((item) => String(item).trim());

    let discountPercent = 0;

    if (
        extractedOriginalPrice &&
        extractedPrice &&
        extractedOriginalPrice > extractedPrice
    ) {
        discountPercent = Math.round(
            ((extractedOriginalPrice - extractedPrice) / extractedOriginalPrice) * 100
        );
    }

    if (discountPercent <= 0) {
        for (const hint of hints) {
            const pctMatch = hint.match(/(\d{1,2})\s*%\s*off/i) || hint.match(/save\s*(\d{1,2})\s*%/i);
            if (pctMatch) {
                discountPercent = Number(pctMatch[1]);
                break;
            }
        }
    }

    const savings =
        extractedOriginalPrice && extractedPrice && extractedOriginalPrice > extractedPrice
            ? Math.round(extractedOriginalPrice - extractedPrice)
            : 0;

    const dealTag =
        hints.find((h) => /off|sale|deal|save|drop/i.test(h)) ||
        (discountPercent > 0 ? `${discountPercent}% OFF` : "Top Electronics Deal");

    return {
        discountPercent,
        savings,
        dealTag,
        hints
    };
};

/**
 * Determines when the fetched deal offer expires.
 * Uses textual hints if provided by SerpAPI, otherwise defaults to DEAL_TTL_HOURS.
 */
export const computeDiscountExpiry = (hints = [], defaultTtlHours = 24) => {
    const now = Date.now();
    const combined = hints.join(" ").toLowerCase();

    let expiresAtMs = now + defaultTtlHours * 60 * 60 * 1000;

    if (/\btoday only\b|\bends today\b|\bdeal of the day\b/i.test(combined)) {
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);
        expiresAtMs = endOfDay.getTime();
    } else {
        const hoursMatch = combined.match(/ends in\s*(\d+)\s*h/i);
        if (hoursMatch) {
            const hrs = Math.max(1, Math.min(72, Number(hoursMatch[1])));
            expiresAtMs = now + hrs * 60 * 60 * 1000;
        }
    }

    return {
        discountExpiresAt: new Date(expiresAtMs).toISOString(),
        discountExpiresAtMs: expiresAtMs
    };
};

export const buildDealId = (platform, title) => {
    const raw = `${platform.toLowerCase()}::${title.toLowerCase().replace(/\s+/g, " ").trim()}`;
    return crypto.createHash("sha1").update(raw).digest("hex").slice(0, 20);
};
