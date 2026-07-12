/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { AuditStatus, UserRole } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  ClipboardCheck, 
  Plus, 
  HelpCircle, 
  CheckCircle, 
  AlertOctagon, 
  AlertTriangle, 
  ShieldAlert, 
  ArrowRight, 
  Sparkles,
  ClipboardList,
  Lock,
  User as UserIcon,
  Search
} from "lucide-react";

export const AuditWorkbenchView: React.FC = () => {
  const { 
    currentUser, 
    auditCycles, 
    assets, 
    users, 
    departments, 
    createAuditCycle, 
    recordAuditAsset, 
    closeAuditCycle 
  } = useDatabase();

  // --- TAB / CYCLE CREATION STATES ---
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [scopeType, setScopeType] = useState<"Department" | "Location" | "Global">("Department");
  const [scopeValue, setScopeValue] = useState("");
  const [startDate, setStartDate] = useState("2026-07-11");
  const [endDate, setEndDate] = useState("2026-07-18");

  // Selected Active Cycle to Audit
  const [activeCycleId, setActiveCycleId] = useState<string | null>(null);

  const activeCycle = auditCycles.find((c) => c.id === activeCycleId);
  const getAuditorName = (id: string) => users.find((u) => u.id === id)?.name || "Unknown";
  
  // Scope value resolver for display (e.g., resolving department ID to Name)
  const getScopeDisplayName = (type: string, val: string) => {
    if (type === "Department") {
      return departments.find((d) => d.id === val)?.name || val;
    }
    return val;
  };

  // Get assets in scope of the active cycle
  const getAssetsInScope = (cycle: typeof activeCycle) => {
    if (!cycle) return [];
    return assets.filter((asset) => {
      if (cycle.scope_type === "Global") return true;
      if (cycle.scope_type === "Department") {
        return asset.department_id === cycle.scope_value;
      }
      if (cycle.scope_type === "Location") {
        return asset.location.toLowerCase().includes(cycle.scope_value.toLowerCase());
      }
      return false;
    });
  };

  const scopeAssets = getAssetsInScope(activeCycle);

  // Submit Audit Cycle creation
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scopeValue) return;
    createAuditCycle(scopeType, scopeValue, startDate, endDate);
    setShowCreateModal(false);
    setScopeValue("");
  };

  // Resolve how many scoped assets have been audited so far
  const getCycleProgress = (cycle: typeof activeCycle) => {
    if (!cycle) return { total: 0, audited: 0, pct: 0 };
    const scoped = getAssetsInScope(cycle);
    if (scoped.length === 0) return { total: 0, audited: 0, pct: 100 };
    
    let count = 0;
    scoped.forEach((asset) => {
      if (cycle.audited_assets.some((audited) => audited.asset_id === asset.id)) {
        count++;
      }
    });

    return {
      total: scoped.length,
      audited: count,
      pct: Math.round((count / scoped.length) * 100),
    };
  };

  // Get discrepancy report list for active audit cycle
  const getDiscrepancyList = (cycle: typeof activeCycle) => {
    if (!cycle) return [];
    return cycle.audited_assets.filter(
      (a) => a.status === "Missing" || a.status === "Damaged"
    );
  };

  return (
    <div className="space-y-6" id="audit-workbench-root">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">Audit Workbench</h1>
          <p className="text-xs text-gray-500 mt-0.5">Deploy structured verification scans, inspect field hardware, and apply corrective status ledgers.</p>
        </div>
        
        {currentUser?.role === UserRole.Admin || currentUser?.role === UserRole.AssetManager ? (
          <button
            id="audit-btn-create"
            onClick={() => {
              setScopeType("Department");
              setScopeValue("");
              setShowCreateModal(true);
            }}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Start Audit Cycle
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left pane: Active & Previous Audit Cycles */}
        <div className="lg:col-span-1 space-y-4" id="audit-cycles-column">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-3">
            <h2 className="font-bold text-sm text-gray-900 flex items-center gap-1.5 mb-1">
              <ClipboardList className="w-4.5 h-4.5 text-indigo-500" />
              Audit Cycles Ledger
            </h2>

            <div className="space-y-3 max-h-[70vh] overflow-y-auto">
              {auditCycles.map((cycle) => {
                const progress = getCycleProgress(cycle);
                const isSelected = activeCycleId === cycle.id;
                return (
                  <div
                    key={cycle.id}
                    id={`audit-cycle-card-${cycle.id}`}
                    className={`p-3.5 rounded-lg border text-xs space-y-2.5 transition cursor-pointer ${
                      isSelected 
                        ? "bg-indigo-50/50 border-indigo-200 shadow-xs" 
                        : "border-gray-150 bg-white hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveCycleId(cycle.id)}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-slate-800">
                        {cycle.scope_type} Scan
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                        cycle.status === AuditStatus.InProgress
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {cycle.status}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="font-semibold text-gray-900 text-sm">
                        {getScopeDisplayName(cycle.scope_type, cycle.scope_value)}
                      </p>
                      <div className="flex justify-between text-gray-400 font-mono text-[10px]">
                        <span>Start: {cycle.start_date}</span>
                        <span>End: {cycle.end_date}</span>
                      </div>
                    </div>

                    {/* Progress slider bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-gray-500 font-medium">
                        <span>Verification progress</span>
                        <span>{progress.audited} / {progress.total} Assets ({progress.pct}%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-indigo-600 h-1.5 rounded-full" 
                          style={{ width: `${progress.pct}%` }} 
                        />
                      </div>
                    </div>

                    <div className="text-[10px] text-gray-400 flex items-center justify-between pt-1 border-t border-gray-50">
                      <span>Auditor: {getAuditorName(cycle.auditor_id)}</span>
                      {isSelected ? (
                        <span className="text-indigo-600 font-bold">Inspecting now</span>
                      ) : (
                        <span className="text-gray-400">Click to inspect</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right pane: Inspection board for selected cycle */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {!activeCycle ? (
              <div className="bg-white p-8 rounded-xl border border-gray-100 shadow-sm text-center text-gray-400 text-xs">
                <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                Select an audit cycle from the side list to enter scan boards, inspect assets, and compile discrepancy registers.
              </div>
            ) : (
              <motion.div
                key={activeCycle.id}
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
                id="audit-inspections-board"
              >
                {/* Board overview */}
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
                  <div className="flex justify-between items-start flex-wrap gap-2 pb-3 border-b border-gray-100">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider">Active Audit Workbench</span>
                      <h3 className="font-bold text-gray-900 text-base mt-1">
                        Scope: {activeCycle.scope_type} - {getScopeDisplayName(activeCycle.scope_type, activeCycle.scope_value)}
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">Auditor: {getAuditorName(activeCycle.auditor_id)}</p>
                    </div>

                    {activeCycle.status === AuditStatus.InProgress && (
                      <button
                        id="audit-btn-close-cycle"
                        onClick={() => {
                          if (confirm("Lock and close this audit cycle? Asset discrepancies (Lost/Damaged) will write automatically to their state files.")) {
                            closeAuditCycle(activeCycle.id);
                          }
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Lock className="w-3.5 h-3.5" /> Close Audit Cycle & Apply States
                      </button>
                    )}
                  </div>

                  {/* Scopes ledger count */}
                  <div className="grid grid-cols-3 gap-3 text-center text-xs">
                    <div className="p-2.5 bg-gray-50 border rounded-lg">
                      <span className="text-[10px] text-gray-400 uppercase font-medium block">Total Scoped Assets</span>
                      <span className="text-base font-bold text-gray-800">{scopeAssets.length}</span>
                    </div>
                    <div className="p-2.5 bg-emerald-50 text-emerald-950 border border-emerald-100 rounded-lg">
                      <span className="text-[10px] text-emerald-600 uppercase font-medium block">Verified Safe</span>
                      <span className="text-base font-bold text-emerald-800">
                        {activeCycle.audited_assets.filter(a => a.status === "Verified").length}
                      </span>
                    </div>
                    <div className="p-2.5 bg-red-50 text-red-950 border border-red-100 rounded-lg">
                      <span className="text-[10px] text-red-600 uppercase font-medium block">Discrepancies Flagged</span>
                      <span className="text-base font-bold text-red-800">
                        {getDiscrepancyList(activeCycle).length}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Scoped Assets Inspection Table */}
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden" id="audit-inspections-list">
                  <div className="px-5 py-3.5 border-b border-gray-100 bg-slate-50">
                    <h3 className="font-bold text-xs uppercase tracking-wider text-gray-500">Asset Verification Sheet</h3>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {scopeAssets.length === 0 ? (
                      <p className="p-6 text-center text-xs text-gray-400 italic">No assets reside inside this scope definition.</p>
                    ) : (
                      scopeAssets.map((asset) => {
                        const auditRecord = activeCycle.audited_assets.find((item) => item.asset_id === asset.id);
                        const isCycleClosed = activeCycle.status === AuditStatus.Closed;

                        return (
                          <div key={asset.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/10">
                            {/* Asset info */}
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] bg-slate-100 text-slate-800 px-1 py-0.5 rounded font-bold">
                                  {asset.asset_tag}
                                </span>
                                <span className="font-semibold text-gray-900 text-sm">{asset.name}</span>
                              </div>
                              <p className="text-xs text-gray-400">SN: {asset.serial_number} • Location: {asset.location}</p>
                            </div>

                            {/* Verification states toggle */}
                            <div className="flex items-center gap-1.5 self-start md:self-center">
                              {isCycleClosed ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-400 italic">Audit Logged:</span>
                                  <span className={`px-2 py-0.5 text-xs font-semibold rounded ${
                                    auditRecord?.status === "Verified"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : auditRecord?.status === "Missing"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-amber-50 text-amber-700"
                                  }`}>
                                    {auditRecord?.status || "Unverified"}
                                  </span>
                                </div>
                              ) : (
                                <>
                                  <button
                                    id={`audit-${asset.id}-verify`}
                                    onClick={() => recordAuditAsset(activeCycle.id, asset.id, "Verified")}
                                    className={`px-2.5 py-1 text-xs font-semibold rounded transition ${
                                      auditRecord?.status === "Verified"
                                        ? "bg-emerald-600 text-white"
                                        : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-emerald-50/50 hover:text-emerald-700"
                                    }`}
                                  >
                                    Verify
                                  </button>
                                  <button
                                    id={`audit-${asset.id}-missing`}
                                    onClick={() => {
                                      const notes = prompt("Enter discrepancy missing notes:") || "";
                                      recordAuditAsset(activeCycle.id, asset.id, "Missing", notes);
                                    }}
                                    className={`px-2.5 py-1 text-xs font-semibold rounded transition ${
                                      auditRecord?.status === "Missing"
                                        ? "bg-red-600 text-white animate-pulse"
                                        : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-red-50/50 hover:text-red-700"
                                    }`}
                                  >
                                    Missing
                                  </button>
                                  <button
                                    id={`audit-${asset.id}-damaged`}
                                    onClick={() => {
                                      const notes = prompt("Describe damage context for repair request:") || "";
                                      recordAuditAsset(activeCycle.id, asset.id, "Damaged", notes);
                                    }}
                                    className={`px-2.5 py-1 text-xs font-semibold rounded transition ${
                                      auditRecord?.status === "Damaged"
                                        ? "bg-amber-500 text-white"
                                        : "bg-gray-50 border border-gray-200 text-gray-600 hover:bg-amber-50/50 hover:text-amber-700"
                                    }`}
                                  >
                                    Damaged
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Auto Generated Discrepancy report list */}
                {getDiscrepancyList(activeCycle).length > 0 && (
                  <div className="bg-white rounded-xl border border-red-100 shadow-sm p-5 space-y-3" id="audit-discrepancy-report">
                    <h3 className="font-bold text-xs text-red-800 uppercase tracking-wider flex items-center gap-1">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      Dynamic Discrepancy Report Ledger
                    </h3>
                    
                    <div className="divide-y divide-gray-50">
                      {getDiscrepancyList(activeCycle).map((d) => {
                        const asset = assets.find((a) => a.id === d.asset_id);
                        return (
                          <div key={d.asset_id} className="py-2.5 text-xs flex justify-between items-start gap-4">
                            <div>
                              <p className="font-semibold text-slate-900">{asset?.name} ({asset?.asset_tag})</p>
                              {d.notes && <p className="text-gray-500 text-[11px] mt-0.5">Inspector notes: "{d.notes}"</p>}
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              d.status === "Missing" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"
                            }`}>
                              {d.status}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      {/* --- START AUDIT CYCLE MODAL --- */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Initiate Audit Scan Cycle</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Audit Scope *</label>
                  <select
                    required
                    value={scopeType}
                    onChange={(e) => {
                      setScopeType(e.target.value as any);
                      setScopeValue("");
                    }}
                    className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-indigo-500 bg-white"
                  >
                    <option value="Department">By Department</option>
                    <option value="Location">By Location/Room</option>
                    <option value="Global">Global Scope (All)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Scope Spec *</label>
                  {scopeType === "Department" ? (
                    <select
                      id="audit-scope-value"
                      required
                      value={scopeValue}
                      onChange={(e) => setScopeValue(e.target.value)}
                      className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none"
                    >
                      <option value="">Choose dept...</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  ) : scopeType === "Location" ? (
                    <input
                      id="audit-scope-value"
                      type="text"
                      required
                      value={scopeValue}
                      onChange={(e) => setScopeValue(e.target.value)}
                      placeholder="e.g. Garage Bay"
                      className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none"
                    />
                  ) : (
                    <input
                      id="audit-scope-value"
                      type="text"
                      disabled
                      value="Global Enterprise Ledger"
                      className="w-full text-sm border border-gray-150 rounded p-2 bg-gray-50 text-gray-400"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Target End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50 text-amber-800 text-[11px] rounded-lg border border-amber-100 leading-relaxed">
                <strong>Corrective Transitions:</strong> Closing the cycle locks records, updates missing units to "Lost", and launches high-priority repair tickets for "Damaged" units.
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="audit-submit-confirm"
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  Deploy Audit Cycle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
