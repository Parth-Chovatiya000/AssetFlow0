/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { AssetStatus, UserRole, AllocationStatus, MaintenancePriority, BookingStatus } from "../types";
import { motion } from "motion/react";
import { 
  FolderCheck, 
  Layers, 
  CalendarRange, 
  Clock, 
  PlusCircle, 
  BookMarked, 
  Wrench, 
  ChevronRight, 
  AlertTriangle, 
  User as UserIcon,
  Tag,
  MapPin,
  CheckCircle2,
  AlertOctagon
} from "lucide-react";

interface DashboardViewProps {
  onNavigate: (tabId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { 
    currentUser, 
    assets, 
    allocations, 
    bookings, 
    maintenanceRequests, 
    users,
    registerAsset,
    createBooking,
    raiseMaintenanceRequest,
    categories
  } = useDatabase();

  const todayStr = "2026-07-11"; // Standard mock time from additional metadata

  // --- CALCULATE KPI METRICS ---
  const totalAssets = assets.length;
  const availableCount = assets.filter((a) => a.status === AssetStatus.Available).length;
  const allocatedCount = assets.filter((a) => a.status === AssetStatus.Allocated).length;
  const maintenanceCount = assets.filter((a) => a.status === AssetStatus.UnderMaintenance).length;

  // Active bookings
  const activeBookingsCount = bookings.filter(
    (b) => b.status === BookingStatus.Upcoming || b.status === BookingStatus.Ongoing
  ).length;

  // Overdue Returns calculations
  const activeAllocations = allocations.filter((a) => a.status === AllocationStatus.Active);
  
  const overdueAllocations = activeAllocations.filter((a) => {
    if (!a.expected_return_date) return false;
    return a.expected_return_date < todayStr;
  });

  const upcomingReturns = activeAllocations.filter((a) => {
    if (!a.expected_return_date) return false;
    return a.expected_return_date >= todayStr;
  });

  // --- QUICK ACTION MODAL STATES ---
  const [showRegModal, setShowRegModal] = useState(false);
  const [showBookModal, setShowBookModal] = useState(false);
  const [showMaintModal, setShowMaintModal] = useState(false);

  // Form states for register quick-action
  const [regName, setRegName] = useState("");
  const [regCat, setRegCat] = useState("");
  const [regSerial, setRegSerial] = useState("");
  const [regCost, setRegCost] = useState(100);
  const [regCondition, setRegCondition] = useState("New");
  const [regLoc, setRegLoc] = useState("");
  const [regShared, setRegShared] = useState(false);

  // Form states for booking quick-action
  const [bookAssetId, setBookAssetId] = useState("");
  const [bookStart, setBookStart] = useState("2026-07-12T09:00");
  const [bookEnd, setBookEnd] = useState("2026-07-12T10:00");
  const [bookError, setBookError] = useState("");

  // Form states for maintenance quick-action
  const [maintAssetId, setMaintAssetId] = useState("");
  const [maintDesc, setMaintDesc] = useState("");
  const [maintPriority, setMaintPriority] = useState(MaintenancePriority.Medium);

  // Handlers
  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName || !regCat) return;
    registerAsset({
      name: regName,
      category_id: regCat,
      serial_number: regSerial || "SN-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
      acquisition_date: todayStr,
      acquisition_cost: Number(regCost),
      condition: regCondition,
      location: regLoc || "Main HQ",
      is_shared_resource: regShared,
      status: AssetStatus.Available,
    });
    setShowRegModal(false);
    // Reset
    setRegName("");
    setRegCat("");
    setRegSerial("");
    setRegCost(100);
    setRegCondition("New");
    setRegLoc("");
    setRegShared(false);
  };

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setBookError("");
    if (!bookAssetId) return;
    const res = createBooking(bookAssetId, bookStart, bookEnd);
    if (res.success) {
      setShowBookModal(false);
      setBookAssetId("");
    } else {
      setBookError(res.error || "Reservation failed.");
    }
  };

  const handleMaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!maintAssetId || !maintDesc) return;
    raiseMaintenanceRequest(maintAssetId, maintDesc, maintPriority);
    setShowMaintModal(false);
    setMaintAssetId("");
    setMaintDesc("");
    setMaintPriority(MaintenancePriority.Medium);
  };

  // Helper names
  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || "Unknown";
  const getAssetDetails = (id: string) => assets.find((a) => a.id === id);

  return (
    <div className="space-y-6" id="dashboard-view-root">
      {/* Welcome Banner */}
      <div className="bg-white rounded-xl p-6 text-slate-800 shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Command Dashboard</span>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">Welcome back, {currentUser?.name}</h1>
          <p className="text-slate-500 text-sm mt-0.5">Role: <span className="font-semibold text-slate-700">{currentUser?.role}</span> • Department Assignation: <span className="font-semibold text-slate-700">{users.find(u => u.id === currentUser?.id)?.department_id ? (users.find(u => u.id === currentUser?.id)?.department_id === "dept-1" ? "IT Infrastructure" : users.find(u => u.id === currentUser?.id)?.department_id === "dept-2" ? "Human Resources" : users.find(u => u.id === currentUser?.id)?.department_id === "dept-3" ? "Operations" : "Marketing") : "Global Office"}</span></p>
        </div>
        
        {/* Quick Actions Panel */}
        <div className="flex flex-wrap gap-2">
          {currentUser?.role === UserRole.AssetManager || currentUser?.role === UserRole.Admin ? (
            <button
              id="dash-btn-register"
              onClick={() => setShowRegModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Register Asset
            </button>
          ) : null}
          <button
            id="dash-btn-book"
            onClick={() => setShowBookModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow transition"
          >
            <BookMarked className="w-3.5 h-3.5" />
            Book Resource
          </button>
          <button
            id="dash-btn-maint"
            onClick={() => setShowMaintModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow transition"
          >
            <Wrench className="w-3.5 h-3.5" />
            Raise Ticket
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-grid">
        {/* Assets Available */}
        <div id="kpi-available" className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Available Assets</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-0.5">{availableCount}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Total ledger: {totalAssets} assets</p>
          </div>
        </div>

        {/* Assets Allocated */}
        <div id="kpi-allocated" className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-lg bg-purple-50 text-purple-600">
            <FolderCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Allocated Assets</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-0.5">{allocatedCount}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Active field assignments</p>
          </div>
        </div>

        {/* Active Bookings */}
        <div id="kpi-bookings" className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <CalendarRange className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Active Bookings</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-0.5">{activeBookingsCount}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Conference rooms & fleet</p>
          </div>
        </div>

        {/* Overdue Returns (CRITICAL: HIGHLIGHT IN RED) */}
        <div 
          id="kpi-overdue" 
          className={`p-5 rounded-xl border shadow-sm flex items-center gap-4 transition-all duration-300 ${
            overdueAllocations.length > 0 
              ? "bg-red-50 border-red-200 text-red-950" 
              : "bg-white border-gray-100"
          }`}
        >
          <div className={`p-3 rounded-lg ${overdueAllocations.length > 0 ? "bg-red-500 text-white animate-pulse" : "bg-gray-50 text-gray-400"}`}>
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className={`text-xs font-medium uppercase tracking-wider ${overdueAllocations.length > 0 ? "text-red-700" : "text-gray-500"}`}>
              Overdue Returns
            </p>
            <h3 className="text-2xl font-bold mt-0.5">{overdueAllocations.length}</h3>
            <p className={`text-[11px] mt-0.5 ${overdueAllocations.length > 0 ? "text-red-600 font-semibold" : "text-gray-400"}`}>
              {overdueAllocations.length > 0 ? "REQUIRES IMMEDIATE ACTION" : "Clear of backlog"}
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-content-grid">
        
        {/* Overdue Returns Block (isolated separately from upcoming ones) */}
        <div className="lg:col-span-2 space-y-6" id="dashboard-left-panel">
          
          {/* Overdue Ledger */}
          <div className="bg-white rounded-xl border border-red-100 shadow-sm overflow-hidden" id="dashboard-overdue-card">
            <div className="bg-red-50 px-5 py-4 border-b border-red-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <h3 className="font-semibold text-sm tracking-tight text-red-900">Overdue Returns Register</h3>
              </div>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-red-100 text-red-800 rounded">
                Action Required
              </span>
            </div>
            
            <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
              {overdueAllocations.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-500">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                  All active allocations are inside their expected operational timelines.
                </div>
              ) : (
                overdueAllocations.map((alloc) => {
                  const asset = getAssetDetails(alloc.asset_id);
                  return (
                    <div key={alloc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-red-50/20 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold bg-red-100 text-red-800 px-1.5 py-0.5 rounded">
                            {asset?.asset_tag}
                          </span>
                          <span className="text-sm font-semibold text-gray-900">{asset?.name}</span>
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-3">
                          <span className="flex items-center gap-1">
                            <UserIcon className="w-3 h-3 text-gray-400" /> {getUserName(alloc.user_id)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" /> {asset?.location}
                          </span>
                        </div>
                      </div>
                      
                      <div className="text-right flex items-center justify-between sm:justify-end gap-3 border-t sm:border-0 pt-2 sm:pt-0">
                        <div className="text-left sm:text-right">
                          <p className="text-[10px] text-gray-400 uppercase font-medium">Due Date</p>
                          <p className="text-xs font-bold text-red-600">{alloc.expected_return_date}</p>
                        </div>
                        <button
                          onClick={() => onNavigate("allocations")}
                          className="flex items-center gap-0.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                        >
                          Process Return <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Upcoming Returns Ledger */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden" id="dashboard-upcoming-card">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-gray-900 tracking-tight">Upcoming Returns Expected</h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-gray-100 text-gray-600 rounded">
                Operational Tracking
              </span>
            </div>
            
            <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto">
              {upcomingReturns.length === 0 ? (
                <div className="p-6 text-center text-sm text-gray-500">
                  No active allocations require return limits currently.
                </div>
              ) : (
                upcomingReturns.map((alloc) => {
                  const asset = getAssetDetails(alloc.asset_id);
                  return (
                    <div key={alloc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/50 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                            {asset?.asset_tag}
                          </span>
                          <span className="text-sm font-semibold text-gray-900">{asset?.name}</span>
                        </div>
                        <div className="text-xs text-gray-500 flex flex-wrap gap-x-3">
                          <span className="flex items-center gap-1">
                            <UserIcon className="w-3 h-3 text-gray-400" /> {getUserName(alloc.user_id)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-gray-400" /> Allocated: {alloc.allocation_date}
                          </span>
                        </div>
                      </div>
                      
                      <div className="text-right flex items-center justify-between sm:justify-end gap-3">
                        <div>
                          <p className="text-[10px] text-gray-400 uppercase font-medium">Expected Date</p>
                          <p className="text-xs font-semibold text-slate-700">{alloc.expected_return_date}</p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* Quick Reference Side Panel */}
        <div className="space-y-6" id="dashboard-right-panel">
          
          {/* Work Hours and Reminders */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5" id="dashboard-reminders-card">
            <h3 className="font-semibold text-sm text-gray-900 mb-3 tracking-tight">System Node Status</h3>
            
            <div className="space-y-4">
              <div className="p-3.5 bg-gray-50 rounded-lg flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-gray-800">Operational Integrity</h4>
                  <p className="text-[11px] text-gray-500">Conflicts checked and validations online.</p>
                </div>
              </div>
              
              <div className="p-3.5 bg-indigo-50/50 rounded-lg flex items-center gap-3">
                <CalendarRange className="w-5 h-5 text-indigo-600 flex-shrink-0" />
                <div>
                  <h4 className="text-xs font-semibold text-indigo-900">Current Simulation Date</h4>
                  <p className="text-[11px] text-indigo-700 font-bold">Saturday, July 11, 2026</p>
                </div>
              </div>

              <div className="pt-2">
                <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">My Fast Metrics</h4>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="p-2 bg-gray-50 rounded border border-gray-100">
                    <span className="text-[10px] text-gray-400 block uppercase font-medium">Maintenance Pending</span>
                    <span className="text-base font-bold text-gray-800">
                      {maintenanceRequests.filter(r => r.status === "Pending").length}
                    </span>
                  </div>
                  <div className="p-2 bg-gray-50 rounded border border-gray-100">
                    <span className="text-[10px] text-gray-400 block uppercase font-medium">Vehicles In Use</span>
                    <span className="text-base font-bold text-gray-800">
                      {assets.filter(a => a.category_id === "cat-3" && a.status === AssetStatus.Allocated).length}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigate("directory")}
                className="w-full text-center py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition text-xs font-semibold text-gray-700"
              >
                Go to Master Asset Ledger
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* --- QUICK ACTION REGISTER MODAL --- */}
      {showRegModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Quick Asset Registration</h3>
              <button onClick={() => setShowRegModal(false)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            <form onSubmit={handleRegister} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Asset Name *</label>
                <input 
                  type="text" 
                  required 
                  value={regName} 
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. iPad Pro M4"
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Category *</label>
                  <select 
                    required 
                    value={regCat} 
                    onChange={(e) => setRegCat(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Select...</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Condition</label>
                  <select 
                    value={regCondition} 
                    onChange={(e) => setRegCondition(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Poor">Poor</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Acquisition Cost ($)</label>
                  <input 
                    type="number" 
                    value={regCost} 
                    onChange={(e) => setRegCost(Number(e.target.value))}
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Office Location</label>
                  <input 
                    type="text" 
                    value={regLoc} 
                    onChange={(e) => setRegLoc(e.target.value)}
                    placeholder="HQ Room 201"
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Serial Number</label>
                <input 
                  type="text" 
                  value={regSerial} 
                  onChange={(e) => setRegSerial(e.target.value)}
                  placeholder="Auto-generated if empty"
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input 
                  type="checkbox" 
                  id="regSharedCheckbox" 
                  checked={regShared} 
                  onChange={(e) => setRegShared(e.target.checked)}
                />
                <label htmlFor="regSharedCheckbox" className="text-xs font-semibold text-gray-700 cursor-pointer">
                  Mark as shared bookable resource (Conference / Vehicle)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowRegModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  Confirm Registration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- QUICK ACTION BOOK RESOURCE MODAL --- */}
      {showBookModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Create Resource Reservation</h3>
              <button onClick={() => setShowBookModal(false)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            <form onSubmit={handleBook} className="p-5 space-y-4">
              {bookError && (
                <div className="p-2.5 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs rounded">
                  {bookError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Select Shared Resource *</label>
                <select 
                  required 
                  value={bookAssetId} 
                  onChange={(e) => setBookAssetId(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select...</option>
                  {assets.filter(a => a.is_shared_resource && a.status === AssetStatus.Available).map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                  ))}
                </select>
                <p className="text-[10px] text-gray-400 mt-1">Only available, shared assets can be reserved.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Start Interval *</label>
                  <input 
                    type="datetime-local" 
                    required 
                    value={bookStart} 
                    onChange={(e) => setBookStart(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">End Interval *</label>
                  <input 
                    type="datetime-local" 
                    required 
                    value={bookEnd} 
                    onChange={(e) => setBookEnd(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="p-3 bg-emerald-50 text-emerald-800 text-[11px] rounded-lg border border-emerald-100 leading-relaxed">
                <strong>Schedule Overlap Validator:</strong> Back-to-back reservation block bookings are supported, but any intersecting intervals will be auto-rejected.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowBookModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold"
                >
                  Confirm Reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- QUICK ACTION MAINTENANCE MODAL --- */}
      {showMaintModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Raise Repair Ticket</h3>
              <button onClick={() => setShowMaintModal(false)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            <form onSubmit={handleMaint} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Select Asset *</label>
                <select 
                  required 
                  value={maintAssetId} 
                  onChange={(e) => setMaintAssetId(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select...</option>
                  {assets.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({a.asset_tag})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Priority Ticket Tier *</label>
                <select 
                  required 
                  value={maintPriority} 
                  onChange={(e) => setMaintPriority(e.target.value as MaintenancePriority)}
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value={MaintenancePriority.Low}>Low (General adjustments)</option>
                  <option value={MaintenancePriority.Medium}>Medium (Expected repair)</option>
                  <option value={MaintenancePriority.High}>High (Interferes with production)</option>
                  <option value={MaintenancePriority.Critical}>Critical (Blocker)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Describe Issue & Malfunction *</label>
                <textarea 
                  required 
                  rows={3}
                  value={maintDesc} 
                  onChange={(e) => setMaintDesc(e.target.value)}
                  placeholder="Provide precise details of physical damage, software alerts, or functional failure."
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowMaintModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
