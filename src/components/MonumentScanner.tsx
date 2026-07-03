/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import { MonumentScanResult } from "../types";
import { indianDestinations } from "../data";
import SafeImage from "./SafeImage";
import {
  Upload,
  Camera,
  Layers,
  RefreshCw,
  MapPin,
  Flame,
  Globe,
  Loader2,
  AlertTriangle,
  Compass,
  ArrowRight,
  BookOpen
} from "lucide-react";

interface MonumentScannerProps {
  onMatchDestination: (id: string) => void;
}

export default function MonumentScanner({ onMatchDestination }: MonumentScannerProps) {
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanSteps, setScanSteps] = useState<string>("Initializing Camera Scanner...");
  const [scanResult, setScanResult] = useState<MonumentScanResult | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // High-quality online source images of Indian monuments for travelers to test instantly in AI Studio!
  const sampleMonuments = [
    {
      name: "Taj Mahal (Agra)",
      imageUrl: "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&q=80&w=400",
      id: "taj-mahal"
    },
    {
      name: "Hawa Mahal (Jaipur)",
      imageUrl: "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&q=80&w=400",
      id: "hawa-mahal"
    },
    {
      name: "Meenakshi Temple (Madurai)",
      imageUrl: "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&q=80&w=400",
      id: "meenakshi-temple"
    }
  ];

  // Helper convert URL to base64
  const handleSelectSample = async (imageUrl: string) => {
    try {
      setIsScanning(true);
      setScanError(null);
      setScanResult(null);
      setPhotoBase64(imageUrl);

      // Loading steps simulation
      setScanSteps("Downloading sample monument pixels...");
      const proxyUrl = `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`;
      const response = await fetch(proxyUrl);
      const blob = await response.blob();
      
      setScanSteps("Encoding photo structure to Base64...");
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => {
        const base64data = reader.result as string;
        sendToGeminiScanner(base64data, imageUrl);
      };
    } catch (e: any) {
      setIsScanning(false);
      setScanError("Failed to fetch sample image data. Please upload your own image instead.");
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChangeFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setScanError("Please select/upload a valid image file.");
      return;
    }

    setScanError(null);
    setScanResult(null);
    setIsScanning(true);
    setScanSteps("Reading uploaded photo canvas...");

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      const base64data = reader.result as string;
      setPhotoBase64(base64data);
      sendToGeminiScanner(base64data);
    };
    reader.onerror = () => {
      setIsScanning(false);
      setScanError("Failed to read image canvas. Try with other format/file.");
    };
  };

  const handleFallbackToWikipedia = (destId: string) => {
    const dest = indianDestinations.find(d => d.id === destId);
    if (dest) {
      setScanResult({
        monumentName: dest.name,
        confidence: 0.99,
        location: dest.city,
        state: dest.state,
        historySummary: dest.wikipediaSummary || dest.history || dest.description,
        interestingFact: dest.highlights[0] || "Statically loaded verified monument information.",
        matchingDestinationId: dest.id,
        wikipediaUrl: dest.wikipediaUrl,
        wikipediaSummary: dest.wikipediaSummary,
        isFallbackInfo: true
      });
      setScanError(null);
    }
  };

  const sendToGeminiScanner = async (imageB64: string, sampleUrl?: string) => {
    try {
      setScanSteps("Uploading image telemetry to Gemini server...");
      setTimeout(() => setScanSteps("Analyzing architectural contours and shapes..."), 850);
      setTimeout(() => setScanSteps("Cross-matching historical Indology records..."), 1700);
      setTimeout(() => setScanSteps("Synthesizing detailed landmark histories..."), 2500);

      const response = await fetch("/api/monument-identifier", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageB64 })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to scan monument.");
      }

      const scanData: MonumentScanResult = await response.json();

      // Auto-enrich Wikipedia details if it matches any preloaded database ID
      if (scanData.matchingDestinationId) {
        const matched = indianDestinations.find(d => d.id === scanData.matchingDestinationId);
        if (matched) {
          scanData.wikipediaUrl = matched.wikipediaUrl;
          scanData.wikipediaSummary = matched.wikipediaSummary;
        }
      } else {
        // Fallback name matching
        const normalizedName = scanData.monumentName.toLowerCase();
        const matchedByName = indianDestinations.find(d => 
          normalizedName.includes(d.name.toLowerCase()) || 
          d.name.toLowerCase().includes(normalizedName)
        );
        if (matchedByName) {
          scanData.matchingDestinationId = matchedByName.id;
          scanData.wikipediaUrl = matchedByName.wikipediaUrl;
          scanData.wikipediaSummary = matchedByName.wikipediaSummary;
        }
      }

      setScanResult(scanData);
      setIsScanning(false);
    } catch (err: any) {
      console.error("Scanning glitch captured. Fetching Wikipedia database fallback:", err);

      // Intelligent Automatic Wikipedia Fallback for pre-loaded Demo Samples
      const lookupUrl = sampleUrl || photoBase64;
      const sampleMatch = sampleMonuments.find(sm => sm.imageUrl === lookupUrl);
      if (sampleMatch) {
        const fallbackDest = indianDestinations.find(d => d.id === sampleMatch.id);
        if (fallbackDest) {
          setScanResult({
            monumentName: fallbackDest.name,
            confidence: 1.0,
            location: fallbackDest.city,
            state: fallbackDest.state,
            historySummary: fallbackDest.wikipediaSummary || fallbackDest.history,
            interestingFact: fallbackDest.highlights[0] || "This is one of India's preeminent cultural gems.",
            matchingDestinationId: fallbackDest.id,
            wikipediaUrl: fallbackDest.wikipediaUrl,
            wikipediaSummary: fallbackDest.wikipediaSummary,
            isFallbackInfo: true
          });
          setIsScanning(false);
          return;
        }
      }

      setScanError(err?.message || "Failed to scan the photo using Gemini AI.");
      setIsScanning(false);
    }
  };

  const handleResetScanner = () => {
    setPhotoBase64(null);
    setScanResult(null);
    setScanError(null);
  };

  return (
    <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-xl overflow-hidden p-6 animate-fadeIn" id="monument-ai-scanner">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <span className="text-[#d4af37] text-xs font-bold tracking-widest font-mono uppercase bg-white/5 border border-[#d4af37]/25 px-3 py-1.5 rounded-full inline-block mb-1.5">
            AI Recognition Engine
          </span>
          <h2 className="text-2xl font-bold font-serif text-white flex items-center gap-2">
            <Camera className="w-6 h-6 text-[#d4af37]" />
            Monument Photo Identifier
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Upload Dashboard Area */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-white/50 leading-relaxed mb-4">
              Upload any photo of a structure, shrine, fort, or landscape in India. Our server-side Gemini AI model will identify it, calculate confidence, compile its history, and pair it with virtual tours instantly.
            </p>

            {/* Standard Drag & Drop File Upload Trigger Box */}
            {!photoBase64 ? (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[220px] ${
                  dragActive
                    ? "border-[#d4af37] bg-[#d4af37]/5"
                    : "border-white/10 bg-[#080808] hover:border-[#d4af37]/30 hover:bg-white/5"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-[#d4af37]/10 flex items-center justify-center text-[#d4af37] mb-3 animate-bounce">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-xs font-bold text-white/85">Drag & drop monument photo here</div>
                <p className="text-[10px] text-white/40 mt-1 font-mono">Supports PNG, JPG, WebP up to 10MB</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="text-xs text-black bg-[#d4af37] font-semibold mt-4 px-3 py-1.5 rounded-lg hover:bg-[#bfa032] transition-colors"
                >
                  Select file locally
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleChangeFile}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            ) : (
              // Active Photo selected preview frame
              <div className="relative aspect-square sm:aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-white/10 shadow-sm group">
                <img
                  src={photoBase64}
                  alt="Scanned Target Monument"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                
                {/* Image processing overlay */}
                {isScanning && (
                  <div className="absolute inset-0 bg-black/85 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-4">
                    <Loader2 className="w-8 h-8 text-[#d4af37] animate-spin mb-3" />
                    <div className="text-xs font-mono font-medium tracking-wide animate-pulse text-[#d4af37]">
                      {scanSteps}
                    </div>
                  </div>
                )}

                {/* Reset button inside target photo */}
                {!isScanning && (
                  <button
                    onClick={handleResetScanner}
                    className="absolute top-3 right-3 bg-black/85 hover:bg-black text-[#d4af37] p-2 text-xs rounded-xl flex items-center gap-1.5 transition-all border border-[#d4af37]/25 hover:scale-105 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Core Reset
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Quick interactive tester samples block */}
          {!photoBase64 && (
            <div className="mt-6 border-t border-white/10 pt-5">
              <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block mb-3">
                No photo on hand? Take a Quick Sample Demo Scan
              </span>
              <div className="grid grid-cols-3 gap-2">
                {sampleMonuments.map((mon) => (
                  <button
                    key={mon.id}
                    onClick={() => handleSelectSample(mon.imageUrl)}
                    className="group border border-white/5 bg-[#111111]/40 hover:bg-white/5 hover:border-[#d4af37]/45 rounded-xl p-1 text-left transition-all hover:shadow-sm"
                  >
                    <SafeImage
                      src={mon.imageUrl}
                      alt={mon.name}
                      className="w-full h-16 object-cover rounded-lg mb-1.5"
                    />
                    <div className="text-[9px] text-white/50 font-bold truncate px-1 uppercase tracking-tight font-mono group-hover:text-[#d4af37]">
                      {mon.name}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Details/Results Display Pane */}
        <div className="lg:col-span-7">
          {scanResult ? (
            <div className="bg-[#080808] rounded-2xl p-6 border border-white/10 flex flex-col justify-between h-full animate-fadeIn shadow-2xl">
              <div>
                {/* Result header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/5 pb-4 mb-5">
                  <div>
                    <span className={`text-[10px] font-bold font-mono tracking-widest uppercase block mb-1 ${scanResult.isFallbackInfo ? 'text-amber-500' : 'text-[#d4af37]'}`}>
                      {scanResult.isFallbackInfo ? '⚠️ Wikipedia Offline Fallback' : 'Target Recognition Success'}
                    </span>
                    <h3 className="text-xl font-bold font-serif text-white">
                      {scanResult.monumentName}
                    </h3>
                  </div>

                  {/* Confidence Score / Source Gauge */}
                  <div className="bg-[#111111] border border-white/5 px-4 py-2 rounded-xl text-center shrink-0">
                    <div className="text-[9px] font-bold text-white/40 uppercase tracking-widest mb-0.5 font-mono">
                      {scanResult.isFallbackInfo ? 'Data Source' : 'AI Match Confidence'}
                    </div>
                    <div className="text-sm font-extrabold text-[#d4af37] font-mono">
                      {scanResult.isFallbackInfo ? 'Wikipedia DB' : `${(scanResult.confidence * 100).toFixed(0)}%`}
                    </div>
                  </div>
                </div>

                {/* Geological matching tag alerts */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="px-3 py-1.5 rounded-lg bg-[#111111] border border-white/5 text-xs font-semibold text-white/90 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-red-500" />
                    State: {scanResult.state}
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-[#111111] border border-white/5 text-xs font-semibold text-white/90 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#d4af37]" />
                    City/Area: {scanResult.location}
                  </span>
                </div>

                {/* History summary information */}
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-1.5 font-mono">
                      Architectural & Historic Legacy
                    </h4>
                    <p className="text-xs text-white/85 leading-relaxed font-sans bg-[#111111]/40 border border-white/5 p-3 rounded-xl shadow-inner">
                      {scanResult.historySummary}
                    </p>
                  </div>

                  {/* Mysterious intriguing Fact */}
                  <div>
                    <h4 className="text-xs font-bold text-[#d4af37] uppercase tracking-wider mb-1.5 font-mono flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-orange-400" />
                      Did You Know? (Fascinating Fact)
                    </h4>
                    <p className="text-xs text-[#d4af37]/90 leading-relaxed italic bg-[#d4af37]/5 p-3 rounded-xl border border-[#d4af37]/20">
                      "{scanResult.interestingFact}"
                    </p>
                  </div>

                  {/* Wikipedia link section */}
                  {scanResult.wikipediaUrl && (
                    <div className="mt-4 p-3.5 bg-white/[0.03] border border-white/5 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
                      <div className="flex items-start gap-2.5 text-white/80">
                        <BookOpen className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold text-white text-xs block">Encyclopedia Integration</span>
                          <span className="text-[11px] text-white/60 leading-relaxed block">
                            {scanResult.wikipediaSummary || "Wikipedia article summary matched with this cultural landmark is ready."}
                          </span>
                        </div>
                      </div>
                      <a
                        href={scanResult.wikipediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-[#d4af37] text-[10.5px] font-bold uppercase tracking-wider rounded-lg transition-colors inline-flex items-center gap-1 shrink-0 self-end sm:self-center"
                      >
                        Read Wiki
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Action buttons directly linked to preloaded destination virtual tour */}
              {scanResult.matchingDestinationId ? (
                <div className="mt-6 border-t border-white/5 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs text-white/40 text-center sm:text-left">
                    🎉 Matches preloaded virtual Spot destination files!
                  </span>
                  <button
                    onClick={() => onMatchDestination(scanResult.matchingDestinationId!)}
                    className="w-full sm:w-auto px-5 py-2.5 bg-[#d4af37] hover:bg-[#bfa032] text-black font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-md shadow-[#d4af37]/10 transition-all hover:scale-[1.01]"
                  >
                    Launch Interactive Virtual Tour
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="mt-6 border-t border-white/5 pt-4 flex items-center gap-2 text-xs text-white/50 bg-white/5 p-3 rounded-xl border border-dashed border-white/5">
                  <Compass className="w-4 h-4 text-[#d4af37] shrink-0 animate-spin" style={{ animationDuration: "12s" }} />
                  <span>Monument analyzed successfully. Browse the pre-loaded guides to experience text-to-speech tours.</span>
                </div>
              )}
            </div>
          ) : isScanning ? (
            // Scanning progress skeleton card
            <div className="bg-[#080808] rounded-2xl p-8 border border-white/10 border-dashed text-center flex flex-col justify-center items-center min-h-[300px]">
              <Loader2 className="w-8 h-8 text-[#d4af37] animate-spin mb-4" />
              <div className="text-sm font-semibold text-white/80 animate-pulse font-serif">{scanSteps}</div>
              <p className="text-[11px] text-white/40 mt-2 max-w-sm">
                Gemini Multi-modal vision system is studying colors, geometric facades, architectural structures, and local markers inside India.
              </p>
            </div>
          ) : scanError ? (
            // Scanning error message with Wikipedia Fallback Directory
            <div className="bg-red-950/20 rounded-2xl p-6 border border-red-500/20 flex flex-col gap-4 justify-between min-h-[300px]">
              <div>
                <div className="flex items-center gap-2 text-red-300 font-bold text-sm mb-2">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                  Scanner Service Offline
                </div>
                <p className="text-xs text-red-200 leading-relaxed font-mono bg-[#111111]/80 p-3 rounded-xl border border-white/5 shadow-inner">
                  {scanError}
                </p>
                <div className="text-[11px] text-[#d4af37]/70 mt-2 font-sans">
                  The remote Gemini service is currently inaccessible. However, our offline Wikipedia directory is completely operation-ready!
                </div>
              </div>

              {/* Emergency Wikipedia Fallback Directory Widget */}
              <div className="mt-2 border-t border-white/10 pt-4">
                <span className="text-[10px] font-bold font-mono text-[#d4af37] uppercase tracking-widest block mb-1.5">
                  Emergency Offline Library (Active Fallback)
                </span>
                <p className="text-[11px] text-white/60 mb-3">
                  Select your intended target monument to bypass the AI glitch and instantly load its verified history, statistics, and interactive virtual tour:
                </p>
                <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1 text-left">
                  {indianDestinations.map((dest) => (
                    <button
                      key={dest.id}
                      onClick={() => handleFallbackToWikipedia(dest.id)}
                      className="px-2.5 py-2 bg-white/5 hover:bg-white/10 text-white/90 text-xs border border-white/5 rounded-xl active:scale-95 transition-all text-left truncate hover:border-[#d4af37]/40 flex items-center gap-1.5 focus:outline-none"
                    >
                      <span className="text-[#d4af37]">📍</span>
                      {dest.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            // Empty waiting state
            <div className="bg-[#080808] rounded-2xl p-8 border border-dashed border-white/10 text-center flex flex-col justify-center items-center h-full min-h-[340px]">
              <div className="w-14 h-14 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/20 mb-4">
                <Layers className="w-6 h-6 text-[#d4af37]/60" />
              </div>
              <h4 className="text-sm font-bold text-white/60 font-serif">Scan Summary Ledger</h4>
              <p className="text-xs text-white/40 mt-2 max-w-xs leading-relaxed">
                No active scan analyzed. Select a file locally, snap a photopad, or try our instant sample monuments above to trigger the scanner.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
