/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { MaintenancePriority, MaintenanceStatus, UserRole } from "../types";
import { motion } from "motion/react";
import { 
  Wrench, 
  Plus, 
  Clock, 
  UserCheck, 
  CheckCircle, 
  AlertTriangle, 
  ArrowRight, 
  PenTool, 
  Layers,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

export const MaintenanceView: React.FC = () => {
  const { 
    currentUser, 
    assets, 
    maintenanceRequests, 
    users, 
    raiseMaintenanceRequest, 
    updateMaintenanceRequestStatus 
  } = useDatabase();

  // Modal control
  const [showRaiseModal, setShowRaiseModal] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [maintDesc, setMaintDesc] = useState("");
  const [maintPriority, setMaintPriority] = useState<MaintenancePriority>(MaintenancePriority.Medium);

  // Status edit overlay state
  const [editingRequest, setEditingRequest] = useState<any | null>(null);
  const [editTech, setEditTech] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const getAssetDetails = (id: string) => assets.find((a) => a.id === id);
  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || "Unknown";

  const handleRaiseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !maintDesc) return;

    raiseMaintenanceRequest(selectedAssetId, maintDesc, maintPriority);
    setShowRaiseModal(false);
    
    // reset
    setSelectedAssetId("");
    setMaintDesc("");
    setMaintPriority(MaintenancePriority.Medium);
  };

  const handleStatusUpdate = (requestId: string, status: MaintenanceStatus) => {
    // If transitioning to InProgress or Resolved, we might want to capture notes/tech
    if (status === MaintenanceStatus.Approved || status === MaintenanceStatus.InProgress || status === MaintenanceStatus.Resolved) {
      const match = maintenanceRequests.find(r => r.id === requestId);
      setEditingRequest({ id: requestId, status, prev: match });
      setEditTech(match?.technician || "");
      setEditNotes(match?.resolution_notes || "");
    } else {
      updateMaintenanceRequestStatus(requestId, status);
    }
  };

  const saveDetailedStatusUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRequest) return;
    updateMaintenanceRequestStatus(
      editingRequest.id, 
      editingRequest.status, 
      editTech || undefined, 
      editNotes || undefined
    );
    setEditingRequest(null);
  };

  // Group requests for Kanban board columns
  const getColRequests = (colStatus: MaintenanceStatus) => {
    return maintenanceRequests.filter((r) => r.status === colStatus);
  };

  const columns: { title: string; status: MaintenanceStatus; bg: string; text: string; border: string }[] = [
    { title: "Pending Review", status: MaintenanceStatus.Pending, bg: "bg-slate-50", text: "text-slate-800", border: "border-slate-200" },
    { title: "Approved & Dispatched", status: MaintenanceStatus.Approved, bg: "bg-indigo-50/40", text: "text-indigo-800", border: "border-indigo-100" },
    { title: "In Progress", status: MaintenanceStatus.InProgress, bg: "bg-amber-50/40", text: "text-amber-800", border: "border-amber-100" },
    { title: "Resolved & Closed", status: MaintenanceStatus.Resolved, bg: "bg-emerald-50/40", text: "text-emerald-800", border: "border-emerald-100" },
  ];

  return (
    <div className="space-y-6" id="maintenance-view-root">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">Maintenance & Repairs Board</h1>
          <p className="text-xs text-gray-500 mt-0.5">Track hardware repair workflows. Transitions automatically drive asset operational states.</p>
        </div>
        
        <button
          id="maint-btn-raise"
          onClick={() => setShowRaiseModal(true)}
          className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3.5 rounded-lg shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> File Repair Ticket
        </button>
      </div>

      {/* Kanban Board Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" id="kanban-repair-board">
        {columns.map((col) => {
          const list = getColRequests(col.status);
          const canManage = currentUser?.role === UserRole.Admin || currentUser?.role === UserRole.AssetManager;

          return (
            <div key={col.status} className={`rounded-xl border p-4 space-y-3 ${col.bg} ${col.border}`} id={`kanban-col-${col.status.replace(" ", "-")}`}>
              <div className="flex justify-between items-center pb-2 border-b border-gray-100">
                <h3 className={`font-bold text-xs uppercase tracking-wider ${col.text}`}>{col.title}</h3>
                <span className="bg-white border text-gray-600 px-2 py-0.5 rounded text-[10px] font-bold">
                  {list.length}
                </span>
              </div>

              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                {list.length === 0 ? (
                  <p className="text-xs text-gray-400 italic text-center py-6">No tickets in this state.</p>
                ) : (
                  list.map((req) => {
                    const asset = getAssetDetails(req.asset_id);
                    return (
                      <div 
                        key={req.id} 
                        id={`maint-ticket-${req.id}`}
                        className="bg-white p-3.5 rounded-lg border border-gray-150 shadow-xs space-y-3 hover:shadow-sm transition"
                      >
                        {/* Title block */}
                        <div>
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-800 px-1 rounded">
                              {asset?.asset_tag}
                            </span>
                            <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              req.priority === MaintenancePriority.Critical
                                ? "bg-red-100 text-red-800 border border-red-200 animate-pulse"
                                : req.priority === MaintenancePriority.High
                                ? "bg-amber-100 text-amber-800"
                                : "bg-gray-100 text-gray-600"
                            }`}>
                              {req.priority}
                            </span>
                          </div>
                          <h4 className="font-semibold text-gray-900 text-xs mt-1.5 leading-snug">{asset?.name}</h4>
                        </div>

                        {/* Description */}
                        <p className="text-[11px] text-gray-500 leading-normal line-clamp-3">
                          {req.description}
                        </p>

                        {/* Extra stats */}
                        <div className="text-[10px] text-gray-400 flex flex-col space-y-0.5 border-t border-gray-50 pt-2">
                          <p>Raised by: <span className="font-medium text-gray-600">{getUserName(req.user_id)}</span></p>
                          {req.technician && <p>Tech Assigned: <span className="font-medium text-indigo-600">{req.technician}</span></p>}
                        </div>

                        {/* Admin Action Router */}
                        {canManage && (
                          <div className="flex items-center justify-end gap-1.5 pt-1">
                            {req.status === MaintenanceStatus.Pending && (
                              <>
                                <button
                                  id={`maint-reject-${req.id}`}
                                  onClick={() => handleStatusUpdate(req.id, MaintenanceStatus.Rejected)}
                                  className="text-[10px] bg-red-50 hover:bg-red-100 text-red-700 font-bold px-2 py-1 rounded"
                                >
                                  Decline
                                </button>
                                <button
                                  id={`maint-approve-${req.id}`}
                                  onClick={() => handleStatusUpdate(req.id, MaintenanceStatus.Approved)}
                                  className="text-[10px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-2 py-1 rounded flex items-center gap-0.5"
                                >
                                  Approve <ArrowRight className="w-2.5 h-2.5" />
                                </button>
                              </>
                            )}

                            {req.status === MaintenanceStatus.Approved && (
                              <button
                                id={`maint-start-${req.id}`}
                                onClick={() => handleStatusUpdate(req.id, MaintenanceStatus.InProgress)}
                                className="w-full text-center text-[10px] bg-amber-500 hover:bg-amber-600 text-white font-bold py-1 rounded flex items-center justify-center gap-0.5"
                              >
                                Commences Work <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            )}

                            {req.status === MaintenanceStatus.InProgress && (
                              <button
                                id={`maint-resolve-${req.id}`}
                                onClick={() => handleStatusUpdate(req.id, MaintenanceStatus.Resolved)}
                                className="w-full text-center text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 rounded flex items-center justify-center gap-0.5"
                              >
                                Close & Resolve <CheckCircle2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* --- REPAIR FILE TICKET MODAL --- */}
      {showRaiseModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Raise Repair Ticket</h3>
              <button onClick={() => setShowRaiseModal(false)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            
            <form onSubmit={handleRaiseSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Select Asset Ledger *</label>
                <select
                  id="maint-form-asset"
                  required
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Choose asset...</option>
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.asset_tag}) - Status: {a.status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Urgency Priority *</label>
                <select
                  required
                  value={maintPriority}
                  onChange={(e) => setMaintPriority(e.target.value as any)}
                  className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none"
                >
                  <option value={MaintenancePriority.Low}>Low (General adjustments)</option>
                  <option value={MaintenancePriority.Medium}>Medium (Expected repair)</option>
                  <option value={MaintenancePriority.High}>High (Interferes with production)</option>
                  <option value={MaintenancePriority.Critical}>Critical (Absolute blocker)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description of Issue & Damage *</label>
                <textarea
                  required
                  rows={3}
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                  placeholder="Provide precise details of physical damage, software alerts, or functional failure."
                  className="w-full text-sm border border-gray-200 rounded p-2 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowRaiseModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="maint-submit-confirm"
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  Confirm Filing Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DETAILED STATUS TRANSITION OVERLAY --- */}
      {editingRequest && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-white border-b border-slate-100 px-5 py-4 text-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-tight">Update Repair Dispatch Detail</h3>
              <button onClick={() => setEditingRequest(null)} className="text-slate-400 hover:text-slate-800 text-xs">✕</button>
            </div>
            
            <form onSubmit={saveDetailedStatusUpdate} className="p-5 space-y-4">
              <div className="p-3 bg-indigo-50 text-indigo-800 text-xs rounded-lg flex items-start gap-2 border border-indigo-100 leading-relaxed">
                <PenTool className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                <div>
                  <strong>Transitioning Ticket to:</strong> <span className="font-bold">{editingRequest.status}</span>. Define dispatcher attributes and notes.
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Technician / Repair Center Assignation</label>
                <input
                  id="maint-edit-tech"
                  type="text"
                  value={editTech}
                  onChange={(e) => setEditTech(e.target.value)}
                  placeholder="e.g. Acme Diagnostics Labs"
                  className="w-full text-xs border border-gray-200 rounded p-2 focus:outline-none focus:border-indigo-500 bg-white"
                />
              </div>

              {editingRequest.status === MaintenanceStatus.Resolved && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Resolution & Repair Sign-off Notes *</label>
                  <textarea
                    id="maint-edit-notes"
                    required
                    rows={3}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="E.g. Hinge replaced completely. Hardware stress-tested successfully. Unit clean."
                    className="w-full text-xs border border-gray-200 rounded p-2 focus:outline-none focus:border-indigo-500 bg-white"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  id="maint-edit-confirm"
                  type="submit"
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  Save Dispatch States
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
