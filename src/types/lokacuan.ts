export type BusinessCategoryId =
  | "coffee_shop"
  | "fotokopi"
  | "kuliner"
  | "laundry"
  | "barbershop";

export type POICategory =
  | "education"
  | "office_public"
  | "crowd_hub"
  | "competitor";

export interface POIItem {
  id: string;
  name: string;
  category: POICategory;
  subcategory: string;
  lat: number;
  lng: number;
  distance: number; // meters
  source: "osm" | "local_seed" | "user_custom" | "google_places";
  address?: string;
  competitorFor?: BusinessCategoryId[];
}

export interface CriterionWeight {
  key: "education" | "office_public" | "crowd_hub" | "competitor";
  label: string;
  type: "benefit" | "cost";
  weight: number; // 0 to 1, sum = 1
  benchmark: number; // ideal count for full benefit score or cost tolerance
}

export interface BusinessCategoryConfig {
  id: BusinessCategoryId;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  accentColor: string;
  weights: CriterionWeight[];
  defaultBEP: {
    monthlyRent: number;
    monthlyOperational: number;
    marginPerOrder: number;
    avgOrderValue: number;
  };
  competitorKeywords: string[];
}

export interface SAWCriterionBreakdown {
  key: "education" | "office_public" | "crowd_hub" | "competitor";
  label: string;
  type: "benefit" | "cost";
  weight: number;
  rawValue: number;
  benchmark: number;
  normalizedScore: number; // 0 - 1
  weightedScore: number; // 0 - 100 contribution
  explanation: string;
}

export type FeasibilityStatus =
  | "Sangat Strategis"
  | "Cukup Potensial"
  | "Kurang Strategis";

export interface SAWResult {
  score: number; // 0 - 100
  status: FeasibilityStatus;
  statusColor: "emerald" | "amber" | "rose";
  criteria: SAWCriterionBreakdown[];
  counts: {
    education: number;
    office_public: number;
    crowd_hub: number;
    competitor: number;
    total: number;
  };
}

export interface AIInsightResult {
  headline: string;
  summary: string;
  strengths: string[];
  risks: string[];
  strategies: string[];
  targetMarket: string;
  provider: "gemini" | "local_engine";
}

export interface LocationAnalysis {
  id: string;
  label: string;
  lat: number;
  lng: number;
  address: string;
  categoryId: BusinessCategoryId;
  radius: number;
  pois: POIItem[];
  saw: SAWResult;
  insight: AIInsightResult;
  scannedAt: string;
  fromCache: boolean;
  dataSources: {
    osmCount: number;
    localCount: number;
    customCount: number;
    googleCount?: number;
  };
}

export interface PresetLocation {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
  description: string;
}
