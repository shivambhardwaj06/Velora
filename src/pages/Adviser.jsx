import React, { useEffect } from 'react'
import { useState } from 'react'
import { auth } from '../firebase/firebase';
import Navbar from '../components/Navbar'
import { extractRequirements } from "../services/geminiService";
import { discoverProducts } from "../services/productDiscoveryService";
import { buildSearchQuery } from "../services/searchQueryService";
import { consumeUsage, checkUsage } from '../services/usageService';
import { getRecommendations } from '../services/advisorService';
export const Adviser = () => {
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [allowed, setAllowed] = useState(true);
    const [requirements, setRequirements] = useState(null);
    const [products, setProducts] = useState([]);
    useEffect(() => {
        const fetchlimit = async () => {
            try {
                const user = auth.currentUser;
                if (!user) return;
                const allowed = await checkUsage(user.uid);
                setAllowed(allowed);
            } catch (error) {
                console.error("Error fetching user:", error);
            }
        }
        fetchlimit();

    }, []);
    const handleSubmit = async () => {
        try {

            const user = auth.currentUser;
            if (!user) {
                alert("Please login first");
                return;
            }
            setLoading(true);

            const allowed = await checkUsage(user.uid);

            if (!allowed) {
                setAllowed(false);
                alert("You've reached today's limit.");

                return;
            }
            await consumeUsage(user.uid);
            const remaining = await checkUsage(user.uid);
            setAllowed(remaining);


            const data = await getRecommendations(query);
            setRequirements(data.requirements);
            setSearchQuery(data.searchQuery);
            setProducts(data.products);
        } catch (err) {
            console.error("Failed:", err);
        } finally {
            setLoading(false);
        }
    };
    return (

        <>
            <div className="min-h-screen bg-gradient-to-br from-[#f5f7fa] from-0% to-[#eef2f3] to-100% flex flex-col ">

                <Navbar />
                <div className="flex-1 flex justify-center items-center">
                    <div className="self-center min-h-[350px] flex w-[90vw] md:w-3/4 text-center flex border rounded-3xl md:p-12 shadow-xl border-gray-100  bg-white/80 backdrop-blur-md flex-col justify-center items-center gap-4 ">
                        <h1>Tech Advisor AI</h1>

                        <p className="text-center text-gray-500 mb-8">
                            Describe what you're looking for and let AI find the best device.
                        </p>
                        {!allowed && <div><p className='text-red-400 '>OOPS! , Your today limit is reached     </p><p className='text-green-500'>Comeback Tommorrow</p>
                        </div>}

                        {allowed && <><textarea
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Example: I am a B.Tech CSE student. Need a laptop for React, Data Science and some gaming. Budget ₹70,000."
                            className="w-2/3 h-[100px] text-center  border rounded-xl  resize-none" /><button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="mt-4 w-1/3 bg-black text-white py-3 rounded-xl"
                            >
                                {loading
                                    ? "Finding Products..."
                                    : "Find Recommendations"}
                            </button></>}
                        {requirements && (
                            <pre className="hidden mt-6 w-2/3 bg-slate-100  p-4 rounded-xl text-left overflow-auto">
                                {JSON.stringify(requirements, null, 2)}
                            </pre>
                        )}
                        {searchQuery && (
                            <div className="hidden mt-4 p-4 bg-blue-50 rounded-xl">
                                <p className="font-semibold">Generated Search Query:</p>
                                <p>{searchQuery}</p>
                            </div>
                        )}
                        {products.length > 0 && (
                            <div className="w-2/3 flex flex-col gap-4 mt-6">
                                {products.map((product, index) => (
                                    <div
                                        key={index}
                                        className="bg-white border rounded-2xl p-6 shadow-md"
                                    >
                                        <h2 className="text-xl font-bold">
                                            {product.name}
                                        </h2>

                                        <p className="text-green-600 font-semibold">
                                            {product.price}
                                        </p>

                                        <p className="text-gray-600 mt-2">
                                            {product.reason}
                                        </p>

                                        <a
                                            href={product.buyLink}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-block mt-3 text-blue-600"
                                        >
                                            View Product
                                        </a>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
