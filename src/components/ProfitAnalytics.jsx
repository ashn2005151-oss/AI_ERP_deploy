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
} from "recharts";
import { useState, useEffect } from "react";

function ProfitAnalytics({ trendData, analyticsData }) {
  const [insights, setInsights] = useState({});

  useEffect(() => {
    if (analyticsData) {
      generateInsights();
    }
  }, [analyticsData]);

  const generateInsights = () => {
    const margin = analyticsData.profit_margin || 0;
    const profit = analyticsData.total_profit || 0;

    let recommendation = "";
    let severity = "info"; // info, warning, critical

    if (margin < 10) {
      recommendation =
        "⚠️ Profit margin below 10%. Consider reviewing product pricing or reducing COGS.";
      severity = "critical";
    } else if (margin < 20) {
      recommendation =
        "⚠️ Moderate profit margin. Opportunity to optimize costs or increase prices.";
      severity = "warning";
    } else if (margin >= 30) {
      recommendation =
        "✅ Excellent profit margin! Focus on scaling and increasing order volume.";
      severity = "success";
    } else {
      recommendation =
        "✅ Healthy profit margin. Monitor trends to maintain profitability.";
      severity = "success";
    }

    setInsights({
      recommendation,
      severity,
      trend:
        trendData && trendData.length > 1
          ? trendData[trendData.length - 1].profit >
            trendData[trendData.length - 2].profit
            ? "📈 Profit is trending upward"
            : "📉 Profit is trending downward"
          : "",
    });
  };

  if (!analyticsData || !trendData) {
    return <div className="text-white">Loading profit analytics...</div>;
  }

  const getSeverityColor = (severity) => {
    switch (severity) {
      case "critical":
        return "text-red-500";
      case "warning":
        return "text-yellow-500";
      case "success":
        return "text-green-500";
      default:
        return "text-blue-500";
    }
  };

  const getSeverityBgColor = (severity) => {
    switch (severity) {
      case "critical":
        return "bg-red-900/20 border-red-500";
      case "warning":
        return "bg-yellow-900/20 border-yellow-500";
      case "success":
        return "bg-green-900/20 border-green-500";
      default:
        return "bg-blue-900/20 border-blue-500";
    }
  };

  return (
    <div className="space-y-6 mt-10">
      {/* Profit Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 p-4 rounded-lg border border-blue-500">
          <p className="text-gray-400 text-sm">Total Revenue</p>
          <p className="text-white text-2xl font-bold">
            ₹ {analyticsData.total_revenue?.toFixed(2)}
          </p>
        </div>

        <div className="bg-gray-900 p-4 rounded-lg border border-orange-500">
          <p className="text-gray-400 text-sm">Total Cost</p>
          <p className="text-white text-2xl font-bold">
            ₹ {analyticsData.total_cost?.toFixed(2)}
          </p>
        </div>

        <div className="bg-gray-900 p-4 rounded-lg border border-green-500">
          <p className="text-gray-400 text-sm">Total Profit</p>
          <p className="text-green-400 text-2xl font-bold">
            ₹ {analyticsData.total_profit?.toFixed(2)}
          </p>
        </div>

        <div className="bg-gray-900 p-4 rounded-lg border border-purple-500">
          <p className="text-gray-400 text-sm">Profit Margin</p>
          <p className="text-purple-400 text-2xl font-bold">
            {analyticsData.profit_margin?.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* AI Insights */}
      {insights.recommendation && (
        <div
          className={`p-4 rounded-lg border ${getSeverityBgColor(insights.severity)}`}
        >
          <p className={`${getSeverityColor(insights.severity)} font-semibold`}>
            Decision Insight: {insights.recommendation}
          </p>
          {insights.trend && (
            <p className="text-gray-300 text-sm mt-2">{insights.trend}</p>
          )}
        </div>
      )}

      {/* Profit Trend Chart */}
      <div className="bg-gray-900 p-6 rounded-2xl shadow-lg">
        <h2 className="text-white text-xl font-semibold mb-4">Profit Trend</h2>

        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Revenue"
              />
              <Line
                type="monotone"
                dataKey="cost"
                stroke="#ef4444"
                strokeWidth={2}
                name="Cost"
              />
              <Line
                type="monotone"
                dataKey="profit"
                stroke="#10b981"
                strokeWidth={3}
                name="Profit"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Most Profitable Products */}
      <div className="bg-gray-900 p-6 rounded-2xl shadow-lg">
        <h2 className="text-white text-xl font-semibold mb-4">
          Most Profitable Products
        </h2>

        <div style={{ width: "100%", height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={analyticsData.most_profitable || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="product" stroke="#ccc" />
              <YAxis stroke="#ccc" />
              <Tooltip />
              <Bar dataKey="profit" fill="#10b981" name="Profit (₹)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Least Profitable Products (Risk Alert) */}
      {analyticsData.least_profitable?.length > 0 && (
        <div className="bg-gray-900 p-6 rounded-2xl shadow-lg">
          <h2 className="text-yellow-400 text-xl font-semibold mb-4">
            ⚠️ Low-Margin Products (Decision Alert)
          </h2>
          <p className="text-gray-300 text-sm mb-4">
            These products have low profit margins. Consider reviewing pricing
            strategy or discontinuing.
          </p>

          <div className="space-y-3">
            {analyticsData.least_profitable.map((product, idx) => (
              <div key={idx} className="bg-gray-800 p-4 rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-white font-semibold">{product.product}</p>
                    <p className="text-gray-400 text-sm">
                      Margin: {product.margin.toFixed(2)}% | Sold: {product.quantity} units
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-red-400 font-bold">
                      ₹ {product.profit.toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Products Profitability Table */}
      <div className="bg-gray-900 p-6 rounded-2xl shadow-lg">
        <h2 className="text-white text-xl font-semibold mb-4">
          All Products - Profitability
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 py-2">Product</th>
                <th className="text-right text-gray-400 py-2">Revenue</th>
                <th className="text-right text-gray-400 py-2">Cost</th>
                <th className="text-right text-gray-400 py-2">Profit</th>
                <th className="text-right text-gray-400 py-2">Margin %</th>
                <th className="text-right text-gray-400 py-2">Qty Sold</th>
              </tr>
            </thead>
            <tbody>
              {analyticsData.all_products?.map((product, idx) => (
                <tr key={idx} className="border-b border-gray-800 hover:bg-gray-800">
                  <td className="text-white py-3">{product.product}</td>
                  <td className="text-right text-blue-400">
                    ₹ {product.revenue.toFixed(0)}
                  </td>
                  <td className="text-right text-red-400">
                    ₹ {product.cost.toFixed(0)}
                  </td>
                  <td className="text-right text-green-400 font-semibold">
                    ₹ {product.profit.toFixed(0)}
                  </td>
                  <td className="text-right">
                    <span
                      className={
                        product.margin > 20
                          ? "text-green-400"
                          : product.margin > 10
                          ? "text-yellow-400"
                          : "text-red-400"
                      }
                    >
                      {product.margin.toFixed(1)}%
                    </span>
                  </td>
                  <td className="text-right text-gray-400">
                    {product.quantity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ProfitAnalytics;
