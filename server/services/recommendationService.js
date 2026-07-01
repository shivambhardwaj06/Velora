import { generateContent } from "./geminiService.js";

export const analyzeUserQuery = async (query) => {

    const prompt = `
You are an expert technology buying advisor specializing in consumer electronics available in India.

Your task is to analyze the user's query and recommend the five best products.

Return ONLY valid JSON.

{
  "requirements": {
    "category": "",
    "budget": 0,
    "useCases": [],
    "userType": ""
  },

  "recommendations": [

    {
      "recommendationRank": 1,

      "name": "",

      "reason": "",

      "bestFor": [],

      "pros": [],

      "cons": [],

      "avoidIf": "",

      "editorVerdict": "",

      "whyChosen": ""
    }

  ]
}

Rules:

1. Recommend EXACTLY five products.

2. Products must be real.

3. Products must currently exist.

4. Use official product names.

5. Do NOT invent model numbers.

6. recommendationRank starts from 1.

7. Rank products from best to worst.

8. Do NOT include prices.

9. Do NOT include ratings.

10. Do NOT include shopping links.

11. Do NOT include markdown.

12. "reason" should be 2-3 sentences.

13. "bestFor" should contain exactly 3 short points.

14. "pros" should contain exactly 3 short points.

15. "cons" should contain exactly 3 short points.

16. "avoidIf" should be one short sentence.

17. "editorVerdict" should be one concise sentence.

18. "whyChosen" should explain why this product is ranked above the remaining recommendations.

19. Return ONLY valid JSON.

User Query:

${query}
`;

    const response = await generateContent(prompt);

    const cleanedResponse = response.trim();

    // Find the bounds of the JSON object block
    const startIdx = cleanedResponse.indexOf("{");
    const endIdx = cleanedResponse.lastIndexOf("}");

    if (startIdx === -1 || endIdx === -1) {
        throw new Error("Invalid recommendation format returned by Gemini.");
    }

    const jsonString = cleanedResponse.substring(startIdx, endIdx + 1);
    const parsedData = JSON.parse(jsonString);

    // Ensure safe default structures
    if (!parsedData.requirements) {
        parsedData.requirements = {};
    }
    if (!parsedData.recommendations) {
        parsedData.recommendations = [];
    }

    return parsedData;

};