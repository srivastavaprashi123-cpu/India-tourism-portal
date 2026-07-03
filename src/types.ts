/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface VirtualSpot {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  audioDuration: string;
  narrationText: string;
  coords: { x: number; y: number }; // hot spot percentage on coordinates for visual tour
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
  likes: number;
  photoUrl?: string;
}

export interface Destination {
  id: string;
  name: string;
  state: string;
  city: string;
  category: "heritage" | "nature" | "spiritual" | "beach" | "adventure";
  popularity: number; // 1-5 score or visitor tier
  popularityText: string;
  history: string;
  description: string;
  mainImage: string;
  bannerImage: string;
  virtualSpots: VirtualSpot[];
  highlights: string[];
  bestTimeToVisit: string;
  entryFee: string;
  howToReach: string;
  reviews: Review[];
  wikipediaUrl?: string; // Standard public encyclopedic link
  wikipediaSummary?: string; // Statically loaded Wikipedia summary for AI-glitch / offline backup fallback
  isImageVerified?: boolean; // Whether the image matches the destination
  imageVerificationReason?: string; // Explanation from AI verification
}

export interface ItineraryDay {
  dayNumber: number;
  title: string;
  activities: string[];
  notes?: string;
  destinationId: string;
}

export interface Itinerary {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  notes: string;
  days: ItineraryDay[];
  createdOffline?: boolean;
}

export interface MonumentScanResult {
  monumentName: string;
  confidence: number;
  location: string;
  state: string;
  historySummary: string;
  interestingFact: string;
  matchingDestinationId?: string; // Links to preloaded destinations if available
  wikipediaUrl?: string; // Loaded from offline database to guarantee robust rendering
  wikipediaSummary?: string; // Wikipedia overview for fallback and extra learning
  isFallbackInfo?: boolean; // Flag indicating offline glitch fallback usage
}
