const MATCH_THRESHOLD = 0.6;

const normalizeSpecs = (text) => {
    return text.toLowerCase()
        .replace(/[-]/g, "")
        .replace(/\s+/g, "")
        .replace(/gbram/g, "gb")
        .replace(/gbssd/g, "gb");
};

const isSpecsMismatch = (aiName, shoppingName) => {
    const aiSpec = normalizeSpecs(aiName);
    const shopSpec = normalizeSpecs(shoppingName);

    // 1. CPU Brand check: Intel vs AMD
    const aiHasIntel = aiSpec.includes("intel") || aiSpec.includes("corei") || aiSpec.includes("celeron");
    const aiHasAmd = aiSpec.includes("amd") || aiSpec.includes("ryzen");
    const shopHasIntel = shopSpec.includes("intel") || shopSpec.includes("corei") || shopSpec.includes("celeron");
    const shopHasAmd = shopSpec.includes("amd") || shopSpec.includes("ryzen");

    if (aiHasIntel && shopHasAmd) return true;
    if (aiHasAmd && shopHasIntel) return true;

    // 2. CPU Tier check
    const tiers = ["i3", "i5", "i7", "celeron", "ryzen3", "ryzen5", "ryzen7"];
    for (const tier of tiers) {
        if (aiSpec.includes(tier)) {
            for (const otherTier of tiers) {
                if (otherTier !== tier && shopSpec.includes(otherTier)) {
                    return true;
                }
            }
        }
    }

    // 3. RAM check
    const rams = ["4gb", "8gb", "16gb", "32gb"];
    for (const ram of rams) {
        if (aiSpec.includes(ram)) {
            for (const otherRam of rams) {
                if (otherRam !== ram && shopSpec.includes(otherRam)) {
                    return true;
                }
            }
        }
    }

    // 4. Storage check
    const storages = ["256gb", "512gb", "1tb", "1024gb"];
    for (const storage of storages) {
        const checkVal = storage === "1024gb" ? "1tb" : storage;
        if (aiSpec.includes(storage)) {
            for (const otherStorage of storages) {
                const otherVal = otherStorage === "1024gb" ? "1tb" : otherStorage;
                if (otherVal !== checkVal && shopSpec.includes(otherStorage)) {
                    return true;
                }
            }
        }
    }

    return false;
};

const normalize = (text = "") => {
    return text
        .toLowerCase()
        .replace(/[(),]/g, "")
        .replace(/[-]/g, " ")
        .replace(/gaming/g, "")
        .replace(/laptop/g, "")
        .replace(/notebook/g, "")
        .replace(/\s+/g, " ")
        .trim();
};

const getMatchScore = (aiName, shoppingName) => {
    if (!aiName || !shoppingName) return 0;
    
    // Extract core name (before any parenthesis, brackets, or hyphens)
    const coreAiName = aiName.split("(")[0].split("[")[0].split("-")[0].trim();
    
    const aiWords = normalize(coreAiName).split(" ").filter(w => w.length > 0);
    const shoppingWords = normalize(shoppingName).split(" ").filter(w => w.length > 0);

    if (aiWords.length === 0) return 0;

    let matchedWords = 0;

    for (const word of aiWords) {
        if (shoppingWords.includes(word)) {
            matchedWords++;
        }
    }

    return matchedWords / aiWords.length;
};

const getPriceValue = (price) => {
    if (!price) return Number.MAX_SAFE_INTEGER;
    const cleaned = price.replace(/[^0-9.]/g, "");
    const val = Number(cleaned);
    return isNaN(val) ? Number.MAX_SAFE_INTEGER : val;
};

export const matchProducts = (aiProducts, shoppingProducts = []) => {
    if (!aiProducts || !Array.isArray(aiProducts)) return [];

    return aiProducts.map((aiProduct) => {
        const sellers = shoppingProducts
            .map((shoppingProduct) => {
                const title = shoppingProduct.title || "";
                
                // Specs mismatch check
                if (isSpecsMismatch(aiProduct.name, title)) {
                    return { score: 0 };
                }

                const score = getMatchScore(aiProduct.name, title);

                return {
                    seller: shoppingProduct.source || shoppingProduct.merchant || "Retailer",
                    image: shoppingProduct.thumbnail || "",
                    price: shoppingProduct.price || "Contact Seller",
                    rating: shoppingProduct.rating || null,
                    reviews: shoppingProduct.reviews || null,
                    link: shoppingProduct.link || shoppingProduct.product_link || "#",
                    score
                };
            })
            .filter(product => product.score >= MATCH_THRESHOLD)
            .sort((a, b) => {
                if (b.score !== a.score) {
                    return b.score - a.score;
                }
                return getPriceValue(a.price) - getPriceValue(b.price);
            });

        return {
            ...aiProduct,
            sellers
        };
    });
};