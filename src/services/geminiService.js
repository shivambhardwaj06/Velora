import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  import.meta.env.VITE_GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

export const extractRequirements = async (query) => {
  const prompt = `
Extract structured information from the user query.

Return ONLY valid JSON.

Fields:
{
  "category":"",
  "budget":0,
  "useCases":[],
  "userType":""
}

User Query:
${query}
`;

  const result = await model.generateContent(prompt);

  return result.response.text();
};