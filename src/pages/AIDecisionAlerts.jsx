import { useEffect, useState } from "react";
import {
  getAIDecisionAlerts,
  executeAIDecision,
  getNotificationSettings,
  updateNotificationSettings,
  sendAlertNotification
} from "../api/aiAlerts";

function AIDecisionAlerts() {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionExecuting, setActionExecuting] = useState(null);

  // Settings State
  const [settings, setSettings] = useState({
    email: "",
    whatsapp: "",
    sms: ""
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    fetchAlertsAndSettings();
  }, []);

  const fetchAlertsAndSettings = async () => {
    try {
      setLoading(true);
      const [alertsRes, settingsRes] = await Promise.all([
        getAIDecisionAlerts(),
        getNotificationSettings()
      ]);

      setAlerts(alertsRes.alerts || []);
      setSummary({
        total: alertsRes.total_alerts || 0,
        critical: alertsRes.critical_alerts || 0,
        high: alertsRes.high_alerts || 0,
        medium: alertsRes.medium_alerts || 0,
        low: alertsRes.low_alerts || 0
      });

      if (settingsRes.settings) {
        setSettings({
          email: settingsRes.settings.email_recipient || "",
          whatsapp: settingsRes.settings.whatsapp_recipient || "",
          sms: settingsRes.settings.sms_recipient || ""
        });
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load AI decision engine alerts");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await updateNotificationSettings(settings);
      alert("Notification recipient channels updated successfully!");
    } catch (err) {
      alert("Failed to save settings: " + (err.response?.data?.error || err.message));
    } finally {
      setSavingSettings(false);
    }
  };

  const handleExecuteAction = async (actionType, alertData, extraData = {}) => {
    const key = `${actionType}-${alertData.product_id || alertData.title}`;
    setActionExecuting(key);

    try {
      const payload = {
        action: actionType,
        product_id: alertData.product_id,
        ...extraData
      };
      const res = await executeAIDecision(payload);
      alert(`AI Decision Executed: ${res.message}`);
      fetchAlertsAndSettings();
    } catch (err) {
      alert("Execution failed: " + (err.response?.data?.error || err.message));
    } finally {
      setActionExecuting(null);
    }
  };

  const handleSendChannelAlert = async (alertData, type) => {
    const recipient = type === 'email' ? settings.email : type === 'whatsapp' ? settings.whatsapp : settings.sms;
    if (!recipient) {
      alert(`Please enter a recipient for ${type.toUpperCase()} in the Notification Settings panel below.`);
      return;
    }

    const key = `send-${type}-${alertData.product_id || alertData.title}`;
    setActionExecuting(key);

    try {
      await sendAlertNotification(alertData, type, recipient);
      alert(`Alert sent via ${type.toUpperCase()} to ${recipient}!`);
    } catch (err) {
      alert(`Failed to send alert via ${type}: ` + (err.response?.data?.error || err.message));
    } finally {
      setActionExecuting(null);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'CRITICAL': return 'bg-red-600 text-white';
      case 'HIGH': return 'bg-amber-600 text-white';
      case 'MEDIUM': return 'bg-yellow-600 text-black';
      case 'LOW': return 'bg-emerald-600 text-white';
      default: return 'bg-gray-600 text-white';
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'inventory': return '📦';
      case 'sales': return '📈';
      case 'profitability': return '💰';
      case 'business': return '🏢';
      default: return '🤖';
    }
  };

  if (loading && alerts.length === 0) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading AI Decision Agent...</div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-gray-900 min-h-screen text-white">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
          🤖 Autonomous AI Decision Agent
        </h1>
        <p className="text-gray-400 mt-1">
          Odoo-style SME decision engine with 1-click execution & multi-channel alerts (Email, WhatsApp, SMS)
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-gray-800/80 border border-gray-700/60 p-5 rounded-2xl text-center">
          <div className="text-3xl font-extrabold">{summary.total}</div>
          <div className="text-xs text-gray-400 font-semibold uppercase mt-1">Active AI Alerts</div>
        </div>
        <div className="bg-red-950/40 border border-red-800/60 p-5 rounded-2xl text-center">
          <div className="text-3xl font-extrabold text-red-400">{summary.critical}</div>
          <div className="text-xs text-red-300 font-semibold uppercase mt-1">Critical</div>
        </div>
        <div className="bg-amber-950/40 border border-amber-800/60 p-5 rounded-2xl text-center">
          <div className="text-3xl font-extrabold text-amber-400">{summary.high}</div>
          <div className="text-xs text-amber-300 font-semibold uppercase mt-1">High</div>
        </div>
        <div className="bg-yellow-950/40 border border-yellow-800/60 p-5 rounded-2xl text-center">
          <div className="text-3xl font-extrabold text-yellow-400">{summary.medium}</div>
          <div className="text-xs text-yellow-300 font-semibold uppercase mt-1">Medium</div>
        </div>
        <div className="bg-emerald-950/40 border border-emerald-800/60 p-5 rounded-2xl text-center">
          <div className="text-3xl font-extrabold text-emerald-400">{summary.low}</div>
          <div className="text-xs text-emerald-300 font-semibold uppercase mt-1">Low / System</div>
        </div>
      </div>

      {/* NOTIFICATION CHANNELS SETTINGS PANEL */}
      <div className="bg-gray-800/80 border border-gray-700/80 p-6 rounded-2xl mb-8 backdrop-blur shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <span>🔔</span> Low & Out of Stock Notification Preferences
            </h3>
            <p className="text-xs text-gray-400">Configure recipients for automated Email, WhatsApp, and SMS alerts</p>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              📧 Email Recipient
            </label>
            <input
              type="email"
              placeholder="admin@smebusiness.com"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              💬 WhatsApp Number
            </label>
            <input
              type="tel"
              placeholder="+1234567890"
              value={settings.whatsapp}
              onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wider mb-2">
              📱 SMS Phone Number
            </label>
            <input
              type="tel"
              placeholder="+1234567890"
              value={settings.sms}
              onChange={(e) => setSettings({ ...settings, sms: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl transition shadow-md shadow-indigo-600/30 text-sm"
            >
              {savingSettings ? "Saving..." : "Save Notification Preferences"}
            </button>
          </div>
        </form>
      </div>

      {/* AI DECISION ALERTS LIST */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
          <span>⚡</span> Actionable AI Business Decisions
        </h3>

        {alerts.length === 0 ? (
          <div className="bg-gray-800/60 p-12 rounded-2xl text-center border border-gray-700">
            <div className="text-4xl mb-3">✅</div>
            <p className="text-gray-300 text-lg">All systems operating optimally!</p>
          </div>
        ) : (
          alerts.map((alert, idx) => {
            const reorderKey = `REORDER_STOCK-${alert.product_id || alert.title}`;
            const discontinueKey = `DISCONTINUE_PRODUCT-${alert.product_id || alert.title}`;

            return (
              <div
                key={idx}
                className={`p-6 rounded-2xl border-l-4 backdrop-blur shadow-md transition ${
                  alert.priority === 'CRITICAL' ? 'border-red-500 bg-red-950/20 border-gray-800' :
                  alert.priority === 'HIGH' ? 'border-amber-500 bg-amber-950/20 border-gray-800' :
                  alert.priority === 'MEDIUM' ? 'border-yellow-500 bg-yellow-950/20 border-gray-800' :
                  'border-emerald-500 bg-emerald-950/20 border-gray-800'
                }`}
              >
                <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-2xl">{getTypeIcon(alert.type)}</span>
                      <h3 className="text-xl font-bold">{alert.title}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${getPriorityColor(alert.priority)}`}>
                        {alert.priority}
                      </span>
                    </div>

                    <p className="text-gray-300 mb-4 text-sm leading-relaxed">{alert.message}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs bg-gray-900/60 p-4 rounded-xl border border-gray-800">
                      <div>
                        <span className="text-gray-400 font-semibold">AI Decision Code:</span>
                        <span className="text-indigo-400 ml-2 font-mono font-bold">{alert.decision}</span>
                      </div>
                      {alert.product_name && (
                        <div>
                          <span className="text-gray-400 font-semibold">Target Product:</span>
                          <span className="text-white ml-2 font-bold">{alert.product_name}</span>
                        </div>
                      )}
                      {alert.current_stock !== undefined && (
                        <div>
                          <span className="text-gray-400 font-semibold">Current Stock:</span>
                          <span className="text-amber-400 ml-2 font-bold">{alert.current_stock} units</span>
                        </div>
                      )}
                      {alert.profit_margin !== undefined && (
                        <div>
                          <span className="text-gray-400 font-semibold">Profit Margin:</span>
                          <span className="text-purple-400 ml-2 font-bold">{alert.profit_margin}%</span>
                        </div>
                      )}
                    </div>

                    {alert.recommended_action && (
                      <div className="mt-3 p-3 bg-indigo-950/30 border border-indigo-900/40 rounded-xl">
                        <span className="text-indigo-300 text-xs font-bold uppercase tracking-wider">AI Recommended Action:</span>
                        <p className="text-gray-200 text-sm mt-1">{alert.recommended_action}</p>
                      </div>
                    )}
                  </div>

                  {/* 1-CLICK DECISION EXECUTION ACTIONS */}
                  <div className="flex flex-col gap-2 min-w-[200px]">
                    {alert.decision === 'REORDER_IMMEDIATELY' || alert.decision === 'MONITOR_STOCK' ? (
                      <button
                        onClick={() => handleExecuteAction('REORDER_STOCK', alert, { amount: 30 })}
                        disabled={actionExecuting === reorderKey}
                        className="w-full px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs rounded-xl transition shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5"
                      >
                        ⚡ 1-Click Reorder (+30 Units)
                      </button>
                    ) : null}

                    {alert.decision === 'REVIEW_PRODUCT_STRATEGY' ? (
                      <button
                        onClick={() => handleExecuteAction('DISCONTINUE_PRODUCT', alert)}
                        disabled={actionExecuting === discontinueKey}
                        className="w-full px-4 py-2.5 bg-rose-600 hover:bg-rose-500 font-bold text-xs rounded-xl transition shadow-md shadow-rose-600/30 flex items-center justify-center gap-1.5"
                      >
                        🗑️ Discontinue Product
                      </button>
                    ) : null}

                    {/* Multi-Channel Alert Buttons */}
                    <div className="border-t border-gray-700/60 pt-2 mt-1">
                      <div className="text-[10px] text-gray-400 font-semibold mb-1 text-center uppercase">Dispatch Warning Alert</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'email')}
                          className="py-1.5 bg-blue-600/40 hover:bg-blue-600 text-blue-200 text-[11px] font-bold rounded-lg transition border border-blue-500/40"
                          title="Send Email Alert"
                        >
                          📧 Email
                        </button>
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'whatsapp')}
                          className="py-1.5 bg-emerald-600/40 hover:bg-emerald-600 text-emerald-200 text-[11px] font-bold rounded-lg transition border border-emerald-500/40"
                          title="Send WhatsApp Alert"
                        >
                          💬 WhatsApp
                        </button>
                        <button
                          onClick={() => handleSendChannelAlert(alert, 'sms')}
                          className="py-1.5 bg-amber-600/40 hover:bg-amber-600 text-amber-200 text-[11px] font-bold rounded-lg transition border border-amber-500/40"
                          title="Send SMS Alert"
                        >
                          📱 SMS
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default AIDecisionAlerts;