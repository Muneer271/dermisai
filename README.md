<div align="center">

<h1>🌿 DERMAS AI</h1>
<p><strong>India's First AI-Powered Skin & Hair Diagnostic OS</strong></p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16.2.2-black?style=for-the-badge&logo=next.js" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase" />
  <img src="https://img.shields.io/badge/NVIDIA_NIM-Llama_Vision-76B900?style=for-the-badge&logo=nvidia" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript" />
  <img src="https://img.shields.io/badge/TailwindCSS-4-38BDF8?style=for-the-badge&logo=tailwindcss" />
</p>

<p><em>AI-powered skin analysis, personalized routines, ingredient safety scanning, and Indian product alternatives — built specifically for Indian skin tones, climates, and budgets.</em></p>

</div>

---

## 📖 Project Overview

**DERMAS AI** is a full-stack intelligent skincare platform designed from the ground up for Indian users. It combines **computer vision**, **large language models**, **vector embeddings**, and **real-time climate data** to deliver a holistic, personalized skincare operating system — accessible from your phone or desktop.

The project was born from a simple question: *Why does most global skincare advice ignore Indian skin?*

Indian skin spans Fitzpatrick Types III–VI, is highly sensitive to monsoon humidity, UV-intense summers, and AQI pollution. Yet every major skincare app uses models trained on Western skin types and recommends products that cost 5–10× the average Indian budget.

**DERMAS AI** fixes this. It's:
- 🇮🇳 **India-first** — Designed for Indian skin tones, Indian climate conditions, Indian brands
- 🧪 **Clinically-informed** — Uses a dermatologist-level AI persona with expert-mode diagnostics
- 💰 **Budget-aware** — Finds affordable dupe products from Indian brands (Minimalist, Dot & Key, Plum, etc.)
- 🆓 **Free tier available** — No credit card required to get started

---

## ❓ Why This Was Created

### The Problem

1. **Skin advice is not one-size-fits-all.** Most AI skincare tools are trained and tested on Caucasian or East Asian skin. Conditions like hyperpigmentation, melasma, tan lines, and Post-Inflammatory Hyperpigmentation (PIH) — extremely common across Indian skin tones — are often misclassified or underweighted.

2. **Climate matters enormously.** A skincare routine perfect for Mumbai's monsoon season is completely different from one suited to Delhi's 48°C, high-AQI summer. No existing tool incorporates live climate context into product recommendations.

3. **Products are expensive.** A La Roche-Posay serum referenced in most advice costs ₹3,000. A Minimalist equivalent costs ₹299 and performs comparably. Users need a "dupe engine" — not just ingredient lists.

4. **There is no single unified skin OS.** Users currently juggle separate apps for photo tracking, ingredient scanning, routine building, and chat — with no shared memory between them.

### The Solution

DERMAS AI unifies all of these into a single, coherent, AI-powered platform:

| Problem | DERMAS Solution |
|---|---|
| Generic skin analysis | Fitzpatrick-aware vision model with Indian skin training prompt |
| No climate context | Live AQI/humidity/UV data wired into routine generation |
| Expensive global products | Vector-search-powered Indian dupe engine |
| Disconnected tools | Unified platform with shared skin profile and memory |
| No progress tracking | Weekly photo timeline with trend visualization |

---

## ✨ Features

### 1. 🔬 AI Skin Analysis
Upload a selfie and receive a comprehensive diagnostic report including:
- **Primary Condition** (e.g., Acne Vulgaris, Seborrheic Dermatitis)
- **Severity Rating** — Mild / Moderate / Severe
- **Skin Type Detection** — Oily / Dry / Combination / Normal / Sensitive
- **Fitzpatrick Scale Classification** — Key for accurate treatment of Indian/South Asian skin
- **AI Confidence Score**
- **Clinical Reasoning** — Expert-mode differential diagnosis written for dermatologist review
- **Location Mapping** — T-zone, cheeks, forehead, jawline, etc.
- **Treatment Protocol** — A structured, actionable skincare plan
- **Key Ingredients** — Specific actives recommended with benefit + usage notes

### 2. 🌿 Smart Routine Generator
AI-generated morning (AM) and evening (PM) skincare routines that dynamically adapt to:
- Your most recent skin analysis results
- Your local climate (temperature, humidity, AQI, UV index)
- Your personal skin goals (hydration, anti-aging, acne control, glow)
- Seasonal changes

### 3. 🧪 Ingredient Safety Scanner
Paste any product ingredient list and instantly receive:
- Safety verdicts for each ingredient: `safe` / `caution` / `avoid`
- Personalized results based on *your* skin type and known allergies
- Safety scores and reasoning for each finding
- Full audit trail stored in your profile

### 4. 🔄 Dupe Engine
Find affordable Indian alternatives to expensive international skincare:
- Searches a curated database of Indian products by ingredient profile
- Price comparison (₹ savings highlighted)
- Match reasoning explaining why the dupe is a valid substitute
- Powered by vector similarity search for ingredient matching

### 5. 💬 AI Skin Advisor (DERMA Chat)
A personal AI chat assistant that:
- Knows your full skin analysis history and profile
- Integrates your local climate context in every response
- Recommends only Indian brands first (Minimalist, Mamaearth, mCaffeine, Plum, The Derma Co., Dot & Key)
- Defers medical diagnosis to licensed dermatologists
- Keeps chat history with session persistence

### 6. 📊 Skin Journey Tracker
Visual progress tracking over time:
- Weekly photo timeline with `AnalysisImage` components
- AI-powered comparison and trend identification
- Progress metrics (severity trends, condition shifts)
- Side-by-side before/after comparisons

### 7. 🛍️ Product Shop
Curated product discovery filtered by:
- Your skin type
- Budget range
- Skin goals
- Ingredient safety (respects your allergen list automatically)

### 8. 📝 Deep Analysis Report
A detailed, 4-week treatment roadmap generated by Kimi K2.5 (thinking mode):
- Condition explanation specific to Indian skin
- Week-by-week action plan
- Lifestyle tips
- Ingredients to add vs. avoid
- Recommended Indian products

---

## 🏗️ Architecture

```
dermisai/
├── app/
│   ├── (auth)/            # Login & Signup pages
│   ├── (dashboard)/       # Protected pages
│   │   ├── analyze/       # Skin & Hair analysis pages
│   │   ├── chat/          # DERMA Chat interface
│   │   ├── dashboard/     # Main dashboard
│   │   ├── dupe/          # Dupe finder page
│   │   ├── journey/       # Skin journey timeline
│   │   ├── profile/       # User profile & settings
│   │   ├── routine/       # Routine viewer
│   │   ├── scanner/       # Ingredient scanner page
│   │   └── shop/          # Product shop
│   ├── api/               # Next.js API Routes (backend)
│   │   ├── analyze/       # Skin & Hair AI analysis endpoints
│   │   ├── chat/          # AI chat endpoint
│   │   ├── climate/       # Live climate data fetcher
│   │   ├── dupe/          # Dupe engine endpoint
│   │   ├── embeddings/    # Vector embedding generation
│   │   ├── recommendations/ # Product recommendations
│   │   ├── report/        # Deep report generation
│   │   ├── routine/       # Routine generator endpoint
│   │   ├── scanner/       # Ingredient scanner endpoint
│   │   └── storage/       # Private signed URL resolver
│   └── page.tsx           # Public landing page
│
├── components/
│   ├── analysis/          # AnalysisResults, PhotoUploader, AnalysisImage
│   ├── chat/              # ChatInterface, MessageBubble
│   ├── glass/             # Liquid Glass design system components
│   ├── journey/           # TimelineGrid, ProgressMetric
│   ├── products/          # ProductCard, DupeCard
│   ├── routine/           # StepTimeline
│   ├── shared/            # ClimateWidget, GlowCoinsWidget, SkinHoroscope
│   └── ui/                # Base UI primitives & hero sections
│
├── lib/
│   ├── ai/                # NVIDIA NIM AI client wrappers
│   ├── climate/           # Climate data fetching (AQI, UV, temperature)
│   ├── embeddings/        # pgvector embedding utilities
│   ├── nvidia/            # NVIDIA-specific utilities
│   ├── routine/           # Routine generation logic
│   ├── supabase/          # Supabase client, types, storage utilities
│   └── utils/             # General helper functions
│
├── supabase-schema.sql    # Full PostgreSQL schema (run once to setup)
├── middleware.ts          # Auth middleware for route protection
└── .env.local.example    # Required environment variables
```

---

## 🛠️ Technology Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| **Next.js** | 16.2.2 | Full-stack React framework with App Router |
| **React** | 19 | UI rendering |
| **TypeScript** | 5 | Type safety across entire codebase |
| **Tailwind CSS** | 4 | Utility-first styling |
| **Framer Motion** | 12 | Smooth animations & micro-interactions |
| **GSAP** | 3.14 | Advanced hero animations |
| **Three.js** | 0.183 | 3D visual effects for the hero section |
| **Lucide React** | 0.469 | Icon library |

### Backend / API
| Technology | Version | Purpose |
|---|---|---|
| **Next.js API Routes** | 16.2.2 | Serverless backend endpoints |
| **Supabase** | 2.101 | PostgreSQL DB + Auth + Storage |
| **@supabase/ssr** | 0.10 | Server-side rendering cookie auth |
| **OpenAI SDK** | 6.33 | Used as universal API client (pointed at NVIDIA NIM) |

### AI & ML
| Model / Service | Provider | Use Case |
|---|---|---|
| **Llama 3.2 90B Vision** | Meta / NVIDIA NIM | Primary skin & hair photo analysis |
| **Llama 3.2 11B Vision** | Meta / NVIDIA NIM | Fallback vision model |
| **NEVA 22B** | NVIDIA | Secondary vision fallback |
| **Kimi K2.5** | Moonshot AI / NVIDIA NIM | Deep report generation (thinking mode) & chat |
| **@xenova/transformers** | HuggingFace | Client-side embedding generation for ingredient similarity |
| **pgvector** | PostgreSQL Extension | Vector similarity search for product dupes |

### Infrastructure
| Service | Purpose |
|---|---|
| **Supabase Auth** | Email/password authentication with session management |
| **Supabase Storage** | Private storage for user-uploaded skin photos |
| **Supabase pgvector** | Vector index for semantic ingredient similarity search |
| **Supabase RLS** | Row Level Security policies ensuring user data isolation |

---

## 🗄️ Database Schema

The platform uses a **PostgreSQL database** (via Supabase) with **pgvector** enabled for semantic search.

### Core Tables

| Table | Purpose |
|---|---|
| `profiles` | User profile — skin/hair type, goals, allergies, referral system, Glow Coins |
| `skin_analyses` | AI skin diagnosis records with embeddings and full JSON results |
| `hair_analyses` | AI hair diagnosis records |
| `routines` | AM/PM routines generated per analysis, with climate context |
| `products` | Product catalog with ingredients, price, brand, and vector embeddings |
| `chat_sessions` | Persistent conversation history per user |
| `ingredient_verdicts` | Granular per-ingredient safety verdicts (cached) |
| `api_usage` | Rate limiting and usage tracking per endpoint |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- An [NVIDIA NIM](https://build.nvidia.com) API key (free tier available)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd dermisai
npm install
```

### 2. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your credentials:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# NVIDIA NIM
NVIDIA_API_KEY=your_nvidia_api_key_here

# Optional: Climate API
WEATHER_API_KEY=your_openweathermap_api_key_here
```

### 3. Setup the Database

Run the full schema in your **Supabase SQL Editor**:

```bash
# Copy contents of supabase-schema.sql and run it in:
# Supabase Dashboard → SQL Editor → New Query → Paste → Run
```

This creates all tables, indexes, RLS policies, and enables the `pgvector` extension.

### 4. Create Storage Bucket

In your Supabase Dashboard:
1. Go to **Storage** → **New Bucket**
2. Name it `analyses`
3. Set to **Private**
4. Enable the service role policy for server-side uploads

### 5. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

### 6. Build for Production

```bash
npm run build
npm run start
```

---

## 🔐 Security Design

- **Row Level Security (RLS)** enforced on all Supabase tables — users can only access their own data
- **Server-side auth** via `@supabase/ssr` — no client-side JWT manipulation possible
- **Service Role Key** used only server-side for storage operations (never exposed to the client)
- **Input sanitization** on all AI response fields before database insertion
- **Middleware route protection** — all `/dashboard/*` routes require authenticated session
- **Signed URLs** for private storage — photo access is time-limited and authenticated

---

## 🎨 Design System

DERMAS uses a custom **"Liquid Glass"** design system — a dark, premium aesthetic with:

- **Color Palette**: Terracotta (`#C6795A`), Indian Gold (`#D4A853`), Sky Blue (`#4AACF7`), Charcoal backgrounds
- **Typography**: Display fonts for headings, clean sans-serif for body
- **Glass Morphism**: Translucent card surfaces with blur and border highlights
- **Animations**: GSAP-powered hero with Three.js 3D mesh + Framer Motion page transitions
- **Micro-interactions**: Hover lifts, glow effects, animated scan overlays

---

## 📊 API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/analyze/skin` | POST | AI skin photo analysis (NVIDIA Vision) |
| `/api/analyze/hair` | POST | AI hair photo analysis (NVIDIA Vision) |
| `/api/chat` | POST | DERMA AI chat with skin context |
| `/api/routine` | POST | Generate AM/PM routine from latest analysis |
| `/api/scanner` | POST | Ingredient safety scan |
| `/api/dupe` | POST | Find Indian product dupes |
| `/api/report` | POST | Deep 4-week treatment report |
| `/api/climate` | GET | Live climate context for user's city |
| `/api/embeddings` | POST | Generate vector embeddings for similarity |
| `/api/recommendations` | GET | Personalized product recommendations |
| `/api/storage/url` | GET | Resolve private storage signed URLs |

All routes are protected by Supabase auth middleware and return structured JSON.

---

## 🔧 Development Journey & Key Decisions

### Why NVIDIA NIM?
NVIDIA NIM provides access to state-of-the-art open models (Llama, Kimi) with generous free tiers. Using the OpenAI SDK pointed at NVIDIA's endpoint means we can swap models without changing client code — future-proofing the AI layer.

### Why Supabase?
Supabase gives us PostgreSQL with pgvector, Auth, Storage, and RLS all in one platform. The vector extension enables the dupe engine's ingredient similarity search without a separate vector database.

### Why Two AI Models?
- **Vision Models (Llama 3.2)** for photo analysis — they see the image and write structured JSON
- **Kimi K2.5 (thinking mode)** for report generation and chat — it reasons deeply about the analysis and produces nuanced clinical text

### The Fitzpatrick Standard
All skin analysis prompts explicitly request Fitzpatrick scale classification. This is non-negotiable for Indian skin — treatments that work for Type I–II skin can cause severe reactions on Type IV–VI. Every prompt enforces Indian skin context.

### Data Harmonization (v0.2)
An early pain point: the AI returned inconsistent field names (`fitzpatrick` vs `fitzpatrickScale`, confidence as string vs number). This was resolved by:
1. Defining a canonical `SkinAnalysisResult` TypeScript interface
2. Adding sanitization functions on every AI field before database writes
3. Aligning UI component field names to the interface exactly

### Build Stabilization (v0.2.1)
The `createClient()` from `@/lib/supabase/server` is **async** (it reads cookies from the Next.js request context). Several routes were missing `await`, causing TypeScript type errors that blocked production builds. Systematic audit and fix of all API routes resolved cascading build failures.

---

## 🗺️ Roadmap

- [ ] **v0.3** — Onboarding flow with skin quiz (no photo required)
- [ ] **v0.3** — Glow Coins reward system (scan → earn → redeem discounts)
- [ ] **v0.4** — Prescription integration (upload dermatologist prescription → AI explains)
- [ ] **v0.4** — Referral system (refer a friend → both earn Glow Coins)
- [ ] **v0.5** — Premium tier with unlimited scans + priority AI queue
- [ ] **v0.5** — Hair analysis deep dive (scalp health, porosity, density trends)
- [ ] **Future** — React Native mobile app (Expo)
- [ ] **Future** — Vernacular support (Hindi, Tamil, Telugu)

---

## ⚠️ Disclaimer

DERMAS AI provides **AI-powered insights for educational and informational purposes only**. This platform is **not a substitute for professional medical advice**, diagnosis, or treatment. Always consult a licensed dermatologist for medical concerns about your skin. The AI analysis is a starting point for skincare education — not a clinical diagnosis.

---

## 📄 License

This project is private and proprietary. All rights reserved © 2026 DERMAS AI.

---

<div align="center">
  <p>Built with ❤️ for Indian skin</p>
  <p><strong>DERMAS AI</strong> — <em>Your Skin Deserves Intelligent Care</em></p>
</div>
