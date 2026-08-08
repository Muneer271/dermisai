export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          city: string | null
          skin_type: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive' | null
          hair_type: 'straight' | 'wavy' | 'curly' | 'coily' | null
          skin_goals: string[] | null
          hair_goals: string[] | null
          known_allergies: string[] | null
          ingredient_avoid: string[] | null
          glow_coins: number
          subscription_tier: 'free' | 'premium'
          referral_code: string | null
          referred_by: string | null
          onboarding_complete: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          city?: string | null
          skin_type?: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive' | null
          hair_type?: 'straight' | 'wavy' | 'curly' | 'coily' | null
          skin_goals?: string[] | null
          hair_goals?: string[] | null
          known_allergies?: string[] | null
          ingredient_avoid?: string[] | null
          glow_coins?: number
          subscription_tier?: 'free' | 'premium'
          referral_code?: string | null
          referred_by?: string | null
          onboarding_complete?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          city?: string | null
          skin_type?: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive' | null
          hair_type?: 'straight' | 'wavy' | 'curly' | 'coily' | null
          skin_goals?: string[] | null
          hair_goals?: string[] | null
          known_allergies?: string[] | null
          ingredient_avoid?: string[] | null
          glow_coins?: number
          subscription_tier?: 'free' | 'premium'
          referral_code?: string | null
          referred_by?: string | null
          onboarding_complete?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      skin_analyses: {
        Row: {
          id: number
          user_id: string
          image_url: string
          primary_condition: string | null
          secondary_conditions: string[] | null
          severity: 'mild' | 'moderate' | 'severe' | null
          location_on_face: string | null
          skin_type_detected: string | null
          confidence_score: number | null
          full_analysis_json: Json | null
          ai_notes: string | null
          user_embedding: number[] | null
          climate_context: Json | null
          created_at: string
        }
      }
      hair_analyses: {
        Row: {
          id: number
          user_id: string
          image_url: string
          hair_type_detected: string | null
          damage_level: 'none' | 'mild' | 'moderate' | 'severe' | null
          scalp_condition: string | null
          density: 'thin' | 'medium' | 'thick' | null
          primary_concerns: string[] | null
          full_analysis_json: Json | null
          ai_notes: string | null
          created_at: string
        }
      }
      routines: {
        Row: {
          id: number
          user_id: string
          routine_type: 'skin_am' | 'skin_pm' | 'hair_weekly' | 'hair_monthly'
          steps: Json
          climate_data: Json | null
          is_active: boolean
          generated_for_analysis_id: number | null
          created_at: string
        }
      }
      products: {
        Row: {
          id: number
          name: string
          brand: string | null
          category: string | null
          price: number | null
          currency: string
          ingredients: string[] | null
          concerns: string[] | null
          skin_types: string[] | null
          hair_types: string[] | null
          is_indian_brand: boolean
          is_budget_alternative: boolean
          barcode: string | null
          image_url: string | null
          affiliate_link_amazon: string | null
          affiliate_link_nykaa: string | null
          affiliate_link_purplle: string | null
          rating: number | null
          embedding: number[] | null
          created_at: string
        }
      }
      ingredients: {
        Row: {
          id: number
          inci_name: string
          common_name: string | null
          function: string[] | null
          benefits: string[] | null
          known_irritants: string[] | null
          comedogenic_rating: number | null
          safe_for_skin_types: string[] | null
          avoid_for_concerns: string[] | null
          safety_score: number | null
        }
      }
      progress_entries: {
        Row: {
          id: number
          user_id: string
          image_url: string
          analysis_id: number | null
          week_number: number | null
          ai_comparison_notes: string | null
          redness_delta: number | null
          acne_delta: number | null
          pigmentation_delta: number | null
          overall_score: number | null
          created_at: string
        }
      }
      product_feedback: {
        Row: {
          id: number
          user_id: string
          product_id: number | null
          verdict: 'worked' | 'neutral' | 'did_not_work' | 'broke_out' | null
          routine_id: number | null
          notes: string | null
          created_at: string
        }
      }
      chat_sessions: {
        Row: {
          id: number
          user_id: string
          messages: Json
          created_at: string
          updated_at: string
        }
      }
      product_clicks: {
        Row: {
          id: number
          user_id: string
          product_id: number | null
          clicked_at: string
          source: string | null
        }
      }
      api_usage: {
        Row: {
          id: number
          user_id: string
          endpoint: string
          calls_today: number
          last_called: string
          created_at: string
        }
      }
    }
  }
}

export interface SkinAnalysisResult {
  primaryCondition: string
  severity: 'mild' | 'moderate' | 'severe'
  skinType: 'oily' | 'dry' | 'combination' | 'normal' | 'sensitive'
  confidence: number
  fitzpatrickScale: string
  location: string
  clinicalReasoning: string
  expertMode: {
    differentialDiagnosis: string[]
    recommendedTests: string[]
    treatmentProtocol: string
  }
  analysisSummary: string
  keyIngredients: {
    name: string
    benefit: string
    usage: string
  }[]
  // Legacy support
  analysis_logic?: string
  analysis_summary?: string
}

export interface IngredientVerdict {
  ingredient: string
  verdict: 'safe' | 'caution' | 'avoid' | 'unknown'
  reason: string | null
  safety_score: number | null
}

export interface ClimateContext {
  city: string
  temperature: number
  humidity: number
  uv_index: number
  aqi: number
  condition: string
  routine_warnings: { type: string; message: string; severity: string }[]
}
