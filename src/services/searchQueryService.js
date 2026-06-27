export const buildSearchQuery = (requirements) => {
  const { category, budget, useCases } = requirements;

  return `
    best ${category}
    under ${budget}
    for ${useCases.join(" ")}
    india
  `
    .replace(/\s+/g, " ")
    .trim();
};