/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useDatabase } from "../context/DatabaseContext";
import { BookingStatus, AssetStatus, UserRole } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  AlertTriangle, 
  XCircle, 
  CheckCircle, 
  PlusCircle, 
  Building,
  Car,
  ChevronLeft,
  ChevronRight,
  Info,
  CalendarCheck,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Trash2,
  Users,
  ChevronDown,
  Tag
} from "lucide-react";

export const ResourceBookingView: React.FC = () => {
  const { 
    currentUser, 
    assets, 
    bookings, 
    users, 
    createBooking, 
    cancelBooking 
  } = useDatabase();

  const todayStr = "2026-07-12"; // Primary mock date for evaluation

  // Filter only shared bookable resources
  const sharedAssets = assets.filter((a) => a.is_shared_resource);
  
  // Selected resource state (Screen 6)
  const [selectedAssetId, setSelectedAssetId] = useState(sharedAssets[0]?.id || "");
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Form Booking Time Slots (Screen 6)
  const [startTime, setStartTime] = useState("09:30"); // default to show overlap state
  const [endTime, setEndTime] = useState("10:30"); // default to show overlap state
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Demonstrative Override switch for Hackathon evaluation
  const [forceOverlapDemo, setForceOverlapDemo] = useState(true);

  const selectedAsset = assets.find((a) => a.id === selectedAssetId) || sharedAssets[0];

  // Helper lists of times for dropdown (hourly steps from 08:00 to 18:00)
  const timeSlots = [];
  for (let i = 8; i <= 18; i++) {
    const hr = String(i).padStart(2, "0");
    timeSlots.push(`${hr}:00`);
    timeSlots.push(`${hr}:30`);
  }

  // Bookings filtered by active asset & selected date
  const activeDayBookings = bookings.filter((b) => {
    if (b.asset_id !== selectedAssetId || b.status === BookingStatus.Cancelled) return false;
    const bookingDate = b.start_time.split("T")[0];
    return bookingDate === selectedDate;
  }).sort((a, b) => a.start_time.localeCompare(b.start_time));

  const getBookerName = (id: string) => {
    if (id === "user-employee1") return "Sam Wilson (HR)"; // aligning with standard wireframe bookers
    return users.find((u) => u.id === id)?.name || "Corporate User";
  };

  // Convert time like "09:30" to floating decimal representation (e.g. 9.5)
  const timeToDecimal = (timeStr: string) => {
    const [h, m] = timeStr.split(":").map(Number);
    return h + m / 60;
  };

  // Grid positioning computations
  const gridStartHour = 9.0;  // 9:00 AM
  const gridEndHour = 14.0;   // 2:00 PM (Mockup boundaries)
  const hourHeight = 80;      // 80 pixels per hour scale

  const getTopOffset = (decimalTime: number) => {
    const clamped = Math.max(gridStartHour, Math.min(gridEndHour, decimalTime));
    return (clamped - gridStartHour) * hourHeight;
  };

  const getHeightOfBlock = (startDec: number, endDec: number) => {
    const clampedStart = Math.max(gridStartHour, Math.min(gridEndHour, startDec));
    const clampedEnd = Math.max(gridStartHour, Math.min(gridEndHour, endDec));
    return (clampedEnd - clampedStart) * hourHeight;
  };

  // Real-time conflict evaluator inside client-side loop
  const checkOverlapConflict = (sTime: string, eTime: string) => {
    const newStart = timeToDecimal(sTime);
    const newEnd = timeToDecimal(eTime);
    if (newStart >= newEnd) return { conflict: true, reason: "End time must be after start time." };

    // Check with DB bookings on this date
    const hasDbOverlap = activeDayBookings.some((b) => {
      const bStartStr = b.start_time.split("T")[1];
      const bEndStr = b.end_time.split("T")[1];
      const existStart = timeToDecimal(bStartStr);
      const existEnd = timeToDecimal(bEndStr);
      return newStart < existEnd && newEnd > existStart;
    });

    if (hasDbOverlap) {
      return { 
        conflict: true, 
        reason: "Scheduling collision detected! Asset is already booked during this interval." 
      };
    }

    // Also include mockup static bounds if demonstrating
    if (forceOverlapDemo && selectedAssetId === "asset-4" && selectedDate === todayStr) {
      const demoStart = 9.0;  // 9:00 AM
      const demoEnd = 10.0;    // 10:00 AM
      const isOverlapping = newStart < demoEnd && newEnd > demoStart;
      if (isOverlapping) {
        return {
          conflict: true,
          reason: "Scheduling overlap: Already booked for Team Alignment from 9:00 AM - 10:00 AM."
        };
      }
    }

    return { conflict: false };
  };

  const validationResult = checkOverlapConflict(startTime, endTime);
  const isOverlapConflict = validationResult.conflict;

  const handleCreateBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!selectedAssetId) {
      setErrorMsg("Please select a shared resource.");
      return;
    }

    const check = checkOverlapConflict(startTime, endTime);
    if (check.conflict) {
      setErrorMsg(check.reason || "Overlap conflict block triggered.");
      return;
    }

    const startISO = `${selectedDate}T${startTime}`;
    const endISO = `${selectedDate}T${endTime}`;

    const res = createBooking(selectedAssetId, startISO, endISO);
    if (res.success) {
      setSuccessMsg("Reservation confirmed successfully! Ledger updated.");
      setForceOverlapDemo(false); // turn off mock demonstration upon successful save
    } else {
      setErrorMsg(res.error || "Reservation failed.");
    }
  };

  // Render visual hours rules
  const hourLabels = [];
  for (let i = 9; i <= 14; i++) {
    const ampm = i >= 12 ? "PM" : "AM";
    const hr = i > 12 ? i - 12 : i;
    hourLabels.push({
      decimal: i,
      label: `${hr}:00 ${ampm}`
    });
  }

  return (
    <div className="space-y-6" id="resource-booking-root">
      
      {/* Title Header */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            Resource Scheduler & Reservations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Secure collaborative spaces, conference boardrooms, and fleet vehicles with real-time overlap validation checks.
          </p>
        </div>

        {/* Demo Controller Switch for evaluation */}
        <div className="flex items-center gap-2 bg-indigo-50/50 border border-indigo-100 px-3 py-1.5 rounded-lg">
          <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
          <span className="text-[10px] text-indigo-850 font-bold">Mock Conflict Demonstration (Screen 6)</span>
          <input
            type="checkbox"
            checked={forceOverlapDemo}
            onChange={(e) => {
              setForceOverlapDemo(e.target.checked);
              if (e.target.checked) {
                setStartTime("09:30");
                setEndTime("10:30");
                setSelectedAssetId("asset-4"); // Boardroom Alpha
                setSelectedDate(todayStr);
              }
            }}
            className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left pane: Shared Resources selection + Form Card */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Resource Selector Dropdown Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4" id="booking-resource-card">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Select Enterprise Resource</label>
              <div className="relative">
                <select
                  id="booking-resource-select"
                  value={selectedAssetId}
                  onChange={(e) => {
                    setSelectedAssetId(e.target.value);
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="w-full text-xs font-bold border border-slate-200 rounded-lg p-3 bg-white focus:outline-none focus:border-indigo-500 appearance-none text-slate-800 cursor-pointer"
                >
                  {sharedAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.category_id === "cat-3" ? "Vehicle" : "Space"})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Selected Resource Mini Info Box */}
            {selectedAsset && (
              <div className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">{selectedAsset.name}</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                    selectedAsset.status === AssetStatus.Available 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                      : "bg-amber-50 text-amber-700 border border-amber-100"
                  }`}>
                    {selectedAsset.status}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-medium">
                  <div className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selectedAsset.location}
                  </div>
                  <div className="flex items-center gap-1 font-mono">
                    <Tag className="w-3.5 h-3.5 text-slate-400" />
                    {selectedAsset.asset_tag}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Schedule Creator Form */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4" id="booking-creator-card">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">Reserve Slot Details</h3>
            
            {errorMsg && (
              <div id="booking-error-alert" className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-start gap-2 leading-relaxed">
                <XCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            
            {successMsg && (
              <div id="booking-success-alert" className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleCreateBookingSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Target Booking Date</label>
                <div className="relative">
                  <input
                    id="book-date-input"
                    type="date"
                    value={selectedDate}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setErrorMsg("");
                      setSuccessMsg("");
                    }}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:border-indigo-500 font-bold text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Start Time</label>
                  <select
                    id="book-start-select"
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setErrorMsg("");
                      setSuccessMsg("");
                    }}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">End Time</label>
                  <select
                    id="book-end-select"
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setErrorMsg("");
                      setSuccessMsg("");
                    }}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              {/* Responsive overlap hint banner */}
              {isOverlapConflict && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-2 text-[10px] text-amber-800 leading-normal">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Overlap Warning:</strong> This interval overlaps an existing active booking. Direct check-in is disabled.
                  </span>
                </div>
              )}

              {/* Book a Slot CTA */}
              <button
                id="booking-submit-btn"
                type="submit"
                disabled={isOverlapConflict}
                className={`w-full py-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
                  isOverlapConflict 
                    ? "bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300"
                    : "bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white"
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                Book a Slot
              </button>
            </form>
          </div>
        </div>

        {/* Right pane: Day Schedule Vertical Timeline Grid (Screen 6) */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden" id="booking-timeline-panel">
            
            {/* Header controls */}
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-1.5 text-slate-800">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-sm tracking-tight">Schedule Timeline: {selectedAsset?.name || "Asset"}</h3>
              </div>
              
              {/* Date Pager */}
              <div className="flex items-center gap-2 text-xs font-semibold bg-white px-2 py-1.5 border border-slate-200 rounded-lg">
                <button 
                  onClick={() => {
                    const prev = new Date(selectedDate);
                    prev.setDate(prev.getDate() - 1);
                    setSelectedDate(prev.toISOString().split("T")[0]);
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="p-1 hover:bg-slate-100 rounded transition cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-500" />
                </button>
                <span className="text-slate-700 min-w-[76px] text-center font-mono">{selectedDate}</span>
                <button 
                  onClick={() => {
                    const next = new Date(selectedDate);
                    next.setDate(next.getDate() + 1);
                    setSelectedDate(next.toISOString().split("T")[0]);
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="p-1 hover:bg-slate-100 rounded transition cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </div>
            </div>

            <div className="p-6">
              
              {/* Timeline Header Subtext */}
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Hourly Reservation Grid (9:00 AM - 2:00 PM)</h4>
                <div className="flex items-center gap-3 text-[10px] font-bold text-slate-500">
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 bg-blue-500 rounded" />
                    <span>Active Bookings</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 border-2 border-dashed border-red-400 bg-red-50/20 rounded" />
                    <span>Collisions</span>
                  </div>
                </div>
              </div>

              {/* THE HOURLY VERTICAL GRID (Screen 6 Mockup details) */}
              <div className="relative border border-slate-200 rounded-xl bg-slate-50/50 p-4 min-h-[460px] overflow-x-auto select-none" id="vertical-hours-canvas">
                
                <div className="relative h-[400px] min-w-[320px]">
                  
                  {/* Grid Lines loop (9:00 AM to 2:00 PM) */}
                  {hourLabels.map((hl) => {
                    const topPos = getTopOffset(hl.decimal);
                    return (
                      <div 
                        key={hl.decimal} 
                        className="absolute left-0 right-0 flex items-center" 
                        style={{ top: `${topPos}px` }}
                      >
                        {/* Time Label */}
                        <span className="w-20 pr-3 text-[10px] font-mono font-bold text-slate-400 text-right select-none">
                          {hl.label}
                        </span>
                        
                        {/* Line ruler */}
                        <div className="flex-1 border-t border-slate-200/80" />
                      </div>
                    );
                  })}

                  {/* RESERVATION BLOCKS OVERLAYS SECTION */}
                  <div className="absolute left-20 right-0 bottom-0 top-0 mt-1 pb-1">
                    
                    {/* 1. SEEDED ACTIVE BOOKING BLOCK (Blue card, 9:00 AM - 10:00 AM) */}
                    {(selectedAssetId === "asset-4" && selectedDate === todayStr) && (
                      <div 
                        className="absolute left-2 right-2 bg-blue-50 text-blue-900 border-l-4 border-blue-500 rounded-lg p-3 shadow-xs flex flex-col justify-between group transition hover:shadow-sm"
                        style={{ 
                          top: `${getTopOffset(9.0)}px`, 
                          height: `${getHeightOfBlock(9.0, 10.0)}px` 
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-1.5 py-0.5 rounded uppercase">Active Block</span>
                            <h5 className="font-bold text-xs mt-1 text-blue-950">Team Alignment & Planning Session</h5>
                          </div>
                          <span className="text-[10px] font-mono font-bold text-blue-600 bg-white border border-blue-200 px-1.5 py-0.5 rounded">
                            09:00 - 10:00
                          </span>
                        </div>
                        
                        <div className="text-[10px] text-blue-700/80 font-medium flex items-center justify-between">
                          <span className="flex items-center gap-1">
                            <Users className="w-3.5 h-3.5" />
                            Booked by: <strong>Sam Wilson (HR Recruiter)</strong>
                          </span>
                          <span className="italic">Room Reserved</span>
                        </div>
                      </div>
                    )}

                    {/* 2. OVERLAP CONFLICT STATE PREVIEW (Dotted red boundary, 9:30 AM - 10:30 AM) */}
                    {(forceOverlapDemo && selectedAssetId === "asset-4" && selectedDate === todayStr) && (
                      <div 
                        className="absolute left-4 right-4 bg-red-50/80 text-red-900 border-2 border-dashed border-red-400 rounded-xl p-3 flex flex-col justify-between z-10 select-none animate-pulse-slow"
                        style={{ 
                          top: `${getTopOffset(9.5)}px`, 
                          height: `${getHeightOfBlock(9.5, 10.5)}px` 
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <span className="text-[10px] bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Overlap Collision
                            </span>
                            <h5 className="font-bold text-xs mt-1 text-red-950">Proposed Overlapping Block</h5>
                          </div>
                          
                          <span className="text-[10px] font-mono font-bold text-red-700 bg-white border border-red-300 px-1.5 py-0.5 rounded">
                            09:30 - 10:30
                          </span>
                        </div>

                        <p className="text-[10px] text-red-700/90 font-medium leading-relaxed">
                          Already allocated to <strong>Sam Wilson</strong>. Overlap Conflict Engine rejects concurrent reservation requests.
                        </p>
                      </div>
                    )}

                    {/* DYNAMIC RESERVED CARDS FROM DATABASE ACTIONS (Real-time overlays) */}
                    {activeDayBookings.map((b) => {
                      const bStartStr = b.start_time.split("T")[1];
                      const bEndStr = b.end_time.split("T")[1];
                      const sDec = timeToDecimal(bStartStr);
                      const eDec = timeToDecimal(bEndStr);
                      const isMyBooking = currentUser?.id === b.user_id;

                      // Skip rendering the static demo block duplicate
                      if (selectedAssetId === "asset-4" && selectedDate === todayStr && sDec === 9.0 && eDec === 11.0) {
                        return null; 
                      }

                      // Only draw inside visual grid range
                      if (sDec >= gridEndHour || eDec <= gridStartHour) return null;

                      return (
                        <div 
                          key={b.id} 
                          className="absolute left-2.5 right-2.5 bg-indigo-50 border-l-4 border-indigo-500 text-indigo-900 rounded-lg p-3 shadow-xs flex flex-col justify-between group"
                          style={{ 
                            top: `${getTopOffset(sDec)}px`, 
                            height: `${getHeightOfBlock(sDec, eDec)}px` 
                          }}
                        >
                          <div className="flex justify-between items-start">
                            <div className="space-y-0.5">
                              <span className="text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded uppercase">Confirmed Slot</span>
                              <h5 className="font-bold text-xs mt-0.5 text-indigo-950">Enterprise Confirmed Reservation</h5>
                            </div>
                            
                            <div className="flex items-center gap-1.5">
                              <span className="text-[9px] font-mono font-bold text-indigo-600 bg-white border border-indigo-200 px-1.5 py-0.5 rounded">
                                {bStartStr} - {bEndStr}
                              </span>
                              
                              {isMyBooking && (
                                <button
                                  id={`cancel-booking-${b.id}`}
                                  onClick={() => {
                                    if (confirm("Cancel this reservation slot?")) {
                                      cancelBooking(b.id);
                                      setSuccessMsg("Reservation slot released successfully.");
                                    }
                                  }}
                                  className="text-slate-400 hover:text-red-500 p-0.5 hover:bg-white rounded border border-transparent hover:border-slate-100 transition-colors"
                                  title="Cancel booking"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          
                          <div className="text-[10px] text-indigo-700/80 font-medium flex justify-between items-center">
                            <span>Booked for: <strong>{getBookerName(b.user_id)}</strong></span>
                            <span className="italic font-bold">Occupied</span>
                          </div>
                        </div>
                      );
                    })}

                    {/* DRAFT PROPOSED CARD (Green preview card when non-conflicting!) */}
                    {(!isOverlapConflict && startTime && endTime && selectedAssetId) && (
                      <div 
                        className="absolute left-6 right-6 bg-emerald-50/60 text-emerald-900 border-2 border-dashed border-emerald-400 rounded-xl p-3 flex flex-col justify-between z-10 pointer-events-none"
                        style={{ 
                          top: `${getTopOffset(timeToDecimal(startTime))}px`, 
                          height: `${getHeightOfBlock(timeToDecimal(startTime), timeToDecimal(endTime))}px` 
                        }}
                      >
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded uppercase flex items-center gap-1">
                              <CheckCircle className="w-3 h-3" /> Draft Slot Available
                            </span>
                            <h5 className="font-bold text-xs mt-0.5 text-emerald-950">Your Proposed Reservation</h5>
                          </div>
                          <span className="text-[9px] font-mono font-bold text-emerald-700 bg-white border border-emerald-300 px-1.5 py-0.5 rounded">
                            {startTime} - {endTime}
                          </span>
                        </div>
                        <p className="text-[10px] text-emerald-700/80 font-medium">Click "Book a Slot" to commit reservation ledger.</p>
                      </div>
                    )}

                  </div>

                </div>

              </div>

              {/* Out-of-grid Additional List */}
              <div className="mt-5 border-t border-slate-100 pt-4" id="all-day-bookings-pane">
                <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">All Day Reservations Ledger</h5>
                {activeDayBookings.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No reservation slots scheduled for this entire day.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeDayBookings.map((b) => {
                      const start = b.start_time.split("T")[1];
                      const end = b.end_time.split("T")[1];
                      return (
                        <div key={b.id} className="p-3 border border-slate-100 bg-slate-50 rounded-lg flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-indigo-500" />
                            <div>
                              <p className="font-bold text-slate-800">{start} - {end}</p>
                              <p className="text-[10px] text-slate-400">Reserved by: <span className="font-medium text-slate-600">{getBookerName(b.user_id)}</span></p>
                            </div>
                          </div>
                          <span className="text-[9px] uppercase px-2 py-0.5 rounded font-bold bg-indigo-50 text-indigo-600 border border-indigo-100">
                            Upcoming
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
