import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { auth } from "../firebase/firebase";
import api from "../services/api";
import "./Adviser.css";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export const Adviser = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [query, setQuery] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!user) {
            navigate("/login", { state: { from: "/ai_adviser" } });
        }
    }, [user, navigate]);

    const [requirements, setRequirements] = useState(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [products, setProducts] = useState([]);
    const [remainingLimit, setRemainingLimit] = useState(null);

    useEffect(() => {
        const fetchUsage = async () => {
            try {
                const user = auth.currentUser;
                if (!user) return;
                const token = await user.getIdToken();
                const response = await api.get("/advisor/usage", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                if (response.data.success) {
                    setRemainingLimit(response.data.data.remaining);
                }
            } catch (error) {
                console.error("Failed to fetch daily usage limit:", error);
            }
        };

        const unsubscribe = auth.onAuthStateChanged((user) => {
            if (user) {
                fetchUsage();
            } else {
                setRemainingLimit(null);
            }
        });

        return () => unsubscribe();
    }, []);

    const handleSubmit = async () => {
        try {
            const user = auth.currentUser;
            if (!user) {
                alert("Please login first.");
                return;
            }
            if (!query.trim()) {
                alert("Please enter your requirements.");
                return;
            }

            setLoading(true);
            setProducts([]); // Clear old products

            // Get Firebase ID Token
            const token = await user.getIdToken();

            // Call Backend
            const response = await api.post(
                "/advisor",
                { query },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = response.data;

            if (!result.success) {
                alert(result.message);
                return;
            }

            setRequirements(result.data.requirements);
            setSearchQuery(result.data.searchQuery);
            setProducts(result.data.products);
            if (result.data.remaining !== undefined) {
                setRemainingLimit(result.data.remaining);
            }
        }
        catch (error) {
            console.error(error);
            if (error.response?.status === 429) {
                alert("You've reached today's limit.");
                setRemainingLimit(0);
                return;
            }
            if (error.response?.status === 401) {
                alert("Please login again.");
                return;
            }
            alert(error.response?.data?.message || "Something went wrong.");
        }
        finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container">
            <Navbar />
            {remainingLimit !== null && (
                        <div className="usage-indicator">
                            Daily Limit Remaining: <strong>{remainingLimit}</strong>
                        </div>
                    )}

            <main className="main-content">
                <div className="adviser-container">
                    <h1 className="adviser-title">Tech Advisor AI</h1>
                    <p className="adviser-subtitle">
                        Describe what you're looking for and let our AI buy guide recommend the best products for your needs.
                    </p>

                    

                    {remainingLimit === 0 ? (
                        <div className="limit-reached-container">
                            <p className="limit-reached-msg">Today's limit reached. Please try again tomorrow.</p>
                        </div>
                    ) : (
                        <div className="adviser-form">
                            <textarea
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Example: I am a computer science student. Need a laptop for programming and gaming under ₹70,000."
                                className="adviser-textarea"
                            />

                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="adviser-btn"
                            >
                                {loading ? "Analyzing Requirements..." : "Find Recommendations"}
                            </button>
                        </div>
                    )}

                    {loading && (
                        <div className="loading-wrapper">
                            {[1, 2, 3].map((n) => (
                                <div key={n} className="skeleton-card">
                                    <div className="skeleton-line title"></div>
                                    <div className="skeleton-line text"></div>
                                    <div className="skeleton-line text"></div>
                                    <div className="skeleton-line short"></div>
                                </div>
                            ))}
                        </div>
                    )}

                    {!loading && products.length > 0 && (
                        <div className="results-wrapper">
                            <h3 className="results-heading">Top AI Recommendations</h3>
                            {products.map((product, index) => (
                                <div key={index} className="product-recommendation-card">
                                    <div className="card-header-main">
                                        <div>
                                            <span className="rank-badge">Rank #{product.recommendationRank || index + 1}</span>
                                            <h2 className="rec-product-name">{product.name}</h2>
                                        </div>
                                    </div>

                                    <p className="rec-product-reason">{product.reason}</p>

                                    {(product.pros?.length > 0 || product.cons?.length > 0) && (
                                        <div className="spec-grid">
                                            {product.pros?.length > 0 && (
                                                <div className="spec-column">
                                                    <h4>Pros</h4>
                                                    <ul className="spec-list pros-list">
                                                        {product.pros.map((pro, idx) => (
                                                            <li key={idx}>{pro}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                            {product.cons?.length > 0 && (
                                                <div className="spec-column">
                                                    <h4>Cons</h4>
                                                    <ul className="spec-list cons-list">
                                                        {product.cons.map((con, idx) => (
                                                            <li key={idx}>{con}</li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {product.editorVerdict && (
                                        <div className="rec-verdict-box">
                                            <h4>Editor Verdict</h4>
                                            <p>{product.editorVerdict}</p>
                                        </div>
                                    )}

                                    <div className="sellers-section">
                                        <h3 className="sellers-section-title">Compare Prices & Stores</h3>
                                        <div className="sellers-list">
                                            {product.sellers && product.sellers.length > 0 ? (
                                                product.sellers.map((seller, sellerIndex) => (
                                                    <div key={sellerIndex} className="seller-row">
                                                        <div className="seller-left-info">
                                                            {seller.image && (
                                                                <div className="seller-img-wrapper">
                                                                    <img
                                                                        src={seller.image}
                                                                        alt={seller.seller}
                                                                        className="seller-logo"
                                                                    />
                                                                </div>
                                                            )}
                                                            <div className="seller-details">
                                                                <p className="seller-name">{seller.seller}</p>
                                                                <p className="seller-price">{seller.price}</p>
                                                                {seller.rating && (
                                                                    <p className="seller-rating">
                                                                        ⭐ {seller.rating} {seller.reviews ? `(${seller.reviews} reviews)` : ""}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                        <a
                                                            href={seller.link}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="add-to-cart-btn seller-buy-btn"
                                                        >
                                                            <span className="btn-fill"></span>
                                                            <span className="btn-text">Buy</span>
                                                        </a>
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-gray-500 text-sm italic">No matching shopping links found for this product in India.</p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};