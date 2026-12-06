import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";

function PublicStorefront() {
  const { username } = useParams();
  const shopUsername = username || "demo";

  const [storeData, setStoreData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Customer Checkout Modal State
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    fetchPublicStoreProducts();
  }, [shopUsername]);

  const fetchPublicStoreProducts = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`http://127.0.0.1:8000/api/public/store/${shopUsername}/products/`);
      setStoreData(res.data);
    } catch (err) {
      console.error(err);
      setError("Failed to load shop storefront products");
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceCustomerOrder = async (e) => {
    e.preventDefault();
    if (!selectedProduct || !customerName || !customerPhone) {
      alert("Please enter your name and phone number");
      return;
    }

    setPlacingOrder(true);
    try {
      await axios.post(`http://127.0.0.1:8000/api/public/store/${shopUsername}/order/`, {
        product_id: selectedProduct.id || selectedProduct.product_id,
        quantity: parseInt(orderQuantity),
        customer_name: customerName,
        customer_phone: customerPhone
      });

      setOrderSuccess(true);
      setTimeout(() => {
        setOrderSuccess(false);
        setSelectedProduct(null);
        setCustomerName("");
        setCustomerPhone("");
        setOrderQuantity(1);
        fetchPublicStoreProducts();
      }, 3000);
    } catch (err) {
      alert("Order failed: " + (err.response?.data?.error || err.message));
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <div className="text-lg font-bold tracking-wide">Loading Customer Online Store...</div>
      </div>
    );
  }

  if (error || !storeData) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200 p-6 text-center">
        <div className="text-4xl mb-4">🏬</div>
        <div className="text-xl font-bold text-rose-400 mb-2">{error || "Store Not Found"}</div>
        <p className="text-slate-400 text-sm mb-6">The shop URL you accessed may be offline or invalid.</p>
        <Link to="/" className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs">
          Return to ERP Portal
        </Link>
      </div>
    );
  }

  const productsList = storeData.products || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-emerald-500 selection:text-slate-950">
      {/* PUBLIC STORE NAVBAR */}
      <header className="bg-slate-900/90 border-b border-slate-800 p-4 sticky top-0 z-40 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-xl font-black text-slate-950 shadow-lg shadow-emerald-500/20">
              🏬
            </div>
            <div>
              <h1 className="text-lg font-black text-white leading-tight">{storeData.shop_name}</h1>
              <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">● Online Storefront — Verified SME Shop</p>
            </div>
          </div>

          <Link
            to="/login"
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition"
          >
            🔑 Shop Owner Portal
          </Link>
        </div>
      </header>

      {/* STORE HERO BANNER */}
      <section className="relative overflow-hidden py-12 px-6 bg-gradient-to-b from-slate-900 to-slate-950 border-b border-slate-800/80">
        <div className="max-w-4xl mx-auto text-center space-y-3">
          <span className="inline-block px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-bold uppercase tracking-wider">
            Direct Customer Online Shopping
          </span>
          <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight">
            Welcome to {storeData.shop_name}
          </h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Browse our fresh product inventory below. Select any item to place your order directly with the shop owner!
          </p>
        </div>
      </section>

      {/* PRODUCTS CATALOG GRID */}
      <main className="max-w-6xl mx-auto py-12 px-6">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black text-white flex items-center gap-2">
            <span>📦</span> Products Available for Purchase ({productsList.length})
          </h3>
        </div>

        {productsList.length === 0 ? (
          <div className="bg-slate-900/60 border border-slate-800 p-12 rounded-3xl text-center">
            <div className="text-4xl mb-3">📦</div>
            <p className="text-slate-300 font-bold text-lg">No products listed in store catalog yet!</p>
            <p className="text-slate-500 text-xs mt-1">Check back later or contact shop owner.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {productsList.map((product) => {
              const pid = product.id || product.product_id;
              const isOutOfStock = product.stock <= 0;

              return (
                <div
                  key={pid}
                  className="bg-slate-900/80 border border-slate-800 hover:border-emerald-500/50 p-6 rounded-3xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-xl backdrop-blur group"
                >
                  <div className="space-y-3">
                    <div className="w-full h-36 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-950 border border-slate-800 flex items-center justify-center text-4xl group-hover:scale-105 transition-transform">
                      📦
                    </div>

                    <div className="space-y-1">
                      <h4 className="font-bold text-white text-base leading-snug group-hover:text-emerald-400 transition-colors">
                        {product.product_name || product.name}
                      </h4>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-2xl font-black text-emerald-400">
                          ${product.price}
                        </span>
                        <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${
                          isOutOfStock
                            ? "bg-rose-950 text-rose-400 border border-rose-800"
                            : product.stock <= 5
                              ? "bg-amber-950 text-amber-400 border border-amber-800"
                              : "bg-emerald-950 text-emerald-300 border border-emerald-800"
                        }`}>
                          {isOutOfStock ? "Out of Stock" : `${product.stock} left`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    disabled={isOutOfStock}
                    onClick={() => {
                      setSelectedProduct(product);
                      setOrderQuantity(1);
                    }}
                    className={`mt-6 w-full py-3 rounded-2xl font-black text-xs transition shadow-lg flex items-center justify-center gap-2 ${
                      isOutOfStock
                        ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700"
                        : "bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20"
                    }`}
                  >
                    <span>🛒</span> {isOutOfStock ? "Sold Out" : "Buy / Order Now"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* CUSTOMER CHECKOUT MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl w-full max-w-md shadow-2xl space-y-6">
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">Customer Direct Ordering</span>
              <h3 className="text-2xl font-black text-white mt-1">
                Order {selectedProduct.product_name || selectedProduct.name}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Price: ${selectedProduct.price} / unit</p>
            </div>

            {orderSuccess ? (
              <div className="p-6 bg-emerald-950/50 border border-emerald-500/50 rounded-2xl text-center space-y-2">
                <div className="text-4xl">🎉</div>
                <h4 className="text-lg font-black text-emerald-400">Order Placed Successfully!</h4>
                <p className="text-xs text-slate-300">
                  The shop owner has received your order and will contact you via phone shortly!
                </p>
              </div>
            ) : (
              <form onSubmit={handlePlaceCustomerOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. John Doe"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Your Phone / WhatsApp Number</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. +1234567890"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Order Quantity</label>
                  <input
                    type="number"
                    min="1"
                    max={selectedProduct.stock}
                    required
                    value={orderQuantity}
                    onChange={(e) => setOrderQuantity(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold">Total Bill Amount:</span>
                  <span className="text-lg font-black text-emerald-400">
                    ${((selectedProduct.price || 0) * (parseInt(orderQuantity) || 1)).toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedProduct(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-xs text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={placingOrder}
                    className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-emerald-500/20"
                  >
                    {placingOrder ? "Placing Order..." : "Confirm & Submit Order"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default PublicStorefront;
