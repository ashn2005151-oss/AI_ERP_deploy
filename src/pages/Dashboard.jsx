import { useEffect, useState } from "react";
import { getDashboardSummary } from "../api/dashboard";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
  getStockAlerts
} from "../api/inventory";
import {
  getOrders,
  createOrder,
  deleteOrder,
  getSalesTrend,
  getProfitAnalytics,
  getMLForecast,
  getSalesIntelligence
} from "../api/sales";
import {
  getAIDecisionAlerts,
  executeAIDecision,
  getNotificationSettings,
  updateNotificationSettings,
  sendAlertNotification
} from "../api/aiAlerts";

function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Core Datasets
  const [summary, setSummary] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [aiAlerts, setAiAlerts] = useState([]);
  const [aiSummary, setAiSummary] = useState({});
  const [salesTrend, setSalesTrend] = useState([]);
  const [profitAnalytics, setProfitAnalytics] = useState({});
  const [mlForecast, setMlForecast] = useState({});
  const [intelligence, setIntelligence] = useState({});

  // UI Control & Filter States
  const [searchFilter, setSearchFilter] = useState("");
  const [actionExecuting, setActionExecuting] = useState(null);

  // Modals
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showStockModal, setShowStockModal] = useState(null);
  const [stockInput, setStockInput] = useState("");
  const [showOrderModal, setShowOrderModal] = useState(false);

  // Forms
  const [productForm, setProductForm] = useState({ name: "", price: "", cost: "", stock: "" });
  const [orderForm, setOrderForm] = useState({ product_id: "", quantity: "1" });
  const [settingsForm, setSettingsForm] = useState({ email: "", whatsapp: "", sms: "" });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    loadAllStoreData();
  }, []);

  const loadAllStoreData = async () => {
    try {
      setLoading(true);
      const [
        dashRes,
        prodRes,
        ordersRes,
        alertsRes,
        trendRes,
        profitRes,
        mlRes,
        intelRes,
        settingsRes
      ] = await Promise.all([
        getDashboardSummary(),
        getProducts(),
        getOrders(),
        getAIDecisionAlerts(),
        getSalesTrend(),
        getProfitAnalytics(),
        getMLForecast(),
        getSalesIntelligence(),
        getNotificationSettings()
      ]);

      setSummary(dashRes);
      setProducts(prodRes);
      setOrders(ordersRes);
      setAiAlerts(alertsRes.alerts || []);
      setAiSummary({
        total: alertsRes.total_alerts || 0,
        critical: alertsRes.critical_alerts || 0,
        high: alertsRes.high_alerts || 0,
        medium: alertsRes.medium_alerts || 0,
        low: alertsRes.low_alerts || 0
      });
      setSalesTrend(trendRes);
      setProfitAnalytics(profitRes);
      setMlForecast(mlRes);
      setIntelligence(intelRes);

      if (settingsRes.settings) {
        setSettingsForm({
          email: settingsRes.settings.email_recipient || "",
          whatsapp: settingsRes.settings.whatsapp_recipient || "",
          sms: settingsRes.settings.sms_recipient || ""
        });
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load SME store data");
    } fontally: {
      setLoading(false);
    }
  };

  // Product Actions
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await createProduct({
        name: productForm.name,
        price: parseFloat(productForm.price),
        cost: parseFloat(productForm.cost || 0),
        stock: parseInt(productForm.stock)
      });
      setShowAddProductModal(false);
      setProductForm({ name: "", price: "", cost: "", stock: "" });
      loadAllStoreData();
    } catch (err) {
      alert("Failed to create product: " + (err.response?.data?.error || err.message));
    }
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await updateProduct(editingProduct.id || editingProduct.product_id, {
        name: productForm.name,
        price: parseFloat(productForm.price),
        cost: parseFloat(productForm.cost || 0),
        stock: parseInt(productForm.stock)
      });
      setEditingProduct(null);
      setProductForm({ name: "", price: "", cost: "", stock: "" });
      loadAllStoreData();
    } catch (err) {
      alert("Failed to update product: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete product "${name}"?`)) return;
    try {
      await deleteProduct(id);
      loadAllStoreData();
    } catch (err) {
      alert("Failed to delete product: " + (err.response?.data?.error || err.message));
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!showStockModal) return;
    try {
      await adjustStock(showStockModal.id || showStockModal.product_id, {
        stock: parseInt(stockInput)
      });
      setShowStockModal(null);
      setStockInput("");
      loadAllStoreData();
    } catch (err) {
      alert("Failed to adjust stock: " + (err.response?.data?.error || err.message));
    }
  };

  // Order Actions
  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (!orderForm.product_id || !orderForm.quantity) {
      alert("Please select a product and valid quantity");
      return;
    }
    try {
      await createOrder({
        product_id: parseInt(orderForm.product_id),
        quantity: parseInt(orderForm.quantity)
      });
      setShowOrderModal(false);
      setOrderForm({ product_id: "", quantity: "1" });
      loadAllStoreData();
      alert("Sales order completed! Stock updated and registered users notified if stock is low.");
    } catch (err) {
      alert("Failed to create sales order: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteOrder = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    try {
      await deleteOrder(id);
      loadAllStoreData();
    } catch (err) {
      alert("Failed to cancel order: " + (err.response?.data?.error || err.message));
    }
  };

  // AI Decision Execution Actions
  const handleExecuteAIDecision = async (actionType, alertData, extraData = {}) => {
    const key = `${actionType}-${alertData.product_id || alertData.title}`;
    setActionExecuting(key);

    try {
      const payload = {
        action: actionType,
        product_id: alertData.product_id,
        ...extraData
      };
      const res = await executeAIDecision(payload);
      alert(`AI Execution Completed: ${res.message}`);
      loadAllStoreData();
    } catch (err) {
      alert("Execution failed: " + (err.response?.data?.error || err.message));
    } finally {
      setActionExecuting(null);
    }
  };

  const handleSendChannelAlert = async (alertData, type) => {
    const recipient = type === 'email' ? settingsForm.email : type === 'whatsapp' ? settingsForm.whatsapp : settingsForm.sms;
    if (!recipient) {
      alert(`Please set a recipient for ${type.toUpperCase()} in the Registered User Profile section at the bottom.`);
      return;
    }
    const key = `send-${type}-${alertData.product_id || alertData.title}`;
    setActionExecuting(key);
    try {
      await sendAlertNotification(alertData, type, recipient);
      alert(`Notification dispatched via ${type.toUpperCase()} to ${recipient}!`);
    } catch (err) {
      alert(`Failed to send alert via ${type}: ` + (err.response?.data?.error || err.message));
    } finally {
      setActionExecuting(null);
    }
  };

  // Settings Action
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateNotificationSettings(settingsForm);
      alert("Registered user notification preferences updated! Automatic alerts will use these channels.");
    } catch (err) {
      alert("Failed to save preferences: " + (err.response?.data?.error || err.message));
    } finally {
      setSavingSettings(false);
    }
  };

  const getStatusBadge = (stock) => {
    if (stock <= 0) return { text: "Out of Stock", class: "bg-rose-900/90 text-white font-extrabold border border-rose-700" };
    if (stock <= 5) return { text: "Critical", class: "bg-rose-600 text-white font-bold" };
    if (stock <= 10) return { text: "Low Stock", class: "bg-amber-500 text-slate-950 font-bold" };
    return { text: "In Stock", class: "bg-emerald-600 text-white font-semibold" };
  };

  const filteredProducts = products.filter(p =>
    (p.product_name || p.name || "").toLowerCase().includes(searchFilter.toLowerCase())
  );

  const totalInventoryValue = products.reduce((sum, p) => sum + ((p.price || 0) * (p.stock || 0)), 0);
  const outOfStockCount = products.filter(p => (p.stock || 0) <= 0).length;
  const criticalCount = products.filter(p => (p.stock || 0) > 0 && (p.stock || 0) <= 5).length;
  const lowCount = products.filter(p => (p.stock || 0) > 5 && (p.stock || 0) <= 10).length;

  if (loading && !summary) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-200">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <div className="text-lg font-bold tracking-wide">Initializing All-in-One SME Command Center...</div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 bg-slate-950 min-h-screen text-slate-100 space-y-10">

      {/* STORE CONTROL HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-slate-900/80 border border-slate-800/80 p-6 rounded-3xl backdrop-blur-xl shadow-2xl">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              LIVE SME STORE ONLINE
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <span>🤖</span> AI Agent Monitoring
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            SME Store Command Center
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Registered Store Owner Portal — Complete Inventory, Orders, AI Decisions & Auto-Notifications
          </p>
        </div>

        {/* Action Controls Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => window.open("/store", "_blank")}
            className="px-4 py-2.5 bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/40 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-500/10 flex items-center gap-2"
          >
            <span>🏪</span> Public Customer Storefront
          </button>
          <button
            onClick={() => {
              setProductForm({ name: "", price: "", cost: "", stock: "" });
              setShowAddProductModal(true);
            }}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center gap-2"
          >
            <span>➕</span> Add Product
          </button>
          <button
            onClick={() => {
              if (products.length > 0) {
                setOrderForm({ product_id: (products[0].id || products[0].product_id).toString(), quantity: "1" });
              }
              setShowOrderModal(true);
            }}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs rounded-xl transition shadow-lg shadow-emerald-600/30 flex items-center gap-2"
          >
            <span>🛒</span> New Sales Order
          </button>
          <button
            onClick={() => loadAllStoreData()}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 font-bold text-xs rounded-xl transition border border-slate-700 text-slate-200 flex items-center gap-2"
          >
            <span>🔄</span> Refresh Store
          </button>
        </div>

      </div>

      {/* EXECUTIVE KPI GRID */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Total Revenue</div>
          <div className="text-2xl font-black text-emerald-400">${(profitAnalytics.total_revenue || 0).toFixed(2)}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Net Profit</div>
          <div className="text-2xl font-black text-teal-300">${(profitAnalytics.total_profit || 0).toFixed(2)}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Profit Margin</div>
          <div className="text-2xl font-black text-purple-400">{(profitAnalytics.profit_margin || 0).toFixed(1)}%</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Total Stock Value</div>
          <div className="text-2xl font-black text-indigo-300">${totalInventoryValue.toFixed(2)}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Out / Critical</div>
          <div className="text-2xl font-black text-rose-400">{outOfStockCount + criticalCount}</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 p-5 rounded-2xl backdrop-blur shadow-md">
          <div className="text-slate-400 text-[11px] font-bold uppercase tracking-wider mb-1">Sales Orders</div>
          <div className="text-2xl font-black text-amber-300">{orders.length}</div>
        </div>
      </div>

      {/* SECTION 1: LIVE INVENTORY MANAGEMENT & PRODUCT TABLE */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              <span>📦</span> Product & Stock Inventory Hub
            </h2>
            <p className="text-xs text-slate-400">Manage catalog, pricing, cost of goods, and real-time stock levels</p>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="🔍 Search products..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="px-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500 w-full md:w-64"
            />
            <button
              onClick={() => {
                setProductForm({ name: "", price: "", cost: "", stock: "" });
                setShowAddProductModal(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl transition shadow-md shadow-indigo-600/30 whitespace-nowrap"
            >
              ➕ Add Product
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800/80">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider font-extrabold border-b border-slate-800">
                <th className="text-left py-3.5 px-4">Product Name</th>
                <th className="text-right py-3.5 px-4">Stock</th>
                <th className="text-right py-3.5 px-4">Selling Price</th>
                <th className="text-right py-3.5 px-4">Cost Price</th>
                <th className="text-right py-3.5 px-4">Profit Margin</th>
                <th className="text-center py-3.5 px-4">Stock Status</th>
                <th className="text-center py-3.5 px-4">Management Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    No products matching filter. Click "+ Add Product" to add items!
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const pid = p.id || p.product_id;
                  const badge = getStatusBadge(p.stock);
                  const price = p.price || 0;
                  const cost = p.cost || 0;
                  const margin = price > 0 ? (((price - cost) / price) * 100).toFixed(1) : 0;

                  return (
                    <tr key={pid} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-bold text-white text-sm">{p.product_name || p.name}</td>
                      <td className={`text-right py-3.5 px-4 font-extrabold ${p.stock <= 0 ? 'text-rose-500' : p.stock <= 5 ? 'text-rose-400' : p.stock <= 10 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {p.stock} units
                      </td>
                      <td className="text-right py-3.5 px-4 text-emerald-400 font-bold">${price}</td>
                      <td className="text-right py-3.5 px-4 text-indigo-300">${cost}</td>
                      <td className="text-right py-3.5 px-4 text-purple-400 font-bold">{margin}%</td>
                      <td className="text-center py-3.5 px-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] uppercase tracking-wider ${badge.class}`}>
                          {badge.text}
                        </span>
                      </td>
                      <td className="text-center py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setShowStockModal(p);
                              setStockInput(p.stock.toString());
                            }}
                            className="px-2.5 py-1 bg-amber-600/30 hover:bg-amber-600 text-amber-300 rounded-lg text-[11px] font-bold border border-amber-500/40 transition"
                          >
                            ✏️ Stock
                          </button>
                          <button
                            onClick={() => {
                              setEditingProduct(p);
                              setProductForm({ name: p.product_name || p.name, price: p.price, cost: p.cost, stock: p.stock });
                            }}
                            className="px-2.5 py-1 bg-indigo-600/30 hover:bg-indigo-600 text-indigo-300 rounded-lg text-[11px] font-bold border border-indigo-500/40 transition"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(pid, p.product_name || p.name)}
                            className="px-2.5 py-1 bg-rose-600/30 hover:bg-rose-600 text-rose-300 rounded-lg text-[11px] font-bold border border-rose-500/40 transition"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: LIVE SALES ORDER PROCESSING */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              <span>🛒</span> Customer Sales & Orders Log
            </h2>
            <p className="text-xs text-slate-400">Process sales orders, trigger automatic inventory deduction, and auto-notify user</p>
          </div>
          <button
            onClick={() => {
              if (products.length > 0) {
                setOrderForm({ product_id: (products[0].id || products[0].product_id).toString(), quantity: "1" });
              }
              setShowOrderModal(true);
            }}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/30"
          >
            🛒 Create Sales Order
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800/80">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-950 text-slate-400 uppercase text-[10px] tracking-wider font-extrabold border-b border-slate-800">
                <th className="text-left py-3.5 px-4">Order ID</th>
                <th className="text-left py-3.5 px-4">Product Name</th>
                <th className="text-right py-3.5 px-4">Unit Price</th>
                <th className="text-right py-3.5 px-4">Quantity</th>
                <th className="text-right py-3.5 px-4">Total Amount</th>
                <th className="text-center py-3.5 px-4">Timestamp</th>
                <th className="text-center py-3.5 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-400">
                    No sales orders logged yet. Click "Create Sales Order" to record customer sales!
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id || o.order_id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-mono text-slate-400">#{o.id || o.order_id}</td>
                    <td className="py-3.5 px-4 font-bold text-white text-sm">{o.product_name}</td>
                    <td className="text-right py-3.5 px-4 text-slate-300">${o.unit_price}</td>
                    <td className="text-right py-3.5 px-4 text-emerald-400 font-extrabold">{o.quantity}</td>
                    <td className="text-right py-3.5 px-4 text-emerald-400 font-black">${o.total_price?.toFixed(2)}</td>
                    <td className="text-center py-3.5 px-4 text-[11px] text-slate-400">
                      {o.created_at ? new Date(o.created_at).toLocaleString() : 'N/A'}
                    </td>
                    <td className="text-center py-3.5 px-4">
                      <button
                        onClick={() => handleDeleteOrder(o.id || o.order_id)}
                        className="px-2.5 py-1 bg-rose-600/30 hover:bg-rose-600 text-rose-300 rounded-lg text-[11px] font-bold border border-rose-500/40 transition"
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

      {/* SECTION 3: AUTONOMOUS AI DECISION AGENT CENTER */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              <span>🤖</span> Autonomous AI Decision Agent
            </h2>
            <p className="text-xs text-slate-400">Live AI business monitoring, 1-click execution, and automatic notifications to registered user</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full text-xs font-bold">
              {aiSummary.total || 0} Active AI Alerts
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {aiAlerts.length === 0 ? (
            <div className="bg-slate-950 p-8 rounded-2xl text-center border border-slate-800">
              <div className="text-3xl mb-2">✅</div>
              <p className="text-slate-300 font-bold">Store running in optimal condition!</p>
            </div>
          ) : (
            aiAlerts.map((alert, idx) => {
              const reorderKey = `REORDER_STOCK-${alert.product_id || alert.title}`;
              const discontinueKey = `DISCONTINUE_PRODUCT-${alert.product_id || alert.title}`;

              return (
                <div
                  key={idx}
                  className={`p-5 rounded-2xl border-l-4 backdrop-blur shadow-md ${
                    alert.priority === 'CRITICAL' ? 'border-rose-500 bg-rose-950/20 border-slate-800' :
                    alert.priority === 'HIGH' ? 'border-amber-500 bg-amber-950/20 border-slate-800' :
                    alert.priority === 'MEDIUM' ? 'border-yellow-500 bg-yellow-950/20 border-slate-800' :
                    'border-emerald-500 bg-emerald-950/20 border-slate-800'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xl">🤖</span>
                        <h3 className="text-lg font-bold text-white">{alert.title}</h3>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          alert.priority === 'CRITICAL' ? 'bg-rose-600 text-white' :
                          alert.priority === 'HIGH' ? 'bg-amber-600 text-white' :
                          alert.priority === 'MEDIUM' ? 'bg-yellow-500 text-black' :
                          'bg-emerald-600 text-white'
                        }`}>
                          {alert.priority}
                        </span>
                      </div>
                      <p className="text-slate-300 text-xs mb-3">{alert.message}</p>

                      {alert.recommended_action && (
                        <div className="p-2.5 bg-slate-950/80 border border-slate-800 rounded-xl text-xs">
                          <span className="text-indigo-400 font-bold uppercase text-[10px]">AI Action Recommendation:</span>
                          <p className="text-slate-200 mt-0.5">{alert.recommended_action}</p>
                        </div>
                      )}
                    </div>

                    {/* 1-Click Execution */}
                    <div className="flex flex-col gap-2 min-w-[210px]">
                      {alert.decision === 'REORDER_IMMEDIATELY' || alert.decision === 'MONITOR_STOCK' ? (
                        <button
                          onClick={() => handleExecuteAIDecision('REORDER_STOCK', alert, { amount: 30 })}
                          disabled={actionExecuting === reorderKey}
                          className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                        >
                          ⚡ 1-Click Reorder (+30 Units)
                        </button>
                      ) : null}

                      {alert.decision === 'REVIEW_PRODUCT_STRATEGY' ? (
                        <button
                          onClick={() => handleExecuteAIDecision('DISCONTINUE_PRODUCT', alert)}
                          disabled={actionExecuting === discontinueKey}
                          className="w-full px-4 py-2.5 bg-rose-600 hover:bg-rose-500 font-bold text-xs rounded-xl transition shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5"
                        >
                          🗑️ Discontinue Product
                        </button>
                      ) : null}

                      <div className="grid grid-cols-3 gap-1">
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'email')}
                          className="py-1 bg-indigo-600/40 hover:bg-indigo-600 text-indigo-200 text-[10px] font-bold rounded-lg transition border border-indigo-500/40"
                        >
                          📧 Email
                        </button>
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'whatsapp')}
                          className="py-1 bg-emerald-600/40 hover:bg-emerald-600 text-emerald-200 text-[10px] font-bold rounded-lg transition border border-emerald-500/40"
                        >
                          💬 WhatsApp
                        </button>
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'sms')}
                          className="py-1 bg-amber-600/40 hover:bg-amber-600 text-amber-200 text-[10px] font-bold rounded-lg transition border border-amber-500/40"
                        >
                          📱 SMS
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECTION 4: STORE ANALYTICS & ML DEMAND FORECASTS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <span>🔥</span> Top Products vs Dead Products
          </h2>
          <div className="space-y-3">
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">Best Sellers</h4>
              {(intelligence.top_products || []).slice(0, 3).map((tp, idx) => (
                <div key={idx} className="flex justify-between items-center py-1 text-xs text-slate-300">
                  <span>{tp.product__name}</span>
                  <span className="font-bold text-emerald-400">{tp.total_sold} sold</span>
                </div>
              ))}
            </div>
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider mb-2">Dead / Low Sales Products</h4>
              {(intelligence.dead_products || []).length === 0 ? (
                <p className="text-xs text-slate-400">No dead products detected</p>
              ) : (
                (intelligence.dead_products || []).slice(0, 3).map((dp, idx) => (
                  <div key={idx} className="flex justify-between items-center py-1 text-xs text-slate-300">
                    <span>{dp.product__name}</span>
                    <span className="font-bold text-rose-400">{dp.total_sold} sold</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl space-y-4">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <span>📈</span> ML Linear Regression Demand Forecast
          </h2>
          <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
            <div className="text-xs text-slate-400 flex justify-between">
              <span>Engine: <strong className="text-indigo-300">{mlForecast.model || "Linear Regression"}</strong></span>
              <span>Horizon: <strong className="text-indigo-300">{mlForecast.horizon || "Next Week"}</strong></span>
            </div>
            <div className="space-y-2">
              {(mlForecast.predictions || []).map((pred, idx) => (
                <div key={idx} className="flex justify-between items-center py-1.5 border-b border-slate-800/50 text-xs">
                  <span className="text-slate-200 font-medium">{pred.product || `Product ${idx + 1}`}</span>
                  <span className="font-extrabold text-indigo-400">{pred.predicted_demand || 0} units expected</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 5: REGISTERED USER NOTIFICATION PROFILE */}
      <div className="bg-slate-900/80 border border-slate-800/80 rounded-3xl p-6 shadow-xl backdrop-blur-xl">
        <h2 className="text-xl font-black text-white mb-1 flex items-center gap-2">
          <span>⚙️</span> Registered User Auto-Notification Profile
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          Store registered email and phone numbers. Whenever stock becomes low or out-of-stock, notifications are dispatched automatically!
        </p>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              📧 Registered User Email
            </label>
            <input
              type="email"
              placeholder="user@smebusiness.com"
              value={settingsForm.email}
              onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              💬 Registered WhatsApp Number
            </label>
            <input
              type="tel"
              placeholder="+1234567890"
              value={settingsForm.whatsapp}
              onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
              📱 Registered SMS Phone Number
            </label>
            <input
              type="tel"
              placeholder="+1234567890"
              value={settingsForm.sms}
              onChange={(e) => setSettingsForm({ ...settingsForm, sms: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl transition shadow-lg shadow-indigo-600/30"
            >
              {savingSettings ? "Saving Preferences..." : "Save Registered User Notification Profile"}
            </button>
          </div>
        </form>
      </div>

      {/* MODAL: ADD / EDIT PRODUCT */}
      {(showAddProductModal || editingProduct) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl w-full max-w-md shadow-2xl space-y-6">
            <h3 className="text-2xl font-black text-white">
              {editingProduct ? "✏️ Edit Product Details" : "➕ Add New Product"}
            </h3>
            <form onSubmit={editingProduct ? handleUpdateProduct : handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Ergonomic Office Chair"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                    placeholder="149.99"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Cost Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.cost}
                    onChange={(e) => setProductForm({ ...productForm, cost: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                    placeholder="80.00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Initial Stock Level</label>
                <input
                  type="number"
                  required
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                  placeholder="25"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProductModal(false);
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl text-white shadow-lg shadow-indigo-600/30"
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: QUICK STOCK ADJUSTMENT */}
      {showStockModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl w-full max-w-sm shadow-2xl space-y-6">
            <div>
              <h3 className="text-xl font-black text-white">Quick Stock Adjustment</h3>
              <p className="text-xs text-slate-400 mt-1">{showStockModal.product_name || showStockModal.name}</p>
            </div>

            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">New Total Stock Level</label>
                <input
                  type="number"
                  required
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-2xl text-xl font-black text-center text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStockInput((prev) => (parseInt(prev || 0) + 10).toString())}
                  className="py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-300"
                >
                  +10 Units
                </button>
                <button
                  type="button"
                  onClick={() => setStockInput((prev) => (parseInt(prev || 0) + 50).toString())}
                  className="py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold text-slate-300"
                >
                  +50 Units
                </button>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowStockModal(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 font-bold text-xs rounded-xl text-white shadow-lg shadow-amber-600/30"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE SALES ORDER */}
      {showOrderModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl w-full max-w-md shadow-2xl space-y-6">
            <div>
              <h3 className="text-2xl font-black text-white">🛒 Create Sales Order</h3>
              <p className="text-xs text-slate-400 mt-1">Deducts stock automatically and dispatches low-stock alerts</p>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Select Product</label>
                <select
                  required
                  value={orderForm.product_id}
                  onChange={(e) => setOrderForm({ ...orderForm, product_id: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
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
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Order Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={orderForm.quantity}
                  onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowOrderModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs rounded-xl text-white shadow-lg shadow-emerald-600/30"
                >
                  Complete Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
