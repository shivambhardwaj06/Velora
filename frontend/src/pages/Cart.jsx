import React from "react";
import { useCart } from "../context/CartContext";
import { useProducts } from "../context/ProductContext";
import Navbar from "../components/Navbar";
import "./Cart.css"; // Import the stunning new styles

const Cart = () => {
  const { cartItems } = useCart();
  const { products } = useProducts();

  return (
    <div className="page-container">
      <Navbar />
      <main className="cart-content">
        <h1>Your Tech Cart</h1>
        
        {cartItems.length === 0 ? (
          <div className="empty-state">
            <p>Your cart is empty. Go find some innovation!</p>
          </div>
        ) : (
          <>
            <div className="cart-list">
              {cartItems.map((item, index) => {
                const matchedProduct = products.find((p) => p.id === item.id);
                const imageSrc = matchedProduct ? matchedProduct.img : item.img;
                
                return (
                  <div key={index} className="cart-item">
                    <img src={imageSrc} alt={item.name} />
                    <div className="item-details">
                      <h3>{item.name}</h3>
                      <p>{item.price}</p>
                    </div>
                  </div>
                );
              })}
            </div>
            <button className="checkout-btn">Proceed to Checkout</button>
          </>
        )}
      </main>
    </div>
  );
};

export default Cart;