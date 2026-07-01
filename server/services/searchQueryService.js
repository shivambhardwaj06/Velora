export const buildSearchQuery = (requirements = {}) => {

    const queryParts = [];

    if (requirements.category) {
        queryParts.push(requirements.category);
    } else {
        queryParts.push("electronics");
    }

    if (requirements.budget) {
        queryParts.push(`under ₹${requirements.budget}`);
    }

    return queryParts.join(" ");
};