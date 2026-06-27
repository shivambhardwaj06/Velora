import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  import.meta.env.VITE_GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

export const discoverProducts = async (searchQuery) => {
  const prompt = `
You are a technology buying advisor.

Find the 5 best products matching:

${searchQuery}

Return ONLY valid JSON.

[
  {
    "name":"",
    "price":"",
    "reason":"",
    "buyLink":""
  }
]

Rules:
- Return exactly 5 products
- No markdown
- No explanation outside JSON
`;

  const result = await model.generateContent(prompt);

  return result.response.text();
};