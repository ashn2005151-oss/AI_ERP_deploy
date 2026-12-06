import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { sendAssistantMessage } from "../api/aiAlerts";

const INITIAL_SUGGESTIONS = [
  "Give me a business summary",
  "Which products are low on stock?",
  "What are my top AI alerts?",
  "Show recent sales & revenue",
];

function formatMessageText(text) {
  return text.split("\n").map((line, idx) => {
    const parts = line.split(/(\*\*.*?\*\*|`.*?`)/g).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 rounded bg-slate-900/90 text-indigo-300 text-xs font-mono"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });

    return (
      <p key={idx} className={idx > 0 ? "mt-1.5" : ""}>
        {parts}
      </p>
    );
  });
}

function AIAssistantOverlay() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm your **AI ERP Personal Assistant**. Ask me anything about your inventory, sales, revenue, low-stock alerts, or AI recommendations.",
      suggestions: INITIAL_SUGGESTIONS,
      quickLinks: [],
    },
  ]);

  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = async (textOverride) => {
    const query = (textOverride ?? input).trim();
    if (!query || loading) return;

    const userMsg = { role: "user", text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInput("");
    setLoading(true);

    try {
      const data = await sendAssistantMessage(query);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: data.reply || "I couldn't find an answer for that.",
          suggestions: data.suggestions || [],
          quickLinks: data.quick_links || [],
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Sorry, I had trouble reaching the AI assistant service. Please make sure the backend server is running.",
          suggestions: INITIAL_SUGGESTIONS,
          quickLinks: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: "assistant",
        text: "Chat cleared! How can I help you with your store today?",
        suggestions: INITIAL_SUGGESTIONS,
        quickLinks: [],
      },
    ]);
  };

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === "assistant");
  const activeSuggestions = lastAssistantMsg?.suggestions?.length
    ? lastAssistantMsg.suggestions
    : INITIAL_SUGGESTIONS;

  return (
    <>
      {/* Floating Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open AI Personal Assistant"
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold text-sm shadow-2xl shadow-indigo-600/40 hover:scale-105 active:scale-95 transition-all cursor-pointer border border-white/15"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-pulse" />
          <span>🤖 AI Assistant</span>
        </button>
      )}

      {/* Side Pop-up Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
          />

          {/* Slide-over Panel */}
          <aside className="relative w-full sm:w-[420px] h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col z-10">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center text-lg shadow-md">
                  🤖
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-white leading-tight">
                    AI Personal Assistant
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Live ERP Context Connected</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleReset}
                  title="Clear chat"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
                >
                  Clear
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  aria-label="Close AI Assistant"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer text-base"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm shadow-md shadow-indigo-600/20"
                        : "bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-bl-sm"
                    }`}
                  >
                    {formatMessageText(msg.text)}
                  </div>

                  {msg.role === "assistant" && msg.quickLinks?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {msg.quickLinks.map((link, lIdx) => (
                        <button
                          key={lIdx}
                          onClick={() => {
                            navigate(link.path);
                            setIsOpen(false);
                          }}
                          className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition cursor-pointer"
                        >
                          {link.label} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-start">
                  <div className="bg-slate-800/90 border border-slate-700/60 rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-slate-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" />
                    <span>Analyzing live ERP data...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestions */}
            <div className="px-4 py-2 border-t border-slate-800/80 flex gap-2 overflow-x-auto no-scrollbar">
              {activeSuggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(s)}
                  disabled={loading}
                  className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/70 transition cursor-pointer disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-4 border-t border-slate-800 bg-slate-900/95 flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about stock, sales, alerts..."
                className="flex-1 bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-bold transition cursor-pointer"
              >
                Send
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}

export default AIAssistantOverlay;
