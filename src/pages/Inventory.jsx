import { useEffect, useState } from "react";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
  getStockAlerts,
  getReorderRecommendations
} from "../api/inventory";

function Inventory() {
  const [products, setProducts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [reorders, setReorders] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");

  // Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showStockModal, setShowStockModal] = useState(null);
  const [stockInput, setStockInput] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    price: "",
    cost: "",
    stock: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, alertRes, reorderRes] = await Promise.all([
        getProducts(),
        getStockAlerts(),
        getReorderRecommendations(),
      ]);

      setProducts(prodRes);
      setAlerts(alertRes);
      setReorders(reorderRes);
    } catch (err) {
      console.error(err);
      setError("Failed to load inventory data");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await createProduct({
        name: formData.name,
        price: parseFloat(formData.price),
        cost: parseFloat(formData.cost || 0),
        stock: parseInt(formData.stock)
      });
      setShowAddModal(false);
      setFormData({ name: "", price: "", cost: "", stock: "" });
      fetchData();
    } catch (err) {
      alert("Failed to create product: " + (err.response?.data?.error || err.message));
    }
  };

  const handleUpdateProduct = async (e) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await updateProduct(editingProduct.id || editingProduct.product_id, {
        name: formData.name,
        price: parseFloat(formData.price),
        cost: parseFloat(formData.cost || 0),
        stock: parseInt(formData.stock)
      });
      setEditingProduct(null);
      setFormData({ name: "", price: "", cost: "", stock: "" });
      fetchData();
    } catch (err) {
      alert("Failed to update product: " + (err.response?.data?.error || err.message));
    }
  };

  const handleDeleteProduct = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete product "${name}"?`)) return;
    try {
      await deleteProduct(id);
      fetchData();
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
      fetchData();
    } catch (err) {
      alert("Failed to adjust stock: " + (err.response?.data?.error || err.message));
    }
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    setFormData({
      name: p.product_name || p.name,
      price: p.price,
      cost: p.cost,
      stock: p.stock
    });
  };

  const statusClass = (stock) => {
    if (stock <= 0) return "text-red-500 font-bold";
    if (stock <= 5) return "text-red-400 font-semibold";
    if (stock <= 20) return "text-yellow-400 font-semibold";
    return "text-green-400 font-semibold";
  };

  const getStatusBadge = (stock) => {
    if (stock <= 0) return { text: "Out of Stock", class: "bg-red-800 text-white" };
    if (stock <= 5) return { text: "Critical", class: "bg-red-600 text-white" };
    if (stock <= 20) return { text: "Low Stock", class: "bg-yellow-600 text-black" };
    return { text: "In Stock", class: "bg-green-600 text-white" };
  };

  const mergedData = products.map((p) => {
    const reorder = reorders.find((r) => r.product === (p.product_name || p.name));
    const pPrice = parseFloat(p.price || 0);
    const pCost = parseFloat(p.cost || 0);
    return {
      ...p,
      product_name: p.product_name || p.name,
      reorderQty: reorder ? reorder.recommended_reorder : 0,
      predictedDemand: reorder ? reorder.predicted_demand : 0,
      profitMargin: pPrice > 0 ? (((pPrice - pCost) / pPrice) * 100).toFixed(1) : 0
    };
  });

  const filtered = mergedData.filter((p) =>
    (p.product_name || "").toLowerCase().includes(filter.toLowerCase())
  );

  const outOfStockItems = products.filter(p => p.stock <= 0).length;
  const criticalItems = products.filter(p => p.stock > 0 && p.stock <= 5).length;
  const lowStockItems = products.filter(p => p.stock > 5 && p.stock <= 20).length;
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);

  if (loading && products.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading inventory data...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gray-900 min-h-screen text-white">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-300">
            📦 Product & Stock Management
          </h1>
          <p className="text-gray-400 mt-1">Manage SME inventory, custom stock limits, and reorder thresholds</p>
        </div>
        <button
          onClick={() => {
            setFormData({ name: "", price: "", cost: "", stock: "" });
            setShowAddModal(true);
          }}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 font-semibold rounded-xl transition shadow-lg shadow-blue-600/30 flex items-center gap-2"
        >
          <span>➕</span> Add New Product
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Products</h3>
          <p className="text-3xl font-extrabold">{products.length}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Out / Critical Stock</h3>
          <p className="text-3xl font-extrabold text-red-400">{outOfStockItems + criticalItems}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Low Stock Warning</h3>
          <p className="text-3xl font-extrabold text-yellow-400">{lowStockItems}</p>
        </div>
        <div className="bg-gray-800/80 border border-gray-700/50 p-6 rounded-2xl shadow-md backdrop-blur">
          <h3 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">Total Inventory Value</h3>
          <p className="text-3xl font-extrabold text-emerald-400">${totalValue.toFixed(2)}</p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6 border-b border-gray-800 pb-4">
        <div className="flex space-x-2">
          {["overview", "alerts", "analytics"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-2 px-5 rounded-xl font-medium capitalize transition ${
                activeTab === tab
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                  : "text-gray-400 hover:bg-gray-800 hover:text-white"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="🔍 Search products..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-gray-800 text-white w-full max-w-xs border border-gray-700 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="bg-gray-800/60 border border-gray-700/60 rounded-2xl shadow-xl overflow-hidden backdrop-blur">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-700/80 bg-gray-900/60 text-gray-400 uppercase text-xs tracking-wider">
                  <th className="text-left py-4 px-6">Product</th>
                  <th className="text-right py-4 px-4">Stock</th>
                  <th className="text-right py-4 px-4">Price</th>
                  <th className="text-right py-4 px-4">Cost</th>
                  <th className="text-right py-4 px-4">Margin</th>
                  <th className="text-right py-4 px-4">AI Reorder Qty</th>
                  <th className="text-center py-4 px-4">Status</th>
                  <th className="text-center py-4 px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filtered.map((p) => {
                  const pid = p.id || p.product_id;
                  const status = getStatusBadge(p.stock);
                  return (
                    <tr key={pid} className="hover:bg-gray-800/50 transition">
                      <td className="py-4 px-6 font-semibold text-white">{p.product_name}</td>
                      <td className={`text-right py-4 px-4 ${statusClass(p.stock)}`}>
                        {p.stock} units
                      </td>
                      <td className="text-right py-4 px-4 text-emerald-400 font-medium">${p.price}</td>
                      <td className="text-right py-4 px-4 text-indigo-300">${p.cost || 0}</td>
                      <td className="text-right py-4 px-4 text-purple-400 font-medium">{p.profitMargin}%</td>
                      <td className="text-right py-4 px-4 text-amber-400 font-semibold">{p.reorderQty}</td>
                      <td className="text-center py-4 px-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${status.class}`}>
                          {status.text}
                        </span>
                      </td>
                      <td className="text-center py-4 px-6">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setShowStockModal(p);
                              setStockInput(p.stock.toString());
                            }}
                            className="px-2.5 py-1 bg-amber-600/30 hover:bg-amber-600 text-amber-300 rounded-lg text-xs font-semibold border border-amber-500/40 transition"
                            title="Adjust Stock"
                          >
                            ✏️ Stock
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="px-2.5 py-1 bg-blue-600/30 hover:bg-blue-600 text-blue-300 rounded-lg text-xs font-semibold border border-blue-500/40 transition"
                            title="Edit Details"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(pid, p.product_name)}
                            className="px-2.5 py-1 bg-red-600/30 hover:bg-red-600 text-red-300 rounded-lg text-xs font-semibold border border-red-500/40 transition"
                            title="Delete Product"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ALERTS TAB */}
      {activeTab === "alerts" && (
        <div className="space-y-4">
          {alerts.length === 0 ? (
            <div className="bg-gray-800/60 p-12 rounded-2xl text-center border border-gray-700/60">
              <div className="text-4xl mb-3">✅</div>
              <p className="text-gray-300 text-lg font-medium">All products are adequately stocked!</p>
            </div>
          ) : (
            alerts.map((alert, idx) => (
              <div
                key={idx}
                className={`p-6 rounded-2xl border ${
                  alert.alert_level === "CRITICAL" || alert.alert_level === "OUT_OF_STOCK"
                    ? "bg-red-950/30 border-red-800/80"
                    : "bg-amber-950/30 border-amber-800/80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-lg text-white">{alert.product_name}</h3>
                    <p className="text-gray-300 mt-1">{alert.message}</p>
                    <p className="text-xs text-gray-400 mt-2">Stock remaining: {alert.stock} units</p>
                  </div>
                  <span className={`px-4 py-1.5 rounded-full text-xs font-bold ${
                    alert.alert_level === "CRITICAL" || alert.alert_level === "OUT_OF_STOCK"
                      ? "bg-red-600 text-white"
                      : "bg-amber-500 text-black"
                  }`}>
                    {alert.alert_level}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ANALYTICS TAB */}
      {activeTab === "analytics" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-800/60 p-6 rounded-2xl border border-gray-700/60">
            <h3 className="text-xl font-bold mb-4">Stock Breakdown</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-gray-700">
                <span className="text-emerald-400 font-medium">In Stock (&gt;20 units)</span>
                <span className="font-bold text-white">{products.filter(p => p.stock > 20).length}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-700">
                <span className="text-yellow-400 font-medium">Low Stock (6-20 units)</span>
                <span className="font-bold text-white">{lowStockItems}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-700">
                <span className="text-red-400 font-medium">Critical (1-5 units)</span>
                <span className="font-bold text-white">{criticalItems}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-red-500 font-bold">Out of Stock (0 units)</span>
                <span className="font-bold text-white">{outOfStockItems}</span>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/60 p-6 rounded-2xl border border-gray-700/60">
            <h3 className="text-xl font-bold mb-4">Top AI Reorder Suggestions</h3>
            <div className="space-y-3">
              {reorders
                .filter(r => r.recommended_reorder > 0)
                .slice(0, 5)
                .map((r, idx) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-700/50">
                    <span className="text-gray-200 font-medium">{r.product}</span>
                    <span className="font-bold text-amber-400">+{r.recommended_reorder} units</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {(showAddModal || editingProduct) && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 border border-gray-700 p-8 rounded-2xl w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold mb-6">
              {editingProduct ? "✏️ Edit Product" : "➕ Add New Product"}
            </h2>
            <form onSubmit={editingProduct ? handleUpdateProduct : handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Product Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Wireless Mouse"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Selling Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    placeholder="29.99"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Cost of Goods ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
                    placeholder="15.00"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Stock Quantity</label>
                <input
                  type="number"
                  required
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
                  placeholder="50"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingProduct(null);
                  }}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 rounded-xl font-semibold transition"
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK STOCK ADJUST MODAL */}
      {showStockModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 border border-gray-700 p-8 rounded-2xl w-full max-w-sm shadow-2xl">
            <h2 className="text-xl font-bold mb-2">Adjust Stock</h2>
            <p className="text-sm text-gray-400 mb-6">{showStockModal.product_name || showStockModal.name}</p>

            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">New Total Stock Level</label>
                <input
                  type="number"
                  required
                  value={stockInput}
                  onChange={(e) => setStockInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500 text-lg font-bold text-center"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStockInput((prev) => (parseInt(prev || 0) + 10).toString())}
                  className="flex-1 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs font-semibold"
                >
                  +10 Units
                </button>
                <button
                  type="button"
                  onClick={() => setStockInput((prev) => (parseInt(prev || 0) + 50).toString())}
                  className="flex-1 py-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-xs font-semibold"
                >
                  +50 Units
                </button>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowStockModal(null)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-xl font-medium transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 rounded-xl font-semibold transition"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventory;