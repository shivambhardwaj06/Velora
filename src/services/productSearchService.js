// Heart of Our Application
    const SERP_API_KEY= import.meta.env.VITE_SERP_API_KEY;

export const searchProducts = async (searchQuery) => {
    const url = 
    `https://serpapi.com/.search.json`+
    `?engine=google_shopping)` +
    `&gl=in`+
    `&hl=en`+
    `&q=${encodedURIComponent(searchQuery)}` + // whenever we insert user input into a url we use encodeURIComponent()
    `&api_key=${SERP_API_KEY}`;
    //make the request
    const response = await fetch(url); 
    if(!response.ok){
      throw new Error(`Failed to fetch shopping products with status ${response.status}`);
    }
    const data = await response.json();
    const shoppingResults = data.shopping_results || [];
    // mapping the default data according to us
    const products = shoppingResults.map((product) => ({
    name: product.title,

    image: product.thumbnail,

    price: product.price,

    rating: product.rating,

    reviews: product.reviews,

    seller: product.source,

    link: product.link
}));
return products;

};