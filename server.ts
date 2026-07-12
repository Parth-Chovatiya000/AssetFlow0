import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;
  const DB_FILE = path.join(process.cwd(), "db.json");

  // Middleware to parse JSON bodies (high limits for enterprise payloads)
  app.use(express.json({ limit: "50mb" }));

  // --- SEED DATA DEFINITIONS ---
  const initialDepts = [
    { id: "dept-1", name: "IT Infrastructure", head_user_id: "user-priya", is_active: true },
    { id: "dept-2", name: "Human Resources", head_user_id: "user-james", is_active: true },
    { id: "dept-3", name: "Operations & Logistics", head_user_id: "user-marcus", is_active: true },
    { id: "dept-4", name: "Marketing & Creative", head_user_id: "user-clara", is_active: true },
    { id: "dept-5", name: "Executive Suite", head_user_id: "user-arthur", is_active: true, parent_department_id: "dept-3" },
  ];

  const initialUsers = [
    { id: "user-admin", name: "Alexander Vance (Admin)", email: "admin@assetflow.com", password: "admin123", department_id: "dept-5", role: "Admin", is_active: true },
    { id: "user-manager", name: "Sarah Connor (Asset Manager)", email: "manager@assetflow.com", password: "manager123", department_id: "dept-3", role: "AssetManager", is_active: true },
    { id: "user-priya", name: "Priya Sharma (IT Head)", email: "priya@assetflow.com", password: "priya123", department_id: "dept-1", role: "DeptHead", is_active: true },
    { id: "user-james", name: "James Mercer (HR Head)", email: "james@assetflow.com", password: "james123", department_id: "dept-2", role: "DeptHead", is_active: true },
    { id: "user-marcus", name: "Marcus Aurelius (Ops Head)", email: "marcus@assetflow.com", password: "marcus123", department_id: "dept-3", role: "DeptHead", is_active: true },
    { id: "user-clara", name: "Clara Oswald (Marketing Head)", email: "clara@assetflow.com", password: "clara123", department_id: "dept-4", role: "DeptHead", is_active: true },
    { id: "user-arthur", name: "Arthur Dent (Exec)", email: "arthur@assetflow.com", password: "arthur123", department_id: "dept-5", role: "DeptHead", is_active: true },
    { id: "user-employee1", name: "Rajesh Koothrappali (Dev)", email: "employee@assetflow.com", password: "employee123", department_id: "dept-1", role: "Employee", is_active: true },
    { id: "user-employee2", name: "Sam Wilson (HR Recruiter)", email: "sam@assetflow.com", password: "sam123", department_id: "dept-2", role: "Employee", is_active: true },
  ];

  const initialCategories = [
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

  const initialAssets = [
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
      status: "Allocated",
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
      status: "Allocated",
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
      status: "Available",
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
      status: "Available",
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
      status: "Available",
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
      status: "Available",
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
      status: "UnderMaintenance",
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
      status: "Allocated",
      department_id: "dept-4",
      custom_fields: { "Ergonomic Certified": true, "Material": "Mesh" },
    },
  ];

  const initialAllocations = [
    { id: "alloc-1", asset_id: "asset-1", user_id: "user-priya", allocation_date: "2026-06-01", expected_return_date: "2026-12-31", status: "Active" },
    { id: "alloc-2", asset_id: "asset-2", user_id: "user-james", allocation_date: "2026-06-15", expected_return_date: "2026-07-05", status: "Active" },
    { id: "alloc-3", asset_id: "asset-8", user_id: "user-clara", allocation_date: "2026-06-20", expected_return_date: "2026-10-31", status: "Active" },
  ];

  const initialBookings = [
    { id: "book-1", asset_id: "asset-4", user_id: "user-employee1", start_time: "2026-07-12T09:00", end_time: "2026-07-12T11:00", status: "Upcoming" },
    { id: "book-2", asset_id: "asset-5", user_id: "user-priya", start_time: "2026-07-12T14:00", end_time: "2026-07-12T15:30", status: "Upcoming" },
    { id: "book-3", asset_id: "asset-6", user_id: "user-manager", start_time: "2026-07-11T13:00", end_time: "2026-07-11T17:00", status: "Completed" },
  ];

  const initialMaintenance = [
    { id: "maint-1", asset_id: "asset-7", user_id: "user-manager", description: "Battery diagnostic efficiency alert on instrument dashboard. Requires official manufacturer alignment.", priority: "High", status: "Approved", technician: "Elite Motors Diagnostic Corp", resolution_notes: "", created_at: "2026-07-10T10:00" },
    { id: "maint-2", asset_id: "asset-2", user_id: "user-james", description: "Display screen occasionally flickers when hinge is opened past 90 degrees.", priority: "Medium", status: "Pending", created_at: "2026-07-11T09:00" },
  ];

  const initialAudits = [
    { id: "audit-1", scope_type: "Department", scope_value: "dept-1", start_date: "2026-06-01", end_date: "2026-06-05", auditor_id: "user-manager", status: "Closed", audited_assets: [{ asset_id: "asset-1", status: "Verified", notes: "Excellent condition.", audited_at: "2026-06-03" }, { asset_id: "asset-3", status: "Verified", notes: "Placed in lab shelf B.", audited_at: "2026-06-04" }] },
    { id: "audit-2", scope_type: "Location", scope_value: "Ground Floor East", start_date: "2026-07-10", end_date: "2026-07-15", auditor_id: "user-manager", status: "InProgress", audited_assets: [{ asset_id: "asset-4", status: "Verified", notes: "Room fully intact. Smart boards online." }, { asset_id: "asset-5", status: "Damaged", notes: "One side conference ergonomic chair is missing a caster wheel." }] },
  ];

  const initialNotifications = [
    { id: "notif-1", title: "Overdue Return Detected", message: "ThinkPad X1 Carbon (AF-0002) allocated to James Mercer is overdue. Expected Return: 2026-07-05.", type: "error", created_at: "2026-07-11T08:00:00", is_read: false },
    { id: "notif-2", title: "Maintenance Service Pre-Approved", message: "Maintenance request for Tesla Model 3 (AF-0007) has been pre-approved by Asset Manager.", type: "info", created_at: "2026-07-10T10:05:00", is_read: false },
    { id: "notif-3", title: "Resource Reservation Request", message: "Sam Wilson requested a booking for Collaborative Space Beta on 2026-07-12.", type: "success", created_at: "2026-07-11T14:00:00", is_read: true },
  ];

  const initialLogs = [
    { id: "log-1", user_id: "user-manager", user_name: "Sarah Connor", user_email: "manager@assetflow.com", action: "Asset Registered", details: "Registered asset MacBook Pro (AF-0001) under IT Infrastructure", timestamp: "2025-01-10T09:30:00" },
    { id: "log-2", user_id: "user-manager", user_name: "Sarah Connor", user_email: "manager@assetflow.com", action: "Asset Allocated", details: "Allocated AF-0001 to Priya Sharma. Target return: 2026-12-31", timestamp: "2026-06-01T10:15:00" },
    { id: "log-3", user_id: "user-james", user_name: "James Mercer", user_email: "james@assetflow.com", action: "Maintenance Requested", details: "Raised repair ticket for ThinkPad (AF-0002)", timestamp: "2026-07-11T09:00:00" },
  ];

  const defaultDatabaseState: Record<string, any> = {
    "assetflow_users": initialUsers,
    "assetflow_departments": initialDepts,
    "assetflow_categories": initialCategories,
    "assetflow_assets": initialAssets,
    "assetflow_allocations": initialAllocations,
    "assetflow_bookings": initialBookings,
    "assetflow_maintenance": initialMaintenance,
    "assetflow_audits": initialAudits,
    "assetflow_notifications": initialNotifications,
    "assetflow_logs": initialLogs,
    "assetflow_transfers": [],
  };

  // --- PERSISTENCE UTILITIES ---
  function loadDatabaseFromFile(): Record<string, any> {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(defaultDatabaseState, null, 2), "utf8");
      return defaultDatabaseState;
    }
    try {
      const data = fs.readFileSync(DB_FILE, "utf8");
      return JSON.parse(data);
    } catch (err) {
      console.error("Failed to parse db.json, returning default seed:", err);
      return defaultDatabaseState;
    }
  }

  function saveDatabaseToFile(dbState: Record<string, any>) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(dbState, null, 2), "utf8");
    } catch (err) {
      console.error("Failed to save to db.json:", err);
    }
  }

  // Pre-load database
  let currentDB = loadDatabaseFromFile();

  // --- API ROUTING HANDLERS ---
  app.get("/api/db", (req, res) => {
    // Reload dynamically to avoid stale server-side cache
    currentDB = loadDatabaseFromFile();
    res.json({
      users: currentDB["assetflow_users"] || [],
      departments: currentDB["assetflow_departments"] || [],
      categories: currentDB["assetflow_categories"] || [],
      assets: currentDB["assetflow_assets"] || [],
      allocations: currentDB["assetflow_allocations"] || [],
      bookings: currentDB["assetflow_bookings"] || [],
      maintenance: currentDB["assetflow_maintenance"] || [],
      audits: currentDB["assetflow_audits"] || [],
      notifications: currentDB["assetflow_notifications"] || [],
      logs: currentDB["assetflow_logs"] || [],
      transfers: currentDB["assetflow_transfers"] || [],
    });
  });

  app.post("/api/db", (req, res) => {
    const { key, data } = req.body;
    if (!key) {
      return res.status(400).json({ error: "Missing storage key" });
    }
    currentDB = loadDatabaseFromFile();
    currentDB[key] = data;
    saveDatabaseToFile(currentDB);
    res.json({ success: true });
  });

  app.post("/api/db/reset", (req, res) => {
    currentDB = { ...defaultDatabaseState };
    saveDatabaseToFile(currentDB);
    res.json({ success: true, message: "Database state reset to defaults" });
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", uptime: process.uptime() });
  });

  // --- INTEGRATE VITE MIDDLEWARE & SPA FALLBACK ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[AssetFlow Backend] Server running on http://localhost:${PORT}`);
  });
}

startServer();
