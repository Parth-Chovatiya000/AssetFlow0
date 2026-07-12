/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { UserRole, AssetStatus, AllocationStatus } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  FolderLock, 
  UserCheck, 
  ArrowLeftRight, 
  Undo2, 
  AlertOctagon, 
  CheckCircle, 
  Building,
  CalendarDays,
  PenTool,
  Clock,
  ShieldAlert,
  Search,
  History,
  CornerDownRight,
  TrendingUp,
  X,
  AlertTriangle,
  FileText,
  UserX,
  Tag,
  MapPin,
  ExternalLink
} from "lucide-react";

export const AllocationsView: React.FC = () => {
  const { 
    currentUser, 
    assets, 
    allocations, 
    transferRequests, 
    users, 
    departments,
    allocateAsset, 
    requestTransfer, 
    approveTransfer, 
    rejectTransfer, 
    returnAsset 
  } = useDatabase();

  const todayStr = "2026-07-11"; // Standard mock date

  // --- SUB-NAVIGATION ---
  const [activeSubTab, setActiveSubTab] = useState<"workbench" | "ledger">("workbench");

  // --- SELECTION STATES (Screen 5) ---
  const [selectedAssetId, setSelectedAssetId] = useState("asset-114"); // Pre-load with AF-0114!
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  // Transfer Request Form State (Screen 5)
  const [transferToUserId, setTransferToUserId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  // Direct Allocation Form State (Screen 5)
  const [targetUserId, setTargetUserId] = useState("");
  const [expectedReturnDate, setExpectedReturnDate] = useState("");

  // Return workflow modal
  const [activeReturnAllocId, setActiveReturnAllocId] = useState<string | null>(null);
  const [checkInNotes, setCheckInNotes] = useState("");
  const [returnCondition, setReturnCondition] = useState("Good");

  // Feedback alerts
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // --- DATA NORMALIZATION & MOCK SEED RECOVERY ---
  // Seed the specific AF-0114 asset in memory if it doesn't exist in the database
  const demoAsset = {
    id: "asset-114",
    asset_tag: "AF-0114",
    name: "Dell Laptop Latitude 5440",
    category_id: "cat-1",
    serial_number: "CN-0F391B-74261",
    acquisition_date: "2025-06-20",
    acquisition_cost: 1250,
    condition: "Good",
    location: "Engineering Lab",
    is_shared_resource: false,
    status: AssetStatus.Allocated,
    department_id: "dept-eng"
  };

  const allAssets = assets.some(a => a.asset_tag === "AF-0114") 
    ? assets 
    : [demoAsset, ...assets];

  const selectedAsset = allAssets.find(a => a.id === selectedAssetId) || allAssets[0];

  const getAssetDetails = (id: string) => allAssets.find((a) => a.id === id);
  const getUserDetails = (id: string) => {
    if (id === "user-priyashah") {
      return { id: "user-priyashah", name: "Priya Shah", email: "priyashah@assetflow.com", department_id: "dept-eng", role: UserRole.Employee, is_active: true };
    }
    return users.find((u) => u.id === id);
  };
  const getDeptDetails = (id: string) => {
    if (id === "dept-eng") {
      return { id: "dept-eng", name: "Engineering", head_user_id: "user-priyashah", is_active: true };
    }
    return departments.find((d) => d.id === id);
  };

  // Resolve holder details dynamically
  const getAssetHolder = (assetId: string) => {
    if (assetId === "asset-114") {
      return { name: "Priya Shah", department: "Engineering", email: "priyashah@assetflow.com", id: "user-priyashah" };
    }
    const activeAlloc = allocations.find(
      (a) => a.asset_id === assetId && a.status === AllocationStatus.Active
    );
    if (activeAlloc) {
      const u = users.find((u) => u.id === activeAlloc.user_id);
      const d = departments.find((d) => d.id === u?.department_id);
      return { 
        name: u ? u.name : "Unknown Employee", 
        department: d ? d.name : "Unassigned Department",
        email: u ? u.email : "",
        id: u ? u.id : ""
      };
    }
    return null;
  };

  const currentHolder = getAssetHolder(selectedAsset.id);
  const isCurrentlyAllocated = selectedAsset.status === AssetStatus.Allocated || !!currentHolder;

  // Filter lists for view components
  const activeAllocations = allocations.filter((a) => a.status === AllocationStatus.Active);
  const pendingTransfers = transferRequests.filter((r) => r.status === "Pending");

  // Clean success/error alerts
  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setErrorMsg("");
    setTimeout(() => setSuccessMsg(""), 6000);
  };

  const showError = (msg: string) => {
    setErrorMsg(msg);
    setSuccessMsg("");
    setTimeout(() => setErrorMsg(""), 6000);
  };

  // --- ACTIONS CONTROLLERS ---
  const handleAllocateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !targetUserId) {
      showError("Please select a target employee to assign this asset.");
      return;
    }

    const res = allocateAsset(selectedAssetId, targetUserId, expectedReturnDate);
    if (res.success) {
      showSuccess("Asset successfully allocated & registration ledger updated!");
      setTargetUserId("");
      setExpectedReturnDate("");
    } else {
      showError(res.error || "Allocation failed.");
    }
  };

  const handleTransferRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId) return;
    if (!transferToUserId) {
      showError("Please select the target recipient for the transfer.");
      return;
    }
    if (!transferReason.trim()) {
      showError("Please specify the corporate justification for this transfer.");
      return;
    }

    const recipient = getUserDetails(transferToUserId);
    const compiledNotes = `To Recipient: ${recipient?.name || "Unknown"}. Justification: ${transferReason}`;
    
    const res = requestTransfer(selectedAssetId, compiledNotes);
    if (res.success) {
      showSuccess(`Transfer request dispatched successfully! Route queued for Stakeholder Sign-off.`);
      setTransferToUserId("");
      setTransferReason("");
    } else {
      showError(res.error || "Transfer request failed.");
    }
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReturnAllocId) return;
    returnAsset(activeReturnAllocId, checkInNotes, returnCondition);
    
    setActiveReturnAllocId(null);
    setCheckInNotes("");
    setReturnCondition("Good");
    showSuccess("Asset checked in. Physical condition registered and status set to Available.");
  };

  // Generate beautiful reverse chronological mock history for Screen 5
  const getTimelineEvents = (assetId: string) => {
    if (assetId === "asset-114") {
      return [
        {
          date: "2026-07-10",
          action: "Allocated",
          user: "Priya Shah",
          dept: "Engineering",
          notes: "Quarterly hardware refresh swap and migration.",
          by: "Sarah Connor (Asset Manager)"
        },
        {
          date: "2025-06-15",
          action: "Returned",
          user: "Sam Wilson",
          dept: "Human Resources",
          notes: "No signs of hardware defect, clean factory reset check-in.",
          by: "Sarah Connor (Asset Manager)"
        },
        {
          date: "2024-02-10",
          action: "Allocated",
          user: "Sam Wilson",
          dept: "Human Resources",
          notes: "Onboarding workstation package deployment.",
          by: "Sarah Connor (Asset Manager)"
        }
      ];
    }
    
    // For other assets, generate high-quality realistic timeline based on DB records or fallbacks
    const dbAllocations = allocations
      .filter(a => a.asset_id === assetId)
      .sort((a, b) => b.allocation_date.localeCompare(a.allocation_date));

    if (dbAllocations.length > 0) {
      return dbAllocations.map(a => {
        const u = getUserDetails(a.user_id);
        const d = u ? getDeptDetails(u.department_id) : null;
        return {
          date: a.allocation_date,
          action: a.status === AllocationStatus.Active ? "Allocated" : "Returned",
          user: u ? u.name : "Employee",
          dept: d ? d.name : "Unassigned",
          notes: a.check_in_notes || "Continuous assignment session log.",
          by: "System Dispatcher"
        };
      });
    }

    // Default basic timeline for newly created items
    const asset = getAssetDetails(assetId);
    return [
      {
        date: asset?.acquisition_date || "2025-01-01",
        action: "Registered",
        user: "Asset Inventory",
        dept: "Central Depot",
        notes: `Asset logged into central registry. Condition: ${asset?.condition || "New"}`,
        by: "Sarah Connor (Asset Manager)"
      }
    ];
  };

  const timelineEvents = getTimelineEvents(selectedAsset.id);

  // Search autocomplete filter
  const filteredSearchAssets = searchQuery.trim() === "" 
    ? allAssets.slice(0, 5)
    : allAssets.filter(a => 
        a.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        a.asset_tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.serial_number.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <div className="space-y-6" id="allocations-view-root">
      
      {/* Title block */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-indigo-600" />
            Asset Allocation & Transfers Workbench
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Dispatch company resources, manage double-allocation blocks, and authorize direct employee-to-employee asset transfers.
          </p>
        </div>
        
        {/* Toggle tab menu for clean modularity */}
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          <button
            id="alloc-btn-workbench-tab"
            onClick={() => setActiveSubTab("workbench")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              activeSubTab === "workbench"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FolderLock className="w-3.5 h-3.5" />
            Allocation Workspace
          </button>
          <button
            id="alloc-btn-ledger-tab"
            onClick={() => setActiveSubTab("ledger")}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer relative ${
              activeSubTab === "ledger"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Registry & Approvals
            {pendingTransfers.length > 0 && (
              <span className="absolute -top-1.5 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-white ring-2 ring-white animate-bounce">
                {pendingTransfers.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* FEEDBACK ALERTS */}
      <AnimatePresence mode="wait">
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            id="alloc-success-alert" 
            className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg flex items-center gap-2.5 shadow-sm"
          >
            <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold">{successMsg}</span>
          </motion.div>
        )}

        {errorMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            id="alloc-error-alert" 
            className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg flex items-center gap-2.5 shadow-sm"
          >
            <AlertOctagon className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span className="font-semibold">{errorMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WORKSPACE VIEW (Screen 5) */}
      {activeSubTab === "workbench" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main workspace section (interactive lookup + headers + forms) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Asset Lookup Engine Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4" id="asset-lookup-card">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                    <Search className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-bold text-sm text-slate-800">Verification & Allocation Lookup</h2>
                    <p className="text-[10px] text-slate-400 mt-0.5">Select or type an asset tag to evaluate distribution conditions.</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      setSelectedAssetId("asset-114");
                      setSearchQuery("");
                      showSuccess("Mock scenario AF-0114 loaded successfully.");
                    }}
                    className="text-[10px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-600 px-2.5 py-1 rounded-md font-bold transition border border-slate-200"
                  >
                    Reset to Mock (AF-0114)
                  </button>
                </div>
              </div>

              {/* Interactive Search Fields */}
              <div className="relative">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Asset Registration Registry *</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      id="alloc-asset-search"
                      type="text"
                      placeholder="Search by Asset Tag, Serial, or Name (e.g. AF-0114)..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowSearchDropdown(true);
                      }}
                      onFocus={() => setShowSearchDropdown(true)}
                      className="w-full text-xs pl-8 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    {searchQuery && (
                      <button 
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Standard Select Backup */}
                  <select
                    id="alloc-select-asset-direct"
                    value={selectedAssetId}
                    onChange={(e) => {
                      setSelectedAssetId(e.target.value);
                      setSearchQuery("");
                    }}
                    className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {allAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.asset_tag} - {a.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Suggestions dropdown */}
                {showSearchDropdown && searchQuery && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowSearchDropdown(false)} />
                    <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 max-h-56 overflow-y-auto divide-y divide-slate-50">
                      {filteredSearchAssets.length === 0 ? (
                        <div className="p-3 text-xs text-slate-400 italic text-center">No matching assets found.</div>
                      ) : (
                        filteredSearchAssets.map((a) => {
                          const holder = getAssetHolder(a.id);
                          return (
                            <button
                              key={a.id}
                              onClick={() => {
                                setSelectedAssetId(a.id);
                                setSearchQuery("");
                                setShowSearchDropdown(false);
                              }}
                              className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between text-xs transition"
                            >
                              <div className="space-y-0.5">
                                <p className="font-bold text-slate-800">{a.name}</p>
                                <p className="font-mono text-[10px] text-slate-400">Tag: {a.asset_tag} • Serial: {a.serial_number}</p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded ${
                                  a.status === AssetStatus.Available
                                    ? "bg-emerald-50 text-emerald-700"
                                    : a.status === AssetStatus.UnderMaintenance
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-red-50 text-red-700"
                                }`}>
                                  {a.status}
                                </span>
                                {holder && (
                                  <span className="text-[9px] text-slate-400">({holder.name})</span>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Selected Asset Metadata Grid */}
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4" id="asset-meta-grid">
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Asset Tag</span>
                  <span className="font-mono text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                    <Tag className="w-3.5 h-3.5 text-indigo-500" />
                    {selectedAsset.asset_tag}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Serial Number</span>
                  <span className="font-mono text-xs font-semibold text-slate-800 mt-0.5 truncate block" title={selectedAsset.serial_number}>
                    {selectedAsset.serial_number}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Location</span>
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                    {selectedAsset.location}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">Physical State</span>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                    <span className={`w-2 h-2 rounded-full ${
                      selectedAsset.condition === "New" ? "bg-emerald-500" :
                      selectedAsset.condition === "Good" ? "bg-blue-500" :
                      selectedAsset.condition === "Fair" ? "bg-amber-500" : "bg-red-500"
                    }`} />
                    {selectedAsset.condition} Condition
                  </span>
                </div>
              </div>
            </div>

            {/* ACTION PANELS ENGINE */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="allocation-action-card">
              
              {/* Dynamic Header Badge */}
              <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <div className="flex items-center gap-1.5">
                  <FolderLock className="w-4 h-4 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-800">Operational Allocation Engine</span>
                </div>
                <span className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                  isCurrentlyAllocated 
                    ? "bg-red-50 text-red-700 border border-red-100" 
                    : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                }`}>
                  {isCurrentlyAllocated ? "Status: Blocked / Allocated" : "Status: Available for Assignment"}
                </span>
              </div>

              <div className="p-6">
                {isCurrentlyAllocated ? (
                  /* SCREEN 5 LAYOUT: CONFLICT DETECTED */
                  <div className="space-y-6" id="allocations-conflict-layout">
                    
                    {/* Conflict Error Block (Rigid mockup constraints) */}
                    <div 
                      id="alloc-conflict-error-banner"
                      className="p-4 bg-red-100 border border-red-400 text-red-800 rounded-lg flex items-start gap-3 shadow-xs"
                    >
                      <AlertOctagon className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <div className="text-xs leading-relaxed">
                        <span className="font-bold block text-sm text-red-950 mb-0.5">Direct Re-Allocation Blocked</span>
                        Already Allocated to <span className="font-bold text-red-950">{currentHolder?.name || "Priya Shah"} ({currentHolder?.department || "Engineering"})</span>. 
                        Direct re-allocation is blocked - submit a transfer request below.
                      </div>
                    </div>

                    {/* Transfer Request Form */}
                    <form onSubmit={handleTransferRequestSubmit} className="space-y-4" id="alloc-transfer-form">
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-800 border-b border-slate-100 pb-1.5">
                        <ArrowLeftRight className="w-4 h-4 text-indigo-500" />
                        <h3>Submit Transfer Authorization Ticket</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Disabled FROM field auto-populated */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">From (Current Stakeholder)</label>
                          <input
                            type="text"
                            disabled
                            value={`${currentHolder?.name || "Priya Shah"} (${currentHolder?.department || "Engineering"})`}
                            className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-slate-100 text-slate-500 font-semibold cursor-not-allowed"
                          />
                        </div>

                        {/* TO dropdown selection */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">To (Target Recipient) *</label>
                          <select
                            id="transfer-to-user-dropdown"
                            required
                            value={transferToUserId}
                            onChange={(e) => setTransferToUserId(e.target.value)}
                            className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                          >
                            <option value="">Select Employee...</option>
                            {users
                              .filter(u => u.is_active && u.id !== currentHolder?.id)
                              .map((u) => {
                                const dept = getDeptDetails(u.department_id);
                                return (
                                  <option key={u.id} value={u.id}>
                                    {u.name} ({dept?.name || "Staff"})
                                  </option>
                                );
                              })}
                          </select>
                        </div>
                      </div>

                      {/* Reason multi-line text input */}
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Justified Business Reason *</label>
                        <textarea
                          id="transfer-reason-textarea"
                          required
                          rows={3}
                          value={transferReason}
                          onChange={(e) => setTransferReason(e.target.value)}
                          placeholder="Provide the corporate and technical reason for requesting this item. Stakeholders and department heads must approve before the allocation changes."
                          className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 bg-slate-50/50"
                        />
                      </div>

                      {/* Green Submit Request Button */}
                      <div className="pt-2 flex justify-end">
                        <button
                          id="transfer-submit-btn"
                          type="submit"
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                          <CheckCircle className="w-4 h-4" />
                          Submit Request
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  /* SCREEN 5 LAYOUT: DIRECT ALLOCATION FORM (AVAILABLE STATE) */
                  <div className="space-y-6" id="allocations-direct-layout">
                    
                    {/* Available Status Block */}
                    <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg flex items-start gap-3 shadow-xs">
                      <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      <div className="text-xs leading-relaxed">
                        <span className="font-bold block text-sm text-emerald-950 mb-0.5">Asset Available for Dispatch</span>
                        This item has no conflict bounds. You can proceed with standard direct allocation to any employee below.
                      </div>
                    </div>

                    {/* Direct Assignment Form */}
                    <form onSubmit={handleAllocateSubmit} className="space-y-4" id="alloc-direct-form">
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-800 border-b border-slate-100 pb-1.5">
                        <UserCheck className="w-4 h-4 text-indigo-500" />
                        <h3>Assign Direct Recipient Allocation</h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Target Recipient selection */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Target Recipient *</label>
                          <select
                            id="direct-target-user-dropdown"
                            required
                            value={targetUserId}
                            onChange={(e) => setTargetUserId(e.target.value)}
                            className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                          >
                            <option value="">Choose employee...</option>
                            {users.filter(u => u.is_active).map((u) => {
                              const dept = getDeptDetails(u.department_id);
                              return (
                                <option key={u.id} value={u.id}>
                                  {u.name} ({dept?.name || u.role})
                                </option>
                              );
                            })}
                          </select>
                        </div>

                        {/* Expected Return Date selection */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Expected Return Date</label>
                          <input
                            id="direct-return-date-input"
                            type="date"
                            value={expectedReturnDate}
                            onChange={(e) => setExpectedReturnDate(e.target.value)}
                            className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-semibold text-slate-700"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">Leave empty for continuous assignment.</p>
                        </div>
                      </div>

                      <div className="pt-2 flex justify-end">
                        <button
                          id="direct-allocate-submit-btn"
                          type="submit"
                          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                          <FolderLock className="w-4 h-4" />
                          Allocate Asset
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* SCREEN 5 RIGHT COLUMN: Reverse Chronological Allocation History Timeline */}
          <div className="lg:col-span-1 space-y-6" id="allocations-history-sidebar">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="p-1.5 bg-amber-50 text-amber-700 rounded-lg">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-800">Allocation History Timeline</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Historical distribution log in reverse chronological order.</p>
                </div>
              </div>

              {/* Timeline layout */}
              <div className="relative pl-5 border-l-2 border-slate-100 ml-2 py-2 space-y-6">
                {timelineEvents.map((ev, idx) => (
                  <div key={idx} className="relative group">
                    
                    {/* Node Dot */}
                    <span className={`absolute -left-[27px] top-1.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white ${
                      ev.action === "Allocated" 
                        ? "bg-indigo-600 text-white" 
                        : ev.action === "Returned"
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-500 text-white"
                    }`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </span>

                    {/* Content Box */}
                    <div className="space-y-1 bg-slate-50/50 p-2.5 rounded-lg border border-slate-100 group-hover:bg-slate-50 transition-colors">
                      <div className="flex justify-between items-start">
                        <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          ev.action === "Allocated"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            : ev.action === "Returned"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                            : "bg-slate-100 text-slate-700"
                        }`}>
                          {ev.action}
                        </span>
                        <span className="text-[9px] text-slate-400 font-mono font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {ev.date}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-slate-800 leading-tight mt-1">{ev.user}</p>
                      <p className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
                        <Building className="w-3 h-3 text-slate-400" />
                        {ev.dept}
                      </p>

                      {ev.notes && (
                        <p className="text-[10px] text-slate-400 italic bg-white p-1.5 rounded border border-slate-100 leading-relaxed mt-1">
                          "{ev.notes}"
                        </p>
                      )}

                      <div className="text-[9px] text-slate-400 font-semibold pt-1 border-t border-slate-200/40 mt-1 flex items-center gap-1">
                        <UserCheck className="w-3 h-3 text-indigo-500" />
                        Auth: {ev.by}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Metrics KPI cards */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 grid grid-cols-2 gap-4">
              <div className="p-3 bg-indigo-50/30 rounded-lg border border-indigo-50">
                <span className="block text-[10px] text-slate-500 font-bold uppercase">Total Allocated</span>
                <span className="text-2xl font-black text-indigo-700 mt-1 block">{activeAllocations.length} Units</span>
              </div>
              <div className="p-3 bg-amber-50/30 rounded-lg border border-amber-50">
                <span className="block text-[10px] text-slate-500 font-bold uppercase">Pending Sign-off</span>
                <span className="text-2xl font-black text-amber-700 mt-1 block">{pendingTransfers.length} Tickets</span>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* REGISTRY AND APPROVALS TAB */}
      {activeSubTab === "ledger" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left / Span 1: Pending Transfer Tickets (Authorize / Decline workflow) */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4" id="transfer-approvals-card">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-sm text-slate-800">Pending Authorization Register</h2>
                  <p className="text-[10px] text-slate-400 mt-0.5">Role clearances apply. Direct Sign-off enabled.</p>
                </div>
              </div>

              {pendingTransfers.length === 0 ? (
                <div className="p-8 border border-dashed rounded-lg text-center text-xs text-slate-400">
                  No pending transfer tickets registered.
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                  {pendingTransfers.map((req) => {
                    const asset = getAssetDetails(req.asset_id);
                    const requester = getUserDetails(req.requester_id);
                    const holder = getUserDetails(req.current_holder_id);
                    
                    const isAuthorizedRole = 
                      currentUser?.role === UserRole.Admin || 
                      currentUser?.role === UserRole.AssetManager ||
                      (currentUser?.role === UserRole.DeptHead && requester?.department_id === currentUser.department_id);

                    return (
                      <div key={req.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-3 shadow-xs">
                        <div className="flex justify-between items-start">
                          <span className="font-mono text-[10px] bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded font-bold">
                            {asset?.asset_tag}
                          </span>
                          <span className="text-[9px] text-amber-700 bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded font-bold uppercase">
                            Pending Approval
                          </span>
                        </div>
                        
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{asset?.name}</p>
                          <p className="text-[10px] text-slate-400">Serial: {asset?.serial_number}</p>
                        </div>
                        
                        <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded border border-slate-200/60 space-y-1.5">
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-red-700 text-[10px] uppercase">From:</span>
                            <span className="font-semibold text-slate-800">{holder?.name}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-emerald-700 text-[10px] uppercase">To:</span>
                            <span className="font-semibold text-slate-800">{requester?.name}</span>
                          </div>
                          {req.notes && (
                            <p className="mt-1.5 italic p-1.5 bg-slate-50 rounded border border-slate-100 text-[10px] text-slate-500 leading-normal">
                              "{req.notes}"
                            </p>
                          )}
                        </div>

                        {isAuthorizedRole ? (
                          <div className="flex gap-2 pt-1">
                            <button
                              id={`transfer-reject-${req.id}`}
                              onClick={() => {
                                rejectTransfer(req.id);
                                showSuccess("Transfer request declined successfully.");
                              }}
                              className="flex-1 py-1.5 bg-red-50 hover:bg-red-100 active:bg-red-200 text-red-700 text-[10px] font-bold rounded-md border border-red-200 transition-colors"
                            >
                              Decline Ticket
                            </button>
                            <button
                              id={`transfer-approve-${req.id}`}
                              onClick={() => {
                                approveTransfer(req.id);
                                showSuccess("Transfer request authorized. Asset allocation updated!");
                              }}
                              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-[10px] font-bold rounded-md transition-colors"
                            >
                              Authorize Release
                            </button>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-400 italic bg-white p-2 rounded border border-slate-100 flex items-center gap-1.5 justify-center">
                            <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                            Requires Manager / Dept Head clearance.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right / Span 2: Active Field Allocations Register */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in" id="active-allocations-card">
              <div className="px-5 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50">
                <div>
                  <h3 className="font-bold text-sm text-slate-800">Active Field Allocations Ledger</h3>
                  <p className="text-[10px] text-slate-400 mt-0.5">Live index of all distributed hardware allocations in field operations.</p>
                </div>
                <span className="text-[10px] font-bold uppercase px-2.5 py-1 bg-slate-200 text-slate-700 rounded-md">
                  Active Registry
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {activeAllocations.length === 0 ? (
                  <div className="p-12 text-center text-sm text-slate-400">
                    No active resource allocations registered in field operations.
                  </div>
                ) : (
                  activeAllocations.map((alloc) => {
                    const asset = getAssetDetails(alloc.asset_id);
                    const user = getUserDetails(alloc.user_id);
                    const isOverdue = alloc.expected_return_date && alloc.expected_return_date < todayStr;

                    return (
                      <div key={alloc.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded">
                              {asset?.asset_tag || "AF-0000"}
                            </span>
                            <span className="text-sm font-semibold text-slate-900">{asset?.name || "Unlisted Resource"}</span>
                            
                            {isOverdue && (
                              <span className="bg-red-50 text-red-700 text-[9px] font-bold uppercase px-2 py-0.5 rounded border border-red-200 flex items-center gap-1 animate-pulse">
                                <AlertTriangle className="w-3 h-3" />
                                Overdue Check-in
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-500 flex flex-wrap gap-x-3 gap-y-1 items-center">
                            <span className="flex items-center gap-1 font-semibold text-slate-700">
                              <UserCheck className="w-3.5 h-3.5 text-indigo-500" /> 
                              {user?.name || "Staff Recipient"}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 font-mono text-[10px]">
                              Allocated: {alloc.allocation_date}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="flex items-center gap-1 text-[10px]">
                              Due: <span className={isOverdue ? "text-red-600 font-bold" : "font-semibold"}>{alloc.expected_return_date || "Continuous (Open)"}</span>
                            </span>
                          </div>
                        </div>

                        {currentUser?.role === UserRole.Admin || currentUser?.role === UserRole.AssetManager || currentUser?.id === alloc.user_id ? (
                          <button
                            id={`alloc-return-btn-${alloc.id}`}
                            onClick={() => {
                              setActiveReturnAllocId(alloc.id);
                              setCheckInNotes("");
                              setReturnCondition(asset?.condition || "Good");
                            }}
                            className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 hover:underline font-bold self-start sm:self-center bg-indigo-50/50 hover:bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 transition"
                          >
                            <Undo2 className="w-3.5 h-3.5" /> 
                            Process Check-in
                          </button>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

        </div>
      )}

      {/* --- LOG RETURN WORKSPACE WORKFLOW MODAL --- */}
      {activeReturnAllocId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-4 text-slate-800 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Undo2 className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-sm tracking-tight">Process Operational Asset Return</h3>
              </div>
              <button onClick={() => setActiveReturnAllocId(null)} className="text-slate-400 hover:text-slate-600 text-xs">✕</button>
            </div>
            
            <form onSubmit={handleReturnSubmit} className="p-5 space-y-4">
              <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-800 text-[11px] rounded-lg flex items-start gap-2.5 leading-relaxed">
                <PenTool className="w-4 h-4 text-indigo-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Mandated Audit Step:</strong> You must assess physical functional integrity, report cosmetic/internal damages, and log checking ledger details.
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Check-in Assessment Notes *</label>
                <textarea
                  id="return-notes-input"
                  required
                  rows={3}
                  value={checkInNotes}
                  onChange={(e) => setCheckInNotes(e.target.value)}
                  placeholder="Describe returning physical condition, functional diagnostics, e.g. Battery checked, runs clean. Small scratch on screen plate, fully operational."
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:border-indigo-500 bg-slate-50/50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Inspected Physical Condition *</label>
                <select
                  id="return-condition-select"
                  required
                  value={returnCondition}
                  onChange={(e) => setReturnCondition(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none"
                >
                  <option value="New">New (Factory fresh condition)</option>
                  <option value="Good">Good (Minor corporate wear)</option>
                  <option value="Fair">Fair (Operational degradation)</option>
                  <option value="Poor">Poor (Degraded - Queue for repair ticket)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveReturnAllocId(null)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="return-confirm-btn"
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white rounded-lg text-xs font-semibold shadow-xs"
                >
                  Confirm Check-in
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
