/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  Admin = "Admin",
  AssetManager = "AssetManager",
  DeptHead = "DeptHead",
  Employee = "Employee",
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Stored in plain text or simple hash for simulation
  department_id: string;
  role: UserRole;
  is_active: boolean;
}

export interface Department {
  id: string;
  name: string;
  head_user_id: string; // User ID of the DeptHead
  parent_department_id?: string; // For hierarchy
  is_active: boolean;
}

export interface AssetCategory {
  id: string;
  name: string;
  custom_attributes: {
    name: string;
    type: "string" | "number" | "boolean" | "date";
    required: boolean;
    defaultValue?: string;
  }[];
}

export enum AssetStatus {
  Available = "Available",
  Allocated = "Allocated",
  Reserved = "Reserved",
  UnderMaintenance = "Under Maintenance",
  Lost = "Lost",
  Retired = "Retired",
  Disposed = "Disposed",
}

export interface Asset {
  id: string;
  asset_tag: string; // e.g. AF-0001
  name: string;
  category_id: string;
  serial_number: string;
  acquisition_date: string; // YYYY-MM-DD
  acquisition_cost: number;
  condition: string; // e.g. New, Good, Fair, Poor
  location: string;
  is_shared_resource: boolean; // "shared/bookable" flag
  status: AssetStatus;
  department_id?: string; // Department the asset currently belongs to (if any)
  custom_fields?: Record<string, any>; // Values for custom attributes
}

export enum AllocationStatus {
  Active = "Active",
  Returned = "Returned",
  Transferred = "Transferred",
}

export interface Allocation {
  id: string;
  asset_id: string;
  user_id: string; // User allocated to
  allocation_date: string;
  expected_return_date?: string; // Optional return date
  actual_return_date?: string;
  check_in_notes?: string;
  status: AllocationStatus;
}

export enum BookingStatus {
  Upcoming = "Upcoming",
  Ongoing = "Ongoing",
  Completed = "Completed",
  Cancelled = "Cancelled",
}

export interface Booking {
  id: string;
  asset_id: string;
  user_id: string;
  start_time: string; // ISO String or YYYY-MM-DD HH:mm
  end_time: string; // ISO String or YYYY-MM-DD HH:mm
  status: BookingStatus;
}

export enum MaintenancePriority {
  Low = "Low",
  Medium = "Medium",
  High = "High",
  Critical = "Critical",
}

export enum MaintenanceStatus {
  Pending = "Pending",
  Approved = "Approved",
  Rejected = "Rejected",
  InProgress = "In Progress",
  Resolved = "Resolved",
}

export interface MaintenanceRequest {
  id: string;
  asset_id: string;
  user_id: string; // Raised by
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  technician?: string;
  resolution_notes?: string;
  created_at: string;
}

export enum AuditStatus {
  Draft = "Draft",
  InProgress = "In Progress",
  Closed = "Closed",
}

export interface AuditedAsset {
  asset_id: string;
  status: "Verified" | "Missing" | "Damaged";
  notes?: string;
  audited_at?: string;
}

export interface AuditCycle {
  id: string;
  scope_type: "Department" | "Location" | "Global";
  scope_value: string; // e.g. "IT Department" or "Room 404"
  start_date: string;
  end_date: string;
  auditor_id: string; // User ID
  status: AuditStatus;
  audited_assets: AuditedAsset[]; // Array of audited assets
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "error" | "success";
  created_at: string;
  is_read: boolean;
  user_id?: string; // Optional target user, or broadcast if undefined
  link_tab?: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  action: string; // e.g. "Asset Registered", "Allocation Created"
  details: string; // e.g. "Registered asset Laptop AF-0001"
  timestamp: string;
}

export interface TransferRequest {
  id: string;
  asset_id: string;
  requester_id: string;
  current_holder_id: string;
  allocation_id: string; // Linked current allocation
  status: "Pending" | "Approved" | "Rejected";
  notes?: string;
  created_at: string;
}
