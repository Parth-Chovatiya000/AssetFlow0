/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { motion } from "motion/react";
import { ShieldCheck, UserPlus, LogIn, Mail, Lock, User as UserIcon, Building } from "lucide-react";

export const AuthView: React.FC = () => {
  const { login, signup, departments } = useDatabase();
  const [isLogin, setIsLogin] = useState(true);
  
  // Login Form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  
  // Register Form
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regDept, setRegDept] = useState("");
  
  // Feedback
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const res = await login(loginEmail, loginPassword);
      if (!res.success) {
        setError(res.error || "Login credentials verification failed.");
      }
    } catch {
      setError("An unexpected authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!regName || !regEmail) {
      setError("Please fill out all mandatory fields.");
      return;
    }
    setLoading(true);

    try {
      const res = await signup(regName, regEmail, regPassword, regDept);
      if (!res.success) {
        setError(res.error || "Self-registration failed.");
      }
    } catch {
      setError("An unexpected registration error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50/50 p-4" id="auth-container">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden"
        id="auth-card"
      >
        {/* Banner */}
        <div className="bg-slate-50 border-b border-slate-100 px-6 py-8 text-slate-800 text-center relative">
          <div className="absolute top-4 left-4 bg-indigo-50 text-indigo-700 text-[10px] px-2 py-0.5 rounded-full border border-indigo-200 flex items-center gap-1 font-semibold">
            <ShieldCheck className="w-3 h-3" />
            Enterprise Node
          </div>
          <h2 className="text-3xl font-sans font-bold tracking-tight mt-2 text-slate-900">AssetFlow</h2>
          <p className="text-slate-500 text-xs mt-1">Resource & Asset Management System</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100 text-sm font-medium">
          <button
            id="auth-tab-login"
            className={`flex-1 py-4 text-center transition-colors duration-150 ${
              isLogin ? "text-slate-900 border-b-2 border-slate-950 font-semibold" : "text-gray-400 hover:text-gray-600"
            }`}
            onClick={() => {
              setIsLogin(true);
              setError("");
            }}
          >
            Sign In
          </button>
          <button
            id="auth-tab-register"
            className={`flex-1 py-4 text-center transition-colors duration-150 ${
              !isLogin ? "text-slate-900 border-b-2 border-slate-950 font-semibold" : "text-gray-400 hover:text-gray-600"
            }`}
            onClick={() => {
              setIsLogin(false);
              setError("");
            }}
          >
            Create Account
          </button>
        </div>

        {/* Content Form */}
        <div className="p-6">
          {error && (
            <div id="auth-error-alert" className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs rounded">
              {error}
            </div>
          )}

          {isLogin ? (
            <form id="login-form" onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Corporate Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Security Key
                  </label>
                  <button
                    type="button"
                    onClick={() => alert("Simulated Demo Passwords:\n\nAdmin: admin@assetflow.com / admin123\nManager: manager@assetflow.com / manager123\nDept Head: priya@assetflow.com / priya123\nEmployee: employee@assetflow.com / employee123")}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    View Demo Accounts
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50"
                  />
                </div>
              </div>

              <button
                id="login-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition duration-150 disabled:opacity-50 mt-2 cursor-pointer"
              >
                {loading ? "Authenticating..." : "Sign In to Terminal"}
                <LogIn className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form id="signup-form" onSubmit={handleRegisterSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <UserIcon className="w-4 h-4" />
                  </div>
                  <input
                    id="signup-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Alexander Vance"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Department Assignation
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Building className="w-4 h-4" />
                  </div>
                  <select
                    id="signup-department"
                    required
                    value={regDept}
                    onChange={(e) => setRegDept(e.target.value)}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50 appearance-none"
                  >
                    <option value="">Select Department...</option>
                    {departments.filter(d => d.is_active).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    id="signup-password"
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="block w-full pl-10 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-400 bg-gray-50/50"
                  />
                </div>
              </div>

              <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-800 text-[11px] rounded-lg leading-relaxed">
                <strong>Default Role Assignment:</strong> To preserve security policies, new accounts are forced to the <strong>Employee</strong> role. Elevated permissions must be granted by an Admin.
              </div>

              <button
                id="signup-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-600 transition duration-150 disabled:opacity-50 mt-2"
              >
                {loading ? "Creating Profile..." : "Register Employee Profile"}
                <UserPlus className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
};
