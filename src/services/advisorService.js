import { extractRequirements } from "./geminiService";
import { buildSearchQuery } from "./searchQueryService";
import { discoverProducts } from "./productDiscoveryService";

export const getRecommendations = async (query) => {

    // Step 1
    const result = await extractRequirements(query);

    // Step 2
    const cleaned = result
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

    // Step 3
    const requirements = JSON.parse(cleaned);

    // Step 4
    const searchQuery = buildSearchQuery(requirements);

    // Step 5
    const rawProducts = await discoverProducts(searchQuery);

    // Step 6
    const cleanedProducts = rawProducts
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

    // Step 7
    const products = JSON.parse(cleanedProducts);

    return {
        requirements,
        searchQuery,
        products
    };
};