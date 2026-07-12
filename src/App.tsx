/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { DatabaseProvider, useDatabase } from "./context/DatabaseContext";
import { UserRole } from "./types";
import { AuthView } from "./views/AuthView";
import { DashboardView } from "./views/DashboardView";
import { OrgSetupView } from "./views/OrgSetupView";
import { AssetDirectoryView } from "./views/AssetDirectoryView";
import { AllocationsView } from "./views/AllocationsView";
import { ResourceBookingView } from "./views/ResourceBookingView";
import { MaintenanceView } from "./views/MaintenanceView";
import { AuditWorkbenchView } from "./views/AuditWorkbenchView";
import { AnalyticsView } from "./views/AnalyticsView";
import { NotificationsLogView } from "./views/NotificationsLogView";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldCheck, 
  LayoutDashboard, 
  Layers, 
  ArrowLeftRight, 
  CalendarRange, 
  Wrench, 
  ClipboardCheck, 
  Building, 
  BarChart4, 
  Bell, 
  LogOut, 
  Menu, 
  X,
  Lock,
  UserCheck,
  ChevronDown
} from "lucide-react";

type TabId = "dashboard" | "directory" | "allocations" | "booking" | "maintenance" | "audit" | "setup" | "analytics" | "notifications";

const AppContent: React.FC = () => {
  const { currentUser, users, switchUser, logout } = useDatabase();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);

  // If not authenticated, force AuthView
  if (!currentUser) {
    return <AuthView />;
  }

  // Navigation schema based on roles (Access Control enforced on sidebar visibility)
  const sidebarItems = [
    { id: "dashboard" as TabId, label: "Operations Dashboard", icon: LayoutDashboard },
    { id: "directory" as TabId, label: "Asset Directory", icon: Layers },
    { id: "allocations" as TabId, label: "Allocations & Returns", icon: ArrowLeftRight },
    { id: "booking" as TabId, label: "Resource Booking", icon: CalendarRange },
    { id: "maintenance" as TabId, label: "Maintenance Board", icon: Wrench },
    { id: "audit" as TabId, label: "Audit Workbench", icon: ClipboardCheck },
    { id: "setup" as TabId, label: "Organization Setup", icon: Building, adminOnly: true },
    { id: "analytics" as TabId, label: "Reports & Analytics", icon: BarChart4 },
    { id: "notifications" as TabId, label: "Logs & Alerts", icon: Bell },
  ];

  // Render view dispatcher
  const renderActiveView = () => {
    switch (activeTab) {
      case "dashboard":
        return <DashboardView onNavigate={(tab) => setActiveTab(tab as TabId)} />;
      case "directory":
        return <AssetDirectoryView />;
      case "allocations":
        return <AllocationsView />;
      case "booking":
        return <ResourceBookingView />;
      case "maintenance":
        return <MaintenanceView />;
      case "audit":
        return <AuditWorkbenchView />;
      case "setup":
        return <OrgSetupView />;
      case "analytics":
        return <AnalyticsView />;
      case "notifications":
        return <NotificationsLogView onNavigate={(tab) => setActiveTab(tab as TabId)} />;
      default:
        return <DashboardView onNavigate={(tab) => setActiveTab(tab as TabId)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans" id="applet-viewport">
      
      {/* Dynamic Persona evaluation Banner at top (Crucial for evaluation!) */}
      <div className="bg-slate-100 text-slate-700 px-4 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 font-semibold shadow-xs" id="evaluation-banner">
        <div className="flex items-center gap-1.5">
          <span className="bg-indigo-600 text-white text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">
            RBAC Evaluator Node
          </span>
          <span>Switch profiles dynamically to test different authorization clearances:</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick profile switches */}
          <button 
            id="switch-to-admin"
            onClick={() => switchUser("user-admin")}
            className="bg-white hover:bg-slate-50 text-slate-700 text-[10px] px-2 py-0.5 rounded font-medium border border-slate-200 transition-colors"
          >
            Alexander (Admin)
          </button>
          <button 
            id="switch-to-manager"
            onClick={() => switchUser("user-manager")}
            className="bg-white hover:bg-slate-50 text-slate-700 text-[10px] px-2 py-0.5 rounded font-medium border border-slate-200 transition-colors"
          >
            Sarah (Manager)
          </button>
          <button 
            id="switch-to-priya"
            onClick={() => switchUser("user-priya")}
            className="bg-white hover:bg-slate-50 text-slate-700 text-[10px] px-2 py-0.5 rounded font-medium border border-slate-200 transition-colors"
          >
            Priya (Dept Head)
          </button>
          <button 
            id="switch-to-employee"
            onClick={() => switchUser("user-employee1")}
            className="bg-white hover:bg-slate-50 text-slate-700 text-[10px] px-2 py-0.5 rounded font-medium border border-slate-200 transition-colors"
          >
            Rajesh (Employee)
          </button>
        </div>
      </div>

      {/* Main layout frame */}
      <div className="flex flex-1 relative overflow-hidden">
        
        {/* --- SIDEBAR DESKTOP --- */}
        <aside 
          id="sidebar-desktop"
          className="hidden md:flex flex-col w-64 bg-white text-slate-800 border-r border-slate-200 flex-shrink-0"
        >
          {/* Brand branding */}
          <div className="p-6 border-b border-slate-100 flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 rounded text-white flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-sans font-bold tracking-tight text-slate-800 block leading-tight">AssetFlow</span>
              <span className="text-[10px] text-slate-400 block tracking-wider uppercase font-bold">Enterprise Core</span>
            </div>
          </div>

          {/* Navigation links */}
          <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2 mt-4">Main Operations</div>
            {sidebarItems.map((item) => {
              // Hide Org Setup if user is not Admin
              if (item.adminOnly && currentUser.role !== UserRole.Admin) return null;
              
              const isSelected = activeTab === item.id;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  id={`sidebar-item-${item.id}`}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    isSelected 
                      ? "bg-indigo-50 text-indigo-700 font-medium" 
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Footer current user indicator */}
          <div className="p-4 border-t border-slate-100 bg-slate-50 space-y-2">
            <div className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 border border-slate-200">
              <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center font-bold text-xs text-slate-700">
                {currentUser.name.charAt(0)}
              </div>
              <div className="flex-1 overflow-hidden">
                <span className="block text-xs font-bold text-slate-800 truncate">{currentUser.name}</span>
                <span className="block text-[10px] text-slate-500 font-medium uppercase tracking-wider">{currentUser.role}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* --- MOBILE DRAWER SLIDEOUT --- */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <div 
                className="fixed inset-0 bg-black/55 backdrop-blur-xs z-30 md:hidden"
                onClick={() => setSidebarOpen(false)}
              />
              <motion.aside
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "tween", duration: 0.2 }}
                id="sidebar-mobile"
                className="fixed top-0 bottom-0 left-0 z-40 w-64 bg-white text-slate-800 flex flex-col md:hidden border-r border-slate-200"
              >
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-600 rounded text-white">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span className="font-bold tracking-tight text-slate-800">AssetFlow</span>
                  </div>
                  <button onClick={() => setSidebarOpen(false)} className="text-slate-500 hover:text-slate-800">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 mb-2 mt-4">Main Operations</div>
                  {sidebarItems.map((item) => {
                    if (item.adminOnly && currentUser.role !== UserRole.Admin) return null;
                    const isSelected = activeTab === item.id;
                    const Icon = item.icon;

                    return (
                      <button
                        key={item.id}
                        id={`mobile-sidebar-item-${item.id}`}
                        onClick={() => {
                          setActiveTab(item.id);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                          isSelected 
                            ? "bg-indigo-50 text-indigo-700 font-medium" 
                            : "text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="w-4 h-4 flex-shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center font-bold text-xs text-slate-700">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <span className="block text-xs font-bold text-slate-800 truncate">{currentUser.name}</span>
                    <span className="block text-[10px] text-slate-500 font-medium uppercase tracking-wider">{currentUser.role}</span>
                  </div>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* --- MAIN PAGE CONTEXT AREA --- */}
        <div className="flex-1 flex flex-col overflow-hidden" id="main-workbench">
          
          {/* Main header navbar */}
          <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-xs flex-shrink-0">
            {/* Left side mob toggle */}
            <div className="flex items-center gap-3">
              <button
                id="mobile-sidebar-toggle"
                onClick={() => setSidebarOpen(true)}
                className="p-1 text-gray-500 hover:text-gray-800 md:hidden border rounded border-slate-200 bg-slate-50"
              >
                <Menu className="w-5 h-5" />
              </button>
              
              <div className="hidden md:block">
                <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Enterprise Asset Ledger</span>
                <p className="text-xs font-bold text-indigo-600 mt-0.5">AssetFlow Workspace Online</p>
              </div>
            </div>

            {/* Right side Profile controls / Quick switches */}
            <div className="flex items-center gap-3 relative" id="header-profile-panel">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full pl-2 pr-4 py-1">
                <div className="w-6 h-6 rounded-full bg-slate-300 text-slate-700 font-bold text-xs flex items-center justify-center">
                  {currentUser.name.charAt(0)}
                </div>
                <div className="text-left text-[11px]">
                  <p className="font-semibold text-slate-800 leading-none">{currentUser.name}</p>
                  <p className="text-[9px] text-indigo-600 font-bold leading-none mt-0.5 uppercase">{currentUser.role}</p>
                </div>
              </div>

              {/* Logout button */}
              <button
                id="header-logout-btn"
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg hover:bg-slate-50 transition border border-slate-200"
                title="Sign out of system"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Core content scrolling pane */}
          <main className="flex-1 overflow-y-auto p-6 md:p-8" id="scrolling-workbench-view">
            {renderActiveView()}
          </main>

        </div>

      </div>
    </div>
  );
};

export default function App() {
  return (
    <DatabaseProvider>
      <AppContent />
    </DatabaseProvider>
  );
}
