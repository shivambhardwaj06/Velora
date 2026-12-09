import axios from "axios";
import { adminDb } from "../config/firebaseAdmin.js";
import {
    buildDealId,
    classifyElectronicsCategory,
    computeDiscountExpiry,
    extractDiscountInfo,
    matchTrustedPlatform,
    parseNumericPrice
} from "../utils/dealFilter.js";

const DEALS_COLLECTION = "deals";
const DEAL_TTL_HOURS = 24;
const CACHE_FRESHNESS_MS = 6 * 60 * 60 * 1000; // Refresh automatically if cache > 6h old
const MAX_DEALS_RETURNED = 16;

const DEAL_SEARCH_QUERIES = [
    "best electronics deals discount offer India",
    "laptops headphones smartwatch discount deal India",
    "smartphones tablets smart tv sale offer India"
];

const fetchGoogleShoppingDeals = async (query) => {
    if (!process.env.SERP_API_KEY) {
        throw new Error("SERP_API_KEY is not configured in server environment.");
    }

    const response = await axios.get("https://serpapi.com/search.json", {
        timeout: 10000,
        params: {
            engine: "google_shopping",
            q: query,
            gl: "in",
            hl: "en",
            num: 40,
            api_key: process.env.SERP_API_KEY
        }
    });

    return response.data?.shopping_results || [];
};

const normalizeShoppingDeal = (item) => {
    const title = item.title?.trim();
    const productLink = item.product_link || item.link || "";
    const rawSource = item.source || item.merchant || "";

    if (!title || !productLink) return null;

    const platform = matchTrustedPlatform(rawSource, productLink);
    if (!platform) return null;

    const category = classifyElectronicsCategory(title);
    if (!category) return null;

    const extractedPrice = parseNumericPrice(item.extracted_price ?? item.price);
    if (!extractedPrice) return null;

    const extractedOriginalPrice = parseNumericPrice(
        item.extracted_old_price ?? item.old_price
    );

    const { discountPercent, savings, dealTag, hints } = extractDiscountInfo(
        item,
        extractedPrice,
        extractedOriginalPrice
    );

    const { discountExpiresAt, discountExpiresAtMs } = computeDiscountExpiry(
        hints,
        DEAL_TTL_HOURS
    );

    const nowIso = new Date().toISOString();

    return {
        id: buildDealId(platform, title),
        name: title,
        category,
        platform,
        rawSource: rawSource || platform,
        price: item.price || `₹${extractedPrice.toLocaleString("en-IN")}`,
        extractedPrice,
        originalPrice:
            extractedOriginalPrice && extractedOriginalPrice > extractedPrice
                ? item.old_price || `₹${extractedOriginalPrice.toLocaleString("en-IN")}`
                : null,
        extractedOriginalPrice:
            extractedOriginalPrice && extractedOriginalPrice > extractedPrice
                ? extractedOriginalPrice
                : null,
        discountPercent,
        savings,
        dealTag,
        discountExpiresAt,
        discountExpiresAtMs,
        rating: typeof item.rating === "number" ? item.rating : Number(item.rating) || null,
        reviews: typeof item.reviews === "number" ? item.reviews : Number(item.reviews) || null,
        img: item.thumbnail || "",
        productLink,
        delivery: item.delivery || null,
        isTrustedPlatform: true,
        isElectronics: true,
        fetchedAt: nowIso,
        fetchedAtMs: Date.now(),
        updatedAt: nowIso
    };
};

const sortDeals = (deals) => {
    return [...deals].sort((a, b) => {
        if (b.discountPercent !== a.discountPercent) {
            return b.discountPercent - a.discountPercent;
        }
        const ratingDiff = (b.rating || 0) - (a.rating || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return (b.reviews || 0) - (a.reviews || 0);
    });
};

/**
 * Fetches live electronics deals from SerpAPI, filters for trusted platforms only,
 * purges expired Firestore deals, and persists top deals into Firestore.
 */
export const syncRealtimeDeals = async () => {
    const settled = await Promise.allSettled(
        DEAL_SEARCH_QUERIES.map((q) => fetchGoogleShoppingDeals(q))
    );

    const rawResults = settled.flatMap((res) =>
        res.status === "fulfilled" ? res.value : []
    );

    if (rawResults.length === 0) {
        const firstFailure = settled.find((res) => res.status === "rejected");
        if (firstFailure) {
            throw firstFailure.reason;
        }
    }

    const dedupedMap = new Map();
    for (const rawItem of rawResults) {
        const normalized = normalizeShoppingDeal(rawItem);
        if (!normalized) continue;

        const existing = dedupedMap.get(normalized.id);
        if (!existing || normalized.discountPercent > existing.discountPercent) {
            dedupedMap.set(normalized.id, normalized);
        }
    }

    const sortedDeals = sortDeals(Array.from(dedupedMap.values())).slice(
        0,
        MAX_DEALS_RETURNED
    );

    // Purge expired deals and store fresh deals in Firestore
    const collectionRef = adminDb.collection(DEALS_COLLECTION);
    const snapshot = await collectionRef.get();
    const now = Date.now();
    const batch = adminDb.batch();

    snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.discountExpiresAtMs || data.discountExpiresAtMs <= now) {
            batch.delete(docSnap.ref);
        }
    });

    for (const deal of sortedDeals) {
        const docRef = collectionRef.doc(deal.id);
        batch.set(docRef, deal, { merge: true });
    }

    await batch.commit();

    return sortedDeals;
};

/**
 * Reads active (non-expired) electronics deals from Firestore.
 * Automatically triggers a real-time sync if Firestore has no active deals or cache is stale.
 */
export const getActiveElectronicsDeals = async ({ category = "", platform = "" } = {}) => {
    const now = Date.now();
    const snapshot = await adminDb.collection(DEALS_COLLECTION).get();

    const activeDeals = [];
    const expiredRefs = [];
    let newestFetchMs = 0;

    snapshot.forEach((docSnap) => {
        const deal = docSnap.data();
        if (deal.discountExpiresAtMs && deal.discountExpiresAtMs > now) {
            activeDeals.push(deal);
            if ((deal.fetchedAtMs || 0) > newestFetchMs) {
                newestFetchMs = deal.fetchedAtMs || 0;
            }
        } else {
            expiredRefs.push(docSnap.ref);
        }
    });

    if (expiredRefs.length > 0) {
        const cleanupBatch = adminDb.batch();
        expiredRefs.forEach((ref) => cleanupBatch.delete(ref));
        await cleanupBatch.commit();
    }

    const isStale = activeDeals.length === 0 || now - newestFetchMs > CACHE_FRESHNESS_MS;
    let dealsPool = activeDeals;

    if (isStale) {
        try {
            const freshDeals = await syncRealtimeDeals();
            if (freshDeals.length > 0) {
                dealsPool = freshDeals;
            }
        } catch (error) {
            console.error("[Deals Sync]", error.message);
            if (dealsPool.length === 0) {
                throw error;
            }
        }
    }

    let filtered = sortDeals(dealsPool);

    if (category && category.toLowerCase() !== "all") {
        const targetCat = category.trim().toLowerCase();
        filtered = filtered.filter((d) => d.category?.toLowerCase() === targetCat);
    }

    if (platform && platform.toLowerCase() !== "all") {
        const targetPlatform = platform.trim().toLowerCase();
        filtered = filtered.filter((d) => d.platform?.toLowerCase() === targetPlatform);
    }

    return filtered;
};
