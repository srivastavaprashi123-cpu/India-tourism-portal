/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Destination, Itinerary } from "../types";
import {
  Calendar,
  Trash2,
  Plus,
  Compass as CompassIcon,
  Wifi,
  WifiOff,
  Briefcase,
  DownloadCloud,
  Info
} from "lucide-react";
import DirectionSorter from "./DirectionSorter";

interface DashboardProps {
  destinations: Destination[];
  onSelectDestination: (dest: Destination) => void;
  isOffline: boolean;
  onToggleOffline: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onSelectItineraryDay?: (
    dest: Destination,
    itineraryTitle: string,
    dayNumber: number,
    activities: string[],
    daysList: any[],
    itineraryId: string
  ) => void;
}

export default function Dashboard({
  destinations,
  onSelectDestination,
  isOffline,
  onToggleOffline,
  activeTab,
  setActiveTab,
  onSelectItineraryDay
}: DashboardProps) {
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  
  // Trip Form States
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [tripTitle, setTripTitle] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [generalNotes, setGeneralNotes] = useState<string>("");

  // Dynamic Multi-day schedule input state
  const [formDays, setFormDays] = useState<{
    title: string;
    destinationId: string;
    activitiesText: string;
  }[]>([
    { title: "Day 1 Pathway", destinationId: destinations[0]?.id || "", activitiesText: "" }
  ]);

  // Persistent Checked and completed activities
  const [checkedActivities, setCheckedActivities] = useState<{[key: string]: boolean}>(() => {
    const saved = localStorage.getItem("india_travel_checked_activities");
    return saved ? JSON.parse(saved) : {};
  });

  // Keep track of real-time custom activities input box per day state
  const [newActivityInputs, setNewActivityInputs] = useState<{[key: string]: string}>({});

  // Atlas caching checklist simulator
  const [cachedList, setCachedList] = useState<string[]>(["taj-mahal", "hawa-mahal"]);
  const [isCachingAll, setIsCachingAll] = useState<boolean>(false);

  // Load itineraries from localForage/localStorage
  useEffect(() => {
    const saved = localStorage.getItem("india_travel_itineraries");
    if (saved) {
      try {
        setItineraries(JSON.parse(saved));
      } catch (e) {
        setItineraries([]);
      }
    } else {
      // Create a default initial beautiful itinerary
      const defaultItinerary: Itinerary = {
        id: "iti-1",
        title: "Golden Triangle Exploration",
        startDate: "2026-10-10",
        endDate: "2026-10-15",
        notes: "Remember to visit Taj Mahal at sunrise for best pink glows and wear light garments.",
        days: [
          {
            dayNumber: 1,
            title: "Arrival & Imperial Agra Gateway",
            destinationId: "taj-mahal",
            activities: ["Morning view of the ivory-white dome", "Wander around reflection pools", "Explore the Great Gateway"],
            notes: "Wear slip-on shoes for easy entry into Mausoleum"
          },
          {
            dayNumber: 2,
            title: "Pink City Fortresses Walk",
            destinationId: "hawa-mahal",
            activities: ["Hawa Mahal street facade photo tour", "Discover the honeycomb windows", "Lunch at Maharaja Café"],
            notes: "Try the traditional kachori in the old grid bazaar"
          }
        ]
      };
      setItineraries([defaultItinerary]);
      localStorage.setItem("india_travel_itineraries", JSON.stringify([defaultItinerary]));
    }
  }, []);

  // Sync itinerary sections dynamically with trip start and return dates
  useEffect(() => {
    if (!startDate || !endDate) return;
    const startObj = new Date(startDate);
    const endObj = new Date(endDate);
    if (isNaN(startObj.getTime()) || isNaN(endObj.getTime())) return;

    if (endObj >= startObj) {
      const diffTime = Math.abs(endObj.getTime() - startObj.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

      // Stay within a safe planning range of 1 to 45 days
      if (diffDays >= 1 && diffDays <= 45) {
        setFormDays(prev => {
          if (prev.length === diffDays) return prev;
          
          const nextDays = [];
          for (let i = 0; i < diffDays; i++) {
            if (prev[i]) {
              nextDays.push(prev[i]);
            } else {
              nextDays.push({
                title: `Day ${i + 1} Pathway`,
                destinationId: destinations[i % destinations.length]?.id || destinations[0]?.id || "",
                activitiesText: ""
              });
            }
          }
          return nextDays;
        });
      }
    }
  }, [startDate, endDate, destinations]);

  const addFormDay = () => {
    const nextDayNum = formDays.length + 1;
    setFormDays(prev => [
      ...prev,
      {
        title: `Day ${nextDayNum} Pathway`,
        destinationId: destinations[0]?.id || "",
        activitiesText: ""
      }
    ]);
  };

  const removeFormDay = (index: number) => {
    if (formDays.length <= 1) return;
    setFormDays(prev => prev.filter((_, i) => i !== index));
  };

  const updateFormDay = (index: number, fields: Partial<{ title: string; destinationId: string; activitiesText: string }>) => {
    setFormDays(prev => prev.map((item, i) => i === index ? { ...item, ...fields } : item));
  };

  const toggleActivityChecked = (itiId: string, dayNum: number, actIdx: number) => {
    const key = `${itiId}-${dayNum}-${actIdx}`;
    setCheckedActivities(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem("india_travel_checked_activities", JSON.stringify(updated));
      return updated;
    });
  };

  const handleAddLiveActivity = (e: React.FormEvent, itiId: string, dayNum: number) => {
    e.preventDefault();
    const inputKey = `${itiId}-${dayNum}`;
    const text = newActivityInputs[inputKey]?.trim();
    if (!text) return;

    const updatedItineraries = itineraries.map(iti => {
      if (iti.id === itiId) {
        return {
          ...iti,
          days: iti.days.map(day => {
            if (day.dayNumber === dayNum) {
              return {
                ...day,
                activities: [...day.activities, text]
              };
            }
            return day;
          })
        };
      }
      return iti;
    });

    setItineraries(updatedItineraries);
    localStorage.setItem("india_travel_itineraries", JSON.stringify(updatedItineraries));
    setNewActivityInputs(prev => ({ ...prev, [inputKey]: "" }));
  };

  const handleSaveItinerary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tripTitle || !startDate || !endDate) return;

    const newItinerary: Itinerary = {
      id: `iti-${Date.now()}`,
      title: tripTitle,
      startDate: startDate,
      endDate: endDate,
      notes: generalNotes || "No general notes added.",
      days: formDays.map((fd, i) => ({
        dayNumber: i + 1,
        title: fd.title || `Day ${i + 1}: Experience India`,
        destinationId: fd.destinationId,
        activities: fd.activitiesText ? fd.activitiesText.split(",").map(a => a.trim()).filter(Boolean) : ["Sightseeing at destination monument", "Take Virtual Tour guide walk"],
        notes: "Check details offline before traveling"
      })),
      createdOffline: isOffline
    };

    const updated = [newItinerary, ...itineraries];
    setItineraries(updated);
    localStorage.setItem("india_travel_itineraries", JSON.stringify(updated));

    // Reset Form
    setTripTitle("");
    setStartDate("");
    setEndDate("");
    setGeneralNotes("");
    setFormDays([{ title: "Day 1 Pathway", destinationId: destinations[0]?.id || "", activitiesText: "" }]);
    setShowAddForm(false);
  };

  const handleDeleteItinerary = (id: string) => {
    const updated = itineraries.filter((iti) => iti.id !== id);
    setItineraries(updated);
    localStorage.setItem("india_travel_itineraries", JSON.stringify(updated));
  };

  const toggleCacheDestination = (id: string) => {
    if (cachedList.includes(id)) {
      setCachedList(prev => prev.filter(c => c !== id));
    } else {
      setCachedList(prev => [...prev, id]);
    }
  };

  const handleCacheAll = () => {
    setIsCachingAll(true);
    setTimeout(() => {
      setCachedList(destinations.map(d => d.id));
      setIsCachingAll(false);
    }, 1200);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="traveler-itinerary-dashboard">
      {/* Offline Safety status master slider banner */}
      <div className="bg-[#080808] rounded-3xl p-6 text-white border border-white/10 relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6 shadow-2xl">
        <div className="space-y-2 max-w-lg z-10">
          <div className="flex items-center gap-2">
            <span className={`w-3.5 h-3.5 rounded-full inline-block ${isOffline ? "bg-amber-500 animate-pulse" : "bg-emerald-500 animate-pulse"}`} />
            <span className="text-[10px] font-bold font-mono text-white/40 tracking-widest uppercase">
              Physical Offline Synchronization Panel
            </span>
          </div>
          <h2 className="text-2xl font-bold font-serif leading-tight">
            Comprehensive Traveler Atlas & Planner
          </h2>
          <p className="text-xs text-white/50 leading-relaxed">
            Manage your saved trips, cached historical audio notes, and tourist structural guide database. Simulate flight or wilderness offline setups seamlessly to verify device caching.
          </p>
        </div>

        {/* Offline Status Selector Block */}
        <div className="bg-[#111] border border-white/10 p-4 rounded-2xl flex flex-col gap-3 shrink-0 w-full md:w-64 z-10 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white/60 font-sans">Simulate Offline State:</span>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${isOffline ? "bg-amber-500/10 text-amber-400 border border-amber-500/25" : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/25"}`}>
              {isOffline ? "OFFLINE ACTIVE" : "ONLINE CONNECTED"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onToggleOffline(false)}
              className={`py-2 text-xs font-medium rounded-xl border flex items-center justify-center gap-1.5 transition-all outline-none cursor-pointer ${
                !isOffline
                  ? "bg-[#d4af37]/25 border-[#d4af37]/40 text-[#d4af37] font-semibold"
                  : "bg-white/5 border-white/5 hover:bg-white/10 text-white/40"
              }`}
            >
              <Wifi className="w-3.5 h-3.5" /> Online
            </button>
            <button
              onClick={() => onToggleOffline(true)}
              className={`py-2 text-xs font-medium rounded-xl border flex items-center justify-center gap-1.5 transition-all outline-none cursor-pointer ${
                isOffline
                  ? "bg-amber-500 border-amber-500 text-black font-semibold"
                  : "bg-white/5 border-white/5 hover:bg-white/10 text-white/40"
              }`}
            >
              <WifiOff className="w-3.5 h-3.5" /> Offline
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Saved Itineraries Listing & Builder */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold font-serif text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#d4af37] shrink-0" />
                Your Custom Travel Itineraries ({itineraries.length})
              </h3>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-4 py-2 bg-[#d4af37] text-black hover:bg-[#bfa032] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 hover:scale-[1.01] cursor-pointer"
              >
                {showAddForm ? "Cancel Builder" : "Create New Trip"}
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Travel Creator Form Modal/Segment */}
            {showAddForm && (
              <form onSubmit={handleSaveItinerary} className="bg-[#0f0f0f] border border-white/10 rounded-2xl p-5 mb-6 space-y-5 shadow-2xl">
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block mb-1.5">
                      Itinerary / Trip Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., Mystical Spiritual Ganges Tour with Family"
                      value={tripTitle}
                      onChange={(e) => setTripTitle(e.target.value)}
                      className="w-full text-xs bg-[#111] border border-white/10 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 font-sans"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block mb-1.5">
                        Starting Travel Date
                      </label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full text-xs bg-[#111] border border-white/10 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#d4af37]/50 text-white"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-1.5">
                        <label className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block">
                          Return Travel Date
                        </label>
                        {startDate && endDate && new Date(endDate) >= new Date(startDate) && (
                          <span className="text-[9px] font-mono font-bold bg-[#d4af37]/20 text-[#d4af37] px-1.5 py-0.5 rounded border border-[#d4af37]/20 uppercase">
                            {Math.floor((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1} Days Trip
                          </span>
                        )}
                      </div>
                      <input
                        type="date"
                        required
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full text-xs bg-[#111] border border-white/10 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#d4af37]/50 text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block mb-1.5">
                      General Preparation Notes for Offline Reference
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Take along high-pass winter wear, cache structural reviews on this device, check permits early."
                      value={generalNotes}
                      onChange={(e) => setGeneralNotes(e.target.value)}
                      className="w-full text-xs bg-[#111] border border-white/10 rounded-xl px-3.5 py-2.5 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 font-sans"
                    />
                  </div>
                </div>

                {/* Day-by-day sequential planner section */}
                <div className="border-t border-white/5 pt-4 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-[#d4af37] uppercase tracking-wider font-mono">
                        Sequential Daily Schedules ({formDays.length})
                      </span>
                      {startDate && endDate && (
                        <p className="text-[9px] text-white/40 mt-0.5">
                          Automatically synced to dates ({formDays.length} days range)
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={addFormDay}
                      className="px-2.5 py-1.5 bg-[#d4af37]/10 hover:bg-[#d4af37]/25 text-[#d4af37] border border-[#d4af37]/25 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer self-start sm:self-auto"
                    >
                      <span>Add Extra Day</span>
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                    {formDays.map((fd, index) => (
                      <div key={index} className="bg-white/5 border border-white/5 p-4 rounded-xl space-y-3 relative">
                        {formDays.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeFormDay(index)}
                            className="absolute right-3 top-3 text-red-400 hover:text-red-300 text-[9px] uppercase font-bold tracking-wider hover:bg-red-950/20 px-2 py-1 rounded border border-red-500/10 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}

                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 bg-[#d4af37]/20 text-[#d4af37] rounded-full flex items-center justify-center text-[10px] font-bold font-mono">
                            {index + 1}
                          </span>
                          <span className="text-[10px] tracking-wider uppercase font-mono font-bold text-white/40">Day {index + 1} Layout</span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[9px] font-bold font-mono text-white/40 uppercase tracking-wider block mb-1">
                              Day Title / Theme
                            </label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Traditional Sunrise Aarti & Walk"
                              value={fd.title}
                              onChange={(e) => updateFormDay(index, { title: e.target.value })}
                              className="w-full text-xs bg-black/40 border border-white/5 rounded-lg px-2.5 py-2 outline-none focus:border-[#d4af37]/35 text-white"
                            />
                          </div>

                          <div>
                            <label className="text-[9px] font-bold font-mono text-white/40 uppercase tracking-wider block mb-1">
                              Focus Destination / Landmark
                            </label>
                            <select
                              value={fd.destinationId}
                              onChange={(e) => updateFormDay(index, { destinationId: e.target.value })}
                              className="w-full text-xs bg-[#111] border border-white/5 rounded-lg px-2 py-2 outline-none focus:border-[#d4af37]/35 text-white"
                            >
                              {destinations.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name} ({d.city})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-[9px] font-bold font-mono text-white/40 uppercase tracking-wider block mb-1">
                            Planned Activities (Comma-separated)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Traditional Boat Ride, Evening Ganga Aarti Rituals, Walk inside Bazaar"
                            value={fd.activitiesText}
                            onChange={(e) => updateFormDay(index, { activitiesText: e.target.value })}
                            className="w-full text-xs bg-black/40 border border-white/5 rounded-lg px-2.5 py-2 outline-none focus:border-[#d4af37]/35 text-white placeholder:text-white/15"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#d4af37] text-black hover:bg-[#bfa032] rounded-xl text-xs font-bold transition-all hover:scale-[1.01] cursor-pointer shadow-lg"
                >
                  Create & Save Sequential Itinerary
                </button>
              </form>
            )}

            {/* List of active created itineraries */}
            <div className="space-y-4">
              {itineraries.map((iti) => (
                <div key={iti.id} className="border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all bg-[#080808] shadow-inner">
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-3 border-b border-white/5 pb-3 mb-4">
                    <div>
                      <h4 className="font-bold text-white font-serif text-sm flex items-center gap-1.5 flex-wrap">
                        {iti.title}
                        {iti.createdOffline && (
                          <span className="bg-amber-500/10 text-amber-400 font-mono text-[8px] font-bold px-1.5 py-0.5 rounded border border-amber-500/30">
                            OFFLINE DRAFT
                          </span>
                        )}
                      </h4>
                      <p className="text-[10px] text-white/40 mt-1 flex items-center gap-1.5 font-mono">
                        <Calendar className="w-3 h-3 text-[#d4af37]" />
                        {iti.startDate} to {iti.endDate}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDeleteItinerary(iti.id)}
                      className="text-white/40 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-950/20 border border-transparent hover:border-red-500/15 transition-colors self-end sm:self-auto cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* General notes in itinerary */}
                  <div className="mb-4 text-xs bg-white/5 text-[#d4af37] p-3 rounded-xl border border-white/5 font-sans italic">
                    "{iti.notes}"
                  </div>

                  {/* Scheduled days blocks in sequential timeline */}
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest font-mono block">
                      Daily Exploration Pathway
                    </span>

                    {iti.days.map((day) => {
                      const matchedDest = destinations.find(d => d.id === day.destinationId);
                      return (
                        <div key={day.dayNumber} className="bg-[#111111]/85 border border-white/5 rounded-2xl p-4 space-y-3.5 shadow-md">
                          {/* Day Header & Focused Place */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                            <div className="flex items-center gap-2.5">
                              <span className="text-[10px] bg-[#d4af37]/15 text-[#d4af37] border border-[#d4af37]/25 font-bold px-2 py-0.5 rounded-md font-mono">
                                DAY {day.dayNumber}
                              </span>
                              <h5 className="text-xs font-bold text-white font-serif tracking-tight">{day.title}</h5>
                            </div>
                            {matchedDest && (
                              <button
                                onClick={() => {
                                  onSelectDestination(matchedDest);
                                  setActiveTab("explore");
                                }}
                                className="text-[10px] text-[#d4af37]/80 hover:text-[#d4af37] font-semibold bg-white/5 hover:bg-white/10 border border-white/10 px-2 py-0.5 rounded-md flex items-center gap-1 transition-all self-start sm:self-auto cursor-pointer font-sans"
                                title="Explore focused landmark details"
                              >
                                {matchedDest.name} ({matchedDest.city}) 🗺️
                              </button>
                            )}
                          </div>

                          {/* Interactive Checklist of Activities */}
                          <div className="space-y-1.5 font-sans">
                            <span className="text-[9px] font-bold text-white/35 font-mono uppercase tracking-widest block mb-1">
                              Your Plans & Sequence
                            </span>
                            {day.activities.length === 0 ? (
                              <p className="text-[10px] text-white/30 italic">No activities added. Add one below!</p>
                            ) : (
                              day.activities.map((act, idx) => {
                                const checkedKey = `${iti.id}-${day.dayNumber}-${idx}`;
                                const isChecked = !!checkedActivities[checkedKey];
                                return (
                                  <label
                                    key={idx}
                                    onClick={() => toggleActivityChecked(iti.id, day.dayNumber, idx)}
                                    className={`flex items-start gap-2.5 p-2 rounded-xl border cursor-pointer transition-all ${
                                      isChecked
                                        ? "bg-emerald-950/5 border-emerald-500/10 text-white/30"
                                        : "bg-white/5 border border-white/5 hover:bg-white/10 text-white/80"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      readOnly
                                      className="mt-0.5 w-3.5 h-3.5 accent-[#d4af37] cursor-pointer shrink-0"
                                    />
                                    <span className={`text-[11px] select-none ${isChecked ? "line-through text-white/35" : "font-medium"}`}>
                                      {act}
                                    </span>
                                  </label>
                                );
                              })
                            )}
                          </div>

                          {/* Quick Instant Inline activities builder */}
                          <form
                            onSubmit={(e) => handleAddLiveActivity(e, iti.id, day.dayNumber)}
                            className="flex items-center gap-1.5 pt-1.5"
                          >
                            <input
                              type="text"
                              value={newActivityInputs[`${iti.id}-${day.dayNumber}`] || ""}
                              onChange={(e) => setNewActivityInputs(prev => ({
                                ...prev,
                                [`${iti.id}-${day.dayNumber}`]: e.target.value
                              }))}
                              placeholder="Add what you want to do next on this day..."
                              className="flex-1 text-[11px] bg-black/40 border border-white/10 rounded-xl px-3 py-1.5 outline-none focus:border-[#d4af37]/35 text-white placeholder:text-white/20 font-sans"
                            />
                            <button
                              type="submit"
                              className="px-3 py-1.5 bg-[#d4af37] hover:bg-[#bfa032] text-black rounded-xl text-[11px] font-bold transition-all shrink-0 cursor-pointer"
                            >
                              Add
                            </button>
                          </form>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {itineraries.length === 0 && (
                <div className="text-center py-12 bg-white/5 rounded-2xl border border-dashed border-white/10 flex flex-col items-center">
                  <CompassIcon className="w-10 h-10 text-[#d4af37] animate-spin mb-3" style={{ animationDuration: "10s" }} />
                  <div className="text-xs font-bold text-white/50">No trips planned yet.</div>
                  <p className="text-[10px] text-white/40 max-w-xs mt-1">Add destinations and schedule daily notes using the form above to lock your itinerary.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Offline Guides & Database Caching Manager */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-xl p-6">
            <h4 className="text-sm font-bold font-serif text-white mb-2 flex items-center gap-2">
              <DownloadCloud className="w-4.5 h-4.5 text-[#d4af37] shrink-0 animate-pulse" />
              Offline Caching Ledger
            </h4>
            <p className="text-[11px] text-white/55 leading-relaxed mb-4 font-sans">
              Tick destinations to cache their structural histories, guides, and virtual high-res image nodes onto device storage for disconnected exploration.
            </p>

            <button
              onClick={handleCacheAll}
              disabled={isCachingAll}
              className="w-full py-2 bg-[#d4af37] text-black font-semibold hover:bg-[#bfa032] rounded-xl text-xs shadow-sm transition-all focus:outline-none flex items-center justify-center gap-1.5 disabled:opacity-50 hover:scale-[1.01] active:scale-95 cursor-pointer"
            >
              {isCachingAll ? (
                <>Caching Atlas Database...</>
              ) : (
                <>Cache Entire India Dataset ({destinations.length} places)</>
              )}
            </button>

            {/* Checklist of core destinations caching */}
            <div className="mt-5 space-y-2 border-t border-white/10 pt-4 max-h-[240px] overflow-y-auto pr-1">
              {destinations.map((d) => {
                const isCached = cachedList.includes(d.id);
                return (
                  <div
                    key={d.id}
                    onClick={() => toggleCacheDestination(d.id)}
                    className="flex items-center justify-between p-2.5 rounded-xl border border-white/5 bg-[#111]/40 hover:bg-white/5 transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isCached}
                        readOnly
                        className="rounded border-white/20 text-[#d4af37] focus:ring-0 outline-none w-3.5 h-3.5"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-white font-serif truncate">{d.name}</div>
                        <div className="text-[9px] text-white/40 capitalize font-mono mt-0.5">{d.category}</div>
                      </div>
                    </div>

                    <span className={`text-[8px] font-mono font-bold px-1.5 py-0.5 rounded ${isCached ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-white/5 text-white/30 border border-white/5"}`}>
                      {isCached ? "CACHED" : "ONLINE-ONLY"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick instructions and advice panel */}
          <div className="bg-amber-950/15 border border-amber-500/15 rounded-2xl p-4 text-amber-300 shadow-sm font-sans leading-relaxed">
            <h4 className="text-[10px] font-bold font-mono uppercase tracking-widest text-[#d4af37] mb-1.5 flex items-center gap-1">
              <Info className="w-3.5 h-3.5 shrink-0" /> Travel Wisdom Notes
            </h4>
            <p className="text-[10px] text-[#d4af37]/85">
              When visiting ancient temples and high pass sanctuaries (such as Ladakh Pangong Tso), cellular network connections undergo frequent blackout events. Download all itineraries to this travel log segment beforehand to facilitate disconnected exploration.
            </p>
          </div>
        </div>
      </div>

      {/* Embedded Cardinal Direction Sorter and Routes Engine */}
      <DirectionSorter
        destinations={destinations}
        onSelectDestination={onSelectDestination}
        setActiveTab={setActiveTab}
      />
    </div>
  );
}
