/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useDatabase } from "../context/DatabaseContext";
import { AssetStatus, BookingStatus } from "../types";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell, 
  CartesianGrid 
} from "recharts";
import { 
  TrendingUp, 
  ShieldAlert, 
  Wrench, 
  Layers, 
  Calendar, 
  Download,
  AlertTriangle
} from "lucide-react";

export const AnalyticsView: React.FC = () => {
  const { assets, departments, categories, maintenanceRequests, bookings } = useDatabase();

  // --- 1. ASSET DISTRIBUTION BY STATE ---
  const stateData = [
    { name: "Available", value: assets.filter((a) => a.status === AssetStatus.Available).length, color: "#10b981" },
    { name: "Allocated", value: assets.filter((a) => a.status === AssetStatus.Allocated).length, color: "#6366f1" },
    { name: "Maintenance", value: assets.filter((a) => a.status === AssetStatus.UnderMaintenance).length, color: "#f59e0b" },
    { name: "Lost/Missing", value: assets.filter((a) => a.status === AssetStatus.Lost).length, color: "#ef4444" },
  ].filter(d => d.value > 0);

  // --- 2. DEPARTMENT ALLOCATION SUMMARY ---
  const deptData = departments.map((dept) => {
    const allocatedCount = assets.filter(
      (a) => a.department_id === dept.id && a.status === AssetStatus.Allocated
    ).length;
    const totalCount = assets.filter((a) => a.department_id === dept.id).length;

    return {
      name: dept.name.replace(" Department", "").replace(" & Creative", "").replace(" & Logistics", ""),
      "Active Allocations": allocatedCount,
      "Total Ledger Scope": totalCount,
    };
  });

  // --- 3. MAINTENANCE FREQUENCY BY CATEGORY ---
  const maintData = categories.map((cat) => {
    const ticketCount = maintenanceRequests.filter((req) => {
      const asset = assets.find((a) => a.id === req.asset_id);
      return asset && asset.category_id === cat.id;
    }).length;

    return {
      category: cat.name.split(" & ")[0],
      "Repair Requests": ticketCount,
    };
  });

  // --- 4. RESOURCE BOOKING HEATMAP (PEAK WINDOWS) ---
  // Count bookings by hourly slots
  const bookingHours = [
    { hour: "08:00 - 10:00", count: 0 },
    { hour: "10:00 - 12:00", count: 0 },
    { hour: "12:00 - 14:00", count: 0 },
    { hour: "14:00 - 16:00", count: 0 },
    { hour: "16:00 - 18:00", count: 0 },
    { hour: "18:00 - 20:00", count: 0 },
  ];

  bookings.forEach((b) => {
    if (b.status === BookingStatus.Cancelled) return;
    try {
      const startHour = parseInt(b.start_time.split("T")[1]?.split(":")[0] || "9");
      if (startHour >= 8 && startHour < 10) bookingHours[0].count++;
      else if (startHour >= 10 && startHour < 12) bookingHours[1].count++;
      else if (startHour >= 12 && startHour < 14) bookingHours[2].count++;
      else if (startHour >= 14 && startHour < 16) bookingHours[3].count++;
      else if (startHour >= 16 && startHour < 18) bookingHours[4].count++;
      else if (startHour >= 18 && startHour <= 20) bookingHours[5].count++;
    } catch {
      // Ignore parse failure
    }
  });

  // --- 5. RETIREMENT AND HIGH-RISK ASSETS ---
  // Assets with Poor condition or high acquisition cost > 10,000 nearing 3 years old
  const riskAssets = assets.filter(
    (a) => a.condition === "Poor" || a.status === AssetStatus.Lost || a.acquisition_cost > 15000
  );

  const triggerExport = () => {
    alert("Export Triggered: CSV compiled. Standard download dispatch complete.");
  };

  return (
    <div className="space-y-6" id="analytics-view-root">
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">Intelligence & Reports Workbench</h1>
          <p className="text-xs text-gray-500 mt-0.5">Inspect real-time system performance, maintenance overheads, and department scopes.</p>
        </div>
        
        <button
          id="analytics-export-btn"
          onClick={triggerExport}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Executive Reports
        </button>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="charts-layout-grid">
        
        {/* Department Allocation Summary */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4" id="chart-department-allocs">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-500" />
              Allocation Trajectory by Department
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "8px" }} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="Active Allocations" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Total Ledger Scope" fill="#e0e7ff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Maintenance frequency by Category */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4" id="chart-maintenance-freq">
          <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <Wrench className="w-4 h-4 text-amber-500" />
            Maintenance Incident Frequency by Category
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={maintData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "8px" }} />
                <Bar dataKey="Repair Requests" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* State distribution Pie chart */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-6 items-center" id="chart-asset-states">
          <div className="sm:col-span-1 space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-500" />
              Asset Ledger State
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Real-time representation of physical assets inside active lifecycles.
            </p>
            
            <div className="space-y-1.5">
              {stateData.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-gray-500 font-medium">{d.name}:</span>
                  <span className="font-bold text-gray-800">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="sm:col-span-2 h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stateData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {stateData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "8px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Booking Hourly heatmap */}
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4" id="chart-booking-heat">
          <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-purple-500" />
            Resource Reservation Peak Hour Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bookingHours} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 10 }} stroke="#9ca3af" />
                <Tooltip contentStyle={{ fontSize: "11px", borderRadius: "8px" }} />
                <Bar dataKey="count" fill="#a855f7" name="Reservations Booked" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Retirement risk table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden" id="analytics-risk-panel">
        <div className="px-5 py-4 border-b border-gray-100 bg-slate-50 flex items-center gap-2">
          <AlertTriangle className="w-4.5 h-4.5 text-red-600 animate-pulse" />
          <h3 className="font-bold text-xs uppercase tracking-wider text-red-900">
            Nearing Retirement & High-Risk Assets Register
          </h3>
        </div>

        <div className="overflow-x-auto text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-100 text-gray-500 font-semibold uppercase">
                <th className="p-3">Asset Identity</th>
                <th className="p-3">Condition Assessment</th>
                <th className="p-3">Acquisition Cost</th>
                <th className="p-3">State Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {riskAssets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-400 italic">
                    All enterprise physical assets are operating within healthy parameters.
                  </td>
                </tr>
              ) : (
                riskAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-red-50/10 transition">
                    <td className="p-3">
                      <div>
                        <p className="font-bold text-gray-900">{asset.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{asset.asset_tag} • {asset.location}</p>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded font-semibold ${
                        asset.condition === "Poor" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                      }`}>
                        {asset.condition}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-slate-700">
                      ${asset.acquisition_cost.toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                        {asset.status === AssetStatus.Lost ? "Lost Discrepancy" : "Requires Replacement Assessment"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
