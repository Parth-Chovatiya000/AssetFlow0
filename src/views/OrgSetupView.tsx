/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { UserRole, Department, AssetCategory } from "../types";
import { motion } from "motion/react";
import { 
  Building, 
  FolderTree, 
  Users, 
  ShieldAlert, 
  Plus, 
  UserCheck, 
  EyeOff, 
  Sparkles, 
  Trash2,
  Lock,
  Edit2
} from "lucide-react";

export const OrgSetupView: React.FC = () => {
  const { 
    currentUser, 
    departments, 
    categories, 
    users, 
    addDepartment, 
    updateDepartment,
    addCategory, 
    updateCategory,
    promoteUser, 
    toggleUserStatus 
  } = useDatabase();

  const [activeSubTab, setActiveSubTab] = useState<"departments" | "categories" | "employees">("departments");

  // Auth Guard: Admin only!
  if (currentUser?.role !== UserRole.Admin) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 bg-white rounded-xl border border-gray-100 shadow-sm" id="setup-guard-fallback">
        <div className="p-4 bg-red-50 text-red-600 rounded-full mb-4">
          <ShieldAlert className="w-10 h-10" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight">Security Access Exception</h2>
        <p className="text-gray-500 max-w-md mt-1.5 text-sm leading-relaxed">
          The Organization Setup workbench requires <strong>Administrator</strong> privileges. Your current security role ({currentUser?.role}) has been logged.
        </p>
      </div>
    );
  }

  // --- STATE FOR DEPARTMENTS ---
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptName, setDeptName] = useState("");
  const [deptHeadId, setDeptHeadId] = useState("");
  const [deptParentId, setDeptParentId] = useState("");
  const [deptActive, setDeptActive] = useState(true);

  // --- STATE FOR CATEGORIES ---
  const [showCatModal, setShowCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState<AssetCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [customFields, setCustomFields] = useState<{ name: string; type: "string" | "number" | "boolean" | "date"; required: boolean }[]>([]);
  
  // Custom field builder helper
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState<"string" | "number" | "boolean" | "date">("string");
  const [newFieldRequired, setNewFieldRequired] = useState(true);

  const addCustomFieldToDraft = () => {
    if (!newFieldName.trim()) return;
    setCustomFields([...customFields, { name: newFieldName.trim(), type: newFieldType, required: newFieldRequired }]);
    setNewFieldName("");
    setNewFieldRequired(true);
  };

  const removeCustomFieldFromDraft = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  // Submit Dept
  const handleDeptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName) return;

    if (editingDept) {
      updateDepartment(editingDept.id, deptName, deptHeadId, deptParentId, deptActive);
    } else {
      addDepartment(deptName, deptHeadId, deptParentId);
    }
    
    setShowDeptModal(false);
    setEditingDept(null);
    setDeptName("");
    setDeptHeadId("");
    setDeptParentId("");
    setDeptActive(true);
  };

  // Submit Cat
  const handleCatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;

    if (editingCat) {
      updateCategory(editingCat.id, catName, customFields);
    } else {
      addCategory(catName, customFields);
    }

    setShowCatModal(false);
    setEditingCat(null);
    setCatName("");
    setCustomFields([]);
  };

  return (
    <div className="space-y-6" id="org-setup-view-root">
      {/* Tab Switcher Headers */}
      <div className="flex border-b border-gray-100 font-medium" id="org-setup-tablist">
        <button
          id="setup-subtab-departments"
          onClick={() => setActiveSubTab("departments")}
          className={`flex items-center gap-2 px-5 py-3 text-sm tracking-tight transition ${
            activeSubTab === "departments"
              ? "text-indigo-600 border-b-2 border-indigo-600 font-bold"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Building className="w-4 h-4" />
          Department Setup
        </button>
        <button
          id="setup-subtab-categories"
          onClick={() => setActiveSubTab("categories")}
          className={`flex items-center gap-2 px-5 py-3 text-sm tracking-tight transition ${
            activeSubTab === "categories"
              ? "text-indigo-600 border-b-2 border-indigo-600 font-bold"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <FolderTree className="w-4 h-4" />
          Asset Category Templates
        </button>
        <button
          id="setup-subtab-employees"
          onClick={() => setActiveSubTab("employees")}
          className={`flex items-center gap-2 px-5 py-3 text-sm tracking-tight transition ${
            activeSubTab === "employees"
              ? "text-indigo-600 border-b-2 border-indigo-600 font-bold"
              : "text-gray-500 hover:text-gray-800"
          }`}
        >
          <Users className="w-4 h-4" />
          Employee Directory & RBAC
        </button>
      </div>

      {/* --- SUBTAB A: DEPARTMENTS --- */}
      {activeSubTab === "departments" && (
        <div className="space-y-4" id="setup-tab-departments">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <div>
              <h2 className="text-base font-bold text-gray-900 tracking-tight">Enterprise Departments</h2>
              <p className="text-xs text-gray-500 mt-0.5">Define business hierarchies and assign department stakeholders.</p>
            </div>
            <button
              id="dept-btn-add"
              onClick={() => {
                setEditingDept(null);
                setDeptName("");
                setDeptHeadId("");
                setDeptParentId("");
                setDeptActive(true);
                setShowDeptModal(true);
              }}
              className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" /> Register Department
            </button>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">Department Name</th>
                    <th className="p-4">Department Head</th>
                    <th className="p-4">Parent Department</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {departments.map((dept) => {
                    const head = users.find((u) => u.id === dept.head_user_id);
                    const parent = departments.find((d) => d.id === dept.parent_department_id);
                    return (
                      <tr key={dept.id} className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <span className="font-semibold text-gray-950">{dept.name}</span>
                        </td>
                        <td className="p-4 text-gray-600">
                          {head ? (
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{head.name}</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">None assigned</span>
                          )}
                        </td>
                        <td className="p-4 text-gray-500">
                          {parent ? parent.name : <span className="text-gray-400 font-mono text-xs">-</span>}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${
                            dept.is_active ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                          }`}>
                            {dept.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            id={`dept-edit-${dept.id}`}
                            onClick={() => {
                              setEditingDept(dept);
                              setDeptName(dept.name);
                              setDeptHeadId(dept.head_user_id);
                              setDeptParentId(dept.parent_department_id || "");
                              setDeptActive(dept.is_active);
                              setShowDeptModal(true);
                            }}
                            className="text-gray-400 hover:text-slate-800 p-1"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- SUBTAB B: ASSET CATEGORIES --- */}
      {activeSubTab === "categories" && (
        <div className="space-y-4" id="setup-tab-categories">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <div>
              <h2 className="text-base font-bold text-gray-900 tracking-tight">Asset Category Templates</h2>
              <p className="text-xs text-gray-500 mt-0.5">Enforce structured database schemas for electronics, fleet items, furniture, etc.</p>
            </div>
            <button
              id="cat-btn-add"
              onClick={() => {
                setEditingCat(null);
                setCatName("");
                setCustomFields([]);
                setShowCatModal(true);
              }}
              className="flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition"
            >
              <Plus className="w-3.5 h-3.5" /> Define Category Template
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div key={cat.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-slate-900 text-sm tracking-tight">{cat.name}</h3>
                    <button
                      id={`cat-edit-${cat.id}`}
                      onClick={() => {
                        setEditingCat(cat);
                        setCatName(cat.name);
                        setCustomFields(cat.custom_attributes);
                        setShowCatModal(true);
                      }}
                      className="text-gray-400 hover:text-slate-800"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  
                  <div className="mt-3 space-y-1.5">
                    <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Asset Properties Ledger</p>
                    {cat.custom_attributes.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No custom fields defined. Basic master ledger schema applies.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {cat.custom_attributes.map((attr, idx) => (
                          <span key={idx} className="bg-slate-50 text-[11px] text-slate-700 px-2 py-0.5 rounded border border-gray-100 inline-flex items-center gap-1">
                            <span className="font-medium">{attr.name}</span>
                            <span className="text-slate-400 text-[10px] italic">({attr.type}{attr.required ? "*" : ""})</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* --- SUBTAB C: EMPLOYEE DIRECTORY --- */}
      {activeSubTab === "employees" && (
        <div className="space-y-4" id="setup-tab-employees">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <h2 className="text-base font-bold text-gray-900 tracking-tight">Enterprise Directory & Role-Based Access</h2>
            <p className="text-xs text-gray-500 mt-0.5">Admin cockpit to manage personnel, promote roles, and audit security states.</p>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-gray-100 text-xs text-gray-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">Personnel</th>
                    <th className="p-4">Security Role (RBAC)</th>
                    <th className="p-4">Department Scope</th>
                    <th className="p-4">Security Status</th>
                    <th className="p-4 text-right">Promote / Deactivate Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {users.map((employee) => {
                    const dept = departments.find((d) => d.id === employee.department_id);
                    return (
                      <tr key={employee.id} className="hover:bg-gray-50/50 transition">
                        <td className="p-4">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{employee.name}</p>
                            <p className="text-xs text-gray-400 font-mono">{employee.email}</p>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            employee.role === UserRole.Admin 
                              ? "bg-rose-50 text-rose-700 border border-rose-200" 
                              : employee.role === UserRole.AssetManager 
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : employee.role === UserRole.DeptHead
                              ? "bg-blue-50 text-blue-700 border border-blue-200"
                              : "bg-gray-100 text-gray-600"
                          }`}>
                            {employee.role === UserRole.Admin ? <Lock className="w-3 h-3" /> : null}
                            {employee.role}
                          </span>
                        </td>
                        <td className="p-4 text-gray-600">
                          {dept ? dept.name : <span className="text-gray-400 italic">None</span>}
                        </td>
                        <td className="p-4">
                          <button
                            id={`employee-toggle-${employee.id}`}
                            onClick={() => {
                              if (employee.id === currentUser.id) {
                                alert("Security Policy: Cannot deactivate your own active session account.");
                                return;
                              }
                              toggleUserStatus(employee.id);
                            }}
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold cursor-pointer ${
                              employee.is_active ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                            }`}
                          >
                            {employee.is_active ? "Active Active" : "Suspended"}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <select
                              id={`employee-promote-${employee.id}`}
                              value={employee.role}
                              onChange={(e) => promoteUser(employee.id, e.target.value as UserRole)}
                              className="text-xs border border-gray-200 rounded px-2 py-1 bg-gray-50 focus:outline-none focus:border-slate-400"
                            >
                              <option value={UserRole.Employee}>Employee</option>
                              <option value={UserRole.DeptHead}>Department Head</option>
                              <option value={UserRole.AssetManager}>Asset Manager</option>
                              <option value={UserRole.Admin}>System Admin</option>
                            </select>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* --- DEPT MODAL --- */}
      {showDeptModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-md w-full overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">{editingDept ? "Modify Department Record" : "Register Department"}</h3>
              <button onClick={() => setShowDeptModal(false)} className="text-gray-400 hover:text-white text-xs">✕</button>
            </div>
            <form onSubmit={handleDeptSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Department Name *</label>
                <input 
                  type="text" 
                  required 
                  value={deptName} 
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="e.g. Creative Lab Team"
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Assign Department Head *</label>
                <select 
                  required 
                  value={deptHeadId} 
                  onChange={(e) => setDeptHeadId(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select Personnel...</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Parent Hierarchy Assignation (Optional)</label>
                <select 
                  value={deptParentId} 
                  onChange={(e) => setDeptParentId(e.target.value)}
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">No parent department</option>
                  {departments.filter(d => d.id !== editingDept?.id).map(d => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              {editingDept && (
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="deptActiveCheckbox" 
                    checked={deptActive} 
                    onChange={(e) => setDeptActive(e.target.checked)}
                  />
                  <label htmlFor="deptActiveCheckbox" className="text-xs font-semibold text-gray-700 cursor-pointer">
                    Department is active and operative
                  </label>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowDeptModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  {editingDept ? "Save Changes" : "Confirm Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- CAT MODAL --- */}
      {showCatModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl border max-w-lg w-full overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 text-white flex justify-between items-center">
              <h3 className="font-bold text-sm">
                {editingCat ? "Modify Asset Category Template" : "Define Asset Category Template"}
              </h3>
              <button onClick={() => setShowCatModal(false)} className="text-gray-400 hover:text-white text-xs">✕</button>
            </div>
            <form onSubmit={handleCatSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Category Name *</label>
                <input 
                  type="text" 
                  required 
                  value={catName} 
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Lab Sensors & Equipment"
                  className="w-full text-sm border border-gray-200 rounded px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Dynamic Field Builder */}
              <div className="border border-gray-100 rounded-lg p-3 bg-slate-50/50">
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                  Enforce Custom Attributes Schema
                </label>
                
                <div className="space-y-2 mb-3 max-h-36 overflow-y-auto">
                  {customFields.length === 0 ? (
                    <p className="text-xs text-gray-400 italic p-1">No custom properties linked. Base assets use: Tag, Name, Cost, Serial Number, Condition, Location.</p>
                  ) : (
                    customFields.map((field, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-white p-2 rounded border border-gray-100 text-xs">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                          <span className="font-semibold text-slate-800">{field.name}</span>
                          <span className="text-gray-400">({field.type}{field.required ? ", required" : ""})</span>
                        </div>
                        <button 
                          type="button" 
                          onClick={() => removeCustomFieldFromDraft(idx)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Inline property form */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end border-t border-gray-100 pt-3">
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-gray-600 mb-1">Attr Name</label>
                    <input 
                      type="text" 
                      value={newFieldName} 
                      onChange={(e) => setNewFieldName(e.target.value)}
                      placeholder="e.g. Memory (GB)"
                      className="w-full text-xs border border-gray-200 rounded p-1.5 bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-semibold text-gray-600 mb-1">Attr Type</label>
                    <select 
                      value={newFieldType} 
                      onChange={(e) => setNewFieldType(e.target.value as any)}
                      className="w-full text-xs border border-gray-200 rounded p-1.5 bg-white focus:outline-none"
                    >
                      <option value="string">Text (string)</option>
                      <option value="number">Numeric (number)</option>
                      <option value="boolean">Toggle (boolean)</option>
                      <option value="date">Date picker</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <label className="inline-flex items-center gap-1 text-[10px] uppercase font-semibold text-gray-600 cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={newFieldRequired} 
                        onChange={(e) => setNewFieldRequired(e.target.checked)}
                      />
                      Required
                    </label>
                    <button 
                      type="button" 
                      onClick={addCustomFieldToDraft}
                      className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded text-xs font-bold transition"
                    >
                      Add Field
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowCatModal(false)}
                  className="px-3 py-1.5 border border-gray-200 rounded hover:bg-gray-50 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold"
                >
                  {editingCat ? "Save Category Template" : "Confirm Category Template"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
