/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { indianDestinations } from "./data";
import { Destination, Review, ItineraryDay } from "./types";
import VirtualTour from "./components/VirtualTour";
import { collection, onSnapshot, doc, setDoc } from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import MonumentScanner from "./components/MonumentScanner";
import Dashboard from "./components/Dashboard";
import SafeImage from "./components/SafeImage";
import { motion, AnimatePresence } from "motion/react";
import {
  Compass,
  Camera,
  Briefcase,
  Search,
  SlidersHorizontal,
  Star,
  MapPin,
  Clock,
  Coins,
  Navigation,
  MessageSquare,
  ThumbsUp,
  Send,
  WifiOff,
  Sparkles,
  Heart,
  X,
  Upload,
  ArrowRight,
  Download
} from "lucide-react";

// Central Geodetic Coordinates Mapping for Tourism Landmarks
export function getDestinationCoords(dest: Destination): { lat: number; lng: number } {
  const coordsMap: Record<string, { lat: number; lng: number }> = {
    "taj-mahal": { lat: 27.1751, lng: 78.0421 },
    "agra-fort": { lat: 27.1798, lng: 78.0211 },
    "hawa-mahal": { lat: 26.9239, lng: 75.8267 },
    "city-palace-jaipur": { lat: 26.9312, lng: 75.8256 },
    "kerala-backwaters": { lat: 9.4981, lng: 76.3388 },
    "hampi-ruins": { lat: 15.3350, lng: 76.4600 },
    "golden-temple": { lat: 31.6200, lng: 74.8765 },
    "jallianwala-bagh": { lat: 31.6214, lng: 74.8812 },
    "meenakshi-temple": { lat: 9.9195, lng: 78.1193 },
    "gulmarg": { lat: 34.0484, lng: 74.3805 },
    "dal-lake": { lat: 34.1130, lng: 74.8700 },
    "sonamarg": { lat: 34.3015, lng: 75.2981 },
    "vaishno-devi": { lat: 33.0300, lng: 74.9410 },
    "amarnath-cave": { lat: 34.2156, lng: 75.5217 },
    "nigeen-lake": { lat: 34.1205, lng: 74.8475 },
    "shalimar-bagh": { lat: 34.1492, lng: 74.8732 },
    "nishat-bagh": { lat: 34.1245, lng: 74.8790 },
    "chashme-shahi": { lat: 34.1132, lng: 74.8695 },
    "pari-mahal": { lat: 34.0955, lng: 74.8785 },
    "hazratbal-shrine": { lat: 34.1211, lng: 74.8427 },
    "shankaracharya-temple": { lat: 34.0874, lng: 74.8450 },
    "gulmarg-gondola": { lat: 34.0504, lng: 74.3821 },
    "apharwat-peak": { lat: 34.0200, lng: 74.3350 },
    "st-marys-church": { lat: 34.0435, lng: 74.3862 },
    "maharani-temple": { lat: 34.0478, lng: 74.3828 },
    "gulmarg-golf-course": { lat: 34.0528, lng: 74.3885 },
    "betaab-valley": { lat: 34.0268, lng: 75.3537 },
    "aru-valley": { lat: 34.0881, lng: 75.2630 },
    "chandanwari": { lat: 34.0487, lng: 75.4384 },
    "lidder-river": { lat: 34.0150, lng: 75.3115 },
    "baisaran-valley": { lat: 34.0118, lng: 75.3370 },
    "thajiwas-glacier": { lat: 34.2980, lng: 75.3120 },
    "zoji-la-pass": { lat: 34.2785, lng: 75.4740 },
    "vishansar-lake": { lat: 34.4285, lng: 75.3400 },
    "krishansar-lake": { lat: 34.4330, lng: 75.3350 },
    "yusmarg": { lat: 33.8290, lng: 74.6710 },
    "doodhpathri": { lat: 33.8820, lng: 74.5910 },
    "aharbal": { lat: 33.6450, lng: 74.9010 },
    "verinag": { lat: 33.5410, lng: 75.2530 },
    "kokernag": { lat: 33.5850, lng: 75.3120 },
    "gurez-valley": { lat: 34.6390, lng: 74.8390 },
    "bangus-valley": { lat: 34.3680, lng: 74.1550 },
    "dachigam-national-park": { lat: 34.1350, lng: 74.9380 },
    "tulip-garden": { lat: 34.1240, lng: 74.8720 },
    "raghunath-temple": { lat: 32.7295, lng: 74.8640 },
    "bahu-fort": { lat: 32.7265, lng: 74.8872 },
    "bagh-e-bahu": { lat: 32.7240, lng: 74.8885 },
    "mubarak-mandi-palace": { lat: 32.7383, lng: 74.8722 },
    "amar-mahal-museum": { lat: 32.7538, lng: 74.8761 },
    "shiv-khori": { lat: 33.1550, lng: 74.4980 },
    "mansar-lake": { lat: 32.6985, lng: 75.1480 },
    "surinsar-lake": { lat: 32.7740, lng: 75.0440 },
    "bhadarwah-valley": { lat: 32.9774, lng: 75.7135 },
    "mantalai": { lat: 33.0125, lng: 75.4180 },
    "sanasar": { lat: 33.1512, lng: 75.2790 },
    "charar-e-sharif": { lat: 33.8610, lng: 74.8190 },
    "patnitop": { lat: 33.1540, lng: 75.3280 },
    "solang-valley": { lat: 32.3164, lng: 77.1587 },
    "rohtang-pass": { lat: 32.3716, lng: 77.2466 },
    "kasol": { lat: 32.0098, lng: 77.3150 },
    "tosh": { lat: 32.0125, lng: 77.4497 },
    "malana": { lat: 32.0620, lng: 77.2661 },
    "manikaran": { lat: 32.0275, lng: 77.3473 },
    "great-himalayan-national-park": { lat: 31.7485, lng: 77.5303 },
    "spiti-valley": { lat: 32.2461, lng: 78.0349 },
    "kaza": { lat: 32.2217, lng: 78.0772 },
    "key-monastery": { lat: 32.2905, lng: 78.0125 },
    "kibber": { lat: 32.3330, lng: 78.0118 },
    "chandratal-lake": { lat: 32.4822, lng: 77.6156 },
    "dhankar-monastery": { lat: 32.0913, lng: 78.2161 },
    "junagarh-fort": { lat: 28.0219, lng: 73.3130 },
    "karni-mata-temple": { lat: 27.7909, lng: 73.3409 },
    "sabarmati-ashram": { lat: 23.0605, lng: 72.5804 },
    "kankaria-lake": { lat: 23.0063, lng: 72.6026 },
    "sidi-saiyyed-mosque": { lat: 23.0269, lng: 72.5813 },
    "adalaj-stepwell": { lat: 23.1671, lng: 72.5800 },
    "statue-of-unity": { lat: 21.8380, lng: 73.7191 },
    "sardar-sarovar-dam": { lat: 21.8290, lng: 73.7481 },
    "somnath-temple": { lat: 20.8880, lng: 70.4012 },
    "triveni-sangam-prayagraj": { lat: 25.4284, lng: 81.8863 },
    "dwarkadhish-temple": { lat: 22.2442, lng: 68.9684 },
    "bet-dwarka": { lat: 22.4410, lng: 69.1350 },
    "rukmini-temple": { lat: 22.2530, lng: 68.9818 },
    "rann-of-kutch": { lat: 23.8000, lng: 69.8000 },
    "gir-national-park": { lat: 21.1243, lng: 70.8242 },
    "junagadh": { lat: 21.5222, lng: 70.4579 },
    "uparkot-fort": { lat: 21.5250, lng: 70.4600 },
    "girnar-hills": { lat: 21.5270, lng: 70.4900 },
    "aina-mahal": { lat: 23.2541, lng: 69.6672 },
    "prag-mahal": { lat: 23.2543, lng: 69.6675 },
    "laxmi-vilas-palace": { lat: 22.2932, lng: 73.1904 },
    "sayaji-gardens": { lat: 22.3114, lng: 73.1866 },
    "marine-national-park": { lat: 22.6133, lng: 70.0167 },
    "rani-ki-vav": { lat: 23.8583, lng: 72.1022 },
    "khajuraho-monuments": { lat: 24.8518, lng: 79.9213 },
    "sanchi-stupa": { lat: 23.4811, lng: 77.7397 },
    "gwalior-fort": { lat: 26.2307, lng: 78.1691 },
    "orchha": { lat: 25.3508, lng: 78.6433 },
    "mandu": { lat: 22.3421, lng: 75.3944 },
    "bhimbetka-rock-shelters": { lat: 22.9371, lng: 77.6126 },
    "udayagiri-caves": { lat: 23.5284, lng: 77.8207 },
    "raisen-fort": { lat: 23.3323, lng: 77.7850 },
    "chanderi": { lat: 24.4253, lng: 78.1362 },
    "asirgarh-fort": { lat: 21.4647, lng: 76.2917 },
    "kanha-national-park": { lat: 22.3344, lng: 80.6111 },
    "bandhavgarh-national-park": { lat: 23.6938, lng: 81.0264 },
    "pench-national-park": { lat: 21.6055, lng: 79.2559 },
    "satpura-national-park": { lat: 22.4645, lng: 78.1822 },
    "panna-national-park": { lat: 24.5422, lng: 80.0233 },
    "madhav-national-park": { lat: 25.4325, lng: 77.6833 },
    "sanjay-national-park": { lat: 24.1622, lng: 82.0233 },
    "kuno-national-park": { lat: 25.6122, lng: 77.4333 },
    "bhedaghat": { lat: 21.9936, lng: 79.8000 },
    "amarkantak": { lat: 22.6775, lng: 81.7583 },
    "patalkot": { lat: 22.2858, lng: 78.7317 },
    "mahakaleshwar-jyotirlinga": { lat: 23.1893, lng: 75.7601 },
    "omkareshwar-jyotirlinga": { lat: 22.2471, lng: 76.1554 },
    "harsiddhi-temple": { lat: 23.1818, lng: 75.7578 },
    "kal-bhairav-temple": { lat: 23.2163, lng: 75.7820 },
    "chausath-yogini-temple-mitawali": { lat: 26.4385, lng: 78.2435 },
    "pitambara-peeth": { lat: 25.6698, lng: 78.4552 },
    "chitrakote-falls": { lat: 19.1294, lng: 81.7645 },
    "tirathgarh-falls": { lat: 18.9119, lng: 81.8654 },
    "amrit-dhara-falls": { lat: 23.3350, lng: 82.3275 },
    "tamra-ghoomar-falls": { lat: 19.1417, lng: 81.7833 },
    "mandawa-waterfall": { lat: 19.1125, lng: 81.8211 },
    "kanger-valley-national-park": { lat: 18.9167, lng: 81.8667 },
    "indravati-national-park": { lat: 19.3333, lng: 80.2500 },
    "barnawapara-wildlife-sanctuary": { lat: 21.4081, lng: 82.4411 },
    "achanakmar-tiger-reserve": { lat: 22.4833, lng: 81.7667 },
    "guru-ghasidas-national-park": { lat: 23.6333, lng: 82.2000 },
    "sirpur": { lat: 21.3414, lng: 82.1794 },
    "bhoramdeo-temple": { lat: 22.1221, lng: 81.1611 },
    "ratanpur": { lat: 22.2811, lng: 82.1732 },
    "malanjkudum-caves": { lat: 20.1982, lng: 81.4285 },
    "rajim": { lat: 20.9639, lng: 81.8841 },
    "kutumsar-cave": { lat: 18.8667, lng: 81.8667 },
    "kailash-cave": { lat: 18.9167, lng: 81.8667 },
    "dandak-cave": { lat: 18.9333, lng: 81.8333 },
    "danteshwari-temple": { lat: 18.9000, lng: 81.3500 },
    "mahamaya-temple": { lat: 22.2811, lng: 82.1732 },
    "laxman-temple": { lat: 21.3414, lng: 82.1794 },
    "rajiv-lochan-temple": { lat: 20.9639, lng: 81.8841 },
    "kashi-vishwanath": { lat: 25.3109, lng: 83.0102 },
    "dashashwamedh-ghat": { lat: 25.3078, lng: 83.0101 },
    "assi-ghat": { lat: 25.2974, lng: 83.0076 },
    "sarnath": { lat: 25.3761, lng: 83.0227 },
    "ram-mandir": { lat: 26.7922, lng: 82.1998 },
    "hanuman-garhi": { lat: 26.7964, lng: 82.1994 },
    "kanak-bhawan": { lat: 26.7994, lng: 82.2016 },
    "allahabad-fort": { lat: 25.4287, lng: 81.8791 },
    "anand-bhavan": { lat: 25.4608, lng: 81.8596 },
    "mathura-janmabhoomi": { lat: 27.4947, lng: 77.6974 },
    "vrindavan": { lat: 27.5650, lng: 77.7011 },
    "banke-bihari": { lat: 27.5647, lng: 77.6963 },
    "prem-mandir": { lat: 27.5574, lng: 77.6826 },
    "govardhan-hill": { lat: 27.4996, lng: 77.4691 },
    "vindhyachal-temple": { lat: 25.1633, lng: 82.5228 },
    "naimisharanya": { lat: 27.3515, lng: 80.4851 }
  };

  if (coordsMap[dest.id]) {
    return coordsMap[dest.id];
  }

  // Fallback to city baseline values
  const city = (dest.city || "").trim().toLowerCase();
  let baseCoords = { lat: 28.6139, lng: 77.2090 }; // Delhi default

  if (city === "agra") baseCoords = { lat: 27.1751, lng: 78.0421 };
  else if (city === "jaipur") baseCoords = { lat: 26.9239, lng: 75.8267 };
  else if (city === "alappuzha" || city === "alleppey") baseCoords = { lat: 9.4981, lng: 76.3388 };
  else if (city === "hampi") baseCoords = { lat: 15.3350, lng: 76.4600 };
  else if (city === "amritsar") baseCoords = { lat: 31.6200, lng: 74.8765 };
  else if (city === "madurai") baseCoords = { lat: 9.9195, lng: 78.1193 };
  else if (city === "gulmarg") baseCoords = { lat: 34.0484, lng: 74.3805 };
  else if (city === "srinagar") baseCoords = { lat: 34.1130, lng: 74.8700 };
  else if (city === "ayodhya") baseCoords = { lat: 26.7980, lng: 82.1990 };
  else if (city === "prayagraj" || city === "allahabad") baseCoords = { lat: 25.4358, lng: 81.8463 };
  else if (city === "mathura") baseCoords = { lat: 27.4924, lng: 77.6737 };
  else if (city === "vrindavan") baseCoords = { lat: 27.5650, lng: 77.7011 };
  else if (city === "govardhan") baseCoords = { lat: 27.4996, lng: 77.4691 };
  else if (city === "mirzapur" || city === "vindhyachal") baseCoords = { lat: 25.1500, lng: 82.5800 };
  else if (city === "sitapur" || city === "naimisharanya") baseCoords = { lat: 27.3515, lng: 80.4851 };
  else if (city === "sonamarg") baseCoords = { lat: 34.3015, lng: 75.2981 };
  else if (city === "katra" || city === "vaishno devi") baseCoords = { lat: 33.0300, lng: 74.9410 };
  else if (city === "pahalgam") baseCoords = { lat: 34.0161, lng: 75.3150 };
  else if (city === "ahmedabad") baseCoords = { lat: 23.0225, lng: 72.5714 };
  else if (city === "gandhinagar") baseCoords = { lat: 23.2156, lng: 72.6369 };
  else if (city === "dwarka") baseCoords = { lat: 22.2442, lng: 68.9684 };
  else if (city === "kutch") baseCoords = { lat: 23.8000, lng: 69.8000 };
  else if (city === "sasan gir") baseCoords = { lat: 21.1243, lng: 70.8242 };
  else if (city === "junagadh") baseCoords = { lat: 21.5222, lng: 70.4579 };
  else if (city === "bhuj") baseCoords = { lat: 23.2420, lng: 69.6670 };
  else if (city === "vadodara") baseCoords = { lat: 22.3072, lng: 73.1812 };
  else if (city === "jamnagar") baseCoords = { lat: 22.4707, lng: 70.0577 };
  else if (city === "patan") baseCoords = { lat: 23.8493, lng: 72.1158 };
  else if (city === "khajuraho") baseCoords = { lat: 24.8518, lng: 79.9213 };
  else if (city === "sanchi") baseCoords = { lat: 23.4811, lng: 77.7397 };
  else if (city === "gwalior") baseCoords = { lat: 26.2307, lng: 78.1691 };
  else if (city === "orchha") baseCoords = { lat: 25.3508, lng: 78.6433 };
  else if (city === "mandu") baseCoords = { lat: 22.3421, lng: 75.3944 };
  else if (city === "bhimbetka") baseCoords = { lat: 22.9371, lng: 77.6126 };
  else if (city === "vidisha") baseCoords = { lat: 23.5284, lng: 77.8207 };
  else if (city === "raisen") baseCoords = { lat: 23.3323, lng: 77.7850 };
  else if (city === "chanderi") baseCoords = { lat: 24.4253, lng: 78.1362 };
  else if (city === "burhanpur") baseCoords = { lat: 21.4647, lng: 76.2917 };
  else if (city === "mandla") baseCoords = { lat: 22.3344, lng: 80.6111 };
  else if (city === "umaria") baseCoords = { lat: 23.6938, lng: 81.0264 };
  else if (city === "seoni") baseCoords = { lat: 21.6055, lng: 79.2559 };
  else if (city === "hoshangabad") baseCoords = { lat: 22.4645, lng: 78.1822 };
  else if (city === "panna") baseCoords = { lat: 24.5422, lng: 80.0233 };
  else if (city === "shivpuri") baseCoords = { lat: 25.4325, lng: 77.6833 };
  else if (city === "sidhi") baseCoords = { lat: 24.1622, lng: 82.0233 };
  else if (city === "sheopur") baseCoords = { lat: 25.6122, lng: 77.4333 };
  else if (city === "jabalpur") baseCoords = { lat: 23.1818, lng: 79.9864 };
  else if (city === "amarkantak") baseCoords = { lat: 22.6775, lng: 81.7583 };
  else if (city === "tamia") baseCoords = { lat: 22.3456, lng: 78.6789 };

  // For distinct places in the same city, avoid a distance of exactly 0.0 km by applying
  // a static and deterministic offset derived from the unique ID of the landmark document.
  if (dest.id) {
    let idHash = 0;
    for (let i = 0; i < dest.id.length; i++) {
      idHash = dest.id.charCodeAt(i) + ((idHash << 5) - idHash);
    }
    const offsetLat = ((Math.abs(idHash) % 15) + 5) / 1000; // between 0.005 and 0.020
    const offsetLng = (((Math.abs(idHash) >> 4) % 15) + 5) / 1000;
    return {
      lat: baseCoords.lat + (idHash % 2 === 0 ? offsetLat : -offsetLat),
      lng: baseCoords.lng + (idHash % 3 === 0 ? offsetLng : -offsetLng)
    };
  }

  return baseCoords;
}

export function getHaversineDistance(coordsA: { lat: number; lng: number }, coordsB: { lat: number; lng: number }): number {
  const R = 6371; // Earth radius in km
  const dLat = ((coordsB.lat - coordsA.lat) * Math.PI) / 180;
  const dLon = ((coordsB.lng - coordsA.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((coordsA.lat * Math.PI) / 180) *
      Math.cos((coordsB.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return parseFloat(distance.toFixed(1));
}

export function getNextClosestDestinationsInSameCity(currentDest: Destination, allDests: Destination[]): { destination: Destination; distance: number }[] {
  const currentCoords = getDestinationCoords(currentDest);
  const sameCityDests = allDests.filter(
    (d) => d.id !== currentDest.id && (d.city || "").trim().toLowerCase() === (currentDest.city || "").trim().toLowerCase()
  );

  return sameCityDests
    .map((d) => {
      const dCoords = getDestinationCoords(d);
      const dist = getHaversineDistance(currentCoords, dCoords);
      return { destination: d, distance: dist };
    })
    .sort((a, b) => a.distance - b.distance);
}

export default function App() {
  const [destinations, setDestinations] = useState<Destination[]>(() => {
    const savedCustom = localStorage.getItem("india_tourist_custom_destinations");
    if (savedCustom) {
      try {
        const parsed = JSON.parse(savedCustom) as Destination[];
        const hardcodedNames = new Set(indianDestinations.map((d) => d.name.toLowerCase().trim()));
        const hardcodedIds = new Set(indianDestinations.map((d) => d.id.toLowerCase().trim()));
        const cleanCustom = parsed.filter(
          (custom) => {
            const nameLower = custom.name.toLowerCase().trim();
            const idLower = custom.id.toLowerCase().trim();
            if (hardcodedNames.has(nameLower)) return false;
            if (hardcodedIds.has(idLower)) return false;
            if (
              nameLower.includes("kumbhalgarh") ||
              idLower.includes("kumbhalgarh") ||
              nameLower.includes("junagarh") ||
              idLower.includes("junagarh") ||
              nameLower.includes("karni") ||
              idLower.includes("karni") ||
              nameLower.includes("sabarmati") ||
              idLower.includes("sabarmati") ||
              nameLower.includes("kankaria") ||
              idLower.includes("kankaria") ||
              nameLower.includes("sidi") ||
              idLower.includes("sidi") ||
              nameLower.includes("adalaj") ||
              idLower.includes("adalaj") ||
              nameLower.includes("statue of unity") ||
              idLower.includes("statue-of-unity") ||
              nameLower.includes("sardar sarovar") ||
              idLower.includes("sardar-sarovar") ||
              nameLower.includes("somnath") ||
              idLower.includes("somnath") ||
              nameLower.includes("triveni") ||
              idLower.includes("triveni") ||
              nameLower.includes("dwarka") ||
              idLower.includes("dwarka") ||
              nameLower.includes("rukmini") ||
              idLower.includes("rukmini") ||
              nameLower.includes("kutch") ||
              idLower.includes("kutch") ||
              nameLower.includes("gir") ||
              idLower.includes("gir") ||
              nameLower.includes("junagadh") ||
              idLower.includes("junagadh") ||
              nameLower.includes("uparkot") ||
              idLower.includes("uparkot") ||
              nameLower.includes("girnar") ||
              idLower.includes("girnar") ||
              nameLower.includes("aina") ||
              idLower.includes("aina") ||
              nameLower.includes("prag") ||
              idLower.includes("prag") ||
              nameLower.includes("laxmi") ||
              idLower.includes("laxmi") ||
              nameLower.includes("sayaji") ||
              idLower.includes("sayaji") ||
              nameLower.includes("marine") ||
              idLower.includes("marine") ||
              nameLower.includes("vav") ||
              idLower.includes("vav") ||
              nameLower.includes("khajuraho") ||
              idLower.includes("khajuraho") ||
              nameLower.includes("sanchi") ||
              idLower.includes("sanchi") ||
              nameLower.includes("gwalior") ||
              idLower.includes("gwalior") ||
              nameLower.includes("orchha") ||
              idLower.includes("orchha") ||
              nameLower.includes("mandu") ||
              idLower.includes("mandu") ||
              nameLower.includes("bhimbetka") ||
              idLower.includes("bhimbetka") ||
              nameLower.includes("udayagiri") ||
              idLower.includes("udayagiri") ||
              nameLower.includes("raisen") ||
              idLower.includes("raisen") ||
              nameLower.includes("chanderi") ||
              idLower.includes("chanderi") ||
              nameLower.includes("asirgarh") ||
              idLower.includes("asirgarh") ||
              nameLower.includes("kanha") ||
              idLower.includes("kanha") ||
              nameLower.includes("bandhavgarh") ||
              idLower.includes("bandhavgarh") ||
              nameLower.includes("pench") ||
              idLower.includes("pench") ||
              nameLower.includes("satpura") ||
              idLower.includes("satpura") ||
              nameLower.includes("panna") ||
              idLower.includes("panna") ||
              nameLower.includes("madhav") ||
              idLower.includes("madhav") ||
              nameLower.includes("sanjay") ||
              idLower.includes("sanjay") ||
              nameLower.includes("kuno") ||
              idLower.includes("kuno") ||
              nameLower.includes("bhedaghat") ||
              idLower.includes("bhedaghat") ||
              nameLower.includes("amarkantak") ||
              idLower.includes("amarkantak") ||
              nameLower.includes("patalkot") ||
              idLower.includes("patalkot") ||
              nameLower.includes("mahakaleshwar") ||
              idLower.includes("mahakaleshwar") ||
              nameLower.includes("omkareshwar") ||
              idLower.includes("omkareshwar") ||
              nameLower.includes("harsiddhi") ||
              idLower.includes("harsiddhi") ||
              nameLower.includes("kal bhairav") ||
              idLower.includes("kal-bhairav") ||
              nameLower.includes("chausath yogini") ||
              idLower.includes("chausath-yogini") ||
              nameLower.includes("pitambara") ||
              idLower.includes("pitambara") ||
              nameLower.includes("chitrakote") ||
              idLower.includes("chitrakote") ||
              nameLower.includes("tirathgarh") ||
              idLower.includes("tirathgarh") ||
              nameLower.includes("amrit dhara") ||
              idLower.includes("amrit-dhara") ||
              nameLower.includes("tamra ghoomar") ||
              idLower.includes("tamra-ghoomar") ||
              nameLower.includes("mandawa") ||
              idLower.includes("mandawa") ||
              nameLower.includes("kanger valley") ||
              idLower.includes("kanger-valley") ||
              nameLower.includes("indravati") ||
              idLower.includes("indravati") ||
              nameLower.includes("barnawapara") ||
              idLower.includes("barnawapara") ||
              nameLower.includes("achanakmar") ||
              idLower.includes("achanakmar") ||
              nameLower.includes("guru ghasidas") ||
              idLower.includes("guru-ghasidas") ||
              nameLower.includes("sirpur") ||
              idLower.includes("sirpur") ||
              nameLower.includes("bhoramdeo") ||
              idLower.includes("bhoramdeo") ||
              nameLower.includes("ratanpur") ||
              idLower.includes("ratanpur") ||
              nameLower.includes("malanjkudum") ||
              idLower.includes("malanjkudum") ||
              nameLower.includes("rajim") ||
              idLower.includes("rajim") ||
              nameLower.includes("kutumsar") ||
              idLower.includes("kutumsar") ||
              nameLower.includes("kailash") ||
              idLower.includes("kailash") ||
              nameLower.includes("dandak") ||
              idLower.includes("dandak") ||
              nameLower.includes("danteshwari") ||
              idLower.includes("danteshwari") ||
              nameLower.includes("mahamaya") ||
              idLower.includes("mahamaya") ||
              nameLower.includes("laxman") ||
              idLower.includes("laxman") ||
              nameLower.includes("rajiv") ||
              idLower.includes("rajiv") ||
              nameLower.includes("kashi") ||
              idLower.includes("kashi") ||
              nameLower.includes("dashashwamedh") ||
              idLower.includes("dashashwamedh") ||
              nameLower.includes("assi") ||
              idLower.includes("assi") ||
              nameLower.includes("sarnath") ||
              idLower.includes("sarnath") ||
              nameLower.includes("ram mandir") ||
              idLower.includes("ram-mandir") ||
              nameLower.includes("hanuman") ||
              idLower.includes("hanuman") ||
              nameLower.includes("kanak") ||
              idLower.includes("kanak") ||
              nameLower.includes("allahabad") ||
              idLower.includes("allahabad") ||
              nameLower.includes("anand bh") ||
              idLower.includes("anand-bh") ||
              nameLower.includes("mathura") ||
              idLower.includes("mathura") ||
              nameLower.includes("vrindavan") ||
              idLower.includes("vrindavan") ||
              nameLower.includes("banke") ||
              idLower.includes("banke") ||
              nameLower.includes("prem") ||
              idLower.includes("prem") ||
              nameLower.includes("govardhan") ||
              idLower.includes("govardhan") ||
              nameLower.includes("vindhyachal") ||
              idLower.includes("vindhyachal") ||
              nameLower.includes("naimisharanya") ||
              idLower.includes("naimisharanya") ||
              nameLower.includes("fatehpur") ||
              idLower.includes("fatehpur") ||
              nameLower.includes("itimad") ||
              idLower.includes("itimad") ||
              nameLower.includes("mehtab") ||
              idLower.includes("mehtab") ||
              nameLower.includes("jhansi") ||
              idLower.includes("jhansi") ||
              nameLower.includes("chunar") ||
              idLower.includes("chunar") ||
              nameLower.includes("imambara") ||
              idLower.includes("imambara") ||
              nameLower.includes("rumi") ||
              idLower.includes("rumi") ||
              nameLower.includes("darwaza") ||
              idLower.includes("darwaza")
            ) {
              return false; // Force using default high-quality local static entries
            }
            if (
              nameLower.includes("gulmarg") ||
              nameLower.includes("dal lake") ||
              nameLower.includes("dal-lake") ||
              nameLower.includes("hampi") ||
              nameLower.includes("varanasi") ||
              nameLower.includes("kashmir") ||
              idLower.includes("gulmarg") ||
              idLower.includes("dal-lake") ||
              idLower.includes("dal_lake") ||
              idLower.includes("hampi") ||
              idLower.includes("varanasi")
            ) {
              return false;
            }
            return true;
          }
        );
        return [...indianDestinations, ...cleanCustom];
      } catch (e) {
        return indianDestinations;
      }
    }
    return indianDestinations;
  });
  const [selectedDest, setSelectedDest] = useState<Destination | null>(() => {
    const savedCustom = localStorage.getItem("india_tourist_custom_destinations");
    if (savedCustom) {
      try {
        const parsed = JSON.parse(savedCustom);
        if (parsed.length > 0) {
          return indianDestinations[0];
        }
      } catch (e) {}
    }
    return indianDestinations[0];
  });
  const [activeTab, setActiveTab] = useState<string>("explore");
  
  // Simulation Offline Mode global state
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [isFirestoreOffline, setIsFirestoreOffline] = useState<boolean>(false);

  // Place Creator panel states
  const [isAddingDest, setIsAddingDest] = useState<boolean>(false);
  const [newPlaceName, setNewPlaceName] = useState<string>("");
  const [newPlaceCity, setNewPlaceCity] = useState<string>("");
  const [newPlaceState, setNewPlaceState] = useState<string>("Rajasthan");
  const [newPlaceCategory, setNewPlaceCategory] = useState<"heritage" | "nature" | "spiritual" | "beach" | "adventure">("heritage");
  const [newPlaceDesc, setNewPlaceDesc] = useState<string>("");
  const [newPlaceHistory, setNewPlaceHistory] = useState<string>("");
  const [newPlacePhoto, setNewPlacePhoto] = useState<string | null>(null);
  const [newPlacePhotoFileName, setNewPlacePhotoFileName] = useState<string | null>(null);
  const [isGeneratingAIImage, setIsGeneratingAIImage] = useState<boolean>(false);

  const handleGenerateAIImage = async () => {
    if (!newPlaceName) {
      setPlaceErrorMsg("Please enter the landmark name first before generating an AI photo.");
      return;
    }
    setPlaceErrorMsg(null);
    setIsGeneratingAIImage(true);
    try {
      const response = await fetch("/api/generate-landmark-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newPlaceName,
          city: newPlaceCity || "Unknown City",
          state: newPlaceState,
          category: newPlaceCategory,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to generate AI image. Check model status.");
      }

      const data = await response.json();
      if (data.status === "success" && data.photo) {
        setNewPlacePhoto(data.photo);
        setNewPlacePhotoFileName(`ai-generated-${newPlaceName.toLowerCase().replace(/\s+/g, "-")}.jpg`);
      } else {
        throw new Error("Invalid response form received from the AI image generator.");
      }
    } catch (err: any) {
      console.error("[Front-end AI Image Generation Failed]", err);
      setPlaceErrorMsg(err.message || "Failed to generate image. Please upload a photo manually.");
    } finally {
      setIsGeneratingAIImage(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPlaceErrorMsg("Only image files are allowed.");
      return;
    }

    // Support up to 12MB original files which we compress client-side
    if (file.size > 12 * 1024 * 1024) {
      setPlaceErrorMsg("Image size exceeds the 12MB limit.");
      return;
    }

    setPlaceErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Enforce a friendly maximum dimension (e.g. 800px max width or height) to compress photo size
        const maxDim = 800;
        let width = img.width;
        let height = img.height;
        
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        
        if (ctx) {
          // Fill background white in case of transparent png
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          
          // Compress with 0.65 ratio JPEG to keep the Base64 payload extremely small (~30kb - 50kb).
          // This guarantees we never hit Firestore's strict 1MB document size limit or Express body limits!
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.65);
          setNewPlacePhoto(compressedDataUrl);
        } else {
          setNewPlacePhoto(reader.result as string);
        }
        setNewPlacePhotoFileName(file.name);
      };
      img.onerror = () => {
        setPlaceErrorMsg("Failed to decode image contents.");
      };
      img.src = reader.result as string;
    };
    reader.onerror = () => {
      setPlaceErrorMsg("Failed to read the image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleDiscardPhoto = () => {
    setNewPlacePhoto(null);
    setNewPlacePhotoFileName(null);
  };
  const [newPlaceTimeToVisit, setNewPlaceTimeToVisit] = useState<string>("October to March");
  const [newPlaceEntryFee, setNewPlaceEntryFee] = useState<string>("₹20 (Indians), ₹150 (Foreigners)");
  const [newPlaceHowToReach, setNewPlaceHowToReach] = useState<string>("Easily accessible by road and regional rail.");
  const [newPlaceHighlights, setNewPlaceHighlights] = useState<string>("Detailed structures, Beautiful panoramic viewpoints, Ancient relics");

  // AI Verification status states
  const [isVerifyingPlace, setIsVerifyingPlace] = useState<boolean>(false);
  const [placeErrorMsg, setPlaceErrorMsg] = useState<string | null>(null);
  const [placeSuccessMsg, setPlaceSuccessMsg] = useState<string | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedState, setSelectedState] = useState<string>("All");
  const [selectedNature, setSelectedNature] = useState<string>("All");
  const [sortBy, setSortBy] = useState<string>("popularity"); // popularity, alphabetical

  // User Reviews dynamic local storage state
  const [customReviews, setCustomReviews] = useState<{ [destId: string]: Review[] }>({});
  const [reviewName, setReviewName] = useState<string>("");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [reviewPhoto, setReviewPhoto] = useState<string | null>(null);

  // Favorites / Saved state
  const [favorites, setFavorites] = useState<string[]>([]);

  // Active Itinerary Day Tour Context for guiding through tours day-by-day
  const [activeItineraryDay, setActiveItineraryDay] = useState<{
    itineraryId: string;
    itineraryTitle: string;
    dayNumber: number;
    dayTitle: string;
    destinationId: string;
    activities: string[];
    daysList: ItineraryDay[];
  } | null>(null);

  // Load reviews & favorites from localStorage on mount
  useEffect(() => {
    // Sanitize and write back pristine custom destinations to localStorage to clear any broken duplicates
    const savedCustom = localStorage.getItem("india_tourist_custom_destinations");
    if (savedCustom) {
      try {
        const parsed = JSON.parse(savedCustom) as Destination[];
        const hardcodedNames = new Set(indianDestinations.map((d) => d.name.toLowerCase().trim()));
        const hardcodedIds = new Set(indianDestinations.map((d) => d.id.toLowerCase().trim()));
        const cleanCustom = parsed.filter(
          (custom) => {
            const nameLower = custom.name.toLowerCase().trim();
            const idLower = custom.id.toLowerCase().trim();
            if (hardcodedNames.has(nameLower)) return false;
            if (hardcodedIds.has(idLower)) return false;
            if (
              nameLower.includes("kumbhalgarh") ||
              idLower.includes("kumbhalgarh") ||
              nameLower.includes("junagarh") ||
              idLower.includes("junagarh") ||
              nameLower.includes("karni") ||
              idLower.includes("karni") ||
              nameLower.includes("sabarmati") ||
              idLower.includes("sabarmati") ||
              nameLower.includes("kankaria") ||
              idLower.includes("kankaria") ||
              nameLower.includes("sidi") ||
              idLower.includes("sidi") ||
              nameLower.includes("adalaj") ||
              idLower.includes("adalaj") ||
              nameLower.includes("statue of unity") ||
              idLower.includes("statue-of-unity") ||
              nameLower.includes("sardar sarovar") ||
              idLower.includes("sardar-sarovar") ||
              nameLower.includes("somnath") ||
              idLower.includes("somnath") ||
              nameLower.includes("triveni") ||
              idLower.includes("triveni") ||
              nameLower.includes("dwarka") ||
              idLower.includes("dwarka") ||
              nameLower.includes("rukmini") ||
              idLower.includes("rukmini") ||
              nameLower.includes("kutch") ||
              idLower.includes("kutch") ||
              nameLower.includes("gir") ||
              idLower.includes("gir") ||
              nameLower.includes("junagadh") ||
              idLower.includes("junagadh") ||
              nameLower.includes("uparkot") ||
              idLower.includes("uparkot") ||
              nameLower.includes("girnar") ||
              idLower.includes("girnar") ||
              nameLower.includes("aina") ||
              idLower.includes("aina") ||
              nameLower.includes("prag") ||
              idLower.includes("prag") ||
              nameLower.includes("laxmi") ||
              idLower.includes("laxmi") ||
              nameLower.includes("sayaji") ||
              idLower.includes("sayaji") ||
              nameLower.includes("marine") ||
              idLower.includes("marine") ||
              nameLower.includes("vav") ||
              idLower.includes("vav") ||
              nameLower.includes("khajuraho") ||
              idLower.includes("khajuraho") ||
              nameLower.includes("sanchi") ||
              idLower.includes("sanchi") ||
              nameLower.includes("gwalior") ||
              idLower.includes("gwalior") ||
              nameLower.includes("orchha") ||
              idLower.includes("orchha") ||
              nameLower.includes("mandu") ||
              idLower.includes("mandu") ||
              nameLower.includes("bhimbetka") ||
              idLower.includes("bhimbetka") ||
              nameLower.includes("udayagiri") ||
              idLower.includes("udayagiri") ||
              nameLower.includes("raisen") ||
              idLower.includes("raisen") ||
              nameLower.includes("chanderi") ||
              idLower.includes("chanderi") ||
              nameLower.includes("asirgarh") ||
              idLower.includes("asirgarh") ||
              nameLower.includes("kanha") ||
              idLower.includes("kanha") ||
              nameLower.includes("bandhavgarh") ||
              idLower.includes("bandhavgarh") ||
              nameLower.includes("pench") ||
              idLower.includes("pench") ||
              nameLower.includes("satpura") ||
              idLower.includes("satpura") ||
              nameLower.includes("panna") ||
              idLower.includes("panna") ||
              nameLower.includes("madhav") ||
              idLower.includes("madhav") ||
              nameLower.includes("sanjay") ||
              idLower.includes("sanjay") ||
              nameLower.includes("kuno") ||
              idLower.includes("kuno") ||
              nameLower.includes("bhedaghat") ||
              idLower.includes("bhedaghat") ||
              nameLower.includes("amarkantak") ||
              idLower.includes("amarkantak") ||
              nameLower.includes("patalkot") ||
              idLower.includes("patalkot") ||
              nameLower.includes("mahakaleshwar") ||
              idLower.includes("mahakaleshwar") ||
              nameLower.includes("omkareshwar") ||
              idLower.includes("omkareshwar") ||
              nameLower.includes("harsiddhi") ||
              idLower.includes("harsiddhi") ||
              nameLower.includes("kal bhairav") ||
              idLower.includes("kal-bhairav") ||
              nameLower.includes("chausath yogini") ||
              idLower.includes("chausath-yogini") ||
              nameLower.includes("pitambara") ||
              idLower.includes("pitambara") ||
              nameLower.includes("chitrakote") ||
              idLower.includes("chitrakote") ||
              nameLower.includes("tirathgarh") ||
              idLower.includes("tirathgarh") ||
              nameLower.includes("amrit dhara") ||
              idLower.includes("amrit-dhara") ||
              nameLower.includes("tamra ghoomar") ||
              idLower.includes("tamra-ghoomar") ||
              nameLower.includes("mandawa") ||
              idLower.includes("mandawa") ||
              nameLower.includes("kanger valley") ||
              idLower.includes("kanger-valley") ||
              nameLower.includes("indravati") ||
              idLower.includes("indravati") ||
              nameLower.includes("barnawapara") ||
              idLower.includes("barnawapara") ||
              nameLower.includes("achanakmar") ||
              idLower.includes("achanakmar") ||
              nameLower.includes("guru ghasidas") ||
              idLower.includes("guru-ghasidas") ||
              nameLower.includes("sirpur") ||
              idLower.includes("sirpur") ||
              nameLower.includes("bhoramdeo") ||
              idLower.includes("bhoramdeo") ||
              nameLower.includes("ratanpur") ||
              idLower.includes("ratanpur") ||
              nameLower.includes("malanjkudum") ||
              idLower.includes("malanjkudum") ||
              nameLower.includes("rajim") ||
              idLower.includes("rajim") ||
              nameLower.includes("kutumsar") ||
              idLower.includes("kutumsar") ||
              nameLower.includes("kailash") ||
              idLower.includes("kailash") ||
              nameLower.includes("dandak") ||
              idLower.includes("dandak") ||
              nameLower.includes("danteshwari") ||
              idLower.includes("danteshwari") ||
              nameLower.includes("mahamaya") ||
              idLower.includes("mahamaya") ||
              nameLower.includes("laxman") ||
              idLower.includes("laxman") ||
              nameLower.includes("rajiv") ||
              idLower.includes("rajiv") ||
              nameLower.includes("kashi") ||
              idLower.includes("kashi") ||
              nameLower.includes("dashashwamedh") ||
              idLower.includes("dashashwamedh") ||
              nameLower.includes("assi") ||
              idLower.includes("assi") ||
              nameLower.includes("sarnath") ||
              idLower.includes("sarnath") ||
              nameLower.includes("ram mandir") ||
              idLower.includes("ram-mandir") ||
              nameLower.includes("hanuman") ||
              idLower.includes("hanuman") ||
              nameLower.includes("kanak") ||
              idLower.includes("kanak") ||
              nameLower.includes("allahabad") ||
              idLower.includes("allahabad") ||
              nameLower.includes("anand bh") ||
              idLower.includes("anand-bh") ||
              nameLower.includes("mathura") ||
              idLower.includes("mathura") ||
              nameLower.includes("vrindavan") ||
              idLower.includes("vrindavan") ||
              nameLower.includes("banke") ||
              idLower.includes("banke") ||
              nameLower.includes("prem") ||
              idLower.includes("prem") ||
              nameLower.includes("govardhan") ||
              idLower.includes("govardhan") ||
              nameLower.includes("vindhyachal") ||
              idLower.includes("vindhyachal") ||
              nameLower.includes("naimisharanya") ||
              idLower.includes("naimisharanya") ||
              nameLower.includes("fatehpur") ||
              idLower.includes("fatehpur") ||
              nameLower.includes("itimad") ||
              idLower.includes("itimad") ||
              nameLower.includes("mehtab") ||
              idLower.includes("mehtab") ||
              nameLower.includes("jhansi") ||
              idLower.includes("jhansi") ||
              nameLower.includes("chunar") ||
              idLower.includes("chunar") ||
              nameLower.includes("imambara") ||
              idLower.includes("imambara") ||
              nameLower.includes("rumi") ||
              idLower.includes("rumi") ||
              nameLower.includes("darwaza") ||
              idLower.includes("darwaza")
            ) {
              return false; // Force using default pristine entries
            }
            if (
              nameLower.includes("gulmarg") ||
              nameLower.includes("dal lake") ||
              nameLower.includes("dal-lake") ||
              nameLower.includes("hampi") ||
              nameLower.includes("varanasi") ||
              nameLower.includes("kashmir") ||
              idLower.includes("gulmarg") ||
              idLower.includes("dal-lake") ||
              idLower.includes("dal_lake") ||
              idLower.includes("hampi") ||
              idLower.includes("varanasi")
            ) {
              return false;
            }
            return true;
          }
        );
        localStorage.setItem("india_tourist_custom_destinations", JSON.stringify(cleanCustom));
      } catch (e) {
        console.error("Failed to sanitize custom destinations", e);
      }
    }

    // Reviews
    const savedReviews = localStorage.getItem("india_tourist_custom_reviews");
    if (savedReviews) {
      try {
        setCustomReviews(JSON.parse(savedReviews));
      } catch (e) {
        setCustomReviews({});
      }
    }

    // Favorites
    const savedFavs = localStorage.getItem("india_tourist_favorites");
    if (savedFavs) {
      try {
        setFavorites(JSON.parse(savedFavs));
      } catch (e) {
        setFavorites([]);
      }
    }
  }, []);

  // Fast Firestore reachability probe
  useEffect(() => {
    const checkReachability = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsFirestoreOffline(true);
        return;
      }
      try {
        const { getDocFromServer, doc } = await import("firebase/firestore");
        const connectPromise = getDocFromServer(doc(db, 'test', 'connection'));
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("timeout")), 3500)
        );
        await Promise.race([connectPromise, timeoutPromise]);
      } catch (err: any) {
        console.log("Firestore connection check info: operating in secure cached offline mode.");
        setIsFirestoreOffline(true);
      }
    };
    checkReachability();
  }, []);

  // Real-time Firestore sync for explorer registered places and community reviews
  useEffect(() => {
    // 1. Listen for custom destinations (registered landmarks)
    const unsubDest = onSnapshot(
      collection(db, "custom_destinations"),
      (snapshot) => {
        const cloudList: Destination[] = [];
        snapshot.forEach((doc) => {
          cloudList.push(doc.data() as Destination);
        });

        setDestinations((prev) => {
          const map = new Map<string, Destination>();
          // Add default pristine destinations
          indianDestinations.forEach((d) => map.set(d.id, d));
          
          const hardcodedIds = new Set(indianDestinations.map((d) => d.id.toLowerCase().trim()));
          const hardcodedNames = new Set(indianDestinations.map((d) => d.name.toLowerCase().trim()));

          // Add local fallback destinations
          const savedCustom = localStorage.getItem("india_tourist_custom_destinations");
          if (savedCustom) {
            try {
              const parsed = JSON.parse(savedCustom) as Destination[];
              parsed.forEach((d) => {
                const idLower = d.id.toLowerCase().trim();
                const nameLower = d.name.toLowerCase().trim();
                if (hardcodedIds.has(idLower) || hardcodedNames.has(nameLower)) return;
                if (
                  nameLower.includes("kumbhalgarh") ||
                  idLower.includes("kumbhalgarh") ||
                  nameLower.includes("junagarh") ||
                  idLower.includes("junagarh") ||
                  nameLower.includes("karni") ||
                  idLower.includes("karni") ||
                  nameLower.includes("sabarmati") ||
                  idLower.includes("sabarmati") ||
                  nameLower.includes("kankaria") ||
                  idLower.includes("kankaria") ||
                  nameLower.includes("sidi") ||
                  idLower.includes("sidi") ||
                  nameLower.includes("adalaj") ||
                  idLower.includes("adalaj") ||
                  nameLower.includes("statue of unity") ||
                  idLower.includes("statue-of-unity") ||
                  nameLower.includes("sardar sarovar") ||
                  idLower.includes("sardar-sarovar") ||
                  nameLower.includes("somnath") ||
                  idLower.includes("somnath") ||
                  nameLower.includes("triveni") ||
                  idLower.includes("triveni") ||
                  nameLower.includes("dwarka") ||
                  idLower.includes("dwarka") ||
                  nameLower.includes("rukmini") ||
                  idLower.includes("rukmini") ||
                  nameLower.includes("kutch") ||
                  idLower.includes("kutch") ||
                  nameLower.includes("gir") ||
                  idLower.includes("gir") ||
                  nameLower.includes("junagadh") ||
                  idLower.includes("junagadh") ||
                  nameLower.includes("uparkot") ||
                  idLower.includes("uparkot") ||
                  nameLower.includes("girnar") ||
                  idLower.includes("girnar") ||
                  nameLower.includes("aina") ||
                  idLower.includes("aina") ||
                  nameLower.includes("prag") ||
                  idLower.includes("prag") ||
                  nameLower.includes("laxmi") ||
                  idLower.includes("laxmi") ||
                  nameLower.includes("sayaji") ||
                  idLower.includes("sayaji") ||
                  nameLower.includes("marine") ||
                  idLower.includes("marine") ||
                  nameLower.includes("vav") ||
                  idLower.includes("vav") ||
                  nameLower.includes("khajuraho") ||
                  idLower.includes("khajuraho") ||
                  nameLower.includes("sanchi") ||
                  idLower.includes("sanchi") ||
                  nameLower.includes("gwalior") ||
                  idLower.includes("gwalior") ||
                  nameLower.includes("orchha") ||
                  idLower.includes("orchha") ||
                  nameLower.includes("mandu") ||
                  idLower.includes("mandu") ||
                  nameLower.includes("bhimbetka") ||
                  idLower.includes("bhimbetka") ||
                  nameLower.includes("udayagiri") ||
                  idLower.includes("udayagiri") ||
                  nameLower.includes("raisen") ||
                  idLower.includes("raisen") ||
                  nameLower.includes("chanderi") ||
                  idLower.includes("chanderi") ||
                  nameLower.includes("asirgarh") ||
                  idLower.includes("asirgarh") ||
                  nameLower.includes("kanha") ||
                  idLower.includes("kanha") ||
                  nameLower.includes("bandhavgarh") ||
                  idLower.includes("bandhavgarh") ||
                  nameLower.includes("pench") ||
                  idLower.includes("pench") ||
                  nameLower.includes("satpura") ||
                  idLower.includes("satpura") ||
                  nameLower.includes("panna") ||
                  idLower.includes("panna") ||
                  nameLower.includes("madhav") ||
                  idLower.includes("madhav") ||
                  nameLower.includes("sanjay") ||
                  idLower.includes("sanjay") ||
                  nameLower.includes("kuno") ||
                  idLower.includes("kuno") ||
                  nameLower.includes("bhedaghat") ||
                  idLower.includes("bhedaghat") ||
                  nameLower.includes("amarkantak") ||
                  idLower.includes("amarkantak") ||
                  nameLower.includes("patalkot") ||
                  idLower.includes("patalkot") ||
                  nameLower.includes("mahakaleshwar") ||
                  idLower.includes("mahakaleshwar") ||
                  nameLower.includes("omkareshwar") ||
                  idLower.includes("omkareshwar") ||
                  nameLower.includes("harsiddhi") ||
                  idLower.includes("harsiddhi") ||
                  nameLower.includes("kal bhairav") ||
                  idLower.includes("kal-bhairav") ||
                  nameLower.includes("chausath yogini") ||
                  idLower.includes("chausath-yogini") ||
                  nameLower.includes("pitambara") ||
                  idLower.includes("pitambara") ||
                  nameLower.includes("chitrakote") ||
                  idLower.includes("chitrakote") ||
                  nameLower.includes("tirathgarh") ||
                  idLower.includes("tirathgarh") ||
                  nameLower.includes("amrit dhara") ||
                  idLower.includes("amrit-dhara") ||
                  nameLower.includes("tamra ghoomar") ||
                  idLower.includes("tamra-ghoomar") ||
                  nameLower.includes("mandawa") ||
                  idLower.includes("mandawa") ||
                  nameLower.includes("kanger valley") ||
                  idLower.includes("kanger-valley") ||
                  nameLower.includes("indravati") ||
                  idLower.includes("indravati") ||
                  nameLower.includes("barnawapara") ||
                  idLower.includes("barnawapara") ||
                  nameLower.includes("achanakmar") ||
                  idLower.includes("achanakmar") ||
                  nameLower.includes("guru ghasidas") ||
                  idLower.includes("guru-ghasidas") ||
                  nameLower.includes("sirpur") ||
                  idLower.includes("sirpur") ||
                  nameLower.includes("bhoramdeo") ||
                  idLower.includes("bhoramdeo") ||
                  nameLower.includes("ratanpur") ||
                  idLower.includes("ratanpur") ||
                  nameLower.includes("malanjkudum") ||
                  idLower.includes("malanjkudum") ||
                  nameLower.includes("rajim") ||
                  idLower.includes("rajim") ||
                  nameLower.includes("kutumsar") ||
                  idLower.includes("kutumsar") ||
                  nameLower.includes("kailash") ||
                  idLower.includes("kailash") ||
                  nameLower.includes("dandak") ||
                  idLower.includes("dandak") ||
                  nameLower.includes("danteshwari") ||
                  idLower.includes("danteshwari") ||
                  nameLower.includes("mahamaya") ||
                  idLower.includes("mahamaya") ||
                  nameLower.includes("laxman") ||
                  idLower.includes("laxman") ||
                  nameLower.includes("rajiv") ||
                  idLower.includes("rajiv") ||
                  nameLower.includes("kashi") ||
                  idLower.includes("kashi") ||
                  nameLower.includes("dashashwamedh") ||
                  idLower.includes("dashashwamedh") ||
                  nameLower.includes("assi") ||
                  idLower.includes("assi") ||
                  nameLower.includes("sarnath") ||
                  idLower.includes("sarnath") ||
                  nameLower.includes("ram mandir") ||
                  idLower.includes("ram-mandir") ||
                  nameLower.includes("hanuman") ||
                  idLower.includes("hanuman") ||
                  nameLower.includes("kanak") ||
                  idLower.includes("kanak") ||
                  nameLower.includes("allahabad") ||
                  idLower.includes("allahabad") ||
                  nameLower.includes("anand bh") ||
                  idLower.includes("anand-bh") ||
                  nameLower.includes("mathura") ||
                  idLower.includes("mathura") ||
                  nameLower.includes("vrindavan") ||
                  idLower.includes("vrindavan") ||
                  nameLower.includes("banke") ||
                  idLower.includes("banke") ||
                  nameLower.includes("prem") ||
                  idLower.includes("prem") ||
                  nameLower.includes("govardhan") ||
                  idLower.includes("govardhan") ||
                  nameLower.includes("vindhyachal") ||
                  idLower.includes("vindhyachal") ||
                  nameLower.includes("naimisharanya") ||
                  idLower.includes("naimisharanya") ||
                  nameLower.includes("fatehpur") ||
                  idLower.includes("fatehpur") ||
                  nameLower.includes("itimad") ||
                  idLower.includes("itimad") ||
                  nameLower.includes("mehtab") ||
                  idLower.includes("mehtab") ||
                  nameLower.includes("jhansi") ||
                  idLower.includes("jhansi") ||
                  nameLower.includes("chunar") ||
                  idLower.includes("chunar") ||
                  nameLower.includes("imambara") ||
                  idLower.includes("imambara") ||
                  nameLower.includes("rumi") ||
                  idLower.includes("rumi") ||
                  nameLower.includes("darwaza") ||
                  idLower.includes("darwaza")
                ) return;
                map.set(d.id, d);
              });
            } catch (e) {}
          }
          // Merge cloud-synchronized destinations
          cloudList.forEach((d) => {
            const idLower = d.id.toLowerCase().trim();
            const nameLower = d.name.toLowerCase().trim();
            if (hardcodedIds.has(idLower) || hardcodedNames.has(nameLower)) return;
            if (
              nameLower.includes("kumbhalgarh") ||
              idLower.includes("kumbhalgarh") ||
              nameLower.includes("junagarh") ||
              idLower.includes("junagarh") ||
              nameLower.includes("karni") ||
              idLower.includes("karni") ||
              nameLower.includes("sabarmati") ||
              idLower.includes("sabarmati") ||
              nameLower.includes("kankaria") ||
              idLower.includes("kankaria") ||
              nameLower.includes("sidi") ||
              idLower.includes("sidi") ||
              nameLower.includes("adalaj") ||
              idLower.includes("adalaj") ||
              nameLower.includes("statue of unity") ||
              idLower.includes("statue-of-unity") ||
              nameLower.includes("sardar sarovar") ||
              idLower.includes("sardar-sarovar") ||
              nameLower.includes("somnath") ||
              idLower.includes("somnath") ||
              nameLower.includes("triveni") ||
              idLower.includes("triveni") ||
              nameLower.includes("dwarka") ||
              idLower.includes("dwarka") ||
              nameLower.includes("rukmini") ||
              idLower.includes("rukmini") ||
              nameLower.includes("kutch") ||
              idLower.includes("kutch") ||
              nameLower.includes("gir") ||
              idLower.includes("gir") ||
              nameLower.includes("junagadh") ||
              idLower.includes("junagadh") ||
              nameLower.includes("uparkot") ||
              idLower.includes("uparkot") ||
              nameLower.includes("girnar") ||
              idLower.includes("girnar") ||
              nameLower.includes("aina") ||
              idLower.includes("aina") ||
              nameLower.includes("prag") ||
              idLower.includes("prag") ||
              nameLower.includes("laxmi") ||
              idLower.includes("laxmi") ||
              nameLower.includes("sayaji") ||
              idLower.includes("sayaji") ||
              nameLower.includes("marine") ||
              idLower.includes("marine") ||
              nameLower.includes("vav") ||
              idLower.includes("vav") ||
              nameLower.includes("khajuraho") ||
              idLower.includes("khajuraho") ||
              nameLower.includes("sanchi") ||
              idLower.includes("sanchi") ||
              nameLower.includes("gwalior") ||
              idLower.includes("gwalior") ||
              nameLower.includes("orchha") ||
              idLower.includes("orchha") ||
              nameLower.includes("mandu") ||
              idLower.includes("mandu") ||
              nameLower.includes("bhimbetka") ||
              idLower.includes("bhimbetka") ||
              nameLower.includes("udayagiri") ||
              idLower.includes("udayagiri") ||
              nameLower.includes("raisen") ||
              idLower.includes("raisen") ||
              nameLower.includes("chanderi") ||
              idLower.includes("chanderi") ||
              nameLower.includes("asirgarh") ||
              idLower.includes("asirgarh") ||
              nameLower.includes("kanha") ||
              idLower.includes("kanha") ||
              nameLower.includes("bandhavgarh") ||
              idLower.includes("bandhavgarh") ||
              nameLower.includes("pench") ||
              idLower.includes("pench") ||
              nameLower.includes("satpura") ||
              idLower.includes("satpura") ||
              nameLower.includes("panna") ||
              idLower.includes("panna") ||
              nameLower.includes("madhav") ||
              idLower.includes("madhav") ||
              nameLower.includes("sanjay") ||
              idLower.includes("sanjay") ||
              nameLower.includes("kuno") ||
              idLower.includes("kuno") ||
              nameLower.includes("bhedaghat") ||
              idLower.includes("bhedaghat") ||
              nameLower.includes("amarkantak") ||
              idLower.includes("amarkantak") ||
              nameLower.includes("patalkot") ||
              idLower.includes("patalkot") ||
              nameLower.includes("mahakaleshwar") ||
              idLower.includes("mahakaleshwar") ||
              nameLower.includes("omkareshwar") ||
              idLower.includes("omkareshwar") ||
              nameLower.includes("harsiddhi") ||
              idLower.includes("harsiddhi") ||
              nameLower.includes("kal bhairav") ||
              idLower.includes("kal-bhairav") ||
              nameLower.includes("chausath yogini") ||
              idLower.includes("chausath-yogini") ||
              nameLower.includes("pitambara") ||
              idLower.includes("pitambara") ||
              nameLower.includes("chitrakote") ||
              idLower.includes("chitrakote") ||
              nameLower.includes("tirathgarh") ||
              idLower.includes("tirathgarh") ||
              nameLower.includes("amrit dhara") ||
              idLower.includes("amrit-dhara") ||
              nameLower.includes("tamra ghoomar") ||
              idLower.includes("tamra-ghoomar") ||
              nameLower.includes("mandawa") ||
              idLower.includes("mandawa") ||
              nameLower.includes("kanger valley") ||
              idLower.includes("kanger-valley") ||
              nameLower.includes("indravati") ||
              idLower.includes("indravati") ||
              nameLower.includes("barnawapara") ||
              idLower.includes("barnawapara") ||
              nameLower.includes("achanakmar") ||
              idLower.includes("achanakmar") ||
              nameLower.includes("guru ghasidas") ||
              idLower.includes("guru-ghasidas") ||
              nameLower.includes("sirpur") ||
              idLower.includes("sirpur") ||
              nameLower.includes("bhoramdeo") ||
              idLower.includes("bhoramdeo") ||
              nameLower.includes("ratanpur") ||
              idLower.includes("ratanpur") ||
              nameLower.includes("malanjkudum") ||
              idLower.includes("malanjkudum") ||
              nameLower.includes("rajim") ||
              idLower.includes("rajim") ||
              nameLower.includes("kutumsar") ||
              idLower.includes("kutumsar") ||
              nameLower.includes("kailash") ||
              idLower.includes("kailash") ||
              nameLower.includes("dandak") ||
              idLower.includes("dandak") ||
              nameLower.includes("danteshwari") ||
              idLower.includes("danteshwari") ||
              nameLower.includes("mahamaya") ||
              idLower.includes("mahamaya") ||
              nameLower.includes("laxman") ||
              idLower.includes("laxman") ||
              nameLower.includes("rajiv") ||
              idLower.includes("rajiv") ||
              nameLower.includes("kashi") ||
              idLower.includes("kashi") ||
              nameLower.includes("dashashwamedh") ||
              idLower.includes("dashashwamedh") ||
              nameLower.includes("assi") ||
              idLower.includes("assi") ||
              nameLower.includes("sarnath") ||
              idLower.includes("sarnath") ||
              nameLower.includes("ram mandir") ||
              idLower.includes("ram-mandir") ||
              nameLower.includes("hanuman") ||
              idLower.includes("hanuman") ||
              nameLower.includes("kanak") ||
              idLower.includes("kanak") ||
              nameLower.includes("allahabad") ||
              idLower.includes("allahabad") ||
              nameLower.includes("anand bh") ||
              idLower.includes("anand-bh") ||
              nameLower.includes("mathura") ||
              idLower.includes("mathura") ||
              nameLower.includes("vrindavan") ||
              idLower.includes("vrindavan") ||
              nameLower.includes("banke") ||
              idLower.includes("banke") ||
              nameLower.includes("prem") ||
              idLower.includes("prem") ||
              nameLower.includes("govardhan") ||
              idLower.includes("govardhan") ||
              nameLower.includes("vindhyachal") ||
              idLower.includes("vindhyachal") ||
              nameLower.includes("naimisharanya") ||
              idLower.includes("naimisharanya") ||
              nameLower.includes("fatehpur") ||
              idLower.includes("fatehpur") ||
              nameLower.includes("itimad") ||
              idLower.includes("itimad") ||
              nameLower.includes("mehtab") ||
              idLower.includes("mehtab") ||
              nameLower.includes("jhansi") ||
              idLower.includes("jhansi") ||
              nameLower.includes("chunar") ||
              idLower.includes("chunar") ||
              nameLower.includes("imambara") ||
              idLower.includes("imambara") ||
              nameLower.includes("rumi") ||
              idLower.includes("rumi") ||
              nameLower.includes("darwaza") ||
              idLower.includes("darwaza")
            ) return;
            map.set(d.id, d);
          });

          return Array.from(map.values());
        });
      },
      (error) => {
        console.warn("Firestore custom destinations query could not be fully resolved (might be offline mode):", error);
        setIsFirestoreOffline(true);
      }
    );

    // 2. Listen for custom reviews
    const unsubReviews = onSnapshot(
      collection(db, "custom_reviews"),
      (snapshot) => {
        const cloudReviewsMap: { [destId: string]: Review[] } = {};
        snapshot.forEach((doc) => {
          const r = doc.data();
          const targetDestId = r.destinationId;
          if (targetDestId) {
            if (!cloudReviewsMap[targetDestId]) {
              cloudReviewsMap[targetDestId] = [];
            }
            cloudReviewsMap[targetDestId].push({
              id: r.id,
              userName: r.userName,
              rating: r.rating,
              comment: r.comment,
              date: r.date,
              likes: r.likes || 0,
              photoUrl: r.photoUrl || undefined
            });
          }
        });

        setCustomReviews((prev) => {
          const merged = { ...prev };
          Object.keys(cloudReviewsMap).forEach((destId) => {
            const list = cloudReviewsMap[destId];
            const localList = merged[destId] || [];
            
            // Build map of deduped reviews
            const reviewMap = new Map<string, Review>();
            localList.forEach((item) => reviewMap.set(item.id, item));
            list.forEach((item) => reviewMap.set(item.id, item));

            // Sort chronological or reverse id
            merged[destId] = Array.from(reviewMap.values()).sort((a, b) => b.id.localeCompare(a.id));
          });
          return merged;
        });
      },
      (error) => {
        console.warn("Firestore reviews sync issue (might be offline):", error);
        setIsFirestoreOffline(true);
      }
    );

    return () => {
      unsubDest();
      unsubReviews();
    };
  }, []);

  const handleToggleFavorite = (id: string) => {
    let updated: string[];
    if (favorites.includes(id)) {
      updated = favorites.filter((favId) => favId !== id);
    } else {
      updated = [...favorites, id];
    }
    setFavorites(updated);
    localStorage.setItem("india_tourist_favorites", JSON.stringify(updated));
  };

  const handleAddReview = async (destId: string, e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName || !reviewComment) return;

    const newReviewId = `rev-${Date.now()}`;
    const newReview: Review = {
      id: newReviewId,
      userName: reviewName,
      rating: reviewRating,
      comment: reviewComment,
      date: new Date().toISOString().split("T")[0],
      likes: 0,
      photoUrl: reviewPhoto || undefined
    };

    const destReviews = customReviews[destId] || [];
    const updatedReviews = {
      ...customReviews,
      [destId]: [newReview, ...destReviews]
    };

    setCustomReviews(updatedReviews);
    localStorage.setItem("india_tourist_custom_reviews", JSON.stringify(updatedReviews));

    // Sync to Firestore
    try {
      await setDoc(doc(db, "custom_reviews", newReviewId), {
        id: newReviewId,
        destinationId: destId,
        userName: reviewName,
        rating: reviewRating,
        comment: reviewComment,
        date: newReview.date,
        likes: 0,
        photoUrl: reviewPhoto || ""
      });
    } catch (err) {
      console.error("Firestore sync write failed for review:", err);
      try {
        handleFirestoreError(err, OperationType.WRITE, `custom_reviews/${newReviewId}`);
      } catch (e) {}
    }

    // Reset Review fields
    setReviewName("");
    setReviewComment("");
    setReviewRating(5);
    setReviewPhoto(null);
  };

  const handleReviewPhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        const MAX_SIZE = 500;
        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
          setReviewPhoto(dataUrl);
        }
      };
    };
    reader.readAsDataURL(file);
  };

  const incrementReviewLike = async (destId: string, revId: string) => {
    const destReviews = customReviews[destId] || [];
    let targetedReview: Review | null = null;
    const updated = destReviews.map((r) => {
      if (r.id === revId) {
        targetedReview = { ...r, likes: r.likes + 1 };
        return targetedReview;
      }
      return r;
    });

    const updatedReviews = {
      ...customReviews,
      [destId]: updated
    };
    setCustomReviews(updatedReviews);
    localStorage.setItem("india_tourist_custom_reviews", JSON.stringify(updatedReviews));

    if (targetedReview) {
      try {
        await setDoc(doc(db, "custom_reviews", revId), {
          id: (targetedReview as Review).id,
          destinationId: destId,
          userName: (targetedReview as Review).userName,
          rating: (targetedReview as Review).rating,
          comment: (targetedReview as Review).comment,
          date: (targetedReview as Review).date,
          likes: (targetedReview as Review).likes,
          photoUrl: (targetedReview as Review).photoUrl || ""
        });
      } catch (err) {
        console.error("Firestore sync write failed for liking review:", err);
        try {
          handleFirestoreError(err, OperationType.WRITE, `custom_reviews/${revId}`);
        } catch (e) {}
      }
    }
  };

  // Helper trigger jump into virtual tour from photo scanner matcher
  const handleMatchScannerToTour = (destId: string) => {
    const matched = destinations.find((d) => d.id === destId);
    if (matched) {
      setSelectedDest(matched);
      setActiveTab("explore");
      
      // Smooth scroll triggers if needed
      setTimeout(() => {
        const section = document.getElementById("virtual-tour-module");
        if (section) {
          try {
            section.scrollIntoView({ behavior: "smooth" });
          } catch (e) {
            console.warn("scrollIntoView failed/blocked:", e);
          }
        }
      }, 100);
    }
  };

  // Create customized user-submitted landmark manually with AI verification of existence and safety
  const handleCreatePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceName || !newPlaceCity || !newPlaceDesc) return;

    setIsVerifyingPlace(true);
    setPlaceErrorMsg(null);
    setPlaceSuccessMsg(null);

    try {
      const response = await fetch("/api/verify-place", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: newPlaceName,
          city: newPlaceCity,
          state: newPlaceState,
          category: newPlaceCategory,
          description: newPlaceDesc,
          history: newPlaceHistory,
          image: newPlacePhoto,
        }),
      });

      if (!response.ok) {
        throw new Error("Temporary connection issue with AI travel verification network.");
      }

      const checkResult = await response.json();

      if (!checkResult.isSafe) {
        setPlaceErrorMsg(
          `Input parameters rejected by safety compliance audit: ${checkResult.verificationDetail || "Gibberish or unsafe content detected."}`
        );
        setIsVerifyingPlace(false);
        return;
      }

      if (!checkResult.isReal) {
        setPlaceErrorMsg(
          `Place existence verification failed: ${checkResult.verificationDetail || "This place is fictitious or unrelated to Indian tourism."}`
        );
        setIsVerifyingPlace(false);
        return;
      }

      let isImageMatchingApproved = true;
      let matchingDetail = checkResult.imageVerificationDetail || "";

      // If a custom photo was provided, verify if the AI approved its safety
      if (newPlacePhoto) {
        if (!checkResult.isImageSafe) {
          setPlaceErrorMsg(
            `Photo security violation: ${checkResult.imageVerificationDetail || "The uploaded image was flagged as inappropriate or unsafe."}`
          );
          setIsVerifyingPlace(false);
          return;
        }

        isImageMatchingApproved = !!checkResult.isImageMatching;
      }

      const resolvedBestTime = checkResult.suggestedBestTimeToVisit || newPlaceTimeToVisit || "October to March";
      const resolvedEntryFee = checkResult.suggestedEntryFee || newPlaceEntryFee || "Free admission";
      const resolvedHowToReach = checkResult.suggestedHowToReach || newPlaceHowToReach || "Direct road travel or rail.";

      const fallbackImages: { [key: string]: string } = {
        heritage: "https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&q=80&w=1200",
        nature: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=1200",
        spiritual: "https://images.unsplash.com/photo-1601918774946-25832a4be0d6?auto=format&fit=crop&q=80&w=1200",
        beach: "https://images.unsplash.com/photo-1506929562872-bb421503ef21?auto=format&fit=crop&q=80&w=1200",
        adventure: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200",
      };

      const finalImage = newPlacePhoto || fallbackImages[newPlaceCategory] || fallbackImages.heritage;

      const newDest: Destination = {
        id: `custom-${Date.now()}`,
        name: newPlaceName,
        city: newPlaceCity,
        state: newPlaceState,
        category: newPlaceCategory,
        popularity: 4,
        popularityText: "AI-Verified Explorer Landmark",
        bestTimeToVisit: resolvedBestTime,
        entryFee: resolvedEntryFee,
        howToReach: resolvedHowToReach,
        description: newPlaceDesc,
        history: newPlaceHistory || checkResult.verificationDetail || `${newPlaceName} is a beautiful historical landmark situated in ${newPlaceCity}, offering rich culture and architectural beauty.`,
        mainImage: finalImage,
        bannerImage: "", // Fall back to mainImage in UI to conserve storage space
        highlights: newPlaceHighlights
          ? newPlaceHighlights.split(",").map((s) => s.trim()).filter(Boolean)
          : ["Rich cultural heritage", "Historic architecture", "Scenic environment"],
        virtualSpots: [
          {
            id: `custom-spot-${Date.now()}-1`,
            name: "The Main Viewing Archway",
            description: "Panoramic view of this custom explorer-contributed landmark.",
            imageUrl: "", // Fall back to mainImage in UI to conserve storage space
            audioDuration: "1:30",
            narrationText: `Welcome to ${newPlaceName}. This beautiful spot is cherished for its majestic architecture and historical significance, located in the scenic region of ${newPlaceCity}, ${newPlaceState}.`,
            coords: { x: 50, y: 50 }
          }
        ],
        reviews: [],
        isImageVerified: newPlacePhoto ? isImageMatchingApproved : undefined,
        imageVerificationReason: newPlacePhoto ? matchingDetail : undefined
      };

      const updated = [...destinations, newDest];
      setDestinations(updated);
      
      // Save to localStorage
      const savedCustom = localStorage.getItem("india_tourist_custom_destinations");
      let customList: Destination[] = [];
      if (savedCustom) {
        try {
          customList = JSON.parse(savedCustom);
        } catch (err) {
          customList = [];
        }
      }
      customList.push(newDest);
      localStorage.setItem("india_tourist_custom_destinations", JSON.stringify(customList));

      // Sync to Firestore
      try {
        const docData: any = {
          id: newDest.id,
          name: newDest.name,
          city: newDest.city,
          state: newDest.state,
          category: newDest.category,
          popularity: newDest.popularity,
          popularityText: newDest.popularityText,
          bestTimeToVisit: newDest.bestTimeToVisit,
          entryFee: newDest.entryFee,
          howToReach: newDest.howToReach,
          description: newDest.description,
          history: newDest.history,
          mainImage: newDest.mainImage,
          bannerImage: newDest.bannerImage,
          highlights: newDest.highlights,
          virtualSpots: newDest.virtualSpots,
          createdAt: new Date().toISOString()
        };

        if (newDest.isImageVerified !== undefined) {
          docData.isImageVerified = newDest.isImageVerified;
        }
        if (newDest.imageVerificationReason !== undefined) {
          docData.imageVerificationReason = newDest.imageVerificationReason;
        }

        await setDoc(doc(db, "custom_destinations", newDest.id), docData);
        console.log("Firestore destination sync succeeded");
      } catch (err) {
        console.error("Firestore sync write failed for destination:", err);
        try {
          handleFirestoreError(err, OperationType.WRITE, `custom_destinations/${newDest.id}`);
        } catch (e) {}
      }

      // Show temporary beautiful success feedback
      if (newPlacePhoto && !isImageMatchingApproved) {
        setPlaceSuccessMsg(
          `✓ Place registered successfully! Note: AI flagged the uploaded photo as incorrect or mismatching for this landmark (${matchingDetail}). We have added your place anyway, labeled with an Unverified Badge.`
        );
      } else {
        setPlaceSuccessMsg(
          `✓ Place registered successfully! ${checkResult.verificationDetail} ${checkResult.imageVerificationDetail || ""}`
        );
      }

      // Select the new destination immediately!
      setSelectedDest(newDest);

      // Async reset with delay to read victory message
      setTimeout(() => {
        setNewPlaceName("");
        setNewPlaceCity("");
        setNewPlaceDesc("");
        setNewPlaceHistory("");
        setNewPlacePhoto(null);
        setNewPlacePhotoFileName(null);
        setPlaceSuccessMsg(null);
        setIsAddingDest(false);
      }, 5500);

    } catch (err: any) {
      console.error("Verification engine failed:", err);
      setPlaceErrorMsg(err?.message || "Connection failure with verifying servers.");
    } finally {
      setIsVerifyingPlace(false);
    }
  };

  // Reset custom registry back to defaults
  const handleResetDestinations = () => {
    localStorage.removeItem("india_tourist_custom_destinations");
    setDestinations(indianDestinations);
    setSelectedDest(indianDestinations[0]);
    setIsAddingDest(false);
  };

  // Unique lists for states and natures in filters
  const availableStates = ["All", ...Array.from(new Set(destinations.map((d) => d.state)))];
  const availableNatures = ["All", "heritage", "nature", "spiritual", "beach", "adventure"];

  // Filter & Search Logic
  const filteredDestinations = destinations
    .filter((dest) => {
      const matchesSearch =
        dest.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dest.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dest.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
        dest.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesState = selectedState === "All" || dest.state === selectedState;
      const matchesNature = selectedNature === "All" || dest.category === selectedNature;

      return matchesSearch && matchesState && matchesNature;
    })
    .sort((a, b) => {
      if (sortBy === "popularity") {
        return b.popularity - a.popularity; // Highest first
      } else {
        return a.name.localeCompare(b.name); // Alphabetical
      }
    });

  return (
    <div className="min-h-screen bg-[#050505] font-sans text-white/90 antialiased selection:bg-[#d4af37]/80 selection:text-black pb-4 relative ambient-dots" id="india-travel-root">
      {/* Top Offline Notification Header */}
      <AnimatePresence>
        {(isOffline || isFirestoreOffline) && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-amber-950/90 border-b border-amber-800 text-amber-300 py-2.5 px-4 text-xs font-mono font-medium text-center flex items-center justify-center gap-2 shadow-inner select-none"
          >
            <WifiOff className="w-4 h-4 animate-pulse shrink-0 text-amber-500" />
            <span>
              {isOffline
                ? "Simulated Wilderness Offline Mode Active. Renders preloaded atlas guides, custom daily itineraries, and local storage reviews."
                : "Could not reach Cloud Firestore backend. Operating in local cached offline mode (fully functional with preloaded offline guides & local reviews)."}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Header/Navbar Navigation bar */}
      <header className="sticky top-0 bg-[#0a0a0a]/90 backdrop-blur-md border-b border-white/10 z-40 transition-all" id="main-navigation-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo Brand Row */}
          <div className="flex items-center justify-between w-full md:w-auto" id="header-brand-logo-container">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#d4af37] shadow-xl">
                <Compass className="w-5.5 h-5.5 text-[#d4af37] animate-spin" style={{ animationDuration: "14s" }} />
              </div>
              <div>
                <h1 className="text-xl font-serif text-[#d4af37] tracking-tight leading-tight">
                  BharatYatra
                </h1>
                <span className="text-[10px] text-white/40 font-mono tracking-widest block mt-0.5 uppercase">
                  India Travel Guide
                </span>
              </div>
            </div>

            {/* Mobile-only status indicator and Data Downloader */}
            <div className="flex md:hidden items-center gap-2 text-[10px] font-mono font-bold" id="mobile-live-indicator">
              <button
                onClick={() => {
                  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(indianDestinations, null, 2));
                  const downloadAnchor = document.createElement('a');
                  downloadAnchor.setAttribute("href", dataStr);
                  downloadAnchor.setAttribute("download", "indian_destinations_data.json");
                  document.body.appendChild(downloadAnchor);
                  downloadAnchor.click();
                  downloadAnchor.remove();
                }}
                className="flex items-center gap-1 bg-[#d4af37]/10 border border-[#d4af37]/30 px-2 py-1.5 rounded-xl text-[#d4af37] cursor-pointer"
                title="Download full destinations dataset as JSON"
              >
                <Download className="w-3 h-3" />
                <span>JSON</span>
              </button>
              <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl text-white/70">
                <span className={`w-1.5 h-1.5 rounded-full ${(isOffline || isFirestoreOffline) ? "bg-amber-500 animate-ping" : "bg-emerald-500 animate-ping"}`} />
                {(isOffline || isFirestoreOffline) ? "Offline" : "Online"}
              </div>
            </div>
          </div>

          {/* Fully Responsive Tab Selector */}
          <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 w-full md:w-auto justify-between md:justify-start" id="main-tab-nav-bar">
            <button
              onClick={() => setActiveTab("explore")}
              id="nav-explore-btn"
              className={`flex-1 md:flex-initial px-3 sm:px-4 py-2 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all outline-none ${
                activeTab === "explore"
                  ? "bg-[#d4af37] text-black shadow-md shadow-[#d4af37]/15"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <Compass className="w-3.5 h-3.5" /> <span>Explore</span>
            </button>
            <button
              onClick={() => setActiveTab("scanner")}
              id="nav-scanner-btn"
              className={`flex-1 md:flex-initial px-3 sm:px-4 py-2 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all outline-none ${
                activeTab === "scanner"
                  ? "bg-[#d4af37] text-black shadow-md shadow-[#d4af37]/15"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <Camera className="w-3.5 h-3.5" /> <span><span className="hidden sm:inline">AI Monument </span>Scanner</span>
            </button>
            <button
              onClick={() => setActiveTab("dashboard")}
              id="nav-dashboard-btn"
              className={`flex-1 md:flex-initial px-3 sm:px-4 py-2 rounded-lg text-[10px] sm:text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all outline-none ${
                activeTab === "dashboard"
                  ? "bg-[#d4af37] text-black shadow-md shadow-[#d4af37]/15"
                  : "text-white/60 hover:text-white hover:bg-white/5"
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" /> <span><span className="hidden sm:inline">Trip </span>Dashboard</span>
            </button>
          </nav>

          {/* Desktop-only Live System Indicator & Downloader */}
          <div className="hidden md:flex items-center gap-3 text-xs font-mono font-bold" id="desktop-live-indicator">
            <button
              onClick={() => {
                const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(indianDestinations, null, 2));
                const downloadAnchor = document.createElement('a');
                downloadAnchor.setAttribute("href", dataStr);
                downloadAnchor.setAttribute("download", "indian_destinations_data.json");
                document.body.appendChild(downloadAnchor);
                downloadAnchor.click();
                downloadAnchor.remove();
              }}
              className="flex items-center gap-1.5 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 border border-[#d4af37]/30 px-3 py-1.5 rounded-xl text-[#d4af37] transition-all cursor-pointer"
              title="Download full destinations dataset as JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Data</span>
            </button>
            <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl text-white/70">
              <span className={`w-2 h-2 rounded-full ${(isOffline || isFirestoreOffline) ? "bg-amber-500 animate-ping" : "bg-emerald-500 animate-ping"}`} />
              {isOffline ? "Simulated Offline" : isFirestoreOffline ? "Offline Cache" : "Online Engine"}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <AnimatePresence mode="wait">
          {activeTab === "explore" && (
            <motion.div
              key="explore"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6 animate-fade-in"
            >
              {/* Search Inputs & Filters Panel */}
              <div className="bg-[#0a0a0a] rounded-3xl border border-white/10 shadow-2xl p-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  
                  {/* Search Query Input */}
                  <div className="md:col-span-4 relative">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input
                      type="text"
                      placeholder="Search state, monument, or historical legacy..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full text-xs font-sans bg-[#151515] border border-white/5 rounded-xl pl-10 pr-4 py-3 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/30"
                    />
                  </div>

                  {/* State Filter dropdown */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest shrink-0">State:</span>
                    <select
                      value={selectedState}
                      onChange={(e) => setSelectedState(e.target.value)}
                      className="w-full text-xs font-sans bg-[#151515] border border-white/5 rounded-xl px-3 py-2.5 outline-none focus:border-[#d4af37]/50 text-white"
                    >
                      {availableStates.map((st) => (
                        <option key={st} value={st} className="bg-[#0c0c0c] text-white">
                          {st === "All" ? "All Indian States" : st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Nature / Category selection */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest shrink-0">Nature:</span>
                    <select
                      value={selectedNature}
                      onChange={(e) => setSelectedNature(e.target.value)}
                      className="w-full text-xs font-sans bg-[#151515] border border-white/5 rounded-xl px-3 py-2.5 outline-none focus:border-[#d4af37]/50 text-white capitalize"
                    >
                      {availableNatures.map((nt) => (
                        <option key={nt} value={nt} className="bg-[#0c0c0c] text-white">
                          {nt === "All" ? "All Categories" : nt}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Sorting metric inputs */}
                  <div className="md:col-span-2 flex items-center gap-2">
                    <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest shrink-0">Sort:</span>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="w-full text-xs font-sans bg-[#151515] border border-white/5 rounded-xl px-3 py-2.5 outline-none focus:border-[#d4af37]/50 text-white"
                    >
                      <option value="popularity">★ Popularity</option>
                      <option value="alphabetical">A-Z Name</option>
                    </select>
                  </div>

                </div>
              </div>

              {/* Browse Body Split View */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left Side: Destination Grid list */}
                <div className="lg:col-span-15 space-y-4 lg:col-span-5">
                  <div className="bg-[#080808] rounded-3xl border border-white/10 shadow-xl p-6">
                    <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                      <h3 className="text-sm font-bold font-serif text-white uppercase tracking-wider flex items-center gap-1.5">
                        <span>Destinations Registry ({filteredDestinations.length})</span>
                      </h3>
                      <button
                        onClick={() => setIsAddingDest(!isAddingDest)}
                        className={`text-[10px] font-mono font-semibold uppercase px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1 shrink-0 ${
                          isAddingDest
                            ? "bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400"
                            : "bg-[#d4af37]/10 hover:bg-[#d4af37]/20 border border-[#d4af37]/30 text-[#d4af37]"
                        }`}
                      >
                        {isAddingDest ? "Close Form" : "➕ Register Place"}
                      </button>
                    </div>

                    {/* Highly interactive Place Creator Panel */}
                    <AnimatePresence>
                      {isAddingDest && (
                        <motion.form
                          onSubmit={handleCreatePlace}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-[#111111] rounded-2xl border border-[#d4af37]/30 p-4 mb-4 space-y-3 font-sans overflow-hidden"
                        >
                          <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-1">
                            <h4 className="text-xs font-bold text-[#d4af37] font-mono tracking-wider uppercase flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                              Add Custom Landmark
                            </h4>
                            <button
                              type="button"
                              onClick={() => setIsAddingDest(false)}
                              className="text-white/40 hover:text-white text-[10px]"
                            >
                              Cancel
                            </button>
                          </div>

                          {/* AI Verification Status Feedbacks */}
                          {isVerifyingPlace && (
                            <div className="bg-[#d4af37]/10 border border-[#d4af37]/30 rounded-xl p-3 text-white text-[11px] flex items-center gap-2.5 animate-pulse">
                              <div className="w-4 h-4 rounded-full border-2 border-[#d4af37] border-t-transparent animate-spin shrink-0" />
                              <div className="font-mono text-[10px]">
                                <span className="text-[#d4af37] font-bold uppercase mr-1">AI Scan Queue:</span>
                                Verifying landmark existence in India & checking data safety compliance protocols...
                              </div>
                            </div>
                          )}

                          {placeErrorMsg && (
                            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-[11px] space-y-1">
                              <span className="font-bold uppercase font-mono tracking-wide block text-[10px]">⚠ AI Scan Blocked</span>
                              <p className="font-sans text-xs/normal text-white/95">{placeErrorMsg}</p>
                            </div>
                          )}

                          {placeSuccessMsg && (
                            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-emerald-400 text-[11px] space-y-1">
                              <span className="font-bold uppercase font-mono tracking-wide block text-[10px]">✓ AI Check Approved</span>
                              <p className="font-sans text-xs/normal text-white/95">{placeSuccessMsg}</p>
                            </div>
                          )}

                          <div className="space-y-2 text-xs">
                            {/* Landmark Name */}
                            <div>
                              <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">Landmark Name *</label>
                              <input
                                type="text"
                                required
                                placeholder="e.g. Meenakshi Amman Temple"
                                value={newPlaceName}
                                onChange={(e) => setNewPlaceName(e.target.value)}
                                className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-2 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 text-white/90"
                              />
                            </div>

                            {/* Location City and State */}
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">City *</label>
                                <input
                                  type="text"
                                  required
                                  placeholder="e.g. Madurai"
                                  value={newPlaceCity}
                                  onChange={(e) => setNewPlaceCity(e.target.value)}
                                  className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-2 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 text-white/90"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">State *</label>
                                <select
                                  value={newPlaceState}
                                  onChange={(e) => setNewPlaceState(e.target.value)}
                                  className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-2 py-2 outline-none focus:border-[#d4af37]/50 text-white"
                                >
                                  <optgroup label="States of India" className="bg-[#111111] text-[#d4af37] font-semibold text-[10px]">
                                    {[
                                      "Andhra Pradesh",
                                      "Arunachal Pradesh",
                                      "Assam",
                                      "Bihar",
                                      "Chhattisgarh",
                                      "Goa",
                                      "Gujarat",
                                      "Haryana",
                                      "Himachal Pradesh",
                                      "Jharkhand",
                                      "Karnataka",
                                      "Kerala",
                                      "Madhya Pradesh",
                                      "Maharashtra",
                                      "Manipur",
                                      "Meghalaya",
                                      "Mizoram",
                                      "Nagaland",
                                      "Odisha",
                                      "Punjab",
                                      "Rajasthan",
                                      "Sikkim",
                                      "Tamil Nadu",
                                      "Telangana",
                                      "Tripura",
                                      "Uttar Pradesh",
                                      "Uttarakhand",
                                      "West Bengal"
                                    ].map(st => (
                                      <option key={st} value={st} className="bg-[#111111] text-white font-sans">{st}</option>
                                    ))}
                                  </optgroup>
                                  <optgroup label="Union Territories of India" className="bg-[#111111] text-[#d4af37] font-semibold text-[10px]">
                                    {[
                                      "Andaman and Nicobar Islands",
                                      "Chandigarh",
                                      "Dadra and Nagar Haveli and Daman and Diu",
                                      "Delhi (NCT)",
                                      "Jammu & Kashmir",
                                      "Ladakh",
                                      "Lakshadweep",
                                      "Puducherry",
                                      "Union Territory (India)"
                                    ].map(ut => (
                                      <option key={ut} value={ut} className="bg-[#111111] text-white font-sans">{ut}</option>
                                    ))}
                                  </optgroup>
                                </select>
                              </div>
                            </div>

                            {/* Vibe / Category */}
                            <div>
                              <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">Vibe / Category</label>
                              <select
                                value={newPlaceCategory}
                                onChange={(e) => setNewPlaceCategory(e.target.value as any)}
                                className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-2 py-2 outline-none focus:border-[#d4af37]/50 text-white capitalize"
                              >
                                {["heritage", "nature", "spiritual", "beach", "adventure"].map(cat => (
                                  <option key={cat} value={cat} className="bg-[#111111]">{cat}</option>
                                ))}
                              </select>
                            </div>


                            {/* Description */}
                            <div>
                              <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">Short Description *</label>
                              <textarea
                                required
                                rows={2}
                                placeholder="Describe the spiritual, historical, or scenic appeal..."
                                value={newPlaceDesc}
                                onChange={(e) => setNewPlaceDesc(e.target.value)}
                                className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-1.5 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 resize-none text-white/90"
                              />
                            </div>

                            {/* Support details */}
                            <div>
                              <label className="text-[10px] font-mono font-bold text-white/50 block mb-1 uppercase">Historical Core Narrative</label>
                              <textarea
                                rows={2}
                                placeholder="Ancient legendary history or builder details..."
                                value={newPlaceHistory}
                                onChange={(e) => setNewPlaceHistory(e.target.value)}
                                className="w-full text-xs font-sans bg-[#1a1a1a] border border-white/10 rounded-xl px-3 py-1.5 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/20 resize-none text-white/90"
                              />
                            </div>

                            {/* Photo Upload with AI Verification */}
                            <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] font-mono font-bold text-[#d4af37] block uppercase flex items-center gap-1">
                                  <Camera className="w-3.5 h-3.5" />
                                  Upload Photo
                                </label>
                                <span className="text-[9px] text-white/40 font-mono bg-white/5 border border-white/10 px-1.5 py-0.5 rounded uppercase">
                                  AI Verified Option
                                </span>
                              </div>
                              
                              <p className="text-[10px] leading-relaxed text-white/55 font-sans">
                                Gemini AI will scan your photo to ensure it is <span className="text-[#d4af37] font-semibold">safe</span> and <span className="text-[#d4af37] font-semibold">actually matches</span> this destination before uploading.
                              </p>

                              {!newPlacePhoto ? (
                                <div className="space-y-3">
                                  <div className="border border-dashed border-white/20 hover:border-[#d4af37]/40 rounded-xl p-4 transition-colors relative cursor-pointer group bg-[#161616]">
                                    <input
                                      id="place-photo-input"
                                      type="file"
                                      accept="image/*"
                                      onChange={handlePhotoUpload}
                                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    />
                                    <div className="flex flex-col items-center justify-center space-y-1.5 text-center">
                                      <Upload className="w-5 h-5 text-white/40 group-hover:text-[#d4af37] transition-colors" />
                                      <span className="text-[11px] font-sans font-medium text-white/70 group-hover:text-white transition-colors">
                                        Select photo or drag & drop here
                                      </span>
                                      <span className="text-[9px] text-white/35 font-mono">
                                        PNG, JPG, or WEBP up to 5MB
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between text-xs text-white/25">
                                    <div className="border-t border-white/10 flex-1"></div>
                                    <span className="px-2 font-mono text-[9px] uppercase tracking-wider">OR GENERATE</span>
                                    <div className="border-t border-white/10 flex-1"></div>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={handleGenerateAIImage}
                                    disabled={isGeneratingAIImage}
                                    className={`w-full py-2 px-3 rounded-lg border border-[#d4af37]/30 text-[#d4af37] bg-[#d4af37]/5 hover:bg-[#d4af37]/15 disabled:bg-zinc-800 disabled:text-zinc-500 disabled:border-zinc-700/50 transition-all font-semibold font-mono text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                                      isGeneratingAIImage ? "animate-pulse" : ""
                                    }`}
                                  >
                                    <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
                                    {isGeneratingAIImage ? "Generating scenic travel photo..." : "Generate Scenic Photo with AI"}
                                  </button>
                                </div>
                              ) : (
                                <div className="relative overflow-hidden rounded-xl border border-[#d4af37]/30 bg-[#222] p-2 flex items-center gap-3">
                                  <img
                                    src={newPlacePhoto}
                                    alt="Selected preview"
                                    className="w-14 h-14 object-cover rounded-lg border border-white/10"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <h5 className="text-[11px] font-semibold text-white truncate font-sans">
                                      {newPlacePhotoFileName || "custom-upload.jpg"}
                                    </h5>
                                    <p className="text-[9px] text-emerald-400 font-mono mt-0.5 uppercase tracking-wider flex items-center gap-1">
                                      <Sparkles className="w-2.5 h-2.5" /> Ready for AI audit
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={handleDiscardPhoto}
                                    className="p-1.5 bg-red-500/10 hover:bg-red-500/25 text-red-500 hover:text-red-400 rounded-lg transition-colors border border-red-500/20 shrink-0 cursor-pointer"
                                    title="Discard photo"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>

                            <button
                              type="submit"
                              disabled={isVerifyingPlace}
                              className={`w-full text-black transition-all py-2 rounded-xl font-bold uppercase tracking-wider text-[10px] mt-2 block duration-200 shadow-md cursor-pointer ${
                                isVerifyingPlace
                                  ? "bg-zinc-700 text-zinc-400 cursor-not-allowed border border-white/5"
                                  : "bg-[#d4af37] hover:bg-[#bfa032] hover:scale-[1.01] active:scale-95 shadow-[#d4af37]/10"
                              }`}
                            >
                              {isVerifyingPlace ? "AI Scan & Image Verification..." : "Plot Lands & AI-Verify Location"}
                            </button>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    {/* Responsive scrolling row/block */}
                    <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                      {filteredDestinations.map((dest) => {
                        const isSelected = selectedDest?.id === dest.id;
                        const isFav = favorites.includes(dest.id);
                        return (
                          <div
                            key={dest.id}
                            onClick={() => {
                              setSelectedDest(dest);
                              if (activeItineraryDay && activeItineraryDay.destinationId !== dest.id) {
                                setActiveItineraryDay(null);
                              }
                            }}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center gap-4 relative group ${
                              isSelected
                                ? "bg-[#d4af37]/10 border-[#d4af37]/30 shadow-sm"
                                : "bg-white/5 hover:bg-white/10 border-white/5"
                            }`}
                          >
                            <SafeImage
                              src={dest.mainImage}
                              alt={dest.name}
                              className="w-16 h-16 object-cover rounded-xl shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <h4 className="text-xs font-bold text-white truncate group-hover:text-[#d4af37] transition-colors font-serif">
                                  {dest.name}
                                </h4>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleToggleFavorite(dest.id);
                                  }}
                                  className="text-white/35 hover:text-red-500 p-1 rounded transition-colors self-start shrink-0"
                                >
                                  <Heart className={`w-3.5 h-3.5 ${isFav ? "text-red-500 fill-red-500" : ""}`} />
                                </button>
                              </div>

                              <div className="text-[10px] text-white/50 flex items-center gap-1 truncate mt-1 font-mono">
                                <MapPin className="w-3 h-3 text-[#d4af37]" />
                                {dest.city}, {dest.state}
                              </div>

                              {dest.isImageVerified !== undefined && (
                                <div className="mt-1 flex items-center">
                                  {dest.isImageVerified ? (
                                    <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold flex items-center gap-0.5" title={dest.imageVerificationReason || "Image matches monument exactly!"}>
                                      ✓ Photo Verified
                                    </span>
                                  ) : (
                                    <span className="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold flex items-center gap-0.5" title={dest.imageVerificationReason || "AI flagged photo as potentially incorrect for this destination"}>
                                      ⚠ Photo Unverified
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="flex items-center justify-between mt-2.5">
                                <span className="bg-white/10 text-white/70 border border-white/10 px-2 py-0.5 rounded-md text-[9px] font-mono capitalize">
                                  {dest.category}
                                </span>
                                <div className="flex items-center gap-0.5 text-xs text-yellow-500 font-bold">
                                  <Star className="w-3 h-3 fill-yellow-500 text-yellow-500" />
                                  <span>4.9</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {filteredDestinations.length === 0 && (
                        <div className="text-center py-12 bg-white/5 rounded-2xl border border-dashed border-white/10">
                          <Compass className="w-8 h-8 text-white/30 animate-spin mx-auto mb-2" />
                          <div className="text-xs font-bold text-white/50">No destinations found.</div>
                          <p className="text-[10px] text-white/30 mt-1">Try resetting state or nature filter to search universally.</p>
                        </div>
                      )}
                    </div>

                    {/* Reset Button if custom destinations exist */}
                    {destinations.length > indianDestinations.length && (
                      <div className="mt-4 pt-3 border-t border-white/5 flex justify-end">
                        <button
                          onClick={handleResetDestinations}
                          className="text-[10px] font-mono text-white/40 hover:text-red-400 transition-colors"
                        >
                          Clear Custom Registered Places ↺
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Side: Active Detailed information */}
                <div className="lg:col-span-7">
                  {selectedDest ? (
                    <div className="space-y-6">
                      {/* Active Guided Tour Path for Itinerary day */}
                      {activeItineraryDay && activeItineraryDay.destinationId === selectedDest.id && (
                        <div className="bg-gradient-to-r from-[#d4af37]/15 to-neutral-900 border border-[#d4af37]/35 rounded-3xl p-5 shadow-xl hover:border-[#d4af37]/50 transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="space-y-1.5 min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#d4af37] animate-pulse" />
                              <span className="text-[9px] uppercase font-mono font-bold text-[#d4af37] tracking-widest">
                                Active Guided Day Tour
                              </span>
                            </div>
                            <h3 className="text-sm font-bold font-serif text-white leading-snug">
                              Day {activeItineraryDay.dayNumber}: {activeItineraryDay.dayTitle}
                            </h3>
                            <p className="text-[10px] text-white/40 font-mono">
                              Trip: <span className="text-[#d4af37] font-semibold">{activeItineraryDay.itineraryTitle}</span>
                            </p>
                            
                            {/* List activities */}
                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                              {activeItineraryDay.activities.map((act, i) => (
                                <span key={i} className="bg-white/5 text-[#d4af37] border border-white/10 text-[9px] px-2.5 py-0.5 rounded-lg font-mono">
                                  ✓ {act}
                                </span>
                              ))}
                            </div>
                          </div>
                          
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0 w-full md:w-auto">
                            {(() => {
                              const nextDayIndex = activeItineraryDay.daysList.findIndex(d => d.dayNumber === activeItineraryDay.dayNumber + 1);
                              if (nextDayIndex !== -1) {
                                const nextDay = activeItineraryDay.daysList[nextDayIndex];
                                const nextDest = destinations.find(d => d.id === nextDay.destinationId);
                                return (
                                  <button
                                    onClick={() => {
                                      if (nextDest) {
                                        setSelectedDest(nextDest);
                                        setActiveItineraryDay({
                                          itineraryId: activeItineraryDay.itineraryId,
                                          itineraryTitle: activeItineraryDay.itineraryTitle,
                                          dayNumber: nextDay.dayNumber,
                                          dayTitle: nextDay.title,
                                          destinationId: nextDest.id,
                                          activities: nextDay.activities,
                                          daysList: activeItineraryDay.daysList
                                        });
                                      }
                                    }}
                                    className="text-[10px] font-sans font-bold bg-[#d4af37] hover:bg-[#bfa032] text-black px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all hover:scale-[1.01]"
                                  >
                                    Next Day {nextDay.dayNumber} {nextDest ? `(${nextDest.name})` : ""}
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                );
                              } else {
                                return (
                                  <button
                                    onClick={() => {
                                      setActiveItineraryDay(null);
                                    }}
                                    className="text-[10px] font-sans font-medium text-white/70 bg-white/5 border border-white/10 hover:bg-white/10 px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition-all"
                                  >
                                    End Guided Tour
                                  </button>
                                );
                              }
                            })()}
                          </div>
                        </div>
                      )}

                      {/* Destination Header Banner card */}
                      <div className="bg-[#080808] rounded-3xl border border-white/10 shadow-xl overflow-hidden">
                        <div className="h-56 relative bg-zinc-950">
                          <SafeImage
                              src={selectedDest.bannerImage || selectedDest.mainImage}
                              alt={selectedDest.name}
                              className="w-full h-full object-cover opacity-60"
                              iconType="sparkles"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-transparent flex items-end p-6">
                            <div>
                              <span className="text-[#d4af37] text-[10px] font-bold font-mono tracking-widest uppercase bg-[#d4af37]/10 backdrop-blur-sm px-2.5 py-1 rounded-md mb-2 border border-[#d4af37]/20 inline-block capitalize">
                                {selectedDest.category}
                              </span>
                              <h2 className="text-2xl font-bold font-serif text-white mt-1 flex items-center gap-2 flex-wrap">
                                <span>{selectedDest.name}</span>
                                {selectedDest.isImageVerified !== undefined && (
                                  <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-lg border flex items-center gap-0.5 ${
                                    selectedDest.isImageVerified
                                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                      : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                  }`} title={selectedDest.imageVerificationReason}>
                                    {selectedDest.isImageVerified ? "✓ Verified Photo" : "⚠ Unverified Photo Match"}
                                  </span>
                                )}
                              </h2>
                              <p className="text-xs text-white/60 flex items-center gap-1 mt-1 font-sans">
                                <Navigation className="w-3 h-3 text-[#d4af37] shrink-0" />
                                {selectedDest.city}, {selectedDest.state}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Overview Text Summary */}
                        <div className="p-6">
                          <p className="text-xs text-white/80 leading-relaxed font-serif mb-5 border-l-4 border-[#d4af37] pl-4">
                            {selectedDest.description}
                          </p>

                          {selectedDest.isImageVerified === false && selectedDest.imageVerificationReason && (
                            <div className="mb-5 p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/15 text-[11px] text-amber-300 font-sans leading-relaxed">
                              <span className="font-bold font-mono tracking-wider text-[10px] uppercase block mb-1">⚠ Landmark Photo Notice</span>
                              {selectedDest.imageVerificationReason}
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-b border-white/5 py-5 my-5">
                            <div className="space-y-3 font-sans text-xs">
                              <h4 className="text-[9px] font-bold font-mono text-white/40 uppercase tracking-widest mb-1">
                                Travel Logistics Info
                              </h4>
                              <div className="flex items-start gap-2">
                                <Clock className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                                <div className="leading-tight">
                                  <span className="font-semibold text-[#d4af37] font-serif">Best Time: </span>
                                  <span className="text-white/70">{selectedDest.bestTimeToVisit}</span>
                                </div>
                              </div>

                              <div className="flex items-start gap-2">
                                <Coins className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                                <div className="leading-tight">
                                  <span className="font-semibold text-[#d4af37] font-serif">Entry Fee: </span>
                                  <span className="text-white/70">{selectedDest.entryFee}</span>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-3 font-sans text-xs">
                              <h4 className="text-[9px] font-bold font-mono text-white/40 uppercase tracking-widest mb-1">
                                Arrival Direction Guidelines
                              </h4>
                              <div className="flex items-start gap-2">
                                <Navigation className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                                <p className="text-white/70 leading-tight font-sans">
                                  {selectedDest.howToReach}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Historical background section */}
                          <div className="space-y-2">
                            <h3 className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest">
                              Deep History & Heritage Core
                            </h3>
                            <p className="text-xs text-white/80 leading-relaxed font-sans bg-white/5 border border-white/5 p-4 rounded-2xl">
                              {selectedDest.history}
                            </p>
                          </div>

                          {/* Highlights bullets block */}
                          <div className="mt-5 space-y-2.5">
                            <h3 className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest">
                              Key Visual Highlights
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              {selectedDest.highlights.map((high, idx) => (
                                <div key={idx} className="flex items-start gap-1.5 text-xs text-white/80 font-medium">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] shrink-0 mt-1.5" />
                                  <span>{high}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Same-City Closest Tourist Places Section */}
                          <div className="mt-6 pt-5 border-t border-white/5 space-y-3" id="closest-tourist-places-block">
                            <h3 className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#d4af37]" />
                              Landmarks in {selectedDest.city}
                            </h3>
                            {(() => {
                              const nearby = getNextClosestDestinationsInSameCity(selectedDest, destinations);
                              if (nearby.length > 0) {
                                return (
                                  <div className="space-y-2.5">
                                    <p className="text-[11px] text-white/60 font-sans">
                                      We found {nearby.length} other tourist {nearby.length === 1 ? "place" : "places"} registered in <span className="text-[#d4af37] font-semibold">{selectedDest.city}</span>. Here is the closest option sorted by relative distance:
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                                      {nearby.map(({ destination, distance }) => (
                                        <div 
                                          key={destination.id} 
                                          className="group/nearby relative bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 rounded-2xl p-3.5 flex flex-col justify-between transition-all hover:border-[#d4af37]/35 shadow-sm"
                                        >
                                          <div>
                                            <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                              <span className="text-[10px] font-mono text-[#d4af37] bg-[#d4af37]/10 px-2.5 py-0.5 rounded-md border border-[#d4af37]/15 font-bold">
                                                {distance} km away
                                              </span>
                                              <span className="text-[9px] font-mono font-bold text-white/30 uppercase tracking-widest">
                                                {destination.category}
                                              </span>
                                            </div>
                                            <h4 className="text-xs font-semibold text-white tracking-tight group-hover/nearby:text-[#d4af37] transition-colors line-clamp-1 font-serif">
                                              {destination.name}
                                            </h4>
                                            <p className="text-[10px] text-white/50 line-clamp-2 mt-1 mb-3 leading-relaxed font-sans">
                                              {destination.description}
                                            </p>
                                          </div>
                                          <button
                                            onClick={() => {
                                              setSelectedDest(destination);
                                              const detailsElem = document.getElementById("selected-destination-details-container");
                                              try {
                                                if (detailsElem) {
                                                  detailsElem.scrollIntoView({ behavior: "smooth" });
                                                } else {
                                                  window.scrollTo({ top: 300, behavior: "smooth" });
                                                }
                                              } catch (e) {
                                                console.warn("Smooth scroll to destination details failed/blocked:", e);
                                              }
                                            }}
                                            className="w-full py-1.5 bg-white/5 hover:bg-[#d4af37] text-white hover:text-black rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1 cursor-pointer border border-white/10 group-hover/nearby:border-[#d4af37]/30"
                                          >
                                            Explore Landmark <ArrowRight className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              } else {
                                return (
                                  <div className="bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-4 text-center font-sans">
                                    <p className="text-[11px] text-white/40 leading-relaxed">
                                      No other registered attractions found in <span className="text-white/60 font-semibold">{selectedDest.city}</span> yet.
                                    </p>
                                    <p className="text-[10px] text-white/35 mt-1">
                                      Want to map out relative distances? Register a new landmark in <span className="text-[#d4af37]">{selectedDest.city}</span> using our "Register Place" form above!
                                    </p>
                                  </div>
                                );
                              }
                            })()}
                          </div>
                        </div>

                      </div>

                      {/* Interactive Virtual Tour Inner Submodule */}
                      <VirtualTour destination={selectedDest} />

                      {/* User Reviews Module */}
                      <div className="bg-[#080808] rounded-3xl border border-white/10 shadow-xl p-6 space-y-6" id="reviews-block">
                        <div>
                          <span className="text-xs font-bold font-mono text-white/40 uppercase tracking-widest block mb-1">
                            Traveler Contributions
                          </span>
                          <h3 className="text-lg font-bold font-serif text-white flex items-center gap-1.5">
                            <MessageSquare className="w-5 h-5 text-[#d4af37]" />
                            Community Reviews & Feedback
                          </h3>
                        </div>

                        {/* Add Review inline form */}
                        <form onSubmit={(e) => handleAddReview(selectedDest.id, e)} className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-4">
                          <span className="text-[10px] font-bold font-mono text-white/40 uppercase tracking-widest block">
                            Have you visited {selectedDest.name}? Share your review
                          </span>

                          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                            <div className="md:col-span-8">
                              <input
                                type="text"
                                required
                                placeholder="Your Name or Traveler Handle"
                                value={reviewName}
                                onChange={(e) => setReviewName(e.target.value)}
                                className="w-full text-xs font-sans bg-[#111111] border border-white/10 rounded-xl px-3 py-2.5 outline-none focus:border-[#d4af37]/50 text-white placeholder:text-white/30"
                              />
                            </div>

                            <div className="md:col-span-4 flex items-center gap-2 bg-[#111111] px-3 py-1.5 rounded-xl border border-white/10">
                              <span className="text-[9px] font-bold text-white/40 font-mono">Rating:</span>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => setReviewRating(st)}
                                    className="outline-none"
                                  >
                                    <Star className={`w-3.5 h-3.5 hover:scale-110 transition-transform ${st <= reviewRating ? "text-yellow-500 fill-yellow-500" : "text-white/25"}`} />
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
                            <div className="flex-1 relative">
                              <input
                                type="text"
                                required
                                placeholder="Write your travel recommendations and feedback (e.g. ideal times, guides options)..."
                                value={reviewComment}
                                onChange={(e) => setReviewComment(e.target.value)}
                                className="w-full text-xs font-sans bg-[#111111] border border-white/10 rounded-xl px-3 py-2.5 outline-none focus:border-[#d4af37]/50 pr-12 text-white placeholder:text-white/30"
                              />
                              <button
                                type="submit"
                                className="absolute right-2 top-1/2 -translate-y-1/2 bg-[#d4af37] text-black p-1.5 rounded-lg hover:bg-[#bfa032] transition-colors shrink-0"
                              >
                                <Send className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <label className="cursor-pointer flex items-center justify-center gap-1.5 bg-[#111111] hover:bg-neutral-900 border border-white/10 h-[38px] px-4 rounded-xl transition-all text-xs font-mono text-white/70 hover:text-white">
                                <Camera className="w-3.5 h-3.5 text-[#d4af37]" />
                                <span>Add Photo</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleReviewPhotoSelect}
                                  className="hidden"
                                />
                              </label>

                              {reviewPhoto && (
                                <div className="relative flex items-center gap-2 bg-[#111111] h-[38px] px-2.5 rounded-xl border border-[#d4af37]/30 pr-8">
                                  <img
                                    src={reviewPhoto}
                                    alt="Preview"
                                    className="w-6 h-6 rounded object-cover border border-white/10"
                                  />
                                  <span className="text-[10px] font-mono text-[#d4af37] font-semibold">1 Snap</span>
                                  <button
                                    type="button"
                                    onClick={() => setReviewPhoto(null)}
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-red-400 p-0.5 transition-colors"
                                    title="Remove photo"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </form>

                        {/* Reviews list render */}
                        <div className="space-y-4">
                          {/* Combine custom reviews and loaded reviews */}
                          {[...(customReviews[selectedDest.id] || []), ...selectedDest.reviews]
                            .filter((rev) => {
                              if (!rev.photoUrl) return true;
                              const lowerUrl = rev.photoUrl.toLowerCase();
                              // Filter out reviews that contain local AI-generated assets
                              const isAiPhoto = lowerUrl.includes('assets/images/') || (!lowerUrl.startsWith('http') && !lowerUrl.startsWith('data:'));
                              return !isAiPhoto;
                            })
                            .map((rev) => (
                            <div key={rev.id} className="border-b border-white/5 pb-4 last:border-b-0">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-8 h-8 rounded-full bg-white/10 font-semibold text-[#d4af37] border border-[#d4af37]/25 font-serif flex items-center justify-center text-xs shrink-0 uppercase">
                                    {rev.userName.charAt(0)}
                                  </div>
                                  <div>
                                    <div className="text-xs font-bold text-white leading-tight font-serif">
                                      {rev.userName}
                                    </div>
                                    <span className="text-[9px] text-white/40 font-mono">{rev.date}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-0.5">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star key={i} className={`w-3 h-3 ${i < rev.rating ? "text-yellow-500 fill-yellow-500" : "text-white/10"}`} />
                                  ))}
                                </div>
                              </div>

                              <p className="text-xs text-white/80 font-sans leading-relaxed mt-2.5 bg-[#111111]/30 p-2.5 rounded-xl border border-dashed border-white/5">
                                {rev.comment}
                              </p>

                              {rev.photoUrl && (
                                <div className="mt-2.5 rounded-xl overflow-hidden max-w-sm border border-white/10 shadow-lg bg-[#111111]/50 group relative">
                                  <SafeImage
                                    src={rev.photoUrl}
                                    alt={`${rev.userName}'s traveler snapshot`}
                                    className="w-full max-h-[220px] object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                                  />
                                </div>
                              )}

                              <div className="flex justify-end mt-2">
                                <button
                                  onClick={() => incrementReviewLike(selectedDest.id, rev.id)}
                                  className="text-[10px] text-white/50 hover:text-[#d4af37] flex items-center gap-1 bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 rounded-md transition-all font-mono"
                                >
                                  <ThumbsUp className="w-3 h-3 text-[#d4af37]" />
                                  Helpful ({rev.likes})
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#080808] rounded-3xl border border-dashed border-white/10 p-12 text-center flex flex-col items-center justify-center h-full min-h-[400px]">
                      <Compass className="w-12 h-12 text-[#d4af37] animate-spin mb-4" />
                      <div className="text-sm font-bold text-white/80 font-serif">Pick a travel location</div>
                      <p className="text-xs text-white/40 max-w-xs mt-1">Browse the registry in the list on the left and select one to explore its history, virtual spots, and reviews.</p>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {activeTab === "scanner" && (
            <motion.div
              key="scanner"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <MonumentScanner onMatchDestination={(id) => handleMatchScannerToTour(id)} />
            </motion.div>
          )}

          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Dashboard
                destinations={destinations}
                onSelectDestination={(dest) => {
                  setSelectedDest(dest);
                  setActiveItineraryDay(null);
                }}
                onSelectItineraryDay={(dest, itineraryTitle, dayNumber, activities, daysList, itineraryId) => {
                  setSelectedDest(dest);
                  setActiveItineraryDay({
                    itineraryId,
                    itineraryTitle,
                    dayNumber,
                    dayTitle: daysList.find(d => d.dayNumber === dayNumber)?.title || `Explore ${dest.name}`,
                    destinationId: dest.id,
                    activities,
                    daysList
                  });
                }}
                isOffline={isOffline}
                onToggleOffline={(val) => setIsOffline(val)}
                activeTab={activeTab}
                setActiveTab={(tab) => setActiveTab(tab)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-12 border-t border-white/10 bg-[#060606] px-8 flex flex-col sm:flex-row items-center justify-between text-[10px] uppercase tracking-widest text-[#d4af37]/60 gap-3 py-6 font-mono">
        <div className="flex space-x-6">
          <span className="text-white/30">Bharat Travel Registry v4.1</span>
        </div>
        <div className="flex space-x-6 items-center">
          <span>© 2026 BharatYatra Portal</span>
          <span className="text-white/30 hidden sm:inline-block">|</span>
          <span className="text-white hover:text-[#d4af37] transition-colors cursor-pointer hidden sm:inline-block">Ministry of Exploration</span>
        </div>
      </footer>
    </div>
  );
}
