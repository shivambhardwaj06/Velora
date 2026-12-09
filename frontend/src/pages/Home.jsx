import React from "react";
import { ExternalLink, RefreshCw, Clock, ShieldCheck } from "lucide-react";
import "../App.css";

import homeMainImg from "../assets/images/homeMain.png";
import Navbar from "../components/Navbar";

import { useProducts } from "../context/ProductContext";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const formatExpiryLabel = (isoDate, expiresAtMs) => {
  if (!isoDate && !expiresAtMs) return "Limited Time Offer";
  const targetMs = expiresAtMs || new Date(isoDate).getTime();
  const diffMs = targetMs - Date.now();

  if (Number.isNaN(targetMs) || diffMs <= 0) return "Expired";

  const hoursLeft = Math.floor(diffMs / (1000 * 60 * 60));
  const minsLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
  const dateText = new Date(targetMs).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  if (hoursLeft >= 1) {
    return `Expires ${dateText} (${hoursLeft}h left)`;
  }
  return `Expires ${dateText} (${Math.max(1, minsLeft)}m left)`;
};

const Home = () => {
  const {
    filteredProducts,
    categories,
    platforms,
    selectedCategory,
    setSelectedCategory,
    selectedPlatform,
    setSelectedPlatform,
    setSearchQuery,
    loading,
    refreshing,
    error,
    statusMessage,
    fetchDeals,
    refreshDeals,
  } = useProducts();

  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const handleAddToCart = async (product) => {
    if (!user) {
      navigate("/login", { state: { from: "/cart" } });
    } else {
      await addToCart(product);
      navigate("/cart");
    }
  };

  const scrollToDeals = () => {
    document.getElementById("deals-section")?.scrollIntoView({ behavior: "smooth" });
  };

  const resetFilters = () => {
    setSelectedCategory("All");
    setSelectedPlatform("All");
    setSearchQuery("");
  };

  return (
    <div className="page-container">
      <Navbar />

      <main className="main-content">
        {/* HERO SECTION */}
        <section className="hero-section">
          <div className="hero-text-content">
            <h1 className="hero-title">
              REVOLUTIONIZE <br /> YOUR TECH WORLD
            </h1>
            <p className="hero-subtitle">
              Real-Time Verified Electronics Deals from Flipkart, Amazon.in, Meesho &amp; Top Retailers.
            </p>
            <button className="hero-btn" onClick={scrollToDeals}>
              SHOP NOW
            </button>
          </div>

          <div className="hero-img-container">
            <div className="hero-glow"></div>
            <img src={homeMainImg} alt="Featured" className="hero-img" />
          </div>
        </section>

        {/* LIVE ELECTRONICS DEALS */}
        <section id="deals-section" style={{ marginTop: "3rem" }}>
          <div className="section-header deals-header">
            <div>
              <h2 className="section-title">TOP REAL-TIME ELECTRONICS DEALS</h2>
              <p className="deals-subtitle">
                <ShieldCheck size={15} className="inline-icon" />
                Curated live discounts only from trusted platforms (Flipkart, Amazon.in, Meesho, Croma, Reliance Digital)
              </p>
            </div>

            <button
              className="refresh-deals-btn"
              onClick={refreshDeals}
              disabled={loading || refreshing}
              title={user ? "Sync fresh deals from trusted stores" : "Reload active deals"}
            >
              <RefreshCw size={15} className={refreshing ? "spin-icon" : ""} />
              <span>{refreshing ? "Refreshing..." : "Refresh Deals"}</span>
            </button>
          </div>

          {/* CATEGORY & PLATFORM FILTERS */}
          <div className="deals-controls">
            <div className="category-pills">
              {categories.map((cat) => (
                <button
                  key={cat}
                  className={`category-pill ${selectedCategory === cat ? "active" : ""}`}
                  onClick={() => setSelectedCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by trusted platform"
              className="platform-select"
              value={selectedPlatform}
              onChange={(e) => setSelectedPlatform(e.target.value)}
            >
              {platforms.map((platform) => (
                <option key={platform} value={platform}>
                  {platform === "All" ? "All Trusted Platforms" : platform}
                </option>
              ))}
            </select>
          </div>

          {statusMessage && (
            <div className="deals-status-banner info">{statusMessage}</div>
          )}

          {error && (
            <div className="deals-status-banner error">
              <span>{error}</span>
              <button onClick={fetchDeals} className="retry-btn">
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="product-grid">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} className="product-card deal-skeleton-card">
                  <div className="skeleton-box img"></div>
                  <div className="skeleton-box line"></div>
                  <div className="skeleton-box line short"></div>
                  <div className="skeleton-box btn"></div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="deals-empty-state">
              <p>No active electronics deals match your current filters.</p>
              <button onClick={resetFilters} className="retry-btn">
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <div key={product.id} className="product-card deal-card">
                  <div className="deal-badges">
                    <span className="platform-badge">{product.platform}</span>
                    <span className="discount-badge">
                      {product.discountPercent > 0
                        ? `${product.discountPercent}% OFF`
                        : product.dealTag || "Top Deal"}
                    </span>
                  </div>

                  <div className="product-img-wrapper">
                    {product.img ? (
                      <img src={product.img} alt={product.name} className="product-img" />
                    ) : (
                      <div className="deal-img-fallback">Electronics</div>
                    )}
                  </div>

                  <span className="deal-category">{product.category}</span>
                  <h3 className="product-name deal-title" title={product.name}>
                    {product.name}
                  </h3>

                  <div className="product-meta">
                    <div className="deal-price-group">
                      <span className="product-price">{product.price}</span>
                      {product.originalPrice && (
                        <span className="deal-original-price">{product.originalPrice}</span>
                      )}
                    </div>
                    {product.rating && (
                      <div className="rating">
                        ★ <span>{product.rating}</span>
                        {product.reviews ? (
                          <span className="deal-reviews">({product.reviews})</span>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className="deal-expiry">
                    <Clock size={13} />
                    <span>
                      {formatExpiryLabel(product.discountExpiresAt, product.discountExpiresAtMs)}
                    </span>
                  </div>

                  <div className="deal-actions">
                    {product.productLink && (
                      <a
                        href={product.productLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="deal-link-btn"
                      >
                        <span>View Deal</span>
                        <ExternalLink size={14} />
                      </a>
                    )}

                    <button
                      className="add-to-cart-btn"
                      onClick={() => handleAddToCart(product)}
                    >
                      <span className="btn-fill"></span>
                      <span className="btn-text">Add to Cart</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Home;
