import axios from "axios";

export const searchProducts = async (query) => {

    const response = await axios.get(
        "https://serpapi.com/search.json",
        {
            params: {
                engine: "google_shopping",
                q: query,
                gl: "in",
                hl: "en",
                api_key: process.env.SERP_API_KEY
            }
        }
    );

    return response.data.shopping_results || [];

};