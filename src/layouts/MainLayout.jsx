import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import AIAssistantOverlay from "../components/AIAssistantOverlay";


function MainLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [userToken, setUserToken] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    setUserToken(token);
    const publicPaths = ['/login', '/register'];
    if (!token && !publicPaths.includes(location.pathname)) {
      navigate('/login');
    }
  }, [location, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    window.location.href = '/login';
  };

  const navItems = [
    { path: "/", label: "📊 Command Center", icon: "⚡" },
    { path: "/inventory", label: "📦 Products & Stock", icon: "📦" },
    { path: "/sales", label: "🛒 Sales & Orders", icon: "🛒" },
    { path: "/ai-alerts", label: "🤖 AI Decision Agent", icon: "🤖" },
    { path: "/ai", label: "📈 Store Analytics", icon: "📈" }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans antialiased selection:bg-indigo-500 selection:text-white">
      {/* Sleek Modern Sidebar */}
      <aside className="w-full md:w-72 bg-slate-900/90 border-b md:border-b-0 md:border-r border-slate-800/80 p-6 flex flex-col justify-between backdrop-blur-xl shrink-0">
        <div>
          {/* Brand Logo Header */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center font-extrabold text-xl shadow-lg shadow-indigo-500/25">
              AI
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white leading-tight">AI ERP Pro</h2>
              <p className="text-[11px] text-slate-400 font-semibold tracking-wide uppercase">Autonomous SME ERP</p>
            </div>
          </div>

          {/* User Badge */}
          {userToken && (
            <div className="mb-6 p-3.5 bg-slate-800/60 border border-slate-700/50 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <div>
                  <div className="text-xs font-bold text-slate-200">Registered SME Store</div>
                  <div className="text-[10px] text-slate-400">Auto-Notifications Active</div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {userToken ? (
              navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 font-bold"
                        : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
                    }`}
                  >
                    <span className="text-base">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })
            ) : (
              <>
                <Link
                  to="/login"
                  className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    location.pathname === '/login' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🔑 Login
                </Link>
                <Link
                  to="/register"
                  className={`px-4 py-3 rounded-xl text-sm font-semibold transition ${
                    location.pathname === '/register' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  📝 Register Store
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Footer / Logout */}
        {userToken && (
          <div className="pt-6 border-t border-slate-800/80">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-rose-950/30 hover:bg-rose-900/50 text-rose-300 border border-rose-800/40 rounded-xl text-xs font-bold transition shadow-sm"
            >
              <span>🚪</span> Logout Session
            </button>
          </div>
        )}
      </aside>

      {/* Main Command Center Workspace */}
      <main className="flex-1 overflow-x-hidden min-h-screen">
        {children}
      </main>

      {/* AI Personal Assistant Side Pop-up Overlay */}
      {userToken && <AIAssistantOverlay />}
    </div>
  );
}

export default MainLayout;