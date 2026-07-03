/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { Destination, VirtualSpot } from "../types";
import SafeImage from "./SafeImage";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Waves
} from "lucide-react";

interface VirtualTourProps {
  destination: Destination;
}

export default function VirtualTour({ destination }: VirtualTourProps) {
  const [activeSpotIndex, setActiveSpotIndex] = useState<number>(0);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);
  const [ambientSound, setAmbientSound] = useState<string>("None");

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const activeSpot: VirtualSpot = destination.virtualSpots[activeSpotIndex] || destination.virtualSpots[0];

  // Ref structures to support procedural ambient audio synthesis
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const ambientSourceRefs = useRef<{
    oscillators: OscillatorNode[];
    gains: GainNode[];
    intervals: any[];
    buffers: AudioBufferSourceNode[];
  }>({ oscillators: [], gains: [], intervals: [], buffers: [] });

  const stopAmbientSfx = () => {
    // Clear scheduled intervals
    ambientSourceRefs.current.intervals.forEach((int) => clearInterval(int));
    ambientSourceRefs.current.intervals = [];

    // Stop active oscillators securely
    ambientSourceRefs.current.oscillators.forEach((osc) => {
      try {
        osc.stop();
      } catch (e) {}
    });
    ambientSourceRefs.current.oscillators = [];

    // Stop white noise buffers securely
    ambientSourceRefs.current.buffers.forEach((src) => {
      try {
        src.stop();
      } catch (e) {}
    });
    ambientSourceRefs.current.buffers = [];

    ambientSourceRefs.current.gains = [];
  };

  const initAudioCtx = () => {
    try {
      if (!audioCtxRef.current && typeof window !== "undefined") {
        const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtxClass) {
          const ctx = new AudioCtxClass();
          audioCtxRef.current = ctx;

          const masterGain = ctx.createGain();
          masterGain.gain.value = isAudioMuted ? 0 : 0.6;
          masterGain.connect(ctx.destination);
          masterGainRef.current = masterGain;
        }
      }
      if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume().catch(() => {});
      }
    } catch (e) {
      console.warn("AudioContext initialization or resume blocked/not supported in this environment:", e);
    }
  };

  useEffect(() => {
    // Check if SpeechSynthesis is supported
    if (typeof window !== "undefined" && window.speechSynthesis) {
      synthRef.current = window.speechSynthesis;
    }

    return () => {
      stopSpeech();
      stopAmbientSfx();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Master volume and mute synchronizer
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setValueAtTime(
        isAudioMuted ? 0 : 0.6,
        audioCtxRef.current.currentTime
      );
    }
  }, [isAudioMuted]);

  // Synchronize background procedural sound synthesis with selected atmosphere
  useEffect(() => {
    if (ambientSound === "None") {
      stopAmbientSfx();
      return;
    }

    try {
      initAudioCtx();
      if (!audioCtxRef.current || !masterGainRef.current) return;

      // stop prior background ambiance gracefully
      stopAmbientSfx();

      const ctx = audioCtxRef.current;
      const dest = masterGainRef.current;

      if (ambientSound === "River Birds") {
        // 1. Procedural soft flowing water generator via white noise + slow lowpass LFO
        try {
          const bufferSize = 2 * ctx.sampleRate;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
          }

          const whiteNoise = ctx.createBufferSource();
          whiteNoise.buffer = noiseBuffer;
          whiteNoise.loop = true;

          const noiseFilter = ctx.createBiquadFilter();
          noiseFilter.type = "lowpass";
          noiseFilter.frequency.value = 260; // warm river murmur

          const waveLfo = ctx.createOscillator();
          waveLfo.frequency.value = 0.15; // 6.6s wave cycle
          
          const waveGain = ctx.createGain();
          waveGain.gain.value = 65; // swing frequency by 65 Hz

          const outputGain = ctx.createGain();
          outputGain.gain.value = 0.12;

          waveLfo.connect(waveGain);
          waveGain.connect(noiseFilter.frequency);

          whiteNoise.connect(noiseFilter);
          noiseFilter.connect(outputGain);
          outputGain.connect(dest);

          waveLfo.start();
          whiteNoise.start();

          ambientSourceRefs.current.oscillators.push(waveLfo);
          ambientSourceRefs.current.buffers.push(whiteNoise);
        } catch (err) {
          console.warn("Failed to initiate procedural water:", err);
        }

        // 2. Schedule natural random bird whistles patterns
        const triggerBirdWhistle = () => {
          try {
            if (!audioCtxRef.current || !masterGainRef.current || ambientSound !== "River Birds") return;
            const ac = audioCtxRef.current;
            const gd = masterGainRef.current;
            const now = ac.currentTime;

            const notesCount = Math.floor(Math.random() * 2) + 2; // 2 to 3 notes per tweet
            let delayOffset = 0;

            for (let i = 0; i < notesCount; i++) {
              const osc = ac.createOscillator();
              const gainNode = ac.createGain();
              osc.type = "sine";
              osc.connect(gainNode);
              gainNode.connect(gd);

              const startTime = now + delayOffset;
              const noteDuration = 0.08 + Math.random() * 0.05;

              // sweeping frequency starting high and going down to simulate natural morning birds
              osc.frequency.setValueAtTime(2800 + Math.random() * 800, startTime);
              osc.frequency.exponentialRampToValueAtTime(1400 + Math.random() * 300, startTime + noteDuration);

              gainNode.gain.setValueAtTime(0.0001, startTime);
              gainNode.gain.linearRampToValueAtTime(0.012, startTime + 0.015);
              gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + noteDuration);

              osc.start(startTime);
              osc.stop(startTime + noteDuration + 0.05);

              delayOffset += noteDuration + 0.07;
            }
          } catch (e) {
            console.warn("Bird whistle trigger failed:", e);
          }
        };

        triggerBirdWhistle();
        const intervalId = setInterval(triggerBirdWhistle, 5000);
        ambientSourceRefs.current.intervals.push(intervalId);

      } else if (ambientSound === "Traditional Flute") {
        // Procedural soothing indian flute notes sliding using Portamento scale
        const yamanScale = [293.66, 329.63, 369.99, 415.30, 440.00, 493.88, 554.37, 587.33]; // Yaman scale D

        const fluteOsc = ctx.createOscillator();
        fluteOsc.type = "triangle";

        const fluteFilter = ctx.createBiquadFilter();
        fluteFilter.type = "lowpass";
        fluteFilter.frequency.value = 800; // soft warm fluty texture

        const vibratoLfo = ctx.createOscillator();
        vibratoLfo.frequency.value = 5.4; // 5.4Hz subtle natural flutter
        const vibratoGain = ctx.createGain();
        vibratoGain.gain.value = 3.5;

        const fluteGain = ctx.createGain();
        fluteGain.gain.value = 0.035;

        vibratoLfo.connect(vibratoGain);
        vibratoGain.connect(fluteOsc.frequency);

        fluteOsc.connect(fluteFilter);
        fluteFilter.connect(fluteGain);
        fluteGain.connect(dest);

        fluteOsc.frequency.setValueAtTime(yamanScale[0], ctx.currentTime);
        vibratoLfo.start();
        fluteOsc.start();

        ambientSourceRefs.current.oscillators.push(vibratoLfo, fluteOsc);
        ambientSourceRefs.current.gains.push(fluteGain);

        // Play soothing slow meditative melodies with expressive volume breathings
        const playMelodyNote = () => {
          try {
            if (!audioCtxRef.current || ambientSound !== "Traditional Flute") return;
            const ac = audioCtxRef.current;
            const targetFreq = yamanScale[Math.floor(Math.random() * yamanScale.length)];
            const slideSec = 0.7 + Math.random() * 0.5;

            fluteOsc.frequency.setValueAtTime(fluteOsc.frequency.value, ac.currentTime);
            fluteOsc.frequency.exponentialRampToValueAtTime(targetFreq, ac.currentTime + slideSec);

            fluteGain.gain.setValueAtTime(fluteGain.gain.value, ac.currentTime);
            fluteGain.gain.linearRampToValueAtTime(0.045 + Math.random() * 0.02, ac.currentTime + 0.35);
            fluteGain.gain.exponentialRampToValueAtTime(0.018, ac.currentTime + 2.3);
          } catch (e) {
            console.warn("Melody note play failed:", e);
          }
        };

        playMelodyNote();
        const intervalId = setInterval(playMelodyNote, 2500);
        ambientSourceRefs.current.intervals.push(intervalId);

      } else if (ambientSound === "Spiritual Chants") {
        // Procedural sacred vibrations: detuned low chants resonance + periodic gongs of temple bells
        const lowDrone1 = ctx.createOscillator();
        const lowDrone2 = ctx.createOscillator();
        const droneGain = ctx.createGain();
        const droneFilter = ctx.createBiquadFilter();

        lowDrone1.type = "sawtooth";
        lowDrone1.frequency.value = 65.41; // Deep monastic vibration (C2)
        lowDrone2.type = "triangle";
        lowDrone2.frequency.value = 65.85; // phase-modulated detune warming

        droneFilter.type = "lowpass";
        droneFilter.frequency.value = 105; // keep it deeply filtered rumble

        droneGain.gain.value = 0.28;

        lowDrone1.connect(droneFilter);
        lowDrone2.connect(droneFilter);
        droneFilter.connect(droneGain);
        droneGain.connect(dest);

        lowDrone1.start();
        lowDrone2.start();

        ambientSourceRefs.current.oscillators.push(lowDrone1, lowDrone2);
        ambientSourceRefs.current.gains.push(droneGain);

        // Program temple bell dongs triggered occasionally
        const triggerTempleBell = () => {
          try {
            if (!audioCtxRef.current || !masterGainRef.current || ambientSound !== "Spiritual Chants") return;
            const ac = audioCtxRef.current;
            const gd = masterGainRef.current;

            const fundamental = 230 + Math.random() * 200; // bell fundamental tune pitch
            const spectralRatios = [1.0, 1.48, 2.0, 2.68, 3.14];
            const spectralGains = [0.024, 0.015, 0.01, 0.004, 0.002];
            const bellTime = ac.currentTime;

            spectralRatios.forEach((ratio, idx) => {
              const partOsc = ac.createOscillator();
              const partGain = ac.createGain();

              partOsc.type = "sine";
              partOsc.frequency.value = fundamental * ratio;

              partOsc.connect(partGain);
              partGain.connect(gd);

              partGain.gain.setValueAtTime(0.0001, bellTime);
              partGain.gain.linearRampToValueAtTime(spectralGains[idx], bellTime + 0.02);
              
              const ringDecay = 4.2 / (ratio * 0.7);
              partGain.gain.exponentialRampToValueAtTime(0.0001, bellTime + ringDecay);

              partOsc.start(bellTime);
              partOsc.stop(bellTime + ringDecay + 0.1);
            });
          } catch (e) {
            console.warn("Temple bell trigger failed:", e);
          }
        };

        triggerTempleBell();
        const intervalId = setInterval(triggerTempleBell, 6500);
        ambientSourceRefs.current.intervals.push(intervalId);
      }
    } catch (e) {
      console.warn("Background ambient sound generator failed setup:", e);
    }
  }, [ambientSound]);

  // Whenever the active destination or spot changes, reset speech
  useEffect(() => {
    stopSpeech();
    setActiveSpotIndex(0);
  }, [destination]);

  const stopSpeech = () => {
    try {
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    } catch (e) {
      console.warn("Speech synthesis cancel failed:", e);
    }
    setIsPlayingAudio(false);
  };

  const handleTogglePlay = () => {
    if (!synthRef.current) {
      // Fallback toggling for environments without speech engine
      setIsPlayingAudio(!isPlayingAudio);
      return;
    }

    try {
      if (isPlayingAudio) {
        synthRef.current.pause();
        setIsPlayingAudio(false);
      } else {
        if (synthRef.current.paused) {
          synthRef.current.resume();
          setIsPlayingAudio(true);
        } else {
          synthRef.current.cancel();
          
          // Setup new speech synthesis
          const utterance = new SpeechSynthesisUtterance(activeSpot.narrationText);
          utterance.rate = speechRate;
          utterance.volume = isAudioMuted ? 0 : 0.85;
          
          // Find English voice, preferably clean
          const voices = synthRef.current.getVoices();
          const fallbackVoice = voices.find(v => v.lang.includes("en-IN") || v.lang.includes("en-US"));
          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
          }

          utterance.onend = () => {
            setIsPlayingAudio(false);
          };

          utterance.onerror = () => {
            setIsPlayingAudio(false);
          };

          utteranceRef.current = utterance;
          synthRef.current.speak(utterance);
          setIsPlayingAudio(true);
        }
      }
    } catch (e) {
      console.warn("Speech synthesis interaction failed:", e);
      // Fallback to purely visual state toggle
      setIsPlayingAudio(!isPlayingAudio);
    }
  };

  const changeRate = (rate: number) => {
    setSpeechRate(rate);
    if (isPlayingAudio && synthRef.current) {
      stopSpeech();
      // Restart with new rate instantly
      setTimeout(() => {
        try {
          if (!synthRef.current) return;
          const utterance = new SpeechSynthesisUtterance(activeSpot.narrationText);
          utterance.rate = rate;
          utterance.volume = isAudioMuted ? 0 : 0.85;
          const voices = synthRef.current.getVoices();
          const fallbackVoice = voices.find(v => v.lang.includes("en-IN") || v.lang.includes("en-US"));
          if (fallbackVoice) {
            utterance.voice = fallbackVoice;
          }
          utterance.onend = () => setIsPlayingAudio(false);
          utterance.onerror = () => setIsPlayingAudio(false);
          utteranceRef.current = utterance;
          synthRef.current.speak(utterance);
          setIsPlayingAudio(true);
        } catch (e) {
          console.warn("Speech synthesis speed rate change failed:", e);
        }
      }, 100);
    }
  };

  const toggleMute = () => {
    setIsAudioMuted(!isAudioMuted);
    if (synthRef.current) {
      if (synthRef.current.speaking) {
        // Adjust volume on current track
        const curr = synthRef.current;
        // Simple cancel and recreate
        curr.cancel();
        setTimeout(() => {
          const u = new SpeechSynthesisUtterance(activeSpot.narrationText);
          u.rate = speechRate;
          u.volume = !isAudioMuted ? 0 : 0.85; // reversed due to state update latency
          const voices = curr.getVoices();
          const fallbackVoice = voices.find(v => v.lang.includes("en-IN") || v.lang.includes("en-US"));
          if (fallbackVoice) u.voice = fallbackVoice;
          u.onend = () => setIsPlayingAudio(false);
          u.onerror = () => setIsPlayingAudio(false);
          utteranceRef.current = u;
          curr.speak(u);
          setIsPlayingAudio(true);
        }, 80);
      }
    }
  };

  const handleNextSpot = () => {
    if (activeSpotIndex < destination.virtualSpots.length - 1) {
      setActiveSpotIndex(prev => prev + 1);
    } else {
      setActiveSpotIndex(0); // wrap
    }
  };

  const handlePrevSpot = () => {
    if (activeSpotIndex > 0) {
      setActiveSpotIndex(prev => prev - 1);
    } else {
      setActiveSpotIndex(destination.virtualSpots.length - 1); // wrap
    }
  };

  const ambientAtmospheres = [
    { name: "None", desc: "Pure narration only" },
    { name: "River Birds", desc: "Whistles of gulls and warm rivers", sfx: "🌊🐦" },
    { name: "Traditional Flute", desc: "Soothing bansuri in background", sfx: "🪈✨" },
    { name: "Spiritual Chants", desc: "Aura of temple bells & prayers", sfx: "📿🔔" }
  ];

  return (
    <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-xl overflow-hidden p-6 animate-fadeIn" id="virtual-tour-module">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <span className="text-[#d4af37] text-xs font-bold tracking-widest font-mono uppercase bg-white/5 border border-[#d4af37]/25 px-3 py-1.5 rounded-full inline-block mb-1.5">
            Immersive Virtual Tour Mode
          </span>
          <h2 className="text-2xl font-bold font-serif text-white flex items-center gap-2">
            <Headphones className="w-5 h-5 text-[#d4af37] shrink-0" />
            Explore {destination.name}
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-white/5 p-1.5 rounded-xl border border-white/5">
          {destination.virtualSpots.map((spot, i) => (
            <button
              key={spot.id}
              onClick={() => {
                setActiveSpotIndex(i);
                stopSpeech();
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                activeSpotIndex === i
                  ? "bg-[#d4af37] text-black shadow-md font-semibold"
                  : "text-white/60 hover:bg-white/5 hover:text-white"
              }`}
            >
              Spot {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Spot Panoramic View Card */}
        <div className="lg:col-span-7 relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-square bg-black rounded-2xl overflow-hidden shadow-lg border border-white/10 group">
          <SafeImage
            src={activeSpot.imageUrl || destination.mainImage}
            alt={activeSpot.name}
            className="w-full h-full object-cover transition-transform duration-1000 scale-100 group-hover:scale-105"
            iconType="camera"
          />
          {/* Panoramic wide-angle backdrop gradient */}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent p-6 flex flex-col justify-end">
            <span className="text-[#d4af37] text-[10px] font-bold font-mono uppercase tracking-wider bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-md mb-2 w-max border border-white/10">
              Location Hotspot {activeSpotIndex + 1} of {destination.virtualSpots.length}
            </span>
            <h3 className="text-lg font-bold font-serif text-white">{activeSpot.name}</h3>
            <p className="text-xs text-white/85 mt-1.5 line-clamp-2 md:line-clamp-none">
              {activeSpot.description}
            </p>
          </div>

          {/* Interactive virtual hotspot overlay indicators */}
          <div
            className="absolute rounded-full w-10 h-10 bg-[#d4af37]/30 border-2 border-[#d4af37] flex items-center justify-center cursor-pointer hover:bg-[#d4af37]/50 hover:scale-110 active:scale-95 transition-all animate-pulse z-10 shadow-lg shadow-[#d4af37]/30"
            style={{
              left: `${activeSpot.coords.x}%`,
              top: `${activeSpot.coords.y}%`
            }}
          >
            <div className="w-4 h-4 rounded-full bg-[#d4af37] flex items-center justify-center text-[10px] text-black font-bold font-mono">
              i
            </div>
            {/* Custom info highlight popup inside canvas */}
            <div className="absolute left-[110%] bottom-0 transform scale-0 group-hover:scale-100 origin-left transition-transform bg-[#0a0a0a] border border-[#d4af37]/35 text-white text-[10px] p-2.5 rounded-lg w-40 pointer-events-none line-clamp-3 z-30">
              {activeSpot.description}
            </div>
          </div>

          {/* Previous/Next On-Image Navigation Controls */}
          <div className="absolute inset-y-0 left-0 flex items-center pl-3">
            <button
              onClick={handlePrevSpot}
              className="w-9 h-9 rounded-full bg-black/80 backdrop-blur-sm text-[#d4af37] flex items-center justify-center hover:bg-[#070707] transition-all border border-white/10 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3">
            <button
              onClick={handleNextSpot}
              className="w-9 h-9 rounded-full bg-black/80 backdrop-blur-sm text-[#d4af37] flex items-center justify-center hover:bg-[#070707] transition-all border border-white/10 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Narrator Guideline & Sound Simulator Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div className="bg-[#080808] rounded-2xl p-5 border border-white/10 flex-1 flex flex-col justify-between">
            {/* Audio Synthesis Panel header */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                  <Waves className="w-3.5 h-3.5 text-[#d4af37]" />
                  Live Voice Guide Synthesis
                </span>
                <span className="text-white/40 text-xs font-mono">
                  Duration: {activeSpot.audioDuration}
                </span>
              </div>

              {/* Text-to-speech visualizer animated wave elements */}
              <div className="min-h-[140px] bg-[#111111] border border-white/5 rounded-xl p-4 flex flex-col justify-between mb-4 shadow-inner relative overflow-hidden">
                <p className="text-white/80 text-xs leading-relaxed italic pr-2 font-sans select-none border-l-2 border-[#d4af37] pl-3">
                  "{activeSpot.narrationText}"
                </p>

                {/* Animated Audio Equalizer Elements */}
                <div className="flex items-end gap-1 h-6 mt-4 justify-end">
                  {Array.from({ length: 15 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="w-1 bg-[#d4af37] rounded-full transition-all duration-300"
                      style={{
                        height: isPlayingAudio
                          ? `${Math.max(15, Math.floor(Math.random() * 100))}%`
                          : "3px",
                        animation: isPlayingAudio ? `float ${0.5 + Math.random()}s infinite alternate` : "none"
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Audio configuration items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                {/* Audio Master Play Button */}
                <button
                  onClick={handleTogglePlay}
                  className={`flex-1 py-3 px-4 rounded-xl font-medium text-xs flex items-center justify-center gap-2 shadow-sm transition-all focus:outline-none hover:scale-[1.01] active:scale-95 cursor-pointer ${
                    isPlayingAudio
                      ? "bg-[#d4af37]/25 text-[#d4af37] border border-[#d4af37]/40"
                      : "bg-[#d4af37] hover:bg-[#bfa032] text-black"
                  }`}
                >
                  {isPlayingAudio ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" /> Pause Guided Tour
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" /> Start Guided Audio
                    </>
                  )}
                </button>

                {/* Speech rate selection */}
                <div className="flex items-center gap-1.5 bg-[#111] border border-white/5 px-2 py-1.5 rounded-xl">
                  {([1, 1.25, 1.5] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => changeRate(r)}
                      className={`px-2 py-1 text-[10px] font-bold font-mono rounded-md transition-all ${
                        speechRate === r
                          ? "bg-[#d4af37]/20 text-[#d4af37]"
                          : "text-white/40 hover:text-white/80"
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>

                {/* Audio Mute selection */}
                <button
                  onClick={toggleMute}
                  className="w-10 h-10 outline-none rounded-xl bg-[#111] border border-white/5 flex items-center justify-center text-[#d4af37] hover:bg-white/5 transition-all shrink-0 hover:scale-105"
                >
                  {isAudioMuted ? <VolumeX className="w-4.5 h-4.5" /> : <Volume2 className="w-4.5 h-4.5" />}
                </button>
              </div>

              {/* Ambient Atmosphere selection inside travel guide */}
              <div className="border-t border-white/10 pt-4">
                <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block mb-2">
                  Select Companion Background Ambience
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {ambientAtmospheres.map((atm) => (
                    <button
                      key={atm.name}
                      onClick={() => {
                        initAudioCtx();
                        setAmbientSound(atm.name);
                      }}
                      className={`p-2 rounded-xl text-left border transition-all flex items-center gap-2 ${
                        ambientSound === atm.name
                          ? "bg-[#d4af37]/10 border-[#d4af37]/40 shadow-sm text-[#d4af37] font-semibold"
                          : "bg-white/5 border-white/5 hover:bg-white/10 text-white/60"
                      }`}
                    >
                      <span className="text-sm shrink-0">{atm.sfx || "🤫"}</span>
                      <div className="min-w-0">
                        <div className="text-[10px] truncate leading-tight font-medium">
                          {atm.name}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
