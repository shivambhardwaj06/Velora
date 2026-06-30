const MATCH_THRESHOLD = 0.6;

const normalize = (text = "") => {
    return text
        .toLowerCase()
        .replace(/[(),-]/g, "")
        .replace(/gaming/g, "")
        .replace(/laptop/g, "")
        .replace(/notebook/g, "")
        .replace(/\s+/g, " ")
        .trim();
};

const getMatchScore = (aiName, shoppingName) => {

    const aiWords = normalize(aiName).split(" ");
    const shoppingWords = normalize(shoppingName).split(" ");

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

    return Number(
        price
            .replace(/[₹,]/g, "")
    );

};

export const matchProducts = (aiProducts, shoppingProducts) => {

    return aiProducts.map((aiProduct) => {

        const sellers = shoppingProducts

            .map((shoppingProduct) => {

                const score = getMatchScore(
                    aiProduct.name,
                    shoppingProduct.name
                );

                return {
                    ...shoppingProduct,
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