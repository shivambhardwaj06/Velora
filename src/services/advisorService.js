import { extractRequirements } from "./geminiService";
import { buildSearchQuery } from "./searchQueryService";
import { discoverProducts } from "./productDiscoveryService";
import { searchProducts } from "./productSearchService";
import { matchProducts } from "../utils/matchProducts";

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
    const aiProducts = JSON.parse(cleanedProducts);

    //Step 8
    const shoppingProducts = await searchProducts(searchQuery);


    const finalProducts = matchProducts(
    aiProducts,
    shoppingProducts
);

return {
    requirements,
    searchQuery,
    products: finalProducts
};
};