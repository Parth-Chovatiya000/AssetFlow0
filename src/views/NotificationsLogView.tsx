/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { motion } from "motion/react";
import { 
  Bell, 
  History, 
  Trash2, 
  CheckCircle2, 
  Info, 
  AlertTriangle, 
  AlertCircle, 
  AlertOctagon,
  Shield,
  User as UserIcon,
  Clock,
  Check
} from "lucide-react";

export const NotificationsLogView: React.FC<{ onNavigate?: (tab: string) => void }> = ({ onNavigate }) => {
  const { 
    notifications, 
    auditLogs, 
    markNotificationRead, 
    clearNotifications,
    currentUser 
  } = useDatabase();

  const [activeTab, setActiveTab] = useState<"alerts" | "audit">("alerts");

  // Filter out read notifications count
  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="space-y-6" id="notifications-log-root">
      
      {/* Title */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">System Logs & Alerts</h1>
          <p className="text-xs text-gray-500 mt-0.5">Audit personnel transaction events, check security alerts, and track system milestones.</p>
        </div>
        
        {activeTab === "alerts" && notifications.length > 0 && (
          <button
            id="notif-btn-clear"
            onClick={() => {
              if (confirm("Clear all global alerts?")) {
                clearNotifications();
              }
            }}
            className="flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold py-2 px-3 rounded-lg transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear All Alerts
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-150 font-medium">
        <button
          id="notif-tab-alerts"
          onClick={() => setActiveTab("alerts")}
          className={`flex items-center gap-2 px-5 py-3 text-sm tracking-tight transition ${
            activeTab === "alerts"
              ? "text-indigo-600 border-b-2 border-indigo-600 font-bold"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Bell className="w-4 h-4" />
          Global Alerts Feed
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
              {unreadCount}
            </span>
          )}
        </button>
        <button
          id="notif-tab-audit"
          onClick={() => setActiveTab("audit")}
          className={`flex items-center gap-2 px-5 py-3 text-sm tracking-tight transition ${
            activeTab === "audit"
              ? "text-indigo-600 border-b-2 border-indigo-600 font-bold"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <History className="w-4 h-4" />
          Security Audit Ledger
        </button>
      </div>

      {/* --- ALERTS FEED TAB --- */}
      {activeTab === "alerts" && (
        <div className="space-y-4" id="alerts-feed-wrapper">
          {notifications.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-gray-150 shadow-sm text-center text-gray-400 text-xs">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
              Your alerts stream is clear of warnings. System operating normally.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[70vh] overflow-y-auto pr-1">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  id={`notif-alert-card-${notif.id}`}
                  onClick={() => {
                    if (!notif.is_read) {
                      markNotificationRead(notif.id);
                    }
                    if (notif.link_tab && onNavigate) {
                      onNavigate(notif.link_tab);
                    }
                  }}
                  className={`p-4 bg-white rounded-xl border shadow-sm transition flex gap-3.5 justify-between items-start cursor-pointer hover:shadow-md ${
                    notif.is_read ? "border-gray-100 opacity-70 hover:opacity-100" : "border-indigo-100 bg-indigo-50/10"
                  }`}
                >
                  <div className="flex gap-3 items-start">
                    {/* Icon matching alert type */}
                    <div className={`p-2 rounded-lg ${
                      notif.type === "error" 
                        ? "bg-red-50 text-red-600 animate-pulse" 
                        : notif.type === "warning"
                        ? "bg-amber-50 text-amber-600"
                        : notif.type === "success"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-blue-50 text-blue-600"
                    }`}>
                      {notif.type === "error" ? <AlertOctagon className="w-4.5 h-4.5" /> : 
                       notif.type === "warning" ? <AlertTriangle className="w-4.5 h-4.5" /> :
                       notif.type === "success" ? <CheckCircle2 className="w-4.5 h-4.5" /> :
                       <Info className="w-4.5 h-4.5" />}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className={`text-sm tracking-tight font-bold ${notif.is_read ? "text-gray-700" : "text-gray-900"}`}>
                          {notif.title}
                        </h3>
                        {!notif.is_read && (
                          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 leading-normal max-w-2xl">{notif.message}</p>
                      <p className="text-[10px] text-gray-400 font-mono mt-1">
                        Alert Dispatch: {notif.created_at.replace("T", " ").split(".")[0]}
                      </p>
                    </div>
                  </div>

                  {!notif.is_read && (
                    <button
                      id={`notif-read-btn-${notif.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        markNotificationRead(notif.id);
                      }}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-bold bg-indigo-50/50 hover:bg-indigo-50 p-1.5 rounded flex items-center gap-1 flex-shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" /> Mark read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- AUDIT LEDGER TAB --- */}
      {activeTab === "audit" && (
        <div className="space-y-4" id="audit-ledger-wrapper">
          <div className="bg-white p-4 rounded-xl border border-gray-150 shadow-xs flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-indigo-600" />
            <span className="text-xs text-gray-500">
              The Security Audit Ledger records transaction snapshots. Every user interaction is immutable for enterprise compliance.
            </span>
          </div>

          <div className="bg-white rounded-xl border border-gray-150 shadow-sm overflow-hidden">
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-gray-500 font-semibold uppercase">
                    <th className="p-3">User Node</th>
                    <th className="p-3">Transaction Code</th>
                    <th className="p-3">Scope Details</th>
                    <th className="p-3 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-gray-400 italic">
                        Security ledger is empty. Audit triggers online.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} id={`audit-log-row-${log.id}`} className="hover:bg-slate-50/50 transition">
                        <td className="p-3">
                          <div className="flex items-start gap-2">
                            <div className="p-1 bg-gray-100 rounded text-gray-500">
                              <UserIcon className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 leading-tight">{log.user_name}</p>
                              <p className="text-[10px] text-gray-400 font-mono">{log.user_email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-800">
                            {log.action}
                          </span>
                        </td>
                        <td className="p-3 text-gray-600 leading-normal max-w-md">
                          {log.details}
                        </td>
                        <td className="p-3 text-right text-gray-400 font-mono text-[10px]">
                          <span className="flex items-center justify-end gap-1">
                            <Clock className="w-3 h-3" />
                            {log.timestamp.replace("T", " ").split(".")[0]}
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
      )}

    </div>
  );
};
