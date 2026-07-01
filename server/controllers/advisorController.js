import { getRecommendations } from "../services/advisorService.js";
import { getRemainingUsage } from "../services/usageService.js";

export const advisorController = async (req, res) => {

    try {

        const { query } = req.body;
        const { uid } = req.user;

        // Validate request
        if (!query || !query.trim()) {

            return res.status(400).json({
                success: false,
                message: "Query is required."
            });

        }

        const result = await getRecommendations(
            query,
            uid
        );

        const { statusCode, ...responseBody } = result;
        return res.status(statusCode).json(responseBody);

    }

    catch (error) {

        console.error(
            "[Advisor Controller]",
            error
        );
        return res.status(500).json({
            success: false,
            code: "INTERNAL_SERVER_ERROR",
            message: "Something went wrong while generating recommendations."
        });

    }

};

export const advisorUsageController = async (req, res) => {
    try {
        const { uid } = req.user;
        const remaining = await getRemainingUsage(uid);

        return res.status(200).json({
            success: true,
            data: {
                remaining
            }
        });
    } catch (error) {
        console.error("[Advisor Usage Controller]", error);
        return res.status(500).json({
            success: false,
            code: "INTERNAL_SERVER_ERROR",
            message: "Something went wrong while fetching remaining usage."
        });
    }
};