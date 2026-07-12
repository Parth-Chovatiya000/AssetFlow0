/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  User,
  UserRole,
  Department,
  AssetCategory,
  Asset,
  AssetStatus,
  Allocation,
  AllocationStatus,
  Booking,
  BookingStatus,
  MaintenanceRequest,
  MaintenancePriority,
  MaintenanceStatus,
  AuditCycle,
  AuditStatus,
  SystemNotification,
  AuditLog,
  TransferRequest,
  AuditedAsset
} from "../types";

interface DatabaseContextType {
  currentUser: User | null;
  users: User[];
  departments: Department[];
  categories: AssetCategory[];
  assets: Asset[];
  allocations: Allocation[];
  bookings: Booking[];
  maintenanceRequests: MaintenanceRequest[];
  auditCycles: AuditCycle[];
  notifications: SystemNotification[];
  auditLogs: AuditLog[];
  transferRequests: TransferRequest[];
  
  // Auth Operations
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signup: (name: string, email: string, password?: string, departmentId?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchUser: (userId: string) => void; // Simulated user switching for easy evaluation!
  
  // Employee Promotion
  promoteUser: (userId: string, role: UserRole, departmentId?: string) => void;
  toggleUserStatus: (userId: string) => void;
  
  // Organization Setup
  addDepartment: (name: string, headUserId: string, parentDeptId?: string) => void;
  updateDepartment: (id: string, name: string, headUserId: string, parentDeptId?: string, isActive?: boolean) => void;
  addCategory: (name: string, customAttributes: any[]) => void;
  updateCategory: (id: string, name: string, customAttributes: any[]) => void;
  
  // Asset Management
  registerAsset: (assetData: Omit<Asset, "id" | "asset_tag">) => Asset;
  updateAsset: (id: string, assetData: Partial<Asset>) => void;
  
  // Allocation Engine
  allocateAsset: (assetId: string, userId: string, expectedReturnDate?: string) => { success: boolean; error?: string; holderName?: string; allocationId?: string };
  requestTransfer: (assetId: string, notes: string) => { success: boolean; error?: string };
  approveTransfer: (requestId: string) => void;
  rejectTransfer: (requestId: string) => void;
  returnAsset: (allocationId: string, checkInNotes: string, condition: string) => void;
  
  // Booking Validator
  createBooking: (assetId: string, startTime: string, endTime: string) => { success: boolean; error?: string };
  cancelBooking: (bookingId: string) => void;
  
  // Maintenance Lifecycle
  raiseMaintenanceRequest: (assetId: string, description: string, priority: MaintenancePriority) => void;
  updateMaintenanceRequestStatus: (requestId: string, status: MaintenanceStatus, technician?: string, notes?: string) => void;
  
  // Audit Workbench
  createAuditCycle: (scopeType: "Department" | "Location" | "Global", scopeValue: string, startDate: string, endDate: string) => void;
  recordAuditAsset: (cycleId: string, assetId: string, status: "Verified" | "Missing" | "Damaged", notes?: string) => void;
  closeAuditCycle: (cycleId: string) => void;
  
  // System Tools
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

// Local Storage Keys
const KEYS = {
  CURRENT_USER: "assetflow_current_user",
  USERS: "assetflow_users",
  DEPARTMENTS: "assetflow_departments",
  CATEGORIES: "assetflow_categories",
  ASSETS: "assetflow_assets",
  ALLOCATIONS: "assetflow_allocations",
  BOOKINGS: "assetflow_bookings",
  MAINTENANCE: "assetflow_maintenance",
  AUDITS: "assetflow_audits",
  NOTIFICATIONS: "assetflow_notifications",
  LOGS: "assetflow_logs",
  TRANSFERS: "assetflow_transfers",
};

export const DatabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [maintenanceRequests, setMaintenanceRequests] = useState<MaintenanceRequest[]>([]);
  const [auditCycles, setAuditCycles] = useState<AuditCycle[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [transferRequests, setTransferRequests] = useState<TransferRequest[]>([]);

  // Initialize DB and Load Seed Data if empty
  useEffect(() => {
    // 1. Initial Departments
    let initialDepts: Department[] = [
      { id: "dept-1", name: "IT Infrastructure", head_user_id: "user-priya", is_active: true },
      { id: "dept-2", name: "Human Resources", head_user_id: "user-james", is_active: true },
      { id: "dept-3", name: "Operations & Logistics", head_user_id: "user-marcus", is_active: true },
      { id: "dept-4", name: "Marketing & Creative", head_user_id: "user-clara", is_active: true },
      { id: "dept-5", name: "Executive Suite", head_user_id: "user-arthur", is_active: true, parent_department_id: "dept-3" },
    ];

    // 2. Initial Users
    let initialUsers: User[] = [
      { id: "user-admin", name: "Alexander Vance (Admin)", email: "admin@assetflow.com", password: "admin123", department_id: "dept-5", role: UserRole.Admin, is_active: true },
      { id: "user-manager", name: "Sarah Connor (Asset Manager)", email: "manager@assetflow.com", password: "manager123", department_id: "dept-3", role: UserRole.AssetManager, is_active: true },
      { id: "user-priya", name: "Priya Sharma (IT Head)", email: "priya@assetflow.com", password: "priya123", department_id: "dept-1", role: UserRole.DeptHead, is_active: true },
      { id: "user-james", name: "James Mercer (HR Head)", email: "james@assetflow.com", password: "james123", department_id: "dept-2", role: UserRole.DeptHead, is_active: true },
      { id: "user-marcus", name: "Marcus Aurelius (Ops Head)", email: "marcus@assetflow.com", password: "marcus123", department_id: "dept-3", role: UserRole.DeptHead, is_active: true },
      { id: "user-clara", name: "Clara Oswald (Marketing Head)", email: "clara@assetflow.com", password: "clara123", department_id: "dept-4", role: UserRole.DeptHead, is_active: true },
      { id: "user-arthur", name: "Arthur Dent (Exec)", email: "arthur@assetflow.com", password: "arthur123", department_id: "dept-5", role: UserRole.DeptHead, is_active: true },
      { id: "user-employee1", name: "Rajesh Koothrappali (Dev)", email: "employee@assetflow.com", password: "employee123", department_id: "dept-1", role: UserRole.Employee, is_active: true },
      { id: "user-employee2", name: "Sam Wilson (HR Recruiter)", email: "sam@assetflow.com", password: "sam123", department_id: "dept-2", role: UserRole.Employee, is_active: true },
    ];

    // 3. Initial Categories
    let initialCategories: AssetCategory[] = [
      {
        id: "cat-1",
        name: "Laptops & Workstations",
        custom_attributes: [
          { name: "RAM (GB)", type: "number", required: true, defaultValue: "16" },
          { name: "Processor", type: "string", required: true, defaultValue: "Apple M3" },
          { name: "Warranty (Months)", type: "number", required: false, defaultValue: "36" },
        ],
      },
      {
        id: "cat-2",
        name: "Conference Rooms & Shared Spaces",
        custom_attributes: [
          { name: "Capacity", type: "number", required: true, defaultValue: "10" },
          { name: "AV Equipment Setup", type: "boolean", required: true, defaultValue: "true" },
        ],
      },
      {
        id: "cat-3",
        name: "Fleet Vehicles",
        custom_attributes: [
          { name: "License Plate", type: "string", required: true },
          { name: "Fuel Type", type: "string", required: true, defaultValue: "Electric" },
          { name: "Last Service Date", type: "date", required: false },
        ],
      },
      {
        id: "cat-4",
        name: "Office Furniture",
        custom_attributes: [
          { name: "Ergonomic Certified", type: "boolean", required: true, defaultValue: "true" },
          { name: "Material", type: "string", required: false, defaultValue: "Mesh" },
        ],
      },
    ];

    // 4. Initial Assets
    let initialAssets: Asset[] = [
      {
        id: "asset-1",
        asset_tag: "AF-0001",
        name: "MacBook Pro 16\" Space Black",
        category_id: "cat-1",
        serial_number: "C02DF210MD6M",
        acquisition_date: "2025-01-10",
        acquisition_cost: 2499,
        condition: "New",
        location: "HQ Room 201",
        is_shared_resource: false,
        status: AssetStatus.Allocated,
        department_id: "dept-1",
        custom_fields: { "RAM (GB)": 32, "Processor": "M3 Max", "Warranty (Months)": 36 },
      },
      {
        id: "asset-2",
        asset_tag: "AF-0002",
        name: "ThinkPad X1 Carbon Gen 11",
        category_id: "cat-1",
        serial_number: "PF2X98L1",
        acquisition_date: "2025-02-15",
        acquisition_cost: 1899,
        condition: "Good",
        location: "HR Room 102",
        is_shared_resource: false,
        status: AssetStatus.Allocated,
        department_id: "dept-2",
        custom_fields: { "RAM (GB)": 16, "Processor": "Intel Ultra 7", "Warranty (Months)": 24 },
      },
      {
        id: "asset-3",
        asset_tag: "AF-0003",
        name: "Dell XPS 15 9530",
        category_id: "cat-1",
        serial_number: "DL82X19",
        acquisition_date: "2024-11-05",
        acquisition_cost: 1999,
        condition: "Fair",
        location: "IT Development Lab",
        is_shared_resource: false,
        status: AssetStatus.Available,
        department_id: "dept-1",
        custom_fields: { "RAM (GB)": 16, "Processor": "Intel i9", "Warranty (Months)": 36 },
      },
      {
        id: "asset-4",
        asset_tag: "AF-0004",
        name: "Boardroom Alpha (Main Floor)",
        category_id: "cat-2",
        serial_number: "ROOM-ALPHA",
        acquisition_date: "2023-05-20",
        acquisition_cost: 12000,
        condition: "New",
        location: "Ground Floor East",
        is_shared_resource: true,
        status: AssetStatus.Available,
        department_id: "dept-5",
        custom_fields: { "Capacity": 18, "AV Equipment Setup": true },
      },
      {
        id: "asset-5",
        asset_tag: "AF-0005",
        name: "Collaborative Space Beta",
        category_id: "cat-2",
        serial_number: "ROOM-BETA",
        acquisition_date: "2023-06-01",
        acquisition_cost: 8000,
        condition: "Good",
        location: "Ground Floor West",
        is_shared_resource: true,
        status: AssetStatus.Available,
        department_id: "dept-3",
        custom_fields: { "Capacity": 8, "AV Equipment Setup": true },
      },
      {
        id: "asset-6",
        asset_tag: "AF-0006",
        name: "Toyota Prius Cargo Carrier",
        category_id: "cat-3",
        serial_number: "VIN821XLA920",
        acquisition_date: "2024-03-12",
        acquisition_cost: 28500,
        condition: "Good",
        location: "Garage Bay A",
        is_shared_resource: true,
        status: AssetStatus.Available,
        department_id: "dept-3",
        custom_fields: { "License Plate": "TX-901-ABC", "Fuel Type": "Hybrid", "Last Service Date": "2026-05-01" },
      },
      {
        id: "asset-7",
        asset_tag: "AF-0007",
        name: "Tesla Model 3 Fleet Carrier",
        category_id: "cat-3",
        serial_number: "VIN720SLA410",
        acquisition_date: "2025-05-18",
        acquisition_cost: 42000,
        condition: "New",
        location: "Garage Bay B",
        is_shared_resource: true,
        status: AssetStatus.UnderMaintenance,
        department_id: "dept-3",
        custom_fields: { "License Plate": "CA-889-XYZ", "Fuel Type": "Electric", "Last Service Date": "2026-07-01" },
      },
      {
        id: "asset-8",
        asset_tag: "AF-0008",
        name: "Ergonomic Mesh Task Chair",
        category_id: "cat-4",
        serial_number: "CHAIR-A401",
        acquisition_date: "2024-08-01",
        acquisition_cost: 350,
        condition: "Good",
        location: "Creative Office Space",
        is_shared_resource: false,
        status: AssetStatus.Allocated,
        department_id: "dept-4",
        custom_fields: { "Ergonomic Certified": true, "Material": "Mesh" },
      },
    ];

    // 5. Initial Allocations
    let initialAllocations: Allocation[] = [
      {
        id: "alloc-1",
        asset_id: "asset-1",
        user_id: "user-priya",
        allocation_date: "2026-06-01",
        expected_return_date: "2026-12-31",
        status: AllocationStatus.Active,
      },
      {
        id: "alloc-2",
        asset_id: "asset-2",
        user_id: "user-james",
        allocation_date: "2026-06-15",
        expected_return_date: "2026-07-05", // Overdue return (Local mock date: 2026-07-11)
        status: AllocationStatus.Active,
      },
      {
        id: "alloc-3",
        asset_id: "asset-8",
        user_id: "user-clara",
        allocation_date: "2026-06-20",
        expected_return_date: "2026-10-31",
        status: AllocationStatus.Active,
      },
    ];

    // 6. Initial Bookings
    let initialBookings: Booking[] = [
      {
        id: "book-1",
        asset_id: "asset-4", // Boardroom Alpha
        user_id: "user-employee1",
        start_time: "2026-07-12T09:00",
        end_time: "2026-07-12T11:00",
        status: BookingStatus.Upcoming,
      },
      {
        id: "book-2",
        asset_id: "asset-5", // Meeting Room Beta
        user_id: "user-priya",
        start_time: "2026-07-12T14:00",
        end_time: "2026-07-12T15:30",
        status: BookingStatus.Upcoming,
      },
      {
        id: "book-3",
        asset_id: "asset-6", // Toyota Prius
        user_id: "user-manager",
        start_time: "2026-07-11T13:00",
        end_time: "2026-07-11T17:00",
        status: BookingStatus.Completed,
      },
    ];

    // 7. Initial Maintenance Requests
    let initialMaintenance: MaintenanceRequest[] = [
      {
        id: "maint-1",
        asset_id: "asset-7", // Tesla
        user_id: "user-manager",
        description: "Battery diagnostic efficiency alert on instrument dashboard. Requires official manufacturer alignment.",
        priority: MaintenancePriority.High,
        status: MaintenanceStatus.Approved,
        technician: "Elite Motors Diagnostic Corp",
        resolution_notes: "",
        created_at: "2026-07-10T10:00",
      },
      {
        id: "maint-2",
        asset_id: "asset-2", // ThinkPad
        user_id: "user-james",
        description: "Display screen occasionally flickers when hinge is opened past 90 degrees.",
        priority: MaintenancePriority.Medium,
        status: MaintenanceStatus.Pending,
        created_at: "2026-07-11T09:00",
      }
    ];

    // 8. Initial Audit Cycles
    let initialAudits: AuditCycle[] = [
      {
        id: "audit-1",
        scope_type: "Department",
        scope_value: "dept-1", // IT
        start_date: "2026-06-01",
        end_date: "2026-06-05",
        auditor_id: "user-manager",
        status: AuditStatus.Closed,
        audited_assets: [
          { asset_id: "asset-1", status: "Verified", notes: "Excellent condition.", audited_at: "2026-06-03" },
          { asset_id: "asset-3", status: "Verified", notes: "Placed in lab shelf B.", audited_at: "2026-06-04" },
        ],
      },
      {
        id: "audit-2",
        scope_type: "Location",
        scope_value: "Ground Floor East",
        start_date: "2026-07-10",
        end_date: "2026-07-15",
        auditor_id: "user-manager",
        status: AuditStatus.InProgress,
        audited_assets: [
          { asset_id: "asset-4", status: "Verified", notes: "Room fully intact. Smart boards online." },
          { asset_id: "asset-5", status: "Damaged", notes: "One side conference ergonomic chair is missing a caster wheel." }
        ],
      }
    ];

    // 9. Initial Notifications
    let initialNotifications: SystemNotification[] = [
      {
        id: "notif-1",
        title: "Overdue Return Detected",
        message: "ThinkPad X1 Carbon (AF-0002) allocated to James Mercer is overdue. Expected Return: 2026-07-05.",
        type: "error",
        created_at: "2026-07-11T08:00:00",
        is_read: false,
      },
      {
        id: "notif-2",
        title: "Maintenance Service Pre-Approved",
        message: "Maintenance request for Tesla Model 3 (AF-0007) has been pre-approved by Asset Manager.",
        type: "info",
        created_at: "2026-07-10T10:05:00",
        is_read: false,
      },
      {
        id: "notif-3",
        title: "Resource Reservation Request",
        message: "Sam Wilson requested a booking for Collaborative Space Beta on 2026-07-12.",
        type: "success",
        created_at: "2026-07-11T14:00:00",
        is_read: true,
      }
    ];

    // 10. Initial Audit Logs
    let initialLogs: AuditLog[] = [
      { id: "log-1", user_id: "user-manager", user_name: "Sarah Connor", user_email: "manager@assetflow.com", action: "Asset Registered", details: "Registered asset MacBook Pro (AF-0001) under IT Infrastructure", timestamp: "2025-01-10T09:30:00" },
      { id: "log-2", user_id: "user-manager", user_name: "Sarah Connor", user_email: "manager@assetflow.com", action: "Asset Allocated", details: "Allocated AF-0001 to Priya Sharma. Target return: 2026-12-31", timestamp: "2026-06-01T10:15:00" },
      { id: "log-3", user_id: "user-james", user_name: "James Mercer", user_email: "james@assetflow.com", action: "Maintenance Requested", details: "Raised repair ticket for ThinkPad (AF-0002)", timestamp: "2026-07-11T09:00:00" },
    ];

    // 11. Initial Transfer Requests
    let initialTransfers: TransferRequest[] = [];

    // Loading from backend API with LocalStorage as recovery/fallback
    const syncAndLoad = async () => {
      try {
        const res = await fetch("/api/db");
        if (res.ok) {
          const db = await res.json();
          if (db && typeof db === "object") {
            setUsers(db.users || []);
            setDepartments(db.departments || []);
            setCategories(db.categories || []);
            setAssets(db.assets || []);
            setAllocations(db.allocations || []);
            setBookings(db.bookings || []);
            setMaintenanceRequests(db.maintenance || []);
            setAuditCycles(db.audits || []);
            setNotifications(db.notifications || []);
            setAuditLogs(db.logs || []);
            setTransferRequests(db.transfers || []);

            // Recover session
            const savedUser = localStorage.getItem(KEYS.CURRENT_USER);
            if (savedUser) {
              try {
                const parsedUser = JSON.parse(savedUser);
                const matched = (db.users || []).find((u: any) => u.id === parsedUser.id);
                setCurrentUser(matched || parsedUser);
              } catch {
                setCurrentUser((db.users || [])[0] || null);
              }
            } else {
              setCurrentUser((db.users || [])[0] || null);
            }
            return;
          }
        }
      } catch (err) {
        console.error("Backend offline, falling back to local storage.", err);
      }

      // Fallback: LocalStorage
      const getOrSet = <T,>(key: string, defaultVal: T): T => {
        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            return JSON.parse(stored);
          } catch {
            // ignore parsing error
          }
        }
        localStorage.setItem(key, JSON.stringify(defaultVal));
        return defaultVal;
      };

      setUsers(getOrSet(KEYS.USERS, initialUsers));
      setDepartments(getOrSet(KEYS.DEPARTMENTS, initialDepts));
      setCategories(getOrSet(KEYS.CATEGORIES, initialCategories));
      setAssets(getOrSet(KEYS.ASSETS, initialAssets));
      setAllocations(getOrSet(KEYS.ALLOCATIONS, initialAllocations));
      setBookings(getOrSet(KEYS.BOOKINGS, initialBookings));
      setMaintenanceRequests(getOrSet(KEYS.MAINTENANCE, initialMaintenance));
      setAuditCycles(getOrSet(KEYS.AUDITS, initialAudits));
      setNotifications(getOrSet(KEYS.NOTIFICATIONS, initialNotifications));
      setAuditLogs(getOrSet(KEYS.LOGS, initialLogs));
      setTransferRequests(getOrSet(KEYS.TRANSFERS, initialTransfers));

      // Session recovery
      const savedUser = localStorage.getItem(KEYS.CURRENT_USER);
      if (savedUser) {
        try {
          setCurrentUser(JSON.parse(savedUser));
        } catch {
          setCurrentUser(initialUsers[0]);
        }
      } else {
        setCurrentUser(initialUsers[0]);
        localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(initialUsers[0]));
      }
    };

    syncAndLoad();
  }, []);

  // Save changes wrapper
  const saveToDisk = async (key: string, data: any, setter: Function) => {
    localStorage.setItem(key, JSON.stringify(data));
    setter(data);

    // Sync to backend asynchronously
    try {
      await fetch("/api/db", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, data }),
      });
    } catch (err) {
      console.error("Failed to sync to server database:", err);
    }
  };

  const logAction = (user: User | null, action: string, details: string) => {
    const newLog: AuditLog = {
      id: "log-" + Date.now() + Math.random().toString(36).substr(2, 4),
      user_id: user?.id || "anonymous",
      user_name: user?.name || "System",
      user_email: user?.email || "anonymous@assetflow.com",
      action,
      details,
      timestamp: new Date().toISOString(),
    };
    const updated = [newLog, ...auditLogs];
    saveToDisk(KEYS.LOGS, updated, setAuditLogs);
  };

  const triggerNotification = (title: string, message: string, type: "info" | "warning" | "error" | "success" = "info", targetUserId?: string, link_tab?: string) => {
    let inferredLinkTab = link_tab;
    if (!inferredLinkTab) {
      const text = (title + " " + message).toLowerCase();
      if (text.includes("audit")) inferredLinkTab = "audit";
      else if (text.includes("maintenance")) inferredLinkTab = "maintenance";
      else if (text.includes("allocation") || text.includes("return") || text.includes("allocated")) inferredLinkTab = "allocations";
      else if (text.includes("book") || text.includes("reservation")) inferredLinkTab = "booking";
      else if (text.includes("asset") || text.includes("category")) inferredLinkTab = "directory";
      else if (text.includes("department") || text.includes("account")) inferredLinkTab = "setup";
      else inferredLinkTab = "dashboard";
    }
    
    const newNotif: SystemNotification = {
      id: "notif-" + Date.now() + Math.random().toString(36).substr(2, 4),
      title,
      message,
      type,
      created_at: new Date().toISOString(),
      is_read: false,
      user_id: targetUserId,
      link_tab: inferredLinkTab,
    };
    const updated = [newNotif, ...notifications];
    saveToDisk(KEYS.NOTIFICATIONS, updated, setNotifications);
  };

  // 1. Auth Methods
  const login = async (email: string, password?: string) => {
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return { success: false, error: "Credentials invalid. User account not found." };
    }
    if (password && user.password !== password) {
      return { success: false, error: "Password verification failed." };
    }
    if (!user.is_active) {
      return { success: false, error: "This enterprise account has been deactivated." };
    }
    setCurrentUser(user);
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    logAction(user, "User Login", "Logged into AssetFlow workbench");
    return { success: true };
  };

  const signup = async (name: string, email: string, password?: string, departmentId?: string) => {
    const exists = users.some((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return { success: false, error: "An employee with this email already exists." };
    }
    const defaultDept = departmentId || (departments.length > 0 ? departments[0].id : "dept-1");
    const newUser: User = {
      id: "user-" + Date.now(),
      name,
      email,
      password: password || "password123",
      department_id: defaultDept,
      role: UserRole.Employee, // Forces Employee role on signup!
      is_active: true,
    };

    const updated = [...users, newUser];
    saveToDisk(KEYS.USERS, updated, setUsers);
    logAction(newUser, "User Registered", `Self-registered as ${newUser.role} in department: ${defaultDept}`);
    triggerNotification("New Account Created", `Welcome ${name} to AssetFlow! Your role is default to Employee.`, "success", newUser.id);
    
    // Automatically log in
    setCurrentUser(newUser);
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(newUser));
    return { success: true };
  };

  const logout = () => {
    logAction(currentUser, "User Logout", "Logged out of workspace");
    setCurrentUser(null);
    localStorage.removeItem(KEYS.CURRENT_USER);
  };

  const switchUser = (userId: string) => {
    const found = users.find((u) => u.id === userId);
    if (found) {
      setCurrentUser(found);
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(found));
      logAction(found, "User Role Switch", `Switched active workbench perspective to ${found.name} (${found.role})`);
      triggerNotification("Perspective Switched", `Now operating as ${found.name} (${found.role})`, "info", found.id);
    }
  };

  // 2. Role Promotion
  const promoteUser = (userId: string, role: UserRole, departmentId?: string) => {
    const updated = users.map((u) => {
      if (u.id === userId) {
        const updatedUser = { 
          ...u, 
          role, 
          ...(departmentId ? { department_id: departmentId } : {}) 
        };
        logAction(currentUser, "Employee Role Promotion", `Promoted ${u.name} from ${u.role} to ${role}`);
        triggerNotification(
          "Role Elevation Alert", 
          `Your role in the organization was changed to ${role} by Admin.`, 
          "success", 
          userId
        );
        return updatedUser;
      }
      return u;
    });
    saveToDisk(KEYS.USERS, updated, setUsers);
    
    // If promoting currently logged in user, refresh context state
    if (currentUser && currentUser.id === userId) {
      const match = updated.find((u) => u.id === userId);
      if (match) {
        setCurrentUser(match);
        localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(match));
      }
    }
  };

  const toggleUserStatus = (userId: string) => {
    const updated = users.map((u) => {
      if (u.id === userId) {
        const nextState = !u.is_active;
        logAction(currentUser, "User Status Toggled", `${nextState ? "Activated" : "Deactivated"} employee ${u.name}`);
        return { ...u, is_active: nextState };
      }
      return u;
    });
    saveToDisk(KEYS.USERS, updated, setUsers);
  };

  // 3. Organization Setup
  const addDepartment = (name: string, headUserId: string, parentDeptId?: string) => {
    const newDept: Department = {
      id: "dept-" + Date.now(),
      name,
      head_user_id: headUserId,
      parent_department_id: parentDeptId || undefined,
      is_active: true,
    };
    const updated = [...departments, newDept];
    saveToDisk(KEYS.DEPARTMENTS, updated, setDepartments);
    logAction(currentUser, "Department Created", `Created department: ${name}`);
    triggerNotification("New Department Registered", `Department "${name}" is active.`, "success");
  };

  const updateDepartment = (id: string, name: string, headUserId: string, parentDeptId?: string, isActive: boolean = true) => {
    const updated = departments.map((d) => {
      if (d.id === id) {
        return { ...d, name, head_user_id: headUserId, parent_department_id: parentDeptId || undefined, is_active: isActive };
      }
      return d;
    });
    saveToDisk(KEYS.DEPARTMENTS, updated, setDepartments);
    logAction(currentUser, "Department Updated", `Updated properties for department: ${name}`);
  };

  const addCategory = (name: string, customAttributes: any[]) => {
    const newCat: AssetCategory = {
      id: "cat-" + Date.now(),
      name,
      custom_attributes: customAttributes,
    };
    const updated = [...categories, newCat];
    saveToDisk(KEYS.CATEGORIES, updated, setCategories);
    logAction(currentUser, "Asset Category Created", `Added asset category: ${name}`);
    triggerNotification("Category Added", `Category "${name}" created with custom specifications.`, "success");
  };

  const updateCategory = (id: string, name: string, customAttributes: any[]) => {
    const updated = categories.map((c) => {
      if (c.id === id) {
        return { ...c, name, custom_attributes: customAttributes };
      }
      return c;
    });
    saveToDisk(KEYS.CATEGORIES, updated, setCategories);
    logAction(currentUser, "Asset Category Updated", `Updated category template for: ${name}`);
  };

  // 4. Asset Management
  const registerAsset = (assetData: Omit<Asset, "id" | "asset_tag">) => {
    // Generate Asset Tag AF-XXXX based on current assets
    let maxNum = 0;
    assets.forEach((a) => {
      const match = a.asset_tag.match(/^AF-(\d+)$/);
      if (match) {
        const num = parseInt(match[1]);
        if (num > maxNum) maxNum = num;
      }
    });
    const tagNum = String(maxNum + 1).padStart(4, "0");
    const assetTag = `AF-${tagNum}`;

    const newAsset: Asset = {
      ...assetData,
      id: "asset-" + Date.now(),
      asset_tag: assetTag,
    };

    const updated = [...assets, newAsset];
    saveToDisk(KEYS.ASSETS, updated, setAssets);
    logAction(currentUser, "Asset Registered", `Registered new asset ${newAsset.name} [${assetTag}]`);
    triggerNotification("Asset Registered", `${newAsset.name} successfully logged as tag ${assetTag}.`, "success");
    return newAsset;
  };

  const updateAsset = (id: string, assetData: Partial<Asset>) => {
    const updated = assets.map((a) => {
      if (a.id === id) {
        return { ...a, ...assetData };
      }
      return a;
    });
    saveToDisk(KEYS.ASSETS, updated, setAssets);
    logAction(currentUser, "Asset Updated", `Modified details for asset ID: ${id}`);
  };

  // 5. Allocation Engine
  const allocateAsset = (assetId: string, userId: string, expectedReturnDate?: string) => {
    // 1. Conflict Engine Check
    const activeAlloc = allocations.find(
      (alloc) => alloc.asset_id === assetId && alloc.status === AllocationStatus.Active
    );
    if (activeAlloc) {
      const holder = users.find((u) => u.id === activeAlloc.user_id);
      return { 
        success: false, 
        error: "conflict", 
        holderName: holder ? holder.name : "another employee", 
        allocationId: activeAlloc.id 
      };
    }

    // 2. Perform Allocation
    const userToAlloc = users.find((u) => u.id === userId);
    const assetToAlloc = assets.find((a) => a.id === assetId);
    
    if (!userToAlloc || !assetToAlloc) {
      return { success: false, error: "User or Asset not found." };
    }

    const newAllocation: Allocation = {
      id: "alloc-" + Date.now(),
      asset_id: assetId,
      user_id: userId,
      allocation_date: new Date().toISOString().split("T")[0],
      expected_return_date: expectedReturnDate || undefined,
      status: AllocationStatus.Active,
    };

    // Update Asset Status to Allocated and attach to the user's department
    const updatedAssets = assets.map((a) => {
      if (a.id === assetId) {
        return { 
          ...a, 
          status: AssetStatus.Allocated, 
          department_id: userToAlloc.department_id 
        };
      }
      return a;
    });

    saveToDisk(KEYS.ASSETS, updatedAssets, setAssets);
    
    const updatedAllocations = [...allocations, newAllocation];
    saveToDisk(KEYS.ALLOCATIONS, updatedAllocations, setAllocations);

    logAction(currentUser, "Asset Allocated", `Allocated ${assetToAlloc.name} (${assetToAlloc.asset_tag}) to ${userToAlloc.name}`);
    triggerNotification(
      "Asset Allocated", 
      `You have been allocated asset ${assetToAlloc.name} (${assetToAlloc.asset_tag}). Expected Return: ${expectedReturnDate || "No target limit"}`, 
      "success", 
      userId
    );

    return { success: true };
  };

  const requestTransfer = (assetId: string, notes: string) => {
    if (!currentUser) return { success: false, error: "Must be signed in to request transfers." };

    const assetToTransfer = assets.find((a) => a.id === assetId);
    if (!assetToTransfer) return { success: false, error: "Asset not found." };

    const activeAlloc = allocations.find(
      (alloc) => alloc.asset_id === assetId && alloc.status === AllocationStatus.Active
    );

    if (!activeAlloc) {
      return { success: false, error: "This asset is not currently allocated. You can assign it directly!" };
    }

    const newRequest: TransferRequest = {
      id: "trans-" + Date.now(),
      asset_id: assetId,
      requester_id: currentUser.id,
      current_holder_id: activeAlloc.user_id,
      allocation_id: activeAlloc.id,
      status: "Pending",
      notes,
      created_at: new Date().toISOString(),
    };

    const updated = [...transferRequests, newRequest];
    saveToDisk(KEYS.TRANSFERS, updated, setTransferRequests);

    logAction(currentUser, "Transfer Requested", `Requested transfer of ${assetToTransfer.name} from current holder`);
    
    // Notify holder and Asset Managers
    triggerNotification(
      "Transfer Request Received", 
      `${currentUser.name} requested a transfer of asset ${assetToTransfer.name} (${assetToTransfer.asset_tag}) currently held by you.`, 
      "warning", 
      activeAlloc.user_id
    );

    return { success: true };
  };

  const approveTransfer = (requestId: string) => {
    const request = transferRequests.find((r) => r.id === requestId);
    if (!request) return;

    // 1. Mark previous allocation as Transferred
    const updatedAllocations = allocations.map((alloc) => {
      if (alloc.id === request.allocation_id) {
        return { 
          ...alloc, 
          status: AllocationStatus.Transferred,
          actual_return_date: new Date().toISOString().split("T")[0] 
        };
      }
      return alloc;
    });

    // 2. Create new Allocation for the requester
    const requester = users.find((u) => u.id === request.requester_id);
    const asset = assets.find((a) => a.id === request.asset_id);
    
    if (!requester || !asset) return;

    const newAllocation: Allocation = {
      id: "alloc-" + Date.now(),
      asset_id: request.asset_id,
      user_id: request.requester_id,
      allocation_date: new Date().toISOString().split("T")[0],
      status: AllocationStatus.Active,
    };

    // 3. Update Asset department & status (remains Allocated)
    const updatedAssets = assets.map((a) => {
      if (a.id === request.asset_id) {
        return { 
          ...a, 
          status: AssetStatus.Allocated, 
          department_id: requester.department_id 
        };
      }
      return a;
    });

    // 4. Mark Transfer Request as Approved
    const updatedRequests = transferRequests.map((r) => {
      if (r.id === requestId) {
        return { ...r, status: "Approved" as const };
      }
      return r;
    });

    saveToDisk(KEYS.ALLOCATIONS, [...updatedAllocations, newAllocation], setAllocations);
    saveToDisk(KEYS.ASSETS, updatedAssets, setAssets);
    saveToDisk(KEYS.TRANSFERS, updatedRequests, setTransferRequests);

    logAction(currentUser, "Transfer Approved", `Approved asset ${asset.name} transfer to ${requester.name}`);
    
    triggerNotification(
      "Transfer Request Approved", 
      `Your transfer request for ${asset.name} (${asset.asset_tag}) was approved! It is now in your active allocations.`, 
      "success", 
      request.requester_id
    );

    triggerNotification(
      "Asset Transferred Out", 
      `Asset ${asset.name} (${asset.asset_tag}) has been reallocated to ${requester.name}.`, 
      "info", 
      request.current_holder_id
    );
  };

  const rejectTransfer = (requestId: string) => {
    const updatedRequests = transferRequests.map((r) => {
      if (r.id === requestId) {
        return { ...r, status: "Rejected" as const };
      }
      return r;
    });
    saveToDisk(KEYS.TRANSFERS, updatedRequests, setTransferRequests);
    
    const request = transferRequests.find((r) => r.id === requestId);
    if (request) {
      logAction(currentUser, "Transfer Rejected", `Rejected transfer request for asset ID ${request.asset_id}`);
      triggerNotification(
        "Transfer Request Declined", 
        "Your transfer request has been declined by the system administrators.", 
        "error", 
        request.requester_id
      );
    }
  };

  const returnAsset = (allocationId: string, checkInNotes: string, condition: string) => {
    const alloc = allocations.find((a) => a.id === allocationId);
    if (!alloc) return;

    // Mark allocation as returned
    const updatedAllocations = allocations.map((a) => {
      if (a.id === allocationId) {
        return {
          ...a,
          status: AllocationStatus.Returned,
          actual_return_date: new Date().toISOString().split("T")[0],
          check_in_notes: checkInNotes,
        };
      }
      return a;
    });

    // Mandate return flows: Asset status back to 'Available', update condition
    const updatedAssets = assets.map((a) => {
      if (a.id === alloc.asset_id) {
        return {
          ...a,
          status: AssetStatus.Available,
          condition,
          department_id: undefined, // Cleared from department scope on return
        };
      }
      return a;
    });

    saveToDisk(KEYS.ALLOCATIONS, updatedAllocations, setAllocations);
    saveToDisk(KEYS.ASSETS, updatedAssets, setAssets);

    const asset = assets.find((a) => a.id === alloc.asset_id);
    const user = users.find((u) => u.id === alloc.user_id);

    logAction(
      currentUser, 
      "Asset Returned", 
      `Logged return of ${asset?.name || "Asset"} from ${user?.name || "User"}. Condition: ${condition}`
    );

    triggerNotification(
      "Asset Return Processed", 
      `Return of ${asset?.name} logged successfully with notes: "${checkInNotes}"`, 
      "success", 
      alloc.user_id
    );
  };

  // 6. Booking Engine & Overlap Validator
  const createBooking = (assetId: string, startTime: string, endTime: string) => {
    if (!currentUser) return { success: false, error: "Must be signed in to make reservations." };

    const asset = assets.find((a) => a.id === assetId);
    if (!asset) return { success: false, error: "Asset not found." };
    if (!asset.is_shared_resource) return { success: false, error: "This asset is not a shared bookable resource." };

    // Overlap validation: reject if (new_start < existing_end) AND (new_end > existing_start)
    // Consecutives (new_start == existing_end) are allowed!
    const newStart = new Date(startTime).getTime();
    const newEnd = new Date(endTime).getTime();

    if (newStart >= newEnd) {
      return { success: false, error: "End time must be after the start time." };
    }

    const hasOverlap = bookings.some((b) => {
      if (b.asset_id !== assetId || b.status === BookingStatus.Cancelled) return false;
      const existStart = new Date(b.start_time).getTime();
      const existEnd = new Date(b.end_time).getTime();

      return newStart < existEnd && newEnd > existStart;
    });

    if (hasOverlap) {
      return { 
        success: false, 
        error: "Scheduling overlap! This asset is already booked during this time interval." 
      };
    }

    const newBooking: Booking = {
      id: "book-" + Date.now(),
      asset_id: assetId,
      user_id: currentUser.id,
      start_time: startTime,
      end_time: endTime,
      status: BookingStatus.Upcoming,
    };

    const updated = [...bookings, newBooking];
    saveToDisk(KEYS.BOOKINGS, updated, setBookings);

    logAction(currentUser, "Resource Booked", `Booked "${asset.name}" from ${startTime.replace('T', ' ')} to ${endTime.replace('T', ' ')}`);
    triggerNotification(
      "Booking Confirmed", 
      `Resource "${asset.name}" is reserved for you on ${startTime.split("T")[0]} at ${startTime.split("T")[1]}.`, 
      "success", 
      currentUser.id
    );

    return { success: true };
  };

  const cancelBooking = (bookingId: string) => {
    const updated = bookings.map((b) => {
      if (b.id === bookingId) {
        return { ...b, status: BookingStatus.Cancelled };
      }
      return b;
    });
    saveToDisk(KEYS.BOOKINGS, updated, setBookings);

    const booking = bookings.find((b) => b.id === bookingId);
    if (booking) {
      const asset = assets.find((a) => a.id === booking.asset_id);
      logAction(currentUser, "Booking Cancelled", `Cancelled reservation for asset: ${asset?.name || "Asset"}`);
      triggerNotification(
        "Booking Cancelled", 
        `Your reservation for "${asset?.name}" has been cancelled.`, 
        "info", 
        booking.user_id
      );
    }
  };

  // 7. Maintenance Lifecycle
  const raiseMaintenanceRequest = (assetId: string, description: string, priority: MaintenancePriority) => {
    if (!currentUser) return;

    const newRequest: MaintenanceRequest = {
      id: "maint-" + Date.now(),
      asset_id: assetId,
      user_id: currentUser.id,
      description,
      priority,
      status: MaintenanceStatus.Pending,
      created_at: new Date().toISOString(),
    };

    const updated = [...maintenanceRequests, newRequest];
    saveToDisk(KEYS.MAINTENANCE, updated, setMaintenanceRequests);

    const asset = assets.find((a) => a.id === assetId);
    logAction(currentUser, "Maintenance Requested", `Raised repair ticket for ${asset?.name || "Asset"}. Priority: ${priority}`);
    triggerNotification(
      "Maintenance Ticket Raised", 
      `Maintenance ticket raised for ${asset?.name}. Status: Pending review.`, 
      "info", 
      currentUser.id
    );
  };

  const updateMaintenanceRequestStatus = (
    requestId: string, 
    status: MaintenanceStatus, 
    technician?: string, 
    notes?: string
  ) => {
    const req = maintenanceRequests.find((r) => r.id === requestId);
    if (!req) return;

    const updatedRequests = maintenanceRequests.map((r) => {
      if (r.id === requestId) {
        return {
          ...r,
          status,
          ...(technician ? { technician } : {}),
          ...(notes ? { resolution_notes: notes } : {}),
        };
      }
      return r;
    });
    saveToDisk(KEYS.MAINTENANCE, updatedRequests, setMaintenanceRequests);

    // Automated State Transitions
    // 1. When MaintenanceRequest status == 'Approved', update linked Asset status to 'Under Maintenance'
    // 2. When MaintenanceRequest status == 'Resolved', update linked Asset status to 'Available'
    let assetStatusUpdate: AssetStatus | null = null;
    if (status === MaintenanceStatus.Approved) {
      assetStatusUpdate = AssetStatus.UnderMaintenance;
    } else if (status === MaintenanceStatus.Resolved) {
      assetStatusUpdate = AssetStatus.Available;
    }

    if (assetStatusUpdate) {
      const updatedAssets = assets.map((a) => {
        if (a.id === req.asset_id) {
          return { ...a, status: assetStatusUpdate! };
        }
        return a;
      });
      saveToDisk(KEYS.ASSETS, updatedAssets, setAssets);
    }

    const asset = assets.find((a) => a.id === req.asset_id);
    logAction(
      currentUser, 
      "Maintenance Request Modified", 
      `Updated repair ticket for ${asset?.name || "Asset"} to ${status}. Tech: ${technician || "None"}`
    );

    triggerNotification(
      "Maintenance Update", 
      `Your repair ticket for ${asset?.name} has been updated to: ${status}.`, 
      status === MaintenanceStatus.Resolved ? "success" : "info", 
      req.user_id
    );
  };

  // 8. Audit Workbench
  const createAuditCycle = (
    scopeType: "Department" | "Location" | "Global", 
    scopeValue: string, 
    startDate: string, 
    endDate: string
  ) => {
    if (!currentUser) return;

    const newCycle: AuditCycle = {
      id: "audit-" + Date.now(),
      scope_type: scopeType,
      scope_value: scopeValue,
      start_date: startDate,
      end_date: endDate,
      auditor_id: currentUser.id,
      status: AuditStatus.InProgress,
      audited_assets: [],
    };

    const updated = [...auditCycles, newCycle];
    saveToDisk(KEYS.AUDITS, updated, setAuditCycles);

    logAction(currentUser, "Audit Cycle Created", `Created audit cycle: "${scopeType} - ${scopeValue}"`);
    triggerNotification("New Audit Dispatched", `Audit scan initiated for ${scopeType}: "${scopeValue}"`, "warning");
  };

  const recordAuditAsset = (
    cycleId: string, 
    assetId: string, 
    status: "Verified" | "Missing" | "Damaged", 
    notes?: string
  ) => {
    const updated = auditCycles.map((cycle) => {
      if (cycle.id === cycleId) {
        const index = cycle.audited_assets.findIndex((item) => item.asset_id === assetId);
        const record: AuditedAsset = {
          asset_id: assetId,
          status,
          notes,
          audited_at: new Date().toISOString().split("T")[0],
        };

        let newAssets = [...cycle.audited_assets];
        if (index >= 0) {
          newAssets[index] = record;
        } else {
          newAssets.push(record);
        }

        return { ...cycle, audited_assets: newAssets };
      }
      return cycle;
    });

    saveToDisk(KEYS.AUDITS, updated, setAuditCycles);
    
    const asset = assets.find((a) => a.id === assetId);
    logAction(currentUser, "Audit Asset Inspected", `Marked ${asset?.name} as ${status} in cycle ID ${cycleId}`);
  };

  const closeAuditCycle = (cycleId: string) => {
    const cycle = auditCycles.find((c) => c.id === cycleId);
    if (!cycle) return;

    // Lock the cycle
    const updatedCycles = auditCycles.map((c) => {
      if (c.id === cycleId) {
        return { ...c, status: AuditStatus.Closed as const };
      }
      return c;
    });
    saveToDisk(KEYS.AUDITS, updatedCycles, setAuditCycles);

    // Automated State Transitions on Close:
    // - For missing items: status updated to 'Lost'
    // - For damaged items: status updated to 'Under Maintenance' and a pending ticket is automatically raised
    let updatedAssets = [...assets];
    let newMaintRequests = [...maintenanceRequests];

    cycle.audited_assets.forEach((audited) => {
      if (audited.status === "Missing") {
        updatedAssets = updatedAssets.map((a) => {
          if (a.id === audited.asset_id) {
            return { ...a, status: AssetStatus.Lost };
          }
          return a;
        });
        triggerNotification(
          "Discrepancy: Lost Asset", 
          `Asset ${assets.find((a) => a.id === audited.asset_id)?.name} was marked MISSING in closed audit and flagged as Lost.`, 
          "error"
        );
      } else if (audited.status === "Damaged") {
        updatedAssets = updatedAssets.map((a) => {
          if (a.id === audited.asset_id) {
            return { ...a, status: AssetStatus.UnderMaintenance };
          }
          return a;
        });

        // Raise maintenance request auto
        const targetAsset = assets.find((a) => a.id === audited.asset_id);
        const autoMaint: MaintenanceRequest = {
          id: "maint-" + Date.now() + Math.random().toString(36).substr(2, 2),
          asset_id: audited.asset_id,
          user_id: cycle.auditor_id,
          description: `[AUTO-GENERATED BY AUDIT WORKBENCH] Damaged during scan: ${audited.notes || "No notes provided."}`,
          priority: MaintenancePriority.High,
          status: MaintenanceStatus.Pending,
          created_at: new Date().toISOString(),
        };
        newMaintRequests.push(autoMaint);

        triggerNotification(
          "Discrepancy: Damaged Asset", 
          `Asset ${targetAsset?.name} marked DAMAGED. Repair request auto-generated.`, 
          "warning"
        );
      }
    });

    saveToDisk(KEYS.ASSETS, updatedAssets, setAssets);
    saveToDisk(KEYS.MAINTENANCE, newMaintRequests, setMaintenanceRequests);

    logAction(currentUser, "Audit Cycle Closed", `Closed and finalized audit cycle: ${cycleId}. Applied lifecycle state changes.`);
    triggerNotification("Audit Finalized", "Audit cycle has been locked. Discrepancy actions applied to ledger.", "success");
  };

  // 9. System Notifications
  const markNotificationRead = (id: string) => {
    const updated = notifications.map((n) => {
      if (n.id === id) {
        return { ...n, is_read: true };
      }
      return n;
    });
    saveToDisk(KEYS.NOTIFICATIONS, updated, setNotifications);
  };

  const clearNotifications = () => {
    saveToDisk(KEYS.NOTIFICATIONS, [], setNotifications);
    logAction(currentUser, "Notifications Cleared", "Cleared global alerts log");
  };

  return (
    <DatabaseContext.Provider
      value={{
        currentUser,
        users,
        departments,
        categories,
        assets,
        allocations,
        bookings,
        maintenanceRequests,
        auditCycles,
        notifications,
        auditLogs,
        transferRequests,
        login,
        signup,
        logout,
        switchUser,
        promoteUser,
        toggleUserStatus,
        addDepartment,
        updateDepartment,
        addCategory,
        updateCategory,
        registerAsset,
        updateAsset,
        allocateAsset,
        requestTransfer,
        approveTransfer,
        rejectTransfer,
        returnAsset,
        createBooking,
        cancelBooking,
        raiseMaintenanceRequest,
        updateMaintenanceRequestStatus,
        createAuditCycle,
        recordAuditAsset,
        closeAuditCycle,
        markNotificationRead,
        clearNotifications,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
};

export const useDatabase = () => {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error("useDatabase must be used within a DatabaseProvider");
  }
  return context;
};
