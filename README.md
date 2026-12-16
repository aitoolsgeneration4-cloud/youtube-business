# TubeBusiness AI Studio

All-in-one AI YouTube business platform for content creation, thumbnails, scripts, SEO optimization, channel management, publishing workflows, and business promotion.

## Features

- **15 AI YouTube Tools**: Title Generator, Description Generator, Tags Generator, Video Script Writer, Thumbnail Image Generator + Canvas Studio, Post Image Generator, Hashtag Generator, Channel Name Generator, Video Ideas Generator, SEO Optimizer, Content Calendar, Shorts Script Writer, Business Promotion Post Generator, Video Hook Generator, and Audience Engagement Post Generator.
- **Business Information System**: Saves your channel/business category, target audience, country, language, products, brand colors, and marketing goals in Firestore and automatically injects them into every AI generation.
- **Channel Management & Publish to YouTube**: Content planner, title/description/tags library, thumbnail library, calendar, performance tracking, official YouTube Data API v3 OAuth connection (when configured), and manual upload package export fallback.
- **User Accounts & Admin Console**: Firebase Authentication (Google Sign-In, Email/Password sign-up, login, password reset), saved projects, generation history, download history, subscription plans, and an owner-only Admin Dashboard.

## Setup & Deployment

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see `.env.example`):
   - `GEMINI_API_KEY`: Free-tier or paid Gemini API key (server-side only).
   - `YOUTUBE_CLIENT_ID` & `YOUTUBE_CLIENT_SECRET`: Optional Google OAuth credentials for direct YouTube uploads.
   - `HUGGINGFACE_API_KEY` / `OPENAI_API_KEY` / `STRIPE_SECRET_KEY`: Optional replaceable AI/payment provider keys.
3. Run locally:
   ```bash
   npm run dev
   ```
4. Build for production / Vercel:
   ```bash
   npm run build
   ```
   `vercel.json` is pre-configured with SPA rewrites and `/api/*` serverless routing via `api/index.ts`.
