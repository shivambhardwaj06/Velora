import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(
  import.meta.env.VITE_GEMINI_API_KEY
);

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
});

export const discoverProducts = async (searchQuery) => {
  const prompt = `
You are an expert technology buying advisor.

Based on the user's requirements, recommend exactly five real products currently available in India.

Return ONLY valid JSON.

[
  {
    "name":"",
    "reason":""
  }
]

Rules:

- Use official product names.
- Return products that actually exist.
- Do not invent model names.
- Do not include prices.
- Do not include product links.
- Do not include ratings.
- Do not include markdown.
- Return exactly 5 products.
`;

  const result = await model.generateContent(prompt);

  return result.response.text();
};