/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { Asset, AssetStatus, UserRole, Allocation, MaintenanceRequest } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  Filter, 
  Plus, 
  Tag, 
  Layers, 
  MapPin, 
  Activity, 
  Clock, 
  Wrench, 
  Info, 
  User as UserIcon,
  CheckCircle,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  Check,
  Grid,
  List,
  Star,
  DollarSign,
  Calendar,
  AlertTriangle,
  RotateCcw,
  ArrowLeft,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  FolderMinus,
  Heart,
  QrCode,
  Printer,
  Download,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import { googleSignIn, getAccessToken } from "../auth";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// --- CUSTOM CATEGORY SVG THUMBNAILS (ODOO-STYLE PASTEL DRAWINGS) ---
const renderCategoryThumbnail = (categoryId: string) => {
  switch (categoryId) {
    case "cat-1": // Laptops & Workstations
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-amber-50 rounded-lg flex items-center justify-center border border-amber-100 text-amber-500 shrink-0">
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="12" rx="2" />
            <path d="M2 20h20" />
            <path d="M7 16h10" />
          </svg>
        </div>
      );
    case "cat-2": // Conference Rooms & Shared Spaces
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-sky-50 rounded-lg flex items-center justify-center border border-sky-100 text-sky-500 shrink-0">
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 3h18v14H3z" />
            <path d="M12 17v4M8 21h8" />
            <circle cx="7" cy="10" r="1.5" />
            <circle cx="12" cy="10" r="1.5" />
            <circle cx="17" cy="10" r="1.5" />
          </svg>
        </div>
      );
    case "cat-3": // Fleet Vehicles
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 rounded-lg flex items-center justify-center border border-emerald-100 text-emerald-500 shrink-0">
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 1 13v3c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" fill="white" />
            <circle cx="17" cy="17" r="2" fill="white" />
            <path d="M9 17h6" />
          </svg>
        </div>
      );
    case "cat-4": // Office Furniture
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-rose-50 rounded-lg flex items-center justify-center border border-rose-100 text-rose-500 shrink-0">
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M4 18v3M20 18v3M4 10h16M4 14h16M7 4h10v6H7z" />
          </svg>
        </div>
      );
    default:
      return (
        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-purple-50 rounded-lg flex items-center justify-center border border-purple-100 text-purple-500 shrink-0">
          <svg className="w-10 h-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
      );
  }
};

export const AssetDirectoryView: React.FC = () => {
  const { 
    currentUser, 
    assets, 
    categories, 
    departments, 
    allocations, 
    maintenanceRequests, 
    users, 
    registerAsset,
    updateAsset,
    allocateAsset,
    bookings,
    raiseMaintenanceRequest
  } = useDatabase();

  // --- ODOO VIEWS CONTROL STATE ---
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formState, setFormState] = useState<Partial<Asset>>({});
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // --- COLLAPSED ACCORDION GROUPS STATE ---
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // --- UNIFIED SEARCH & FILTER PANEL STATES ---
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchPanelOpen, setIsSearchPanelOpen] = useState(false);
  
  // Active Filter states
  const [filterStatuses, setFilterStatuses] = useState<string[]>([]);
  const [filterCategories, setFilterCategories] = useState<string[]>([]);
  const [filterShared, setFilterShared] = useState<"all" | "shared" | "private">("all");
  const [filterConditions, setFilterConditions] = useState<string[]>([]);
  const [groupByField, setGroupByField] = useState<"category" | "status" | "location" | "condition" | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem("assetflow_favorites");
    return saved ? JSON.parse(saved) : [];
  });
  const [onlyShowFavorites, setOnlyShowFavorites] = useState(false);

  // Form tab selection
  const [activeFormTab, setActiveFormTab] = useState<"general" | "allocations" | "maintenance" | "depreciation">("general");

  // Allocate Asset workflow in Form View
  const [showAllocateDialog, setShowAllocateDialog] = useState(false);
  const [allocateUserId, setAllocateUserId] = useState("");
  const [allocateReturnDate, setAllocateReturnDate] = useState("");
  const [allocateError, setAllocateError] = useState("");
  const [allocateSuccess, setAllocateSuccess] = useState("");

  // Quick maintenance request in Form View
  const [showMaintenanceDialog, setShowMaintenanceDialog] = useState(false);
  const [maintDesc, setMaintDesc] = useState("");
  const [maintPriority, setMaintPriority] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");

  // Label Printing popup state
  const [showPrintLabel, setShowPrintLabel] = useState(false);

  // Sheets Export State
  const [isExportingSheets, setIsExportingSheets] = useState(false);

  // --- NEW ASSET FORM STATES ---
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newSerial, setNewSerial] = useState("");
  const [newCost, setNewCost] = useState(1200);
  const [newCondition, setNewCondition] = useState("Good");
  const [newLocation, setNewLocation] = useState("Main Headquarters");
  const [newShared, setNewShared] = useState(false);

  // Persist Favorites
  useEffect(() => {
    localStorage.setItem("assetflow_favorites", JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (favorites.includes(id)) {
      setFavorites(favorites.filter(favId => favId !== id));
    } else {
      setFavorites([...favorites, id]);
    }
  };

  const getCategoryName = (id: string) => categories.find((c) => c.id === id)?.name || "Unknown";
  const getDepartmentName = (id?: string) => departments.find((d) => d.id === id)?.name || "Global Scale";
  const getUserName = (id: string) => users.find((u) => u.id === id)?.name || "Unknown";

  const currentAsset = assets.find(a => a.id === selectedAssetId);

  // Enter edit mode on Odoo Form View
  const handleStartEdit = () => {
    if (!currentAsset) return;
    setFormState({ ...currentAsset });
    setCustomFieldValues(currentAsset.custom_fields || {});
    setIsEditing(true);
  };

  // Discard edits
  const handleDiscardEdit = () => {
    setIsEditing(false);
    setFormState({});
    setCustomFieldValues({});
  };

  // Save edits (Full validation and state save!)
  const handleSaveEdit = () => {
    if (!selectedAssetId || !formState.name) return;
    updateAsset(selectedAssetId, {
      ...formState,
      custom_fields: customFieldValues
    });
    setIsEditing(false);
  };

  // Create new asset logic
  const handleRegisterAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newCategory) return;

    registerAsset({
      name: newName,
      category_id: newCategory,
      serial_number: newSerial || "SN-" + Math.random().toString(36).substring(2, 11).toUpperCase(),
      acquisition_date: new Date().toISOString().split("T")[0],
      acquisition_cost: Number(newCost),
      condition: newCondition,
      location: newLocation || "Main Headquarters",
      is_shared_resource: newShared,
      status: AssetStatus.Available,
      custom_fields: customFieldValues,
    });

    setShowRegisterModal(false);
    resetNewForm();
  };

  const resetNewForm = () => {
    setNewName("");
    setNewCategory("");
    setNewSerial("");
    setNewCost(1200);
    setNewCondition("Good");
    setNewLocation("Main Headquarters");
    setNewShared(false);
    setCustomFieldValues({});
  };

  // Direct Quick Allocation
  const handleFormAllocate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !allocateUserId) return;
    
    const res = allocateAsset(selectedAssetId, allocateUserId, allocateReturnDate || undefined);
    if (res.success) {
      setAllocateSuccess("Asset successfully allocated to " + (users.find(u => u.id === allocateUserId)?.name || "user") + "!");
      setAllocateError("");
      setAllocateUserId("");
      setAllocateReturnDate("");
      setTimeout(() => {
        setShowAllocateDialog(false);
        setAllocateSuccess("");
      }, 1500);
    } else {
      setAllocateError(res.error || "Allocation failed.");
    }
  };

  // Direct Maintenance raising
  const handleFormMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssetId || !maintDesc) return;
    
    raiseMaintenanceRequest(selectedAssetId, maintDesc, maintPriority as any);
    setMaintDesc("");
    setShowMaintenanceDialog(false);
  };

  // --- FILTERING & SEARCH SYSTEM ---
  const filteredAssets = assets.filter((asset) => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      asset.name.toLowerCase().includes(searchLower) ||
      asset.asset_tag.toLowerCase().includes(searchLower) ||
      asset.serial_number.toLowerCase().includes(searchLower) ||
      asset.location.toLowerCase().includes(searchLower);

    const matchesCategory = filterCategories.length > 0 ? filterCategories.includes(asset.category_id) : true;
    const matchesStatus = filterStatuses.length > 0 ? filterStatuses.includes(asset.status) : true;
    const matchesCondition = filterConditions.length > 0 ? filterConditions.includes(asset.condition) : true;
    
    let matchesShared = true;
    if (filterShared === "shared") matchesShared = asset.is_shared_resource;
    if (filterShared === "private") matchesShared = !asset.is_shared_resource;

    const matchesFavorites = onlyShowFavorites ? favorites.includes(asset.id) : true;

    return matchesSearch && matchesCategory && matchesStatus && matchesCondition && matchesShared && matchesFavorites;
  });

  // --- GROUP BY REDUCER ---
  const getGroupedData = () => {
    if (!groupByField) {
      return { "All Assets": filteredAssets };
    }

    const groups: Record<string, Asset[]> = {};
    filteredAssets.forEach((asset) => {
      let key = "";
      if (groupByField === "category") {
        key = getCategoryName(asset.category_id);
      } else if (groupByField === "status") {
        key = asset.status;
      } else if (groupByField === "location") {
        key = asset.location || "Unspecified Location";
      } else if (groupByField === "condition") {
        key = `Condition: ${asset.condition}`;
      }

      if (!groups[key]) groups[key] = [];
      groups[key].push(asset);
    });

    return groups;
  };

  const groupedAssets = getGroupedData();

  // Calculate sum value of group
  const getGroupValue = (assetsList: Asset[]) => {
    return assetsList.reduce((acc, curr) => acc + curr.acquisition_cost, 0);
  };

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // --- DYNAMIC STRAIGHT LINE DEPRECIATION ---
  const calculateDepreciationSchedule = (cost: number, acqDate: string) => {
    const usefulLife = 5; // standard tech/furniture average useful life
    const salvageRate = 0.1; // 10% scrap value
    const salvageValue = cost * salvageRate;
    const depreciableBase = cost - salvageValue;
    const annualDepreciation = depreciableBase / usefulLife;

    const acqYear = acqDate ? new Date(acqDate).getFullYear() : new Date().getFullYear();
    const schedule = [];
    let currentBookValue = cost;
    let accumulatedDeprec = 0;

    for (let yearNum = 1; yearNum <= usefulLife; yearNum++) {
      const depExpense = annualDepreciation;
      accumulatedDeprec += depExpense;
      currentBookValue -= depExpense;

      schedule.push({
        year: acqYear + yearNum - 1,
        beginningValue: currentBookValue + depExpense,
        expense: depExpense,
        accumulated: accumulatedDeprec,
        endingValue: Math.max(currentBookValue, salvageValue)
      });
    }
    return { schedule, salvageValue };
  };

  // Quick helper to check if active filters exist
  const hasActiveFilters = 
    searchTerm || 
    filterStatuses.length > 0 || 
    filterCategories.length > 0 || 
    filterConditions.length > 0 || 
    filterShared !== "all" || 
    groupByField !== null || 
    onlyShowFavorites;

  const clearAllFilters = () => {
    setSearchTerm("");
    setFilterStatuses([]);
    setFilterCategories([]);
    setFilterConditions([]);
    setFilterShared("all");
    setGroupByField(null);
    setOnlyShowFavorites(false);
  };

  const handleExportCSV = () => {
    const csvHeaders = [
      "Asset Tag",
      "Product Name",
      "Category",
      "Serial Number",
      "Acquisition Date",
      "Acquisition Cost",
      "Condition",
      "Location",
      "Status",
      "Shared Resource"
    ];

    const csvRows = filteredAssets.map((asset) => [
      asset.asset_tag,
      asset.name,
      getCategoryName(asset.category_id),
      asset.serial_number,
      asset.acquisition_date,
      asset.acquisition_cost,
      asset.condition,
      asset.location || "",
      asset.status,
      asset.is_shared_resource ? "Yes" : "No"
    ]);

    const csvContent = [
      csvHeaders.join(","),
      ...csvRows.map((row) =>
        row
          .map((val) => {
            const str = val === undefined || val === null ? "" : String(val);
            return `"${str.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `asset_directory_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportSheets = async () => {
    try {
      setIsExportingSheets(true);
      let token = await getAccessToken();
      if (!token) {
        const result = await googleSignIn();
        if (result?.accessToken) {
          token = result.accessToken;
        } else {
          setIsExportingSheets(false);
          return;
        }
      }

      const csvHeaders = [
        "Asset Tag",
        "Product Name",
        "Category",
        "Serial Number",
        "Acquisition Date",
        "Acquisition Cost",
        "Condition",
        "Location",
        "Status",
        "Shared Resource"
      ];
  
      const csvRows = filteredAssets.map((asset) => [
        asset.asset_tag,
        asset.name,
        getCategoryName(asset.category_id),
        asset.serial_number,
        asset.acquisition_date,
        asset.acquisition_cost,
        asset.condition,
        asset.location || "",
        asset.status,
        asset.is_shared_resource ? "Yes" : "No"
      ]);

      const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: {
            title: `Asset Directory - ${new Date().toISOString().split("T")[0]}`
          }
        })
      });

      if (!createRes.ok) {
        throw new Error('Failed to create spreadsheet');
      }

      const createData = await createRes.json();
      const spreadsheetId = createData.spreadsheetId;

      await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:J?valueInputOption=USER_ENTERED`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          range: "A1:J",
          majorDimension: "ROWS",
          values: [csvHeaders, ...csvRows]
        })
      });

      window.open(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`, '_blank');
    } catch (error) {
      console.error("Export to Sheets failed:", error);
      alert("Failed to export to Google Sheets. Please ensure you have granted the required permissions.");
    } finally {
      setIsExportingSheets(false);
    }
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    
    // Add Company Logo placeholder / Title
    doc.setFontSize(20);
    doc.setTextColor(40);
    doc.text("Asset Directory Report", 14, 22);
    
    // Add Summary of Filters
    doc.setFontSize(10);
    doc.setTextColor(100);
    let filterText = "Filters applied: ";
    const activeFilters = [];
    if (searchTerm) activeFilters.push(`Search: "${searchTerm}"`);
    if (filterStatuses.length > 0) activeFilters.push(`Status: ${filterStatuses.join(", ")}`);
    if (filterCategories.length > 0) activeFilters.push(`Categories: ${filterCategories.map(getCategoryName).join(", ")}`);
    if (filterShared !== "all") activeFilters.push(`Shared: ${filterShared}`);
    if (onlyShowFavorites) activeFilters.push("Favorites Only");
    
    filterText += activeFilters.length > 0 ? activeFilters.join(" | ") : "None";
    doc.text(filterText, 14, 30);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 36);

    const tableHeaders = [
      "Tag",
      "Name",
      "Category",
      "Status",
      "Condition",
      "Location"
    ];

    const tableData = filteredAssets.map((asset) => [
      asset.asset_tag,
      asset.name,
      getCategoryName(asset.category_id),
      asset.status,
      asset.condition,
      asset.location || ""
    ]);

    autoTable(doc, {
      startY: 42,
      head: [tableHeaders],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [113, 75, 103], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 249, 250] },
    });

    doc.save(`asset_directory_report_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  return (
    <div className="flex flex-col h-full bg-[#f1f2f6] -m-6 p-6 overflow-y-auto" id="odoo-products-root">
      
      {/* =========================================================================
          ODOO HEADER / CONTROL PANEL (Unified design with Plum buttons and breadcrumbs)
          ========================================================================= */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5 shadow-xs flex flex-col gap-4">
        
        {/* Top Control Level */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#714B67]" />
            <div className="flex items-center text-sm md:text-base font-semibold text-[#212529]">
              <button 
                onClick={() => { setSelectedAssetId(null); setIsEditing(false); }}
                className="hover:text-[#714B67] transition-colors cursor-pointer text-slate-500 font-normal"
              >
                Products
              </button>
              {currentAsset && (
                <>
                  <span className="mx-2 text-slate-300">/</span>
                  <span className="text-[#714B67] truncate max-w-[200px] md:max-w-[320px]">
                    [{currentAsset.asset_tag}] {currentAsset.name}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Unified Odoo Search Container */}
          {!selectedAssetId && (
            <div className="flex items-center gap-2 flex-1 max-w-xl min-w-[280px]">
              <div className="relative flex-1">
                <div className="flex items-center bg-[#f8f9fa] border border-gray-300 rounded focus-within:border-[#714B67] transition-all">
                  <Search className="w-4 h-4 text-slate-400 ml-3" />
                  <input 
                    type="text"
                    placeholder="Search products by tag, name, serial..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full text-xs bg-transparent py-2.5 px-3 focus:outline-none text-[#212529]"
                  />
                  
                  {/* Unified Search Option Toggle Dropdown button */}
                  <button 
                    onClick={() => setIsSearchPanelOpen(!isSearchPanelOpen)}
                    className={`px-3 py-2.5 border-l border-gray-200 text-xs flex items-center gap-1.5 cursor-pointer hover:bg-slate-100/70 transition-all font-semibold ${
                      hasActiveFilters ? "text-[#714B67] bg-purple-50" : "text-slate-600"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Filters</span>
                    <ChevronDown className={`w-3 h-3 transition-transform duration-200 ${isSearchPanelOpen ? "rotate-180" : ""}`} />
                  </button>
                </div>

                {/* Odoo Custom Multi-Column Filter Dropdown */}
                <AnimatePresence>
                  {isSearchPanelOpen && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 left-0 mt-1.5 bg-white border border-gray-200 rounded-lg shadow-xl z-40 p-4 grid grid-cols-1 md:grid-cols-3 gap-5"
                      id="odoo-search-dropdown-menu"
                    >
                      {/* Column 1: Filters */}
                      <div>
                        <h4 className="text-[10px] font-bold text-[#714B67] uppercase tracking-wider mb-2 border-b border-purple-50 pb-1 flex items-center gap-1">
                          <Filter className="w-3 h-3" /> Filters
                        </h4>
                        <div className="space-y-1.5 text-xs">
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="checkbox"
                              checked={filterStatuses.includes(AssetStatus.Available)}
                              onChange={(e) => {
                                if (e.target.checked) setFilterStatuses([...filterStatuses, AssetStatus.Available]);
                                else setFilterStatuses(filterStatuses.filter(s => s !== AssetStatus.Available));
                              }}
                              className="rounded text-[#714B67] focus:ring-[#714B67]"
                            />
                            Available Products
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="checkbox"
                              checked={filterStatuses.includes(AssetStatus.Allocated)}
                              onChange={(e) => {
                                if (e.target.checked) setFilterStatuses([...filterStatuses, AssetStatus.Allocated]);
                                else setFilterStatuses(filterStatuses.filter(s => s !== AssetStatus.Allocated));
                              }}
                              className="rounded text-[#714B67] focus:ring-[#714B67]"
                            />
                            Allocated to Employees
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="checkbox"
                              checked={filterStatuses.includes(AssetStatus.UnderMaintenance)}
                              onChange={(e) => {
                                if (e.target.checked) setFilterStatuses([...filterStatuses, AssetStatus.UnderMaintenance]);
                                else setFilterStatuses(filterStatuses.filter(s => s !== AssetStatus.UnderMaintenance));
                              }}
                              className="rounded text-[#714B67] focus:ring-[#714B67]"
                            />
                            Under Maintenance
                          </label>
                          <div className="border-t border-slate-100 my-1.5"></div>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="radio"
                              name="sharedScope"
                              checked={filterShared === "all"}
                              onChange={() => setFilterShared("all")}
                              className="text-[#714B67] focus:ring-[#714B67]"
                            />
                            All Resource Types
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="radio"
                              name="sharedScope"
                              checked={filterShared === "shared"}
                              onChange={() => setFilterShared("shared")}
                              className="text-[#714B67] focus:ring-[#714B67]"
                            />
                            Shared Bookables
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                            <input 
                              type="radio"
                              name="sharedScope"
                              checked={filterShared === "private"}
                              onChange={() => setFilterShared("private")}
                              className="text-[#714B67] focus:ring-[#714B67]"
                            />
                            Private Assigned Assets
                          </label>
                        </div>
                      </div>

                      {/* Column 2: Group By */}
                      <div>
                        <h4 className="text-[10px] font-bold text-[#714B67] uppercase tracking-wider mb-2 border-b border-purple-50 pb-1 flex items-center gap-1">
                          <FolderMinus className="w-3 h-3" /> Group By
                        </h4>
                        <div className="space-y-1.5 text-xs">
                          {[
                            { field: null, label: "None (Flat List)" },
                            { field: "category", label: "Category Category" },
                            { field: "status", label: "Availability Status" },
                            { field: "location", label: "Building Location" },
                            { field: "condition", label: "Physical Condition" }
                          ].map((grp) => (
                            <label key={grp.label} className="flex items-center gap-2 cursor-pointer text-slate-700 hover:text-[#714B67]">
                              <input 
                                type="radio"
                                name="groupByRadio"
                                checked={groupByField === grp.field}
                                onChange={() => setGroupByField(grp.field as any)}
                                className="text-[#714B67] focus:ring-[#714B67]"
                              />
                              {grp.label}
                            </label>
                          ))}
                        </div>
                      </div>

                      {/* Column 3: Favorites & Categories */}
                      <div>
                        <h4 className="text-[10px] font-bold text-[#714B67] uppercase tracking-wider mb-2 border-b border-purple-50 pb-1 flex items-center gap-1">
                          <Heart className="w-3 h-3" /> Favorites & Categories
                        </h4>
                        <div className="space-y-2 text-xs">
                          <button 
                            onClick={() => setOnlyShowFavorites(!onlyShowFavorites)}
                            className={`w-full flex items-center justify-between p-2 rounded border font-semibold text-left transition-all ${
                              onlyShowFavorites 
                                ? "bg-rose-50 border-rose-200 text-rose-700" 
                                : "bg-slate-50 border-gray-200 text-slate-700 hover:bg-slate-100"
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              <Star className={`w-3.5 h-3.5 ${onlyShowFavorites ? "fill-rose-500 text-rose-500" : "text-slate-400"}`} />
                              My Favorites Only
                            </span>
                            <span className="bg-white/80 px-1.5 py-0.5 text-[9px] rounded-full border">
                              {favorites.length}
                            </span>
                          </button>

                          <div className="border-t border-slate-100 my-1.5"></div>
                          <span className="block text-[10px] font-bold text-slate-400 mb-1">Filter Categories</span>
                          <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                            {categories.map((c) => (
                              <label key={c.id} className="flex items-center gap-2 cursor-pointer text-slate-600 hover:text-[#714B67]">
                                <input 
                                  type="checkbox"
                                  checked={filterCategories.includes(c.id)}
                                  onChange={(e) => {
                                    if (e.target.checked) setFilterCategories([...filterCategories, c.id]);
                                    else setFilterCategories(filterCategories.filter(id => id !== c.id));
                                  }}
                                  className="rounded text-[#714B67] focus:ring-[#714B67]"
                                />
                                <span className="truncate">{c.name}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>

                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Minimalist Export to CSV button next to the search bar */}
              <button 
                id="odoo-btn-export-csv-search"
                onClick={handleExportCSV}
                className="bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2.5 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                title="Export current selection to CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Export to CSV</span>
              </button>
              <button 
                id="odoo-btn-export-sheets-search"
                onClick={handleExportSheets}
                disabled={isExportingSheets}
                className={`bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2.5 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs ${isExportingSheets ? 'opacity-70 cursor-not-allowed' : ''}`}
                title="Export current selection to Google Sheets"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-green-600" />
                <span className="hidden sm:inline">{isExportingSheets ? "Exporting..." : "Export to Sheets"}</span>
              </button>
              <button 
                id="odoo-btn-export-pdf-search"
                onClick={handleExportPDF}
                className="bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2.5 transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 shadow-xs"
                title="Export current selection to PDF"
              >
                <FileText className="w-3.5 h-3.5 text-red-600" />
                <span className="hidden sm:inline">Export to PDF</span>
              </button>
            </div>
          )}

        </div>

        {/* Lower Control Level: Action buttons and View Switchers */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          
          {/* Main action triggers */}
          <div className="flex items-center gap-2">
            {!selectedAssetId ? (
              <>
                {(currentUser?.role === UserRole.Admin || currentUser?.role === UserRole.AssetManager) && (
                  <button 
                    id="odoo-btn-new-asset"
                    onClick={() => { resetNewForm(); setShowRegisterModal(true); }}
                    className="bg-[#714B67] hover:bg-[#5a3c52] text-white text-xs font-semibold rounded-md px-4 py-2 shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Product
                  </button>
                )}
                <button 
                  onClick={() => setShowPrintLabel(true)}
                  className="bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  Print Label Sheets
                </button>
                <button 
                  id="odoo-btn-export-csv"
                  onClick={handleExportCSV}
                  className="bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  Export to CSV
                </button>
                <button 
                  id="odoo-btn-export-sheets"
                  onClick={handleExportSheets}
                  disabled={isExportingSheets}
                  className={`bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer ${isExportingSheets ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-green-600" />
                  {isExportingSheets ? "Exporting..." : "Export to Sheets"}
                </button>
                <button 
                  id="odoo-btn-export-pdf"
                  onClick={handleExportPDF}
                  className="bg-white hover:bg-slate-50 border border-gray-300 text-[#212529] text-xs font-semibold rounded-md px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-red-600" />
                  Export to PDF
                </button>
                {hasActiveFilters && (
                  <button 
                    onClick={clearAllFilters}
                    className="text-red-600 hover:bg-red-50 text-xs font-semibold rounded-md px-3 py-2 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Clear Filters
                  </button>
                )}
              </>
            ) : (
              <>
                <button 
                  onClick={() => { setSelectedAssetId(null); setIsEditing(false); }}
                  className="bg-white hover:bg-slate-50 border border-gray-300 text-slate-700 text-xs font-semibold rounded-md px-3.5 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to List
                </button>

                {(currentUser?.role === UserRole.Admin || currentUser?.role === UserRole.AssetManager) && (
                  !isEditing ? (
                    <button 
                      id="odoo-btn-edit"
                      onClick={handleStartEdit}
                      className="bg-[#714B67] hover:bg-[#5a3c52] text-white text-xs font-semibold rounded-md px-4 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      Edit Sheet
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button 
                        id="odoo-btn-save"
                        onClick={handleSaveEdit}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md px-4 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Save Changes
                      </button>
                      <button 
                        id="odoo-btn-discard"
                        onClick={handleDiscardEdit}
                        className="bg-white hover:bg-slate-50 border border-gray-300 text-slate-600 text-xs font-semibold rounded-md px-3.5 py-2 transition-colors cursor-pointer"
                      >
                        Discard
                      </button>
                    </div>
                  )
                )}
              </>
            )}
          </div>

          {/* Odoo right indicators */}
          <div className="flex items-center gap-3">
            {!selectedAssetId ? (
              <>
                <span className="text-slate-500 text-xs">
                  Showing <strong>{filteredAssets.length}</strong> of <strong>{assets.length}</strong> Products
                </span>
                
                {/* View Toggles (Kanban / List) */}
                <div className="flex bg-slate-100 p-0.5 rounded border border-gray-200">
                  <button 
                    onClick={() => setViewMode("kanban")}
                    className={`p-1.5 rounded-sm transition-colors cursor-pointer ${viewMode === "kanban" ? "bg-white text-[#714B67] shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                    title="Kanban View"
                  >
                    <Grid className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-sm transition-colors cursor-pointer ${viewMode === "list" ? "bg-white text-[#714B67] shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
                    title="List View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              currentAsset && (
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span>Current Condition:</span>
                  <span className={`px-2 py-0.5 rounded font-bold text-[10px] uppercase border ${
                    currentAsset.condition === "New" ? "bg-blue-50 border-blue-200 text-blue-700" :
                    currentAsset.condition === "Good" ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                    currentAsset.condition === "Fair" ? "bg-amber-50 border-amber-200 text-amber-700" :
                    "bg-red-50 border-red-200 text-red-700"
                  }`}>
                    {currentAsset.condition}
                  </span>
                </div>
              )
            )}
          </div>

        </div>

      </div>

      {/* =========================================================================
          MAIN RENDER: GRID VIEW, LIST VIEW, OR FORM DRILLDOWN
          ========================================================================= */}
      <div className="flex-1 min-h-0" id="odoo-products-main-body">
        
        {/* CASE A: GRID/LIST BROWSER VIEW */}
        {!selectedAssetId ? (
          <div className="space-y-6">
            
            {/* Render groups */}
            {Object.entries(groupedAssets).map(([groupName, assetList]) => {
              const isCollapsed = collapsedGroups[groupName] || false;
              const groupValue = getGroupValue(assetList);

              return (
                <div key={groupName} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xs">
                  
                  {/* Accordion Group Header */}
                  <button 
                    onClick={() => toggleGroup(groupName)}
                    className="w-full bg-slate-50 hover:bg-slate-100/80 px-4 py-3 border-b border-gray-200 flex items-center justify-between text-xs md:text-sm font-semibold text-[#212529] cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-2">
                      {isCollapsed ? <ChevronRight className="w-4 h-4 text-[#714B67]" /> : <ChevronDown className="w-4 h-4 text-[#714B67]" />}
                      <span className="text-[#212529] tracking-tight text-sm font-bold flex items-center gap-2">
                        {groupName}
                        <span className="bg-[#714B67]/10 text-[#714B67] text-[10px] font-bold px-2 py-0.5 rounded-full">
                          {assetList.length} items
                        </span>
                      </span>
                    </div>
                    <div className="text-slate-500 font-medium text-xs flex items-center gap-1.5">
                      <span>Total Value:</span>
                      <strong className="text-slate-900">${groupValue.toLocaleString()}</strong>
                    </div>
                  </button>

                  {/* Accordion Body */}
                  <AnimatePresence initial={false}>
                    {!isCollapsed && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="p-4"
                      >
                        {assetList.length === 0 ? (
                          <div className="text-center py-6 text-slate-400 text-xs italic">
                            No products match search criteria.
                          </div>
                        ) : viewMode === "kanban" ? (
                          
                          // --- ODOO KANBAN CARDS GRID ---
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {assetList.map((asset) => {
                              // Get allocation details for avatar bubble
                              const currentAlloc = allocations.find(a => a.asset_id === asset.id && a.status === "Active");
                              const holderName = currentAlloc ? getUserName(currentAlloc.user_id) : null;
                              const isFav = favorites.includes(asset.id);

                              return (
                                <div 
                                  key={asset.id}
                                  onClick={() => { setSelectedAssetId(asset.id); setActiveFormTab("general"); }}
                                  className="bg-white border border-gray-200 hover:border-[#714B67]/60 hover:shadow-md rounded-lg p-3 flex gap-3 transition-all cursor-pointer relative group"
                                  id={`asset-card-${asset.id}`}
                                >
                                  {/* Left thumbnail image */}
                                  {renderCategoryThumbnail(asset.category_id)}

                                  {/* Right side content */}
                                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                                    
                                    <div>
                                      {/* Top Row: Tag & Title */}
                                      <div className="flex items-start justify-between gap-1">
                                        <span className="text-[10px] font-mono font-semibold text-[#714B67] bg-[#714B67]/5 px-1.5 py-0.5 rounded leading-none shrink-0 mt-0.5">
                                          {asset.asset_tag}
                                        </span>
                                        {/* Favorite Star */}
                                        <button 
                                          onClick={(e) => toggleFavorite(asset.id, e)}
                                          className="text-slate-300 hover:text-amber-400 transition-colors p-0.5"
                                        >
                                          <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                                        </button>
                                      </div>

                                      <h3 className="text-xs md:text-sm font-bold text-slate-800 leading-tight mt-1.5 truncate" title={asset.name}>
                                        {asset.name}
                                      </h3>

                                      <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                                        {getCategoryName(asset.category_id)}
                                      </p>
                                    </div>

                                    {/* Cost, Status and Avatar */}
                                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-end justify-between gap-2">
                                      
                                      <div>
                                        <p className="text-xs font-bold text-slate-900">${asset.acquisition_cost.toLocaleString()}</p>
                                        <div className="flex items-center gap-1 mt-1">
                                          <span className={`w-1.5 h-1.5 rounded-full ${
                                            asset.status === AssetStatus.Available ? "bg-emerald-500" :
                                            asset.status === AssetStatus.Allocated ? "bg-purple-500" :
                                            asset.status === AssetStatus.UnderMaintenance ? "bg-amber-500" : "bg-slate-400"
                                          }`} />
                                          <span className="text-[9px] font-bold text-slate-500">{asset.status}</span>
                                        </div>
                                      </div>

                                      {/* Assigned User Initial Bubble */}
                                      {holderName && (
                                        <div 
                                          className="w-6 h-6 rounded-full bg-purple-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs border border-white"
                                          title={`Allocated to ${holderName}`}
                                        >
                                          {holderName.split(" ").map(n => n[0]).join("").substring(0, 2)}
                                        </div>
                                      )}

                                    </div>

                                  </div>

                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          
                          // --- ODOO LIST VIEW TABLE ---
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-xs">
                              <thead>
                                <tr className="bg-[#f8f9fa] border-b border-gray-200 text-[#212529] font-bold uppercase tracking-wider">
                                  <th className="p-3 w-8"></th>
                                  <th className="p-3">Asset Tag</th>
                                  <th className="p-3">Product Name</th>
                                  <th className="p-3">Category</th>
                                  <th className="p-3">Serial Number</th>
                                  <th className="p-3">Condition</th>
                                  <th className="p-3">Location</th>
                                  <th className="p-3">Status</th>
                                  <th className="p-3 text-right">Cost</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {assetList.map((asset) => {
                                  const isFav = favorites.includes(asset.id);
                                  return (
                                    <tr 
                                      key={asset.id}
                                      onClick={() => { setSelectedAssetId(asset.id); setActiveFormTab("general"); }}
                                      className="hover:bg-slate-50/70 transition cursor-pointer"
                                    >
                                      <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                        <button onClick={(e) => toggleFavorite(asset.id, e)}>
                                          <Star className={`w-3.5 h-3.5 ${isFav ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                                        </button>
                                      </td>
                                      <td className="p-3 font-mono font-semibold text-[#714B67]">{asset.asset_tag}</td>
                                      <td className="p-3 font-bold text-slate-800">{asset.name}</td>
                                      <td className="p-3 text-slate-500">{getCategoryName(asset.category_id)}</td>
                                      <td className="p-3 font-mono text-slate-400">{asset.serial_number}</td>
                                      <td className="p-3">
                                        <span className={`px-2 py-0.5 rounded-full font-bold text-[9px] uppercase ${
                                          asset.condition === "New" ? "bg-blue-50 text-blue-700" :
                                          asset.condition === "Good" ? "bg-emerald-50 text-emerald-700" :
                                          asset.condition === "Fair" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"
                                        }`}>{asset.condition}</span>
                                      </td>
                                      <td className="p-3 text-slate-600">{asset.location || "Main HQ"}</td>
                                      <td className="p-3">
                                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                                          asset.status === AssetStatus.Available ? "bg-emerald-50 border border-emerald-200 text-emerald-700" :
                                          asset.status === AssetStatus.Allocated ? "bg-purple-50 border border-purple-200 text-purple-700" :
                                          "bg-amber-50 border border-amber-200 text-amber-700"
                                        }`}>
                                          <span className={`w-1.5 h-1.5 rounded-full ${
                                            asset.status === AssetStatus.Available ? "bg-emerald-600" :
                                            asset.status === AssetStatus.Allocated ? "bg-purple-600" : "bg-amber-600"
                                          }`} />
                                          {asset.status}
                                        </span>
                                      </td>
                                      <td className="p-3 text-right font-bold text-slate-900">${asset.acquisition_cost.toLocaleString()}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>
              );
            })}

          </div>
        ) : (
          
          // =========================================================================
          // CASE B: DRILLDOWN ODOO FORM VIEW
          // =========================================================================
          currentAsset && (
            <div className="max-w-5xl mx-auto space-y-6" id="odoo-product-form-view">
              
              {/* Odoo Form Action Ribbon (Status Chevron stages on top right) */}
              <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-4">
                
                {/* Custom active operations */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentAsset.status === AssetStatus.Available ? (
                    <button 
                      onClick={() => { setAllocateUserId(""); setAllocateReturnDate(""); setShowAllocateDialog(true); }}
                      className="bg-[#714B67] hover:bg-[#5a3c52] text-white text-xs font-semibold rounded px-3 py-1.5 transition-colors cursor-pointer"
                    >
                      Allocate Asset
                    </button>
                  ) : (
                    <div className="text-xs text-slate-500 font-medium px-2 py-1 bg-purple-50 rounded border border-purple-200 text-purple-800">
                      Currently Allocated to {getUserName(allocations.find(a => a.asset_id === currentAsset.id && a.status === "Active")?.user_id || "")}
                    </div>
                  )}

                  <button 
                    onClick={() => { setMaintDesc(""); setShowMaintenanceDialog(true); }}
                    className="bg-white hover:bg-slate-50 border border-gray-300 text-slate-700 text-xs font-semibold rounded px-3 py-1.5 transition-colors cursor-pointer"
                  >
                    Raise Maintenance Ticket
                  </button>
                </div>

                {/* Status stage chevrons */}
                <div className="flex items-center text-xs font-semibold border border-slate-200 rounded overflow-hidden divide-x divide-slate-200 shrink-0">
                  {Object.values(AssetStatus).slice(0, 4).map((st) => {
                    const isActive = currentAsset.status === st;
                    return (
                      <div 
                        key={st}
                        className={`px-3 py-1.5 text-[10px] md:text-xs uppercase tracking-wider text-center transition-all ${
                          isActive 
                            ? "bg-[#714B67] text-white font-bold" 
                            : "bg-slate-50 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        {st}
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* The Odoo Form Sheet Card */}
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden p-6 md:p-8 relative space-y-6">
                
                {/* Smart Buttons Row (top right of sheet) */}
                <div className="flex justify-end gap-2 flex-wrap pb-4 border-b border-slate-100">
                  <button 
                    onClick={() => setActiveFormTab("allocations")}
                    className="flex items-center gap-2 border border-slate-200 hover:border-[#714B67] px-3.5 py-1.5 rounded bg-slate-50 hover:bg-purple-50/20 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#714B67]" />
                    <div>
                      <div className="text-[#212529] font-bold text-left leading-none">
                        {allocations.filter(a => a.asset_id === currentAsset.id).length}
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">Allocations</div>
                    </div>
                  </button>

                  <button 
                    onClick={() => setActiveFormTab("maintenance")}
                    className="flex items-center gap-2 border border-slate-200 hover:border-[#714B67] px-3.5 py-1.5 rounded bg-slate-50 hover:bg-purple-50/20 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5 text-[#714B67]" />
                    <div>
                      <div className="text-[#212529] font-bold text-left leading-none">
                        {maintenanceRequests.filter(m => m.asset_id === currentAsset.id).length}
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">Tickets</div>
                    </div>
                  </button>

                  <button 
                    onClick={() => setActiveFormTab("depreciation")}
                    className="flex items-center gap-2 border border-slate-200 hover:border-[#714B67] px-3.5 py-1.5 rounded bg-slate-50 hover:bg-purple-50/20 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <DollarSign className="w-3.5 h-3.5 text-[#714B67]" />
                    <div>
                      <div className="text-[#212529] font-bold text-left leading-none">
                        ${calculateDepreciationSchedule(currentAsset.acquisition_cost, currentAsset.acquisition_date).salvageValue.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-400 font-normal mt-0.5">Scrap Value</div>
                    </div>
                  </button>
                </div>

                {/* Upper Sheet: Title Block and Image */}
                <div className="flex flex-col md:flex-row items-start gap-6 pt-2">
                  
                  {/* Category SVG in form view */}
                  <div className="relative group">
                    {renderCategoryThumbnail(currentAsset.category_id)}
                    <span className="absolute bottom-0 right-0 bg-[#714B67] text-white p-1 rounded-full border border-white">
                      <QrCode className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {/* Product Title Field */}
                  <div className="flex-1 space-y-2.5 w-full">
                    
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#714B67] bg-[#714B67]/10 px-2 py-0.5 rounded">
                        {currentAsset.asset_tag}
                      </span>
                      <span className="text-slate-400 text-xs font-mono">Database Reference ID: {currentAsset.id}</span>
                    </div>

                    {!isEditing ? (
                      <h2 className="text-xl md:text-3xl font-extrabold text-[#212529] tracking-tight">
                        {currentAsset.name}
                      </h2>
                    ) : (
                      <input 
                        type="text"
                        value={formState.name ?? ""}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className="text-xl md:text-3xl font-extrabold text-[#212529] border-b border-gray-300 focus:border-[#714B67] focus:outline-none w-full py-1 bg-slate-50 px-2 rounded"
                      />
                    )}

                    {/* Odoo product type checkboxes */}
                    <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                      <label className="flex items-center gap-1.5">
                        <input 
                          type="checkbox" 
                          checked={currentAsset.is_shared_resource}
                          disabled={!isEditing}
                          onChange={(e) => setFormState({ ...formState, is_shared_resource: e.target.checked })}
                          className="rounded text-[#714B67] focus:ring-[#714B67]"
                        />
                        Can be Booked (Shared Space)
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input 
                          type="checkbox" 
                          checked={!currentAsset.is_shared_resource}
                          disabled={!isEditing}
                          onChange={(e) => setFormState({ ...formState, is_shared_resource: !e.target.checked })}
                          className="rounded text-[#714B67] focus:ring-[#714B67]"
                        />
                        Can be Allocated to Employees
                      </label>
                    </div>

                  </div>

                </div>

                {/* Center Sheet: General Information Key-Values Grid (Odoo Form Rows) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-4 pt-4 border-t border-slate-100 text-xs">
                  
                  {/* Left Column */}
                  <div className="space-y-4">
                    
                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Product Category</span>
                      {!isEditing ? (
                        <span className="font-bold text-slate-800">{getCategoryName(currentAsset.category_id)}</span>
                      ) : (
                        <select 
                          value={formState.category_id ?? ""}
                          onChange={(e) => setFormState({ ...formState, category_id: e.target.value })}
                          className="border border-gray-300 rounded px-2.5 py-1 text-xs focus:outline-none focus:border-[#714B67]"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Sales Price / Cost</span>
                      {!isEditing ? (
                        <span className="font-bold text-[#714B67] text-sm">${currentAsset.acquisition_cost.toLocaleString()}</span>
                      ) : (
                        <input 
                          type="number"
                          value={formState.acquisition_cost ?? ""}
                          onChange={(e) => setFormState({ ...formState, acquisition_cost: Number(e.target.value) })}
                          className="border border-gray-300 rounded px-2 py-0.5 text-xs text-right focus:outline-none w-28"
                        />
                      )}
                    </div>

                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Serial Number (SN)</span>
                      {!isEditing ? (
                        <span className="font-mono text-slate-800 font-medium">{currentAsset.serial_number}</span>
                      ) : (
                        <input 
                          type="text"
                          value={formState.serial_number ?? ""}
                          onChange={(e) => setFormState({ ...formState, serial_number: e.target.value })}
                          className="border border-gray-300 rounded px-2 py-0.5 text-xs focus:outline-none"
                        />
                      )}
                    </div>

                  </div>

                  {/* Right Column */}
                  <div className="space-y-4">
                    
                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Warehouse / Office Location</span>
                      {!isEditing ? (
                        <span className="font-bold text-slate-800">{currentAsset.location}</span>
                      ) : (
                        <input 
                          type="text"
                          value={formState.location ?? ""}
                          onChange={(e) => setFormState({ ...formState, location: e.target.value })}
                          className="border border-gray-300 rounded px-2 py-0.5 text-xs focus:outline-none"
                        />
                      )}
                    </div>

                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Acquisition Date</span>
                      {!isEditing ? (
                        <span className="font-medium text-slate-800">{currentAsset.acquisition_date}</span>
                      ) : (
                        <input 
                          type="date"
                          value={formState.acquisition_date ?? ""}
                          onChange={(e) => setFormState({ ...formState, acquisition_date: e.target.value })}
                          className="border border-gray-300 rounded px-2 py-0.5 text-xs focus:outline-none"
                        />
                      )}
                    </div>

                    <div className="flex justify-between items-center border-b border-slate-50 pb-2">
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Assigned Department</span>
                      <span className="font-bold text-slate-800">{getDepartmentName(currentAsset.department_id)}</span>
                    </div>

                  </div>

                </div>

                {/* Lower Sheet: Form Notebook / Tabs */}
                <div className="border-t border-slate-200 pt-6">
                  
                  {/* Odoo Notebook Tab Headers */}
                  <div className="flex border-b border-slate-200 text-xs font-semibold space-x-4 mb-4">
                    {[
                      { id: "general", label: "General Information", icon: Info },
                      { id: "allocations", label: "Allocation Log", icon: Clock },
                      { id: "maintenance", label: "Maintenance & Repairs", icon: Wrench },
                      { id: "depreciation", label: "Depreciation Board", icon: DollarSign }
                    ].map((tab) => (
                      <button 
                        key={tab.id}
                        onClick={() => setActiveFormTab(tab.id as any)}
                        className={`pb-2.5 px-1 border-b-2 font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          activeFormTab === tab.id 
                            ? "border-[#714B67] text-[#714B67]" 
                            : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <tab.icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Odoo Tab Content Viewport */}
                  <div className="text-xs leading-relaxed text-slate-700">
                    
                    {/* TAB A: GENERAL & DYNAMIC ATTRIBUTES */}
                    {activeFormTab === "general" && (
                      <div className="space-y-4">
                        <h4 className="font-bold text-[#212529] mb-2 text-sm">Specification Sheet Attributes</h4>
                        
                        {/* Dynamic categories inputs or readonly keys */}
                        {currentAsset.custom_fields && Object.keys(currentAsset.custom_fields).length > 0 ? (
                          <div className="bg-slate-50 border border-slate-150 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {Object.entries(currentAsset.custom_fields).map(([k, v]) => (
                              <div key={k} className="flex flex-col gap-1">
                                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{k}</span>
                                {!isEditing ? (
                                  <span className="text-slate-800 font-semibold">
                                    {typeof v === "boolean" ? (v ? "Yes (Configured)" : "No") : String(v)}
                                  </span>
                                ) : (
                                  <input 
                                    type={typeof v === "number" ? "number" : "text"}
                                    value={customFieldValues[k] ?? ""}
                                    onChange={(e) => setCustomFieldValues({
                                      ...customFieldValues,
                                      [k]: typeof v === "number" ? Number(e.target.value) : e.target.value
                                    })}
                                    className="border border-slate-300 rounded px-2.5 py-1 text-xs focus:outline-none"
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="italic text-slate-400">No specifications config fields declared for this asset class category.</p>
                        )}
                      </div>
                    )}

                    {/* TAB B: ALLOCATION LOG */}
                    {activeFormTab === "allocations" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#212529] text-sm">Asset Historical Allocation Ledger</h4>
                          {currentAsset.status === AssetStatus.Available && (
                            <button 
                              onClick={() => setShowAllocateDialog(true)}
                              className="text-xs font-semibold text-[#714B67] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" /> Allocate Asset Now
                            </button>
                          )}
                        </div>

                        {allocations.filter(a => a.asset_id === currentAsset.id).length === 0 ? (
                          <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-slate-400 italic">
                            This asset has not been assigned or checked out in the historical allocation ledger.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {allocations
                              .filter(a => a.asset_id === currentAsset.id)
                              .sort((a, b) => b.allocation_date.localeCompare(a.allocation_date))
                              .map((alloc) => (
                                <div key={alloc.id} className="p-3 border border-slate-200 rounded-lg bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-[#714B67]/10 text-[#714B67] font-bold flex items-center justify-center">
                                      {getUserName(alloc.user_id).split(" ").map(n => n[0]).join("")}
                                    </div>
                                    <div>
                                      <p className="font-bold text-slate-800">{getUserName(alloc.user_id)}</p>
                                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                                        <span>Allocated: {alloc.allocation_date}</span>
                                        {alloc.expected_return_date && (
                                          <>
                                            <span>•</span>
                                            <span>Target Return: {alloc.expected_return_date}</span>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded font-bold text-[9px] uppercase ${
                                      alloc.status === "Active" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-600"
                                    }`}>{alloc.status}</span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB C: MAINTENANCE HISTORY */}
                    {activeFormTab === "maintenance" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-[#212529] text-sm">Asset Tickets & Workorders</h4>
                          <button 
                            onClick={() => setShowMaintenanceDialog(true)}
                            className="text-xs font-semibold text-[#714B67] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Log Maintenance Issue
                          </button>
                        </div>

                        {maintenanceRequests.filter(m => m.asset_id === currentAsset.id).length === 0 ? (
                          <div className="p-4 border border-dashed border-slate-200 rounded-lg text-center text-slate-400 italic">
                            No repair tickets or workorders have been registered for this physical hardware.
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {maintenanceRequests
                              .filter(m => m.asset_id === currentAsset.id)
                              .sort((a, b) => b.created_at.localeCompare(a.created_at))
                              .map((req) => (
                                <div key={req.id} className="p-3 border border-slate-200 rounded-lg bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                                  <div className="flex-1 min-w-[200px]">
                                    <div className="flex items-center gap-2">
                                      <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                                        req.priority === "Critical" || req.priority === "High" ? "bg-red-100 text-red-800" : "bg-blue-100 text-blue-800"
                                      }`}>
                                        {req.priority} Priority
                                      </span>
                                      <span className="text-slate-400 text-[10px] font-mono">{req.created_at}</span>
                                    </div>
                                    <p className="mt-1.5 text-slate-700 text-xs font-medium leading-relaxed">{req.description}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                                      req.status === "Pending" ? "bg-amber-50 border-amber-200 text-amber-700" :
                                      req.status === "InProgress" ? "bg-blue-50 border-blue-200 text-blue-700" :
                                      "bg-emerald-50 border-emerald-200 text-emerald-700"
                                    }`}>{req.status}</span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB D: DEPRECIATION BOARD */}
                    {activeFormTab === "depreciation" && (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                          <div>
                            <h4 className="font-bold text-[#212529] text-sm">Corporate Asset Depreciation Board</h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">Asset Depreciation configured via Straight-Line (5-Year Useful Life, 10% Residual Scrap Valuation).</p>
                          </div>
                          <div className="bg-[#714B67]/5 text-[#714B67] text-xs font-bold px-3 py-1.5 rounded border border-purple-100">
                            Book Basis: ${currentAsset.acquisition_cost.toLocaleString()}
                          </div>
                        </div>

                        {/* Depreciation Board Table */}
                        <div className="border border-slate-200 rounded-lg overflow-hidden">
                          <table className="w-full text-left border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-[#212529] font-bold">
                                <th className="p-2.5">Financial Year</th>
                                <th className="p-2.5 text-right">Opening Book Value</th>
                                <th className="p-2.5 text-right">Depreciation Charge</th>
                                <th className="p-2.5 text-right">Accumulated Depreciation</th>
                                <th className="p-2.5 text-right font-bold text-[#714B67]">Ending Book Value</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                              {calculateDepreciationSchedule(currentAsset.acquisition_cost, currentAsset.acquisition_date).schedule.map((row) => (
                                <tr key={row.year} className="hover:bg-slate-50">
                                  <td className="p-2.5 font-bold font-sans text-slate-700">{row.year}</td>
                                  <td className="p-2.5 text-right text-slate-500">${row.beginningValue.toFixed(2)}</td>
                                  <td className="p-2.5 text-right text-slate-600 font-semibold">${row.expense.toFixed(2)}</td>
                                  <td className="p-2.5 text-right text-slate-500">${row.accumulated.toFixed(2)}</td>
                                  <td className="p-2.5 text-right font-bold text-[#714B67]">${row.endingValue.toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                  </div>

                </div>

              </div>

            </div>
          )
        )}

      </div>

      {/* =========================================================================
          REGISTER NEW ASSET MODAL (ODOO STYLE)
          ========================================================================= */}
      {showRegisterModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
            
            <div className="bg-[#714B67] text-white px-5 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-200" />
                <h3 className="font-bold text-sm tracking-tight">Create Asset Product</h3>
              </div>
              <button 
                onClick={() => setShowRegisterModal(false)} 
                className="text-purple-100 hover:text-white font-semibold text-xs transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterAsset} className="p-5 space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Asset Model Name *</label>
                  <input 
                    type="text" 
                    required 
                    value={newName} 
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. MacBook Pro M3 Max"
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none focus:border-[#714B67] focus:ring-1 focus:ring-[#714B67]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Asset Category Template *</label>
                  <select 
                    required 
                    value={newCategory} 
                    onChange={(e) => {
                      setNewCategory(e.target.value);
                      // Pre-fill default attributes template
                      setCustomFieldValues({});
                    }}
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none focus:border-[#714B67]"
                  >
                    <option value="">Select Category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Acquisition Cost ($) *</label>
                  <input 
                    type="number" 
                    required
                    value={newCost} 
                    onChange={(e) => setNewCost(Number(e.target.value))}
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none focus:border-[#714B67]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Serial Number (SN)</label>
                  <input 
                    type="text" 
                    value={newSerial} 
                    onChange={(e) => setNewSerial(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Physical Condition *</label>
                  <select 
                    required
                    value={newCondition} 
                    onChange={(e) => setNewCondition(e.target.value)}
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none"
                  >
                    <option value="New">New (Factory fresh)</option>
                    <option value="Good">Good (Operational)</option>
                    <option value="Fair">Fair (Slight wear)</option>
                    <option value="Poor">Poor (Requires Service)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Floor / Room Location</label>
                  <input 
                    type="text" 
                    value={newLocation} 
                    onChange={(e) => setNewLocation(e.target.value)}
                    placeholder="e.g. Floor 2 Suite A"
                    className="w-full text-xs border border-gray-300 rounded px-2.5 py-2 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input 
                    type="checkbox" 
                    id="newSharedCheckbox" 
                    checked={newShared} 
                    onChange={(e) => setNewShared(e.target.checked)}
                    className="cursor-pointer rounded text-[#714B67] focus:ring-[#714B67]"
                  />
                  <label htmlFor="newSharedCheckbox" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Shared / Bookable Asset
                  </label>
                </div>
              </div>

              {/* DYNAMIC ATTRIBUTES AREA IN REGISTER MODAL */}
              {newCategory && (
                <div className="border border-purple-100 rounded-lg p-3 bg-purple-50/10 space-y-3">
                  <p className="text-[10px] font-bold uppercase text-[#714B67] tracking-wider border-b border-purple-50 pb-1">
                    Dynamic Category Attributes Specifications
                  </p>
                  
                  {(() => {
                    const selectedCat = categories.find((c) => c.id === newCategory);
                    if (!selectedCat || selectedCat.custom_attributes.length === 0) {
                      return <p className="text-xs text-slate-400 italic">No custom fields mapping defined for this product template.</p>;
                    }
                    
                    return (
                      <div className="grid grid-cols-2 gap-3">
                        {selectedCat.custom_attributes.map((attr, idx) => (
                          <div key={idx}>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                              {attr.name} {attr.required ? "*" : ""}
                            </label>
                            
                            {attr.type === "boolean" ? (
                              <select
                                required={attr.required}
                                value={customFieldValues[attr.name] ?? attr.defaultValue ?? "true"}
                                onChange={(e) => setCustomFieldValues({
                                  ...customFieldValues,
                                  [attr.name]: e.target.value === "true"
                                })}
                                className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white"
                              >
                                <option value="true">Yes</option>
                                <option value="false">No</option>
                              </select>
                            ) : attr.type === "number" ? (
                              <input
                                type="number"
                                required={attr.required}
                                value={customFieldValues[attr.name] ?? attr.defaultValue ?? ""}
                                onChange={(e) => setCustomFieldValues({
                                  ...customFieldValues,
                                  [attr.name]: Number(e.target.value)
                                })}
                                className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white"
                              />
                            ) : attr.type === "date" ? (
                              <input
                                type="date"
                                required={attr.required}
                                value={customFieldValues[attr.name] ?? ""}
                                onChange={(e) => setCustomFieldValues({
                                  ...customFieldValues,
                                  [attr.name]: e.target.value
                                })}
                                className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white"
                              />
                            ) : (
                              <input
                                type="text"
                                required={attr.required}
                                placeholder={`Enter ${attr.name}`}
                                value={customFieldValues[attr.name] ?? attr.defaultValue ?? ""}
                                onChange={(e) => setCustomFieldValues({
                                  ...customFieldValues,
                                  [attr.name]: e.target.value
                                })}
                                className="w-full text-xs border border-gray-300 rounded px-2 py-1.5 bg-white"
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Discard Product
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-[#714B67] hover:bg-[#5a3c52] text-white rounded text-xs font-semibold cursor-pointer"
                >
                  Register Asset Product
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: ALLOCATE ASSET DIALOG IN FORM VIEW
          ========================================================================= */}
      {showAllocateDialog && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-sm w-full overflow-hidden">
            <div className="bg-[#714B67] text-white px-4 py-3.5 flex justify-between items-center">
              <h3 className="font-bold text-xs tracking-tight">Allocate Asset Product</h3>
              <button onClick={() => setShowAllocateDialog(false)} className="text-purple-100 hover:text-white">✕</button>
            </div>
            
            <form onSubmit={handleFormAllocate} className="p-4 space-y-3.5">
              {allocateError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-2 rounded text-xs font-medium flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  {allocateError}
                </div>
              )}

              {allocateSuccess && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-2 rounded text-xs font-medium">
                  {allocateSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Employee *</label>
                <select 
                  required
                  value={allocateUserId}
                  onChange={(e) => setAllocateUserId(e.target.value)}
                  className="w-full text-xs border border-gray-300 rounded p-2 focus:outline-none focus:border-[#714B67]"
                >
                  <option value="">Select Employee...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({getDepartmentName(u.department_id)})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Return Date</label>
                <input 
                  type="date"
                  value={allocateReturnDate}
                  onChange={(e) => setAllocateReturnDate(e.target.value)}
                  className="w-full text-xs border border-gray-300 rounded p-2 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowAllocateDialog(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded text-[11px] font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-[#714B67] hover:bg-[#5a3c52] text-white rounded text-[11px] font-semibold"
                >
                  Confirm Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: RAISE MAINTENANCE ISSUE DIALOG IN FORM VIEW
          ========================================================================= */}
      {showMaintenanceDialog && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-sm w-full overflow-hidden">
            <div className="bg-[#714B67] text-white px-4 py-3.5 flex justify-between items-center">
              <h3 className="font-bold text-xs tracking-tight">Raise Maintenance Ticket</h3>
              <button onClick={() => setShowMaintenanceDialog(false)} className="text-purple-100 hover:text-white">✕</button>
            </div>
            
            <form onSubmit={handleFormMaintenance} className="p-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Description *</label>
                <textarea 
                  required
                  rows={3}
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                  placeholder="Describe the physical error, screen damage, power issues..."
                  className="w-full text-xs border border-gray-300 rounded p-2 focus:outline-none focus:border-[#714B67]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ticket Priority *</label>
                <select 
                  required
                  value={maintPriority}
                  onChange={(e) => setMaintPriority(e.target.value as any)}
                  className="w-full text-xs border border-gray-300 rounded p-2 focus:outline-none focus:border-[#714B67]"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Critical">Critical Issue</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => setShowMaintenanceDialog(false)}
                  className="px-3 py-1.5 border border-gray-300 rounded text-[11px] font-semibold"
                >
                  Discard
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-[#714B67] hover:bg-[#5a3c52] text-white rounded text-[11px] font-semibold"
                >
                  Log Workorder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: BARCODE / QR LABEL PRINTER POPUP SHEET
          ========================================================================= */}
      {showPrintLabel && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-2xl w-full overflow-hidden">
            
            <div className="bg-[#714B67] text-white px-5 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-purple-200" />
                <h3 className="font-bold text-sm tracking-tight">Odoo Asset Tag Label Printer</h3>
              </div>
              <button onClick={() => setShowPrintLabel(false)} className="text-purple-100 hover:text-white">✕</button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-500">
                This utility renders standardized physical barcode tags for printing on Avery 5160 label sheets. Each tag includes a QR code representing the database inventory URL and asset tag references.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-80 overflow-y-auto p-1 bg-slate-50 border rounded-lg">
                {filteredAssets.map((asset) => (
                  <div key={asset.id} className="bg-white border border-gray-300 p-3 rounded shadow-2xs flex flex-col items-center text-center space-y-2">
                    
                    {/* Tiny QR drawing */}
                    <div className="w-12 h-12 border border-slate-150 p-1 bg-slate-50 flex items-center justify-center">
                      <QrCode className="w-10 h-10 text-slate-700" />
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[10px] font-bold font-mono text-[#714B67]">{asset.asset_tag}</p>
                      <p className="text-[9px] text-slate-800 font-semibold truncate w-28">{asset.name}</p>
                      <p className="text-[8px] text-slate-400 truncate w-28">{asset.location || "HQ"}</p>
                    </div>

                    <button 
                      onClick={() => alert("Printing instruction node launched for " + asset.asset_tag)}
                      className="text-[9px] text-[#714B67] hover:underline font-bold"
                    >
                      Print Individual Tag
                    </button>

                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                <span className="text-[10px] text-slate-400">Total Labels: {filteredAssets.length} sheets</span>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setShowPrintLabel(false)}
                    className="px-3.5 py-1.5 border border-gray-300 rounded text-xs font-semibold"
                  >
                    Close Sheet
                  </button>
                  <button 
                    onClick={() => alert("Generating full PDF printable Avery label matrix...")}
                    className="px-3.5 py-1.5 bg-[#714B67] hover:bg-[#5a3c52] text-white rounded text-xs font-semibold"
                  >
                    Print All Selected ({filteredAssets.length})
                  </button>
                </div>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
