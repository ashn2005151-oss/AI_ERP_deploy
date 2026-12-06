import { useEffect, useState } from "react";
import axiosInstance from "../services/axiosInstance";
import { getMLForecast, getSalesIntelligence, getProfitAnalytics, createOrder } from "../api/sales";
import { getProducts } from "../api/inventory";
import { executeAIDecision } from "../api/aiAlerts";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
  ScatterChart,
  Scatter,
} from "recharts";

function AIInsights() {
  const [demandForecast, setDemandForecast] = useState(null);
  const [salesIntelligence, setSalesIntelligence] = useState(null);
  const [reorderRecommendations, setReorderRecommendations] = useState(null);
  const [profitAnalytics, setProfitAnalytics] = useState(null);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState({});

  // Place Order Modal state
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Reorder & Toast Notification state
  const [reorderingKey, setReorderingKey] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const handleReorderItem = async (item) => {
    const matched = products.find(
      (p) =>
        (item.product_id && p.id === item.product_id) ||
        p.name.toLowerCase() === String(item.product || "").toLowerCase()
    );
    if (!matched) {
      showToast("error", `Could not find product "${item.product}" in inventory.`);
      return;
    }
    const amount = Math.max(1, Number(item.recommended_reorder) || 30);
    setReorderingKey(item.product);
    try {
      const res = await executeAIDecision({
        action: "REORDER_STOCK",
        product_id: matched.id,
        amount,
      });
      showToast("success", res?.message || `Reordered ${amount} units for ${matched.name}!`);
      await fetchAllAIData();
    } catch (err) {
      const msg = err?.response?.data?.error || "Failed to place reorder.";
      showToast("error", msg);
    } finally {
      setReorderingKey(null);
    }
  };

  useEffect(() => {
    fetchAllAIData();
  }, []);

  const fetchAllAIData = async () => {
    setLoading(true);
    setErrors({});
    try {
      const results = await Promise.allSettled([
        getMLForecast(),
        getSalesIntelligence(),
        axiosInstance.get("/reorder/").then((r) => r.data),
        getProfitAnalytics(),
        getProducts(),
      ]);

      const [demandRes, intelRes, reorderRes, profitRes, prodRes] = results;
      const newErrors = {};

      if (demandRes.status === "fulfilled") setDemandForecast(demandRes.value);
      else newErrors.demand = "Failed to load demand forecast.";

      if (intelRes.status === "fulfilled") setSalesIntelligence(intelRes.value);
      else newErrors.intelligence = "Failed to load sales intelligence.";

      if (reorderRes.status === "fulfilled") setReorderRecommendations(reorderRes.value);
      else newErrors.reorder = "Failed to load reorder recommendations.";

      if (profitRes.status === "fulfilled") setProfitAnalytics(profitRes.value);
      else newErrors.profit = "Failed to load profit analytics.";

      if (prodRes.status === "fulfilled") {
        const list = Array.isArray(prodRes.value) ? prodRes.value : prodRes.value?.results || [];
        setProducts(list);
      }

      setErrors(newErrors);
    } catch (err) {
      console.error("Failed to fetch AI data:", err);
      setErrors({ general: "Failed to load AI insights" });
    } finally {
      setLoading(false);
    }
  };

  const selectedProduct = products.find((p) => String(p.id) === String(selectedProductId));

  const openOrderModal = () => {
    setOrderError("");
    setOrderSuccess("");
    const firstInStock = products.find((p) => p.stock > 0);
    setSelectedProductId(firstInStock ? String(firstInStock.id) : "");
    setQuantity(1);
    setCustomerName("");
    setCustomerPhone("");
    setOrderModalOpen(true);
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError("");
    setOrderSuccess("");

    if (!selectedProduct) {
      setOrderError("Please select a valid product.");
      return;
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      setOrderError("Quantity must be at least 1.");
      return;
    }
    if (qty > selectedProduct.stock) {
      setOrderError(`Only ${selectedProduct.stock} unit(s) available in stock.`);
      return;
    }
    if (!customerName.trim()) {
      setOrderError("Customer name is required.");
      return;
    }
    if (customerPhone.trim() && !/^[+\d\s()-]{7,20}$/.test(customerPhone.trim())) {
      setOrderError("Please enter a valid phone number.");
      return;
    }

    setSubmittingOrder(true);
    try {
      await createOrder({
        product: selectedProduct.id,
        quantity: qty,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
      });
      setOrderSuccess(`Order placed for ${qty} × ${selectedProduct.name}!`);
      await fetchAllAIData();
      setTimeout(() => {
        setOrderModalOpen(false);
        setOrderSuccess("");
      }, 1200);
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        "Failed to place order. Please check stock and try again.";
      setOrderError(msg);
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 bg-black min-h-screen text-white text-xl">
        🤖 Loading AI Intelligence...
      </div>
    );
  }

  const getDecisionStatus = (status) => {
    if (status === "REORDER")
      return "bg-red-900/20 border-red-500 text-red-400";
    return "bg-green-900/20 border-green-500 text-green-400";
  };

  const computeReorderPriority = (qty) => {
    if (qty > 50) return "High";
    if (qty > 0) return "Medium";
    return "Low";
  };

  const computeProfitPriority = (margin) => {
    if (margin < 10) return "High";
    if (margin < 20) return "Medium";
    return "Low";
  };

  const getPriorityBadge = (level) => {
    switch (level) {
      case "High":
        return "bg-red-600 text-white";
      case "Medium":
        return "bg-yellow-500 text-black";
      case "Low":
        return "bg-green-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const formatChartData = () => {
    if (!demandForecast?.predictions) return [];
    return demandForecast.predictions.map((item) => ({
      ...item,
      name: `Product ${item.product_id}`,
    }));
  };

  return (
    <div className="p-8 bg-black min-h-screen">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-white text-4xl font-bold">
            🤖 AI Intelligence System
          </h1>
          <p className="text-gray-400 mt-2">
            Smart decision-making powered by machine learning & data analytics
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAllAIData}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition cursor-pointer"
          >
            🔄 Refresh
          </button>
          <button
            onClick={openOrderModal}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition cursor-pointer"
          >
            🛒 Place Order
          </button>
        </div>
      </div>

      {Object.keys(errors).length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-rose-950/50 border border-rose-500/60 text-rose-200 text-sm">
          {Object.values(errors).map((errMsg, i) => (
            <p key={i}>⚠️ {errMsg}</p>
          ))}
        </div>
      )}

      {/* ===== SECTION 1: DEMAND FORECASTING ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-blue-900/20 to-blue-800/20 border border-blue-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            📈 Demand Forecasting
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            ML predictions for next week demand using Linear Regression model
          </p>
        </div>

        {demandForecast?.predictions ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Forecast Chart */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-white text-lg font-semibold mb-4">
                Next Week Demand Forecast
              </h3>
              <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={formatChartData()}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#ccc" />
                    <YAxis stroke="#ccc" />
                    <Tooltip />
                    <Bar
                      dataKey="predicted_next_week_demand"
                      fill="#3b82f6"
                      name="Predicted Demand"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Forecast Table */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-white text-lg font-semibold mb-4">
                Forecast Details
              </h3>
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {demandForecast.predictions.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-800 p-4 rounded-lg border border-gray-700"
                  >
                    <p className="text-white font-semibold">
                      Product ID: {item.product_id}
                    </p>
                    <p className="text-blue-400 text-lg font-bold">
                      {item.predicted_next_week_demand} units
                    </p>
                    <p className="text-gray-500 text-sm">
                      Recommendation: Stock {item.predicted_next_week_demand}{" "}
                      units to meet expected demand
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500 p-4 rounded-lg text-red-400">
            Failed to load demand forecasts
          </div>
        )}
      </div>

      {/* ===== AI RECOMMENDATIONS PANEL ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-indigo-900/20 to-indigo-800/20 border border-indigo-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            🧠 AI Recommendations
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            Executive-priority actions & alerts
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-sm">Reorders Needed</p>
            <p className="text-white text-2xl font-bold mt-1">
              {reorderRecommendations?.filter(r => r.status === "REORDER").length || 0}
            </p>
            <span className={`inline-block mt-2 px-2 py-1 rounded text-xs ${getPriorityBadge(
              computeReorderPriority(
                reorderRecommendations?.reduce((sum,r)=>sum+r.recommended_reorder,0) || 0
              )
            )}`}>Priority</span>
          </div>
          <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-sm">Low‑Margin Products</p>
            <p className="text-white text-2xl font-bold mt-1">
              {profitAnalytics?.least_profitable?.length || 0}
            </p>
            <span className={`inline-block mt-2 px-2 py-1 rounded text-xs ${getPriorityBadge(
              computeProfitPriority(profitAnalytics?.profit_margin || 0)
            )}`}>Priority</span>
          </div>
          <div className="bg-gray-900 p-6 rounded-lg border border-gray-700">
            <p className="text-gray-400 text-sm">Dead Products</p>
            <p className="text-white text-2xl font-bold mt-1">
              {salesIntelligence?.dead_products?.length || 0}
            </p>
            <span className="inline-block mt-2 px-2 py-1 rounded text-xs bg-red-600 text-white">
              Critical
            </span>
          </div>
        </div>
      </div>

      {/* ===== SECTION 2: SALES INTELLIGENCE ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-purple-900/20 to-purple-800/20 border border-purple-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            🎯 Sales Intelligence
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            Top performers & dead products analysis
          </p>
        </div>

        {salesIntelligence ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Products */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-green-400 text-lg font-semibold mb-4">
                ✅ Top Performing Products
              </h3>
              <div className="space-y-3">
                {salesIntelligence.top_products?.map((product, idx) => (
                  <div
                    key={idx}
                    className="bg-gradient-to-r from-green-900/20 to-green-800/10 p-4 rounded-lg border border-green-600"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-white font-semibold text-lg">
                          {idx + 1}. {product.product__name}
                        </p>
                        <p className="text-green-400 text-sm">
                          Sales: {product.total_sold} units
                        </p>
                      </div>
                      <span className="bg-green-500/20 border border-green-500 px-3 py-1 rounded text-green-400 text-sm font-semibold">
                        #1 Seller
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Dead Products - Decision Alert */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-red-400 text-lg font-semibold mb-4">
                ⚠️ Dead Products (Discontinue?)
              </h3>
              {salesIntelligence.dead_products?.length > 0 ? (
                <div className="space-y-3">
                  {salesIntelligence.dead_products.map((product, idx) => (
                    <div
                      key={idx}
                      className="bg-gradient-to-r from-red-900/20 to-red-800/10 p-4 rounded-lg border border-red-600"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-white font-semibold">
                            {product.product__name}
                          </p>
                          <p className="text-red-400 text-sm">
                            Only {product.total_sold} units sold
                          </p>
                          <p className="text-gray-400 text-xs mt-1">
                            Decision: Remove from inventory or re-evaluate
                            pricing
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-green-400">All products performing well!</p>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500 p-4 rounded-lg text-red-400">
            Failed to load sales intelligence
          </div>
        )}
      </div>

      {/* ===== SECTION 3: REORDER ALERTS PANEL ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-orange-900/20 to-orange-800/20 border border-orange-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            ⚠️ Reorder Alerts
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            Items needing immediate restocking
          </p>
        </div>
        {reorderRecommendations ? (
          <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left text-gray-400 py-3 px-4">Product</th>
                  <th className="text-right text-gray-400 py-3 px-4">
                    Reorder Qty
                  </th>
                  <th className="text-center text-gray-400 py-3 px-4">
                    Priority
                  </th>
                </tr>
              </thead>
              <tbody>
                {reorderRecommendations
                  .filter((i) => i.status === "REORDER")
                  .map((item, idx) => (
                    <tr
                      key={idx}
                      className="border-b border-gray-800 hover:bg-gray-800/50"
                    >
                      <td className="text-white py-4 px-4 font-semibold">
                        {item.product}
                      </td>
                      <td
                        className={`text-right py-4 px-4 font-bold ${
                          item.status === "REORDER"
                            ? "text-red-400"
                            : "text-green-400"
                        }`}
                      >
                        {item.recommended_reorder}
                      </td>
                      <td className="text-center py-4 px-4">
                        <span
                          className={`inline-block px-2 py-1 rounded text-xs ${getPriorityBadge(
                            computeReorderPriority(item.recommended_reorder)
                          )}`}
                        >
                          {computeReorderPriority(item.recommended_reorder)}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500 p-4 rounded-lg text-red-400">
            Failed to load reorder recommendations
          </div>
        )}
      </div>

      {/* ===== SECTION 4: PROFIT OPTIMIZATION ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-orange-900/20 to-orange-800/20 border border-orange-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            📦 Reorder Recommendations
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            AI-driven inventory optimization based on demand predictions
          </p>
        </div>

        {reorderRecommendations ? (
          <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left text-gray-400 py-3 px-4">Product</th>
                  <th className="text-right text-gray-400 py-3 px-4">
                    Current Stock
                  </th>
                  <th className="text-right text-gray-400 py-3 px-4">
                    Predicted Demand
                  </th>
                  <th className="text-right text-gray-400 py-3 px-4">
                    Reorder Qty
                  </th>
                  <th className="text-center text-gray-400 py-3 px-4">
                    Status
                  </th>
                  <th className="text-left text-gray-400 py-3 px-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {reorderRecommendations.map((item, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-gray-800 hover:bg-gray-800/50"
                  >
                    <td className="text-white py-4 px-4 font-semibold">
                      {item.product}
                    </td>
                    <td className="text-right text-blue-400 py-4 px-4">
                      {item.current_stock}
                    </td>
                    <td className="text-right text-purple-400 py-4 px-4">
                      {item.predicted_demand}
                    </td>
                    <td
                      className={`text-right py-4 px-4 font-bold ${
                        item.status === "REORDER"
                          ? "text-red-400"
                          : "text-green-400"
                      }`}
                    >
                      {item.recommended_reorder}
                    </td>
                    <td className="text-center py-4 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${getDecisionStatus(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-left">
                      {item.status === "REORDER" ? (
                        <button
                          onClick={() => handleReorderItem(item)}
                          disabled={reorderingKey === item.product}
                          className="bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white px-3 py-1 rounded text-xs font-semibold cursor-pointer transition"
                        >
                          {reorderingKey === item.product ? "Ordering..." : "🛒 Place Order"}
                        </button>
                      ) : (
                        <span className="text-gray-500 text-xs">
                          No action needed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500 p-4 rounded-lg text-red-400">
            Failed to load reorder recommendations
          </div>
        )}
      </div>

      {/* ===== SECTION 4: PROFIT OPTIMIZATION ===== */}
      <div className="mb-12">
        <div className="bg-gradient-to-r from-green-900/20 to-green-800/20 border border-green-500 p-6 rounded-lg mb-6">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            💰 Profit Optimization
          </h2>
          <p className="text-gray-300 text-sm mt-1">
            Strategic pricing & margin recommendations
          </p>
        </div>

        {profitAnalytics ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Key Metrics */}
            <div className="space-y-4">
              <div className="bg-gray-900 p-5 rounded-xl border border-green-600">
                <p className="text-gray-400 text-sm">Total Profit</p>
                <p className="text-green-400 text-3xl font-bold">
                  ₹ {profitAnalytics.total_profit?.toFixed(0)}
                </p>
              </div>

              <div className="bg-gray-900 p-5 rounded-xl border border-purple-600">
                <p className="text-gray-400 text-sm">Profit Margin</p>
                <p className="text-purple-400 text-3xl font-bold">
                  {profitAnalytics.profit_margin?.toFixed(1)}%
                </p>
              </div>

              <div className="bg-gray-900 p-5 rounded-xl border border-blue-600">
                <p className="text-gray-400 text-sm">Total Revenue</p>
                <p className="text-blue-400 text-2xl font-bold">
                  ₹ {profitAnalytics.total_revenue?.toFixed(0)}
                </p>
              </div>
            </div>

            {/* Most Profitable */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-green-400 text-lg font-semibold mb-4">
                🏆 Most Profitable
              </h3>
              <div className="space-y-2">
                {profitAnalytics.most_profitable?.map((product, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-800 p-3 rounded-lg border border-green-500/30"
                  >
                    <p className="text-white font-semibold text-sm">
                      {idx + 1}. {product.product}
                    </p>
                    <p className="text-green-400 text-sm">
                      ₹ {product.profit.toFixed(0)} profit
                    </p>
                    <p className="text-gray-400 text-xs">
                      {product.margin.toFixed(1)}% margin
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommendations */}
            <div className="bg-gray-900 p-6 rounded-2xl shadow-lg border border-gray-700">
              <h3 className="text-yellow-400 text-lg font-semibold mb-4">
                💡 Recommendations
              </h3>
              <div className="space-y-3 text-sm">
                {profitAnalytics.profit_margin < 15 ? (
                  <div className="bg-red-900/20 border border-red-500 p-3 rounded-lg">
                    <p className="text-red-300 font-semibold">
                      ⚠️ Low Margin Alert
                    </p>
                    <p className="text-red-200 text-xs mt-1">
                      Increase prices or reduce COGS to improve profitability
                    </p>
                  </div>
                ) : (
                  <div className="bg-green-900/20 border border-green-500 p-3 rounded-lg">
                    <p className="text-green-300 font-semibold">
                      ✅ Healthy Margin
                    </p>
                    <p className="text-green-200 text-xs mt-1">
                      Focus on scaling volume
                    </p>
                  </div>
                )}

                {profitAnalytics.least_profitable?.length > 0 && (
                  <div className="bg-yellow-900/20 border border-yellow-500 p-3 rounded-lg">
                    <p className="text-yellow-300 font-semibold">
                      📊 Review Low-Margin Items
                    </p>
                    <p className="text-yellow-200 text-xs mt-1">
                      {profitAnalytics.least_profitable.length} products need
                      pricing review
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-red-900/20 border border-red-500 p-4 rounded-lg text-red-400">
            Failed to load profit optimization data
          </div>
        )}
      </div>

      {/* AI Summary & Decisions */}
      <div className="bg-gradient-to-r from-indigo-900/30 to-purple-900/30 border border-indigo-500 p-8 rounded-2xl">
        <h2 className="text-white text-2xl font-bold mb-4">
          🎯 AI Decision Summary
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-gray-400 text-sm">Immediate Actions</p>
            <p className="text-yellow-400 text-lg font-bold mt-1">
              {reorderRecommendations?.filter((r) => r.status === "REORDER")
                .length || 0}{" "}
              items to reorder
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Sales Performance</p>
            <p className="text-blue-400 text-lg font-bold mt-1">
              {salesIntelligence?.top_products?.length || 0} top performers
            </p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Profitability Status</p>
            <p
              className={`text-lg font-bold mt-1 ${
                profitAnalytics?.profit_margin > 20
                  ? "text-green-400"
                  : "text-red-400"
              }`}
            >
              {profitAnalytics?.profit_margin?.toFixed(1)}% margin
            </p>
          </div>
        </div>
      </div>

      {/* Pop-up Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 max-w-sm px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-3 text-sm font-semibold transition-all ${
            toast.type === "success"
              ? "bg-emerald-950/95 border-emerald-500 text-emerald-200"
              : "bg-rose-950/95 border-rose-500 text-rose-200"
          }`}
        >
          <span>{toast.type === "success" ? "✅" : "⚠️"}</span>
          <span className="flex-1">{toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Place Order Modal */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">🛒 Place New Order</h2>
              <button
                onClick={() => setOrderModalOpen(false)}
                className="text-slate-400 hover:text-white text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            {orderError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/60 border border-rose-500/60 text-rose-200 text-xs">
                ⚠️ {orderError}
              </div>
            )}
            {orderSuccess && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-950/60 border border-emerald-500/60 text-emerald-200 text-xs">
                ✅ {orderSuccess}
              </div>
            )}

            <form onSubmit={handlePlaceOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Product *
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">-- Select Product --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                      {p.name} — ${Number(p.price).toFixed(2)} ({p.stock > 0 ? `${p.stock} in stock` : "Out of Stock"})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Quantity * {selectedProduct ? `(Max: ${selectedProduct.stock})` : ""}
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedProduct ? selectedProduct.stock : 1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Walk-in Customer or John Doe"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Customer Phone (Optional)
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. +1 555 123 4567"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {selectedProduct && (
                <div className="p-3 rounded-xl bg-slate-800/70 border border-slate-700 flex items-center justify-between text-sm">
                  <span className="text-slate-300">Order Total:</span>
                  <span className="font-bold text-emerald-400">
                    ${(Number(selectedProduct.price) * Math.max(0, Number(quantity) || 0)).toFixed(2)}
                  </span>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingOrder ? "Placing..." : "Confirm Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AIInsights;