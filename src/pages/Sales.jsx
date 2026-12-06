import { useEffect, useState } from "react";
import {
  getOrders,
  createOrder,
  deleteOrder,
  getSalesAnalytics,
  getSalesIntelligence,
  getSalesTrend,
  getProfitTrend,
  getProfitAnalytics,
  getDemandForecast,
  getMLForecast
} from "../api/sales";
import { getProducts } from "../api/inventory";

function Sales() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [analytics, setAnalytics] = useState({});
  const [intelligence, setIntelligence] = useState({});
  const [salesTrend, setSalesTrend] = useState([]);
  const [profitTrend, setProfitTrend] = useState([]);
  const [profitAnalytics, setProfitAnalytics] = useState({});
  const [forecast, setForecast] = useState({});
  const [mlForecast, setMlForecast] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  // Create Order Modal State
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderForm, setOrderForm] = useState({
    product_id: "",
    quantity: "1"
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const [
        ordersRes,
        productsRes,
        analyticsRes,
        intelligenceRes,
        trendRes,
        profitTrendRes,
        profitAnalyticsRes,
        forecastRes,
        mlForecastRes
      ] = await Promise.all([
        getOrders(),
        getProducts(),
        getSalesAnalytics(),
        getSalesIntelligence(),
        getSalesTrend(),
        getProfitTrend(),
        getProfitAnalytics(),
        getDemandForecast(),
        getMLForecast()
      ]);

      setOrders(ordersRes);
      setProducts(productsRes);
      setAnalytics(analyticsRes);
      setIntelligence(intelligenceRes);
      setSalesTrend(trendRes);
      setProfitTrend(profitTrendRes);
      setProfitAnalytics(profitAnalyticsRes);
      setForecast(forecastRes);
      setMlForecast(mlForecastRes);
    } catch (err) {
      console.error(err);
      setError("Failed to load sales data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!orderForm.product_id || !orderForm.quantity) {
      alert("Please select a product and quantity");
      return;
    }
    try {
      await createOrder({
        product_id: parseInt(orderForm.product_id),
        quantity: parseInt(orderForm.quantity)
      });
      setShowOrderModal(false);
      setOrderForm({ product_id: "", quantity: "1" });
      fetchAllData();
      alert("Sales order created successfully! Stock updated.");
    } catch (err) {
      alert("Failed to create order: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm("Are you sure you want to delete/cancel this order?")) return;
    try {
      await deleteOrder(id);
      fetchAllData();
    } catch (err) {
      alert("Failed to delete order: " + (err.response?.data?.error || err.message));
    }
  };

  if (loading && orders.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading sales system...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gray-900 min-h-screen text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-teal-300">
            🛒 Sales & Order Processing
          </h1>
          <p className="text-gray-400 mt-1">Manage SME customer orders, revenue analytics, and demand forecasts</p>
        </div>
        <button
          onClick={() => {
            if (products.length > 0) {
              setOrderForm({ product_id: (products[0].id || products[0].product_id).toString(), quantity: "1" });
            }
            setShowOrderModal(true);
          }}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 font-semibold rounded-xl transition shadow-lg shadow-emerald-600/30 flex items-center gap-2"
        >
          <span>🛒</span> Create New Sales Order
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Orders</h3>
          <p className="text-3xl font-extrabold text-white">{analytics.total_orders || orders.length || 0}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Revenue</h3>
          <p className="text-3xl font-extrabold text-emerald-400">${(analytics.total_revenue || 0).toFixed(2)}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Profit</h3>
          <p className="text-3xl font-extrabold text-teal-300">${(profitAnalytics.total_profit || 0).toFixed(2)}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Profit Margin</h3>
          <p className="text-3xl font-extrabold text-purple-400">{(profitAnalytics.profit_margin || 0).toFixed(1)}%</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-2 border-b border-gray-800 pb-4 mb-6">
        {["overview", "orders", "products", "trends", "forecast"].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-2 px-5 rounded-xl font-medium capitalize transition ${
              activeTab === tab
                ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                : "text-gray-400 hover:bg-gray-800 hover:text-white"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4 text-emerald-400">🔥 Top Selling Products</h3>
            <div className="space-y-3">
              {(intelligence.top_products || []).map((product, idx) => (
                <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                  <span className="text-gray-200 font-medium">{product.product__name}</span>
                  <span className="font-bold text-emerald-400">{product.total_sold} units sold</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4 text-rose-400">📉 Low Sales & Dead Products</h3>
            <div className="space-y-3">
              {(intelligence.dead_products || []).length === 0 ? (
                <p className="text-gray-400 py-4 text-center">No dead products detected!</p>
              ) : (
                (intelligence.dead_products || []).map((product, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                    <span className="text-gray-200 font-medium">{product.product__name}</span>
                    <span className="font-bold text-rose-400">{product.total_sold} units sold</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDERS HISTORY TAB */}
      {activeTab === "orders" && (
        <div className="bg-gray-800/60 border border-gray-700/60 rounded-2xl shadow-xl overflow-hidden backdrop-blur">
          <div className="p-6 border-b border-gray-700/80 flex justify-between items-center">
            <h3 className="text-xl font-bold">Recent Sales Orders</h3>
            <span className="text-xs text-gray-400">Total: {orders.length} orders</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700/80 bg-gray-900/60 text-gray-400 uppercase text-xs tracking-wider">
                  <th className="text-left py-4 px-6">Order ID</th>
                  <th className="text-left py-4 px-6">Product</th>
                  <th className="text-right py-4 px-4">Unit Price</th>
                  <th className="text-right py-4 px-4">Quantity</th>
                  <th className="text-right py-4 px-6">Total Amount</th>
                  <th className="text-center py-4 px-6">Date</th>
                  <th className="text-center py-4 px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-8 text-gray-400">
                      No sales orders created yet. Click "Create New Sales Order" to start!
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o.id || o.order_id} className="hover:bg-gray-800/50 transition">
                      <td className="py-4 px-6 font-mono text-gray-400">#{o.id || o.order_id}</td>
                      <td className="py-4 px-6 font-semibold text-white">{o.product_name}</td>
                      <td className="text-right py-4 px-4 text-gray-300">${o.unit_price}</td>
                      <td className="text-right py-4 px-4 text-emerald-400 font-bold">{o.quantity}</td>
                      <td className="text-right py-4 px-6 text-emerald-400 font-bold">${o.total_price?.toFixed(2)}</td>
                      <td className="text-center py-4 px-6 text-xs text-gray-400">
                        {o.created_at ? new Date(o.created_at).toLocaleString() : 'N/A'}
                      </td>
                      <td className="text-center py-4 px-6">
                        <button
                          onClick={() => handleDeleteOrder(o.id || o.order_id)}
                          className="px-3 py-1 bg-red-600/30 hover:bg-red-600 text-red-300 rounded-lg text-xs font-semibold border border-red-500/40 transition"
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCTS PROFITABILITY TAB */}
      {activeTab === "products" && (
        <div className="space-y-8">
          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4 text-emerald-400">Most Profitable Products</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700 text-gray-400 uppercase text-xs">
                    <th className="text-left py-3 px-4">Product</th>
                    <th className="text-right py-3 px-4">Revenue</th>
                    <th className="text-right py-3 px-4">Cost</th>
                    <th className="text-right py-3 px-4">Profit</th>
                    <th className="text-right py-3 px-4">Margin</th>
                    <th className="text-right py-3 px-4">Units Sold</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                  {(profitAnalytics.most_profitable || []).map((product, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-4 font-semibold text-white">{product.product}</td>
                      <td className="text-right py-3 px-4 text-emerald-400 font-medium">${product.revenue?.toFixed(2)}</td>
                      <td className="text-right py-3 px-4 text-red-400">${product.cost?.toFixed(2)}</td>
                      <td className="text-right py-3 px-4 text-teal-300 font-bold">${product.profit?.toFixed(2)}</td>
                      <td className="text-right py-3 px-4 text-purple-400 font-semibold">{product.margin}%</td>
                      <td className="text-right py-3 px-4 text-gray-300">{product.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TRENDS TAB */}
      {activeTab === "trends" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4">Daily Sales Volume</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {salesTrend.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                  <span className="text-gray-300 font-mono text-sm">{item.date}</span>
                  <span className="font-bold text-teal-300">{item.revenue} units</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4">Daily Profitability</h3>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {profitTrend.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                  <span className="text-gray-300 font-mono text-sm">{item.date}</span>
                  <div className="text-right">
                    <span className="text-emerald-400 font-bold mr-3">${item.revenue?.toFixed(2)}</span>
                    <span className="text-teal-300 font-extrabold">${item.profit?.toFixed(2)} profit</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FORECAST TAB */}
      {activeTab === "forecast" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-800/60 border border-gray-700/60 p-6 rounded-2xl backdrop-blur">
            <h3 className="text-xl font-bold mb-4 text-indigo-300">🤖 AI ML Demand Predictions</h3>
            <div className="space-y-4">
              <div className="text-xs text-gray-400">
                <p>Model Engine: {mlForecast.model || "Linear Regression"}</p>
                <p>Prediction Horizon: {mlForecast.horizon || "Next Week"}</p>
              </div>
              <div className="space-y-3">
                {(mlForecast.predictions || []).map((pred, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                    <span className="text-gray-200 font-medium">{pred.product || `Product ${idx + 1}`}</span>
                    <span className="font-bold text-indigo-400">{pred.predicted_demand || 0} units expected</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE ORDER MODAL */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 border border-gray-700 p-8 rounded-2xl w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold mb-6">🛒 Create Sales Order</h2>
            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Select Product</label>
                <select
                  required
                  value={orderForm.product_id}
                  onChange={(e) => setOrderForm({ ...orderForm, product_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="" disabled>Select a product...</option>
                  {products.map((p) => {
                    const pid = p.id || p.product_id;
                    return (
                      <option key={pid} value={pid}>
                        {p.product_name || p.name} — ${p.price} (Stock: {p.stock} units)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Order Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={orderForm.quantity}
                  onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-xl font-semibold transition"
                >
                  Place Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Sales;