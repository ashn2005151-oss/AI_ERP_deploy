import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import AIInsights from "./pages/AIInsights";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import AIDecisionAlerts from "./pages/AIDecisionAlerts";
import Register from "./pages/Register";
import Login from "./pages/Login";
import PublicStorefront from "./pages/PublicStorefront";
import MainLayout from "./layouts/MainLayout";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Standalone Public Customer Storefront Routes */}
        <Route path="/store/:username" element={<PublicStorefront />} />
        <Route path="/store" element={<PublicStorefront />} />

        {/* Authenticated ERP Command Center Routes */}
        <Route
          path="/*"
          element={
            <MainLayout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/ai" element={<AIInsights />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/sales" element={<Sales />} />
                <Route path="/ai-alerts" element={<AIDecisionAlerts />} />
                <Route path="/register" element={<Register />} />
                <Route path="/login" element={<Login />} />
              </Routes>
            </MainLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;