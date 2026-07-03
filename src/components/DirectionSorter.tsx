/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Destination } from "../types";
import SafeImage from "./SafeImage";
import {
  Compass,
  Sparkles,
  HelpCircle,
  TrendingUp,
  Plus,
  Trash2
} from "lucide-react";

// Zone types
export type DirectionZone = "North" | "South" | "West" | "East" | "Central";

// Determine region zone based on destination's state or city
export function getDestinationZone(dest: Destination): DirectionZone {
  const state = (dest.state || "").toLowerCase();
  const city = (dest.city || "").toLowerCase();
  
  if (
    state.includes("uttar pradesh") ||
    state.includes("punjab") ||
    state.includes("rajasthan") ||
    state.includes("ladakh") ||
    state.includes("jammu") ||
    state.includes("himachal") ||
    state.includes("delhi") ||
    state.includes("uttarakhand") ||
    city.includes("agra") ||
    city.includes("jaipur") ||
    city.includes("amritsar") ||
    city.includes("leh")
  ) {
    return "North";
  }

   if (
    state.includes("kerala") ||
    state.includes("tamil nadu") ||
    state.includes("karnataka") ||
    state.includes("andhra") ||
    state.includes("telangana") ||
    state.includes("puducherry") ||
    state.includes("pondicherry") ||
    city.includes("madurai") ||
    city.includes("hampi") ||
    city.includes("alleppey") ||
    city.includes("puducherry") ||
    city.includes("pondicherry") ||
    city.includes("auroville")
  ) {
    return "South";
  }

  if (
    state.includes("gujarat") ||
    state.includes("maharashtra") ||
    state.includes("goa") ||
    city.includes("mumbai") ||
    city.includes("panaji")
  ) {
    return "West";
  }

  if (
    state.includes("bihar") ||
    state.includes("west bengal") ||
    state.includes("odisha") ||
    state.includes("assam") ||
    state.includes("sikkim") ||
    state.includes("meghalaya") ||
    state.includes("arunachal") ||
    state.includes("manipur") ||
    state.includes("tripura") ||
    state.includes("nagaland") ||
    state.includes("mizoram")
  ) {
    return "East";
  }

  return "Central";
}

// Region descriptions and typical traits
const ZONE_METRICS: Record<DirectionZone, {
  emoji: string;
  landscape: string;
  description: string;
  culturalTag: string;
  culinaryHint: string;
}> = {
  North: {
    emoji: "❄️",
    landscape: "Indo-Gangetic Plains & Snowy Himalayan Peaks",
    description: "Home to spectacular Mughal monuments, sprawling palaces, holy riverside towns, and rugged Trans-Himalayan pathways.",
    culturalTag: "Sufi poetry, exquisite Pietra Dura marble inlays, vibrant turbans, and grand architectural durbars.",
    culinaryHint: "Tandoori fires, rich gravies, slow-cooked dal, and saffron-laced desserts."
  },
  South: {
    emoji: "🌴",
    landscape: "Dravidian Coastline, Western Ghats & Serene Backwaters",
    description: "Famous for high-vaulted stone temple towers (Gopurams), lush tropical spice plantations, and tranquil ocean channels.",
    culturalTag: "Classical Carnatic notes, majestic bronze sculpting, Kathakali dance rituals, and vibrant silk weavings.",
    culinaryHint: "Curry leaves, steamed rice crepes (Dosa), freshly roasted spices, and rich coconut stews."
  },
  West: {
    emoji: "☀️",
    landscape: "Thar Desert, Volcanic Decans & Golden Shorelines",
    description: "Features sandy dunes, historic royal fortresses, white salt flats, and bustling seaside metropolitan ports.",
    culturalTag: "Mirrorwork embroidery, folk string ensembles, massive bastions, and marine trading legacies.",
    culinaryHint: "Tangy dals, multi-grain flatbreads, coastal fish, and sweet yogurt coolers."
  },
  East: {
    emoji: "🏔️",
    landscape: "Bay of Bengal Shores, Delta swamps & Northeast Tea Terraces",
    description: "Spans from spiritual centers to misty tea hills, cascading wild waterfalls, and living root bridges.",
    culturalTag: "Terracotta temples, handloom silk sarees, bamboo instruments, and rich colonial architectures.",
    culinaryHint: "Mustard curries, steamed rice, milk confections, and artisanal hand-plucked tea."
  },
  Central: {
    emoji: "🏛️",
    landscape: "Plateau Forests & Vindhya-Satpura Ridges",
    description: "The heartland of India, housing rich archaeological monuments, national wildlife parks, and historic forts.",
    culturalTag: "Interlocking stone crafts, tribal folklore, ancient rock cave art, and sacred stupas.",
    culinaryHint: "Spiced poha, dynamic street food varieties, and wheat-based regional stews."
  }
};

// Calculate direction vector text between two places
function getRouteDirectionText(fromZone: DirectionZone, toZone: DirectionZone): {
  arrow: string;
  direction: string;
  advice: string;
} {
  if (fromZone === toZone) {
    return {
      arrow: "↺",
      direction: `Intra-regional (${fromZone})`,
      advice: `Short regional hop. Highly recommended for slow travel via local expressways or short regional lines.`
    };
  }

  const combination = `${fromZone}->${toZone}`;
  switch (combination) {
    case "North->South":
      return {
        arrow: "⬇",
        direction: "Southbound Meridian",
        advice: "Substantial 1,800+ km travel from colder plains to tropical coasts. Recommend flight or 24-hr Rajdhani train."
      };
    case "South->North":
      return {
        arrow: "⬆",
        direction: "Northbound Meridian",
        advice: "Heading toward higher latitudes. Transitioning to cold climates. Pack warm apparel if traveling from October to March."
      };
    case "West->East":
      return {
        arrow: "➡",
        direction: "Eastbound Sunrise Vector",
        advice: "Traversing the entire span of the sub-continent from dry plains to misty mountains. Transitioning from wheat land to rice hills."
      };
    case "East->West":
      return {
        arrow: "⬅",
        direction: "Westbound Sunset Vector",
        advice: "Following the path of the sun. Moving to dry terrain. Make sure to stay hydrated as you approach arid regions."
      };
    case "North->West":
      return {
        arrow: "↙",
        direction: "South-Westbound",
        advice: "Moving from historic heartlands to royal desert forts. Roads are excellent; ideal for self-driven road trips."
      };
    case "North->East":
      return {
        arrow: " Southeast",
        direction: "South-Eastbound Corridor",
        advice: "Descending into Gangetic banks or ascending into the northeastern ranges. Flights to Kolkata or Bagdogra are highly direct."
      };
    case "South->East":
      return {
        arrow: "↗",
        direction: "North-Eastward Coastway",
        advice: "Skirting along the Bay of Bengal coastline. Enjoy scenic coastal rail services or frequent commercial flights."
      };
    case "South->West":
      return {
        arrow: "↖",
        direction: "North-Westward Voyage",
        advice: "Moving towards the Arabian sea. Ideal for coastal shipping transits or domestic air routes."
      };
    case "Central->North":
      return {
        arrow: "⬆",
        direction: "Northbound",
        advice: "Heading directly from central plateau forests to the northern power plains. Short travel over expressways."
      };
    case "Central->South":
      return {
        arrow: "⬇",
        direction: "Southbound",
        advice: "Sailing down to Deccan plateaus and Southern temple states. Easy scenic train routes."
      };
    default:
      return {
        arrow: "⎋",
        direction: "Diagonal Crossways Traverse",
        advice: "Complex zonal crossover. Check airline ticket portals or main trunk line rail schedules for convenient layouts."
      };
  }
}

interface DirectionSorterProps {
  destinations: Destination[];
  onSelectDestination: (dest: Destination) => void;
  setActiveTab: (tab: string) => void;
}

export default function DirectionSorter({
  destinations,
  onSelectDestination,
  setActiveTab
}: DirectionSorterProps) {
  const [selectedTab, setSelectedTab] = useState<DirectionZone>("North");
  
  // Custom Cardinal Route state
  const [routeIds, setRouteIds] = useState<string[]>([]);
  const [routeStatusMessage, setRouteStatusMessage] = useState<string | null>(null);

  // Group destinations by their calculated direction zone
  const groupedDestinations = destinations.reduce((acc, dest) => {
    const zone = getDestinationZone(dest);
    if (!acc[zone]) {
      acc[zone] = [];
    }
    acc[zone].push(dest);
    return acc;
  }, {} as Record<DirectionZone, Destination[]>);

  // Add place to the route builder
  const handleAddToRoute = (id: string) => {
    if (routeIds.includes(id)) {
      setRouteStatusMessage("This location is already on your planned route sequence.");
      setTimeout(() => setRouteStatusMessage(null), 2500);
      return;
    }
    if (routeIds.length >= 6) {
      setRouteStatusMessage("Maximum of 6 destinations permitted to prevent route fatigue.");
      setTimeout(() => setRouteStatusMessage(null), 2500);
      return;
    }
    setRouteIds([...routeIds, id]);
  };

  const handleRemoveFromRoute = (id: string) => {
    setRouteIds(prev => prev.filter(item => item !== id));
  };

  const handleClearRoute = () => {
    setRouteIds([]);
  };

  const currentZoneDestinations = groupedDestinations[selectedTab] || [];

  return (
    <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-xl p-6 mt-6 space-y-6" id="cardinal-direction-sorter-panel">
      {/* Header and Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-[#d4af37] rounded-full animate-ping" />
            <span className="text-[9px] font-bold font-mono tracking-widest text-[#d4af37] uppercase flex items-center gap-1">
              <Compass className="w-3.5 h-3.5" /> India Cardinal Explorer Engine
            </span>
          </div>
          <h3 className="text-lg font-bold font-serif text-white">
            Monuments Grouped by Cardinal Zones
          </h3>
          <p className="text-[11px] text-white/50 leading-relaxed max-w-2xl font-sans">
            Sort and inspect monuments across India's micro-climates and directions. Discover typical regional landscapes, culinary codes, and craft sequential routes across zones.
          </p>
        </div>

        {/* Direction Tabs */}
        <div className="flex flex-wrap gap-1 p-1 bg-white/5 rounded-2xl border border-white/5 shrink-0 self-stretch md:self-auto justify-center">
          {(["North", "South", "West", "East", "Central"] as DirectionZone[]).map((zone) => {
            const count = (groupedDestinations[zone] || []).length;
            const isSelected = selectedTab === zone;
            return (
              <button
                key={zone}
                onClick={() => setSelectedTab(zone)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-250 cursor-pointer outline-none flex items-center gap-1 ${
                  isSelected
                    ? "bg-[#d4af37] text-black font-extrabold shadow-md shadow-[#d4af37]/20"
                    : "text-white/60 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>{ZONE_METRICS[zone].emoji}</span>
                <span>{zone}</span>
                <span className={`text-[9px] px-1 py-0.5 rounded font-mono ${
                  isSelected ? "bg-black/15 text-black font-semibold" : "bg-white/10 text-white/60"
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: Zone Insights and Matching Monuments */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Zone Micro-Guide Header Card */}
          <div className="bg-gradient-to-br from-[#111] to-[#070707] border border-white/5 rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-start shadow-inner">
            <div className="w-12 h-12 rounded-xl bg-[#d4af37]/5 border border-[#d4af37]/15 flex items-center justify-center text-2xl shrink-0 mt-0.5">
              {ZONE_METRICS[selectedTab].emoji}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-mono tracking-widest text-[#d4af37] uppercase font-bold">
                {selectedTab}ern India Regional Almanac
              </div>
              <h4 className="text-sm font-bold text-white font-serif">
                {ZONE_METRICS[selectedTab].landscape}
              </h4>
              <p className="text-[11px] text-white/70 leading-relaxed font-sans">
                {ZONE_METRICS[selectedTab].description}
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-[10px] font-mono border-t border-white/5">
                <div>
                  <span className="text-white/40 block">LOCAL CULTURE SIGNALS</span>
                  <span className="text-[#d4af37]/90 leading-normal">{ZONE_METRICS[selectedTab].culturalTag}</span>
                </div>
                <div>
                  <span className="text-white/40 block">CULINARY LANDMARK</span>
                  <span className="text-white/80 leading-normal">{ZONE_METRICS[selectedTab].culinaryHint}</span>
                </div>
              </div>
            </div>
          </div>

          {/* List of matching monuments in this zone */}
          <div className="space-y-3">
            <div className="text-[10px] uppercase font-mono tracking-wider text-white/40 font-bold flex items-center justify-between">
              <span>Matching Registered Heritage ({currentZoneDestinations.length})</span>
              <span>Sorted by Cardinal Zone matches</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentZoneDestinations.map((dest) => (
                <div
                  key={dest.id}
                  className="bg-[#0b0b0b] border border-white/5 rounded-2xl overflow-hidden hover:border-[#d4af37]/30 transition-all flex flex-col group justify-between"
                  style={{ contentVisibility: "auto" }}
                >
                  <div>
                    {/* Header Image */}
                    <div className="h-28 relative overflow-hidden bg-black">
                      <SafeImage
                        src={dest.mainImage}
                        alt={dest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0b] via-transparent to-black/40" />
                      
                      {/* State Badge */}
                      <span className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-[9px] font-mono border border-white/10 px-2 py-0.5 rounded text-white/80 uppercase">
                        {dest.state}
                      </span>
                      
                      {/* Rating star/tier */}
                      <span className="absolute bottom-2.5 left-2.5 text-[9px] text-[#d4af37] font-serif font-bold bg-[#d4af37]/10 backdrop-blur-md px-1.5 py-0.5 rounded border border-[#d4af37]/30">
                        ⭐ {dest.popularityText.split(" ")[0]}
                      </span>
                    </div>

                    <div className="p-4 space-y-1">
                      <h5 className="font-serif font-bold text-white text-sm tracking-tight text-white/95 group-hover:text-[#d4af37] transition-colors">
                        {dest.name}
                      </h5>
                      <span className="text-[10px] text-white/40 block font-mono">
                        📍 {dest.city}, {dest.state}
                      </span>
                      <p className="text-[11px] text-white/60 leading-relaxed pt-1 line-clamp-2">
                        {dest.description}
                      </p>
                    </div>
                  </div>

                  {/* Operational Footer actions */}
                  <div className="p-4 pt-1 flex gap-2 border-t border-white/5 mt-2">
                    <button
                      onClick={() => {
                        onSelectDestination(dest);
                        setActiveTab("explore");
                        // Scroll nicely to top
                        try {
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        } catch (e) {
                          console.warn("Smooth scroll to top failed/blocked:", e);
                        }
                      }}
                      className="grow py-1.5 bg-white/5 group-hover:bg-white/10 hover:text-[#d4af37] text-white/80 rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Explore Guide
                    </button>
                    <button
                      onClick={() => handleAddToRoute(dest.id)}
                      className="px-2.5 py-1.5 bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/20 hover:bg-[#d4af37] hover:text-black rounded-xl text-[10px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                      title="Add to Direction Route Planner"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to Route</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {currentZoneDestinations.length === 0 && (
              <div className="bg-[#111]/30 border border-dashed border-white/10 rounded-2xl p-8 text-center text-white/40 text-xs">
                No destinations currently matching this cardinal sector. Use the Explore registry to add custom structures to these zones!
              </div>
            )}
          </div>
        </div>

        {/* Right column: The Dynamic Cardinal Route Sequence Builder */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#0f0f0f] border border-white/5 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center">
              <div className="space-y-0.5">
                <h4 className="text-xs font-bold font-serif text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#d4af37]" /> Regional Route Builder
                </h4>
                <p className="text-[9px] text-white/40 font-mono text-left">ESTIMATE CROSS-ZONE HEURISTICS</p>
              </div>

              {routeIds.length > 0 && (
                <button
                  onClick={handleClearRoute}
                  className="text-[9.5px] font-mono font-bold text-red-400 hover:text-red-300 py-1 px-2 hover:bg-white/5 rounded border border-transparent hover:border-red-500/10 transition-all cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            <p className="text-[11px] text-white/65 leading-relaxed font-sans">
              Build a multi-stop itinerary and our engine will analyze the vector directions of your journey sequentially (e.g. traveling Northbound, Southbound, Eastbound, or Westbound).
            </p>

            {routeStatusMessage && (
              <div className="bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] px-3.5 py-2 rounded-xl animate-bounce">
                ⚠️ {routeStatusMessage}
              </div>
            )}

            {/* Simulated Sequence List */}
            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {routeIds.map((id, index) => {
                const dest = destinations.find(d => d.id === id);
                if (!dest) return null;
                const zone = getDestinationZone(dest);
                
                // Get vector from this spot to next spot
                let vectorMarkup = null;
                if (index < routeIds.length - 1) {
                  const nextId = routeIds[index + 1];
                  const nextDest = destinations.find(d => d.id === nextId);
                  if (nextDest) {
                    const nextZone = getDestinationZone(nextDest);
                    const vector = getRouteDirectionText(zone, nextZone);
                    vectorMarkup = (
                      <div className="my-1.5 ml-4 flex items-center gap-2 border-l-2 border-dashed border-white/15 pl-4 py-1">
                        <span className="w-6 h-6 rounded-full bg-[#d4af37]/10 text-[#d4af37] text-xs font-bold font-mono flex items-center justify-center border border-[#d4af37]/20 shrink-0 select-none">
                          {vector.arrow}
                        </span>
                        <div>
                          <div className="text-[10px] font-semibold text-white/80 font-serif leading-tight">
                            {vector.direction} Transit
                          </div>
                          <div className="text-[9px] text-[#d4af37]/75 font-sans leading-snug">
                            {vector.advice}
                          </div>
                        </div>
                      </div>
                    );
                  }
                }

                return (
                  <div key={id}>
                    {/* Item Card */}
                    <div className="bg-[#181818] rounded-xl p-3 border border-white/5 flex items-center justify-between gap-3 group/item">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-5 h-5 rounded-md bg-white/5 font-mono text-[9px] font-extrabold flex items-center justify-center text-white/50 border border-white/10 shrink-0 select-none">
                          {index + 1}
                        </div>
                        <div className="min-w-0">
                          <h6 className="text-xs font-bold text-white font-serif truncate">{dest.name}</h6>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[8px] font-mono uppercase bg-white/5 text-white/50 border border-white/5 px-1 py-0.2 rounded shrink-0">
                              {dest.city}
                            </span>
                            <span className="text-[8px] font-bold font-mono uppercase bg-[#d4af37]/10 text-[#d4af37] border border-[#d4af37]/20 px-1 py-0.2 rounded shrink-0">
                              {ZONE_METRICS[zone].emoji} {zone}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleRemoveFromRoute(id)}
                        className="text-white/30 hover:text-red-400 p-1.5 rounded hover:bg-red-950/20 opacity-0 group-hover/item:opacity-100 transition-all cursor-pointer"
                        title="Remove spot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Show directional connection down to next point */}
                    {vectorMarkup}
                  </div>
                );
              })}

              {routeIds.length === 0 && (
                <div className="text-center py-8 bg-white/[0.02] rounded-xl border border-dashed border-white/10 flex flex-col items-center">
                  <HelpCircle className="w-8 h-8 text-white/20 mb-2" />
                  <div className="text-[11px] text-white/40 font-serif">Your route is empty</div>
                  <p className="text-[9px] text-white/30 max-w-[200px] mt-1 leading-normal">
                    Click the "Add to Route" button on any monument card listed on the left to see transit direction metrics.
                  </p>
                </div>
              )}
            </div>

            {/* Multi-point Summary Stats if list contains >1 spots */}
            {routeIds.length > 1 && (
              <div className="bg-[#d4af37]/5 border border-[#d4af37]/15 rounded-xl p-3 text-[10px] font-mono leading-relaxed text-white/70 space-y-1">
                <span className="font-bold text-[#d4af37] uppercase block text-[9.5px]">Transit Sector Summary Metrics</span>
                <p>
                  You have combined <strong className="text-white">{routeIds.length}</strong> legacy destinations spanning regional vectors. 
                </p>
                <div className="flex items-center gap-1 text-[#d4af37] font-semibold mt-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Recommendation: Optimize via regional domestic carrier hubs.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
