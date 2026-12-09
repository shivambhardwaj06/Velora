import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import api from "../services/api";
import { auth } from "../firebase/firebase";

const ProductContext = createContext();

export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedPlatform, setSelectedPlatform] = useState("All");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/deals");
      if (response.data?.success) {
        setProducts(response.data.data || []);
      } else {
        setError(response.data?.message || "Could not load real-time deals.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to fetch live electronics deals. Ensure the backend server is running."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshDeals = useCallback(async () => {
    setRefreshing(true);
    setError("");
    setStatusMessage("");
    try {
      const currentUser = auth.currentUser;
      if (currentUser && currentUser.emailVerified) {
        const token = await currentUser.getIdToken();
        const response = await api.post(
          "/deals/refresh",
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.data?.success) {
          setProducts(response.data.data || []);
          setStatusMessage(
            response.data.message || "Live electronics deals updated from trusted platforms."
          );
          return;
        }
      }
      await fetchDeals();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to refresh deals. Showing cached results if available."
      );
    } finally {
      setRefreshing(false);
    }
  }, [fetchDeals]);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ["All", ...unique];
  }, [products]);

  const platforms = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.platform).filter(Boolean)));
    return ["All", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const now = Date.now();
    return products.filter((product) => {
      if (product.discountExpiresAtMs && product.discountExpiresAtMs <= now) {
        return false;
      }
      const matchesSearch =
        !searchQuery.trim() ||
        product.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.platform?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.category?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" || product.category === selectedCategory;

      const matchesPlatform =
        selectedPlatform === "All" || product.platform === selectedPlatform;

      return matchesSearch && matchesCategory && matchesPlatform;
    });
  }, [products, searchQuery, selectedCategory, selectedPlatform]);

  return (
    <ProductContext.Provider
      value={{
        products,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        selectedPlatform,
        setSelectedPlatform,
        categories,
        platforms,
        filteredProducts,
        loading,
        refreshing,
        error,
        statusMessage,
        fetchDeals,
        refreshDeals,
      }}
    >
      {children}
    </ProductContext.Provider>
  );
};

export const useProducts = () => useContext(ProductContext);
