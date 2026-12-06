import { useState } from "react";
import { registerUser } from "../api/auth";
import { useNavigate } from "react-router-dom";

function Register() {
  const [form, setForm] = useState({ phone: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await registerUser({ phone: form.phone, email: form.email, password: form.password });
      // save token and redirect to login
      localStorage.setItem("authToken", res.token);
      navigate("/login");
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <div className="w-full max-w-md bg-gray-900 p-8 rounded-2xl">
        <h2 className="text-3xl font-bold text-white mb-6 text-center">AI‑ERP Registration</h2>
        {error && <div className="text-red-400 mb-4">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-400 mb-1">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 text-white rounded"
              placeholder="+1234567890"
              required
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Email (optional)</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 text-white rounded"
              placeholder="user@example.com"
            />
          </div>
          <div className="relative">
            <label className="block text-gray-400 mb-1">Password</label>
            <input
              type={form.showPassword ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 text-white rounded"
              required
            />
            <button
              type="button"
              onClick={() => setForm({ ...form, showPassword: !form.showPassword })}
              className="absolute right-3 top-9 text-gray-400 hover:text-white"
            >
              {form.showPassword ? '🙈' : '👁️'}
            </button>
          </div>
          <div className="relative">
            <label className="block text-gray-400 mb-1">Confirm Password</label>
            <input
              type={form.showPassword ? 'text' : 'password'}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 text-white rounded"
              required
            />
            <button
              type="button"
              onClick={() => setForm({ ...form, showPassword: !form.showPassword })}
              className="absolute right-3 top-9 text-gray-400 hover:text-white"
            >
              {form.showPassword ? '🙈' : '👁️'}
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded"
          >
            {loading ? "Registering..." : "Register"}
          </button>
        </form>
        <p className="text-gray-400 text-sm mt-4 text-center">
          Already have an account? <a href="/login" className="text-blue-400 hover:underline">Log in</a>
        </p>
      </div>
    </div>
  );
}

export default Register;
