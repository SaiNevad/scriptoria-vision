export interface MarketFitScores {
  telugu: number;
  bollywood: number;
  hollywood: number;
  korean: number;
  general: number;
}

export interface SceneData {
  scene_number: number;
  location: string;
  time_of_day: string;
  characters: string[];
  action_intensity: number;
  emotional_intensity: number;
  production_complexity: number;
  description: string;
  // Enhanced AI fields
  cinematic_summary?: string;
  dominant_emotion?: string;
  narrative_momentum?: number;
  commercial_impact_score?: number;
  interval_candidate?: boolean;
  hero_elevation_moment?: boolean;
  market_fit_scores?: MarketFitScores;
}

export interface EmotionData {
  scene_number: number;
  joy: number;
  sadness: number;
  anger: number;
  fear: number;
  surprise: number;
  tension: number;
  overall_intensity: number;
  // Enhanced AI fields
  dominant_emotion?: string;
  emotional_shift_from_previous?: number;
  audience_engagement_probability?: number;
  pacing_score?: number;
}

export interface BudgetCategory {
  category: string;
  low: number;
  mid: number;
  high: number;
}

export interface BudgetSimulation {
  market: string;
  currency: string;
  total_low: number;
  total_mid: number;
  total_high: number;
  breakdown: BudgetCategory[];
  cost_drivers: string[];
}

export interface StoryboardVariation {
  angle: string;
  prompt: string;
  camera: string;
  lens: string;
  lighting: string;
  mood: string;
  composition: string;
  // Enhanced fields
  color_grading?: string;
}

export interface ProductionRiskAssessment {
  overall_risk_score: number;
  risk_factors: string[];
  hidden_cost_drivers: string[];
  schedule_complexity_score: number;
  vfx_dependency_score: number;
  crowd_management_risk: number;
  weather_dependency_risk: number;
  star_scheduling_risk: number;
}

export interface WhatIfModification {
  action_intensity_delta: number;
  emotional_drama_delta: number;
  star_tier_change: 'upgrade' | 'downgrade' | 'same';
  target_market: Market;
}

export interface WhatIfResult {
  adjusted_emotion_curve: { scene_number: number; overall_intensity: number }[];
  adjusted_budget_projection: MarketFitScores;
  market_viability_shift: MarketFitScores;
  narrative_strength_delta: number;
}

export interface AnalysisResult {
  scenes: SceneData[];
  emotions: EmotionData[];
  budget: BudgetSimulation;
  summary: {
    total_scenes: number;
    total_characters: number;
    avg_action_intensity: number;
    avg_emotional_intensity: number;
    avg_production_complexity: number;
    unique_locations: number;
    night_scenes: number;
  };
  productionRisk?: ProductionRiskAssessment;
}

export type Market = 'telugu' | 'bollywood' | 'hollywood' | 'korean' | 'general';

export const MARKET_CONFIG: Record<Market, { label: string; currency: string; symbol: string }> = {
  telugu: { label: 'Telugu / Tollywood', currency: 'INR', symbol: '₹' },
  bollywood: { label: 'Bollywood', currency: 'INR', symbol: '₹' },
  hollywood: { label: 'Hollywood', currency: 'USD', symbol: '$' },
  korean: { label: 'Korean', currency: 'KRW', symbol: '₩' },
  general: { label: 'General', currency: 'USD', symbol: '$' },
};
