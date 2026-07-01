import { analyzeUserQuery } from "./recommendationService.js";
import { buildSearchQuery } from "./searchQueryService.js";
import { searchProducts } from "./serpService.js";
import { checkUsage, consumeUsage, getRemainingUsage } from "./usageService.js";
import { matchProducts } from "../utils/matchProducts.js";

export const getRecommendations = async (query, uid) => {

    // STEP 1 : Check Daily Usage Limit
    const allowed = await checkUsage(uid);

    if (!allowed) {

        return {
            success: false,
            statusCode: 429,
            code: "LIMIT_REACHED",
            message: "Daily recommendation limit reached."
        };

    }

    // STEP 2 : Ask Gemini
    const aiData = await analyzeUserQuery(query);

    // STEP 3 : Generate Shopping Query
    const searchQuery = buildSearchQuery(
        aiData.requirements
    );

    // STEP 4 : Fetch Shopping Results
    let shoppingProducts = [];

    try {

        shoppingProducts = await searchProducts(
            searchQuery
        );

    }
    catch (error) {

        console.error(
            "[SerpAPI]",
            error.message
        );

    }

    // STEP 5 : Match AI Products With Shopping Products
    const finalProducts = matchProducts(

        aiData.recommendations,

        shoppingProducts

    );

    // STEP 6 : Consume Usage
    await consumeUsage(uid);
    const remaining = await getRemainingUsage(uid);

    // STEP 7 : Return Response
    return {

        success: true,

        statusCode: 200,

        data: {

            requirements: aiData.requirements,

            searchQuery,

            products: finalProducts,

            remaining

        }

    };

};