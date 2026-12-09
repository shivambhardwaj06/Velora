import { getActiveElectronicsDeals, syncRealtimeDeals } from "../services/dealsService.js";
import { TRUSTED_PLATFORM_RULES } from "../utils/dealFilter.js";

const MANUAL_REFRESH_COOLDOWN_MS = 5 * 60 * 1000;
let lastManualRefreshMs = 0;

export const getDealsController = async (req, res) => {
    try {
        const { category = "", platform = "" } = req.query;
        const deals = await getActiveElectronicsDeals({ category, platform });

        return res.status(200).json({
            success: true,
            count: deals.length,
            trustedPlatforms: TRUSTED_PLATFORM_RULES.map((p) => p.name),
            data: deals
        });
    } catch (error) {
        console.error("[Deals Controller - GET]", error.message);
        return res.status(500).json({
            success: false,
            code: "DEALS_FETCH_FAILED",
            message: "Unable to load live electronics deals right now."
        });
    }
};

export const refreshDealsController = async (req, res) => {
    try {
        const now = Date.now();
        if (now - lastManualRefreshMs < MANUAL_REFRESH_COOLDOWN_MS) {
            const waitSeconds = Math.ceil(
                (MANUAL_REFRESH_COOLDOWN_MS - (now - lastManualRefreshMs)) / 1000
            );
            const cachedDeals = await getActiveElectronicsDeals();
            return res.status(200).json({
                success: true,
                cached: true,
                message: `Deals were refreshed recently. Returning latest cached deals (next live refresh in ${waitSeconds}s).`,
                count: cachedDeals.length,
                data: cachedDeals
            });
        }

        const freshDeals = await syncRealtimeDeals();
        lastManualRefreshMs = Date.now();

        return res.status(200).json({
            success: true,
            cached: false,
            count: freshDeals.length,
            trustedPlatforms: TRUSTED_PLATFORM_RULES.map((p) => p.name),
            data: freshDeals
        });
    } catch (error) {
        console.error("[Deals Controller - REFRESH]", error.message);
        return res.status(500).json({
            success: false,
            code: "DEALS_REFRESH_FAILED",
            message: "Failed to refresh real-time deals from trusted platforms."
        });
    }
};
