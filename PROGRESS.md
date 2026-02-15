# StrideAI — Build Progress

## ALL STEPS COMPLETED

### Step 1: Project Scaffolding
- [x] Next.js 16 with TypeScript, Tailwind CSS 4, App Router
- [x] Convex schema and backend functions (9 tables)
- [x] Clerk authentication setup (middleware, sign-in/sign-up pages, dark theme)
- [x] Anthropic Claude SDK, Polar SDK, lucide-react
- [x] Custom design system (dark theme with Space Grotesk + Work Sans fonts)
- [x] Environment variable template (.env.local.example)
- [x] Utility functions (formatting, unit conversion, subscription helpers)

### Step 2: Authentication Flow
- [x] Sign-in/sign-up pages with Clerk components
- [x] Middleware protecting authenticated routes
- [x] Auto user creation in Convex on first sign-in
- [x] Redirect logic: root → sign-in or dashboard → assessment if needed

### Step 3: Assessment Quiz
- [x] 5-step multi-step form with progress bar and smooth transitions
- [x] All 5 steps with full inputs: About You, Fitness Background, Health & Limitations, Goals, Gear Check
- [x] Per-step validation, unit toggles (cm/ft, kg/lbs)
- [x] Submit to Convex + AI analysis with loading animation
- [x] Results display with runner level badge, pace, summary, plan weeks, gear recs

### Step 4: Claude API Integration
- [x] Assessment analysis API route (/api/ai/assess)
- [x] AI Coach chat API route (/api/ai/chat) — with full user context + chat history
- [x] Training plan generation API route (/api/ai/generate-plan)
- [x] Run feedback API route (/api/ai/run-feedback)
- [x] Nutrition suggestions API route (/api/ai/nutrition)
- [x] Gear recommendations API route (/api/ai/gear)
- [x] Race day content API route (/api/ai/race-day)

### Step 5: Dashboard & Navigation
- [x] Bottom navigation bar (mobile) with center Log Run button
- [x] Left sidebar (desktop) with all nav items
- [x] Top bar (mobile) with logo and profile
- [x] Dashboard with today's actual session from training plan
- [x] Weekly overview with day circles (Mon-Sun) showing completed/today/upcoming/rest
- [x] Weekly progress bar
- [x] Streak calculation from run logs
- [x] Total runs, total distance, goal display
- [x] Race countdown banner linking to Race Day page
- [x] Daily rotating motivational quotes

### Step 6: Training Plan Generation & Display
- [x] Claude generates full week-by-week plan with structured session data
- [x] Sessions stored in Convex individually (not markdown)
- [x] Week accordion view with expand/collapse
- [x] Color-coded session type badges (Easy=green, Interval=orange, Tempo=red, Long=blue, Cross=purple, Rest=grey)
- [x] Session completion checkboxes
- [x] Plan overview with progress bar and current week indicator
- [x] Plan regeneration with confirmation warning
- [x] Batch session creation (50 per batch)

### Step 7: Run Logging
- [x] Quick log form (date, distance, duration, feel rating, notes)
- [x] Auto-link to today's planned session when date matches
- [x] Session link banner showing which planned session is being completed
- [x] AI feedback generated after each run (compares to plan targets)
- [x] Run history with pace calculation, feel emoji, AI feedback display
- [x] Marks linked training session as completed automatically

### Step 8: Nutrition Page
- [x] Hydration tracker with tap-to-add/remove glasses, visual fill bar, target display
- [x] Hydration data persisted in Convex per user per day
- [x] Claude-generated meal suggestions (pre-run, post-run, training day)
- [x] Phase-specific nutrition tips based on current training week
- [x] Race week nutrition plan (activates within 7 days of target date)
- [x] Collapsible accordion sections for each meal category
- [x] Refresh suggestions button
- [x] Medical disclaimer

### Step 9: Gear Recommendations
- [x] Shoe profile summary from assessment (arch, pronation, surface, current shoes)
- [x] Claude-generated 6 shoe recommendations with category, price, best-for, personalized reasoning
- [x] Gear essentials checklist with Must Have / Nice to Have / Later priority tiers
- [x] Interactive checkboxes persisted in Convex (gearChecklist table)
- [x] Refresh recommendations button

### Step 10: Race Day Preparation
- [x] Big countdown timer to target race date
- [x] Claude-generated pacing strategy with target finish time and split paces
- [x] Interactive checklists: Week Before, Night Before, Race Morning
- [x] Checklists persisted in Convex (raceDayChecklist table) with toggle
- [x] "What to Expect" FAQ section with 6-8 common beginner questions
- [x] Post-race recovery guide (immediately, first hour, first week, celebration)
- [x] All content collapsible with accordion sections

### Step 11: AI Coach Chat
- [x] Full-height chat interface with message bubbles
- [x] User context injected into every message (assessment, training plan, recent runs)
- [x] Chat history passed to Claude for conversation continuity (last 10 messages)
- [x] Chat messages persisted in Convex
- [x] Quick-ask suggestion buttons
- [x] Loading indicator during AI response
- [x] Medical disclaimer

### Step 12: Polar Payment Integration
- [x] Subscription utility functions (trial tracking, access checks)
- [x] 7-day free trial tracking based on trialStartDate
- [x] Trial expiry banner (shows in last 2 days of trial)
- [x] Paywall overlay after trial expires (blocks UI, shows pricing)
- [x] SubscriptionGuard component wrapping all main pages
- [x] Polar webhook route (/api/webhooks/polar) for subscription events
- [x] Subscribe button in profile page with pricing
- [x] Environment variable for Polar checkout URL

### Step 13: Polish & Deployment
- [x] Confetti animation component for celebrations
- [x] Pulsing animation on active day circles and "Log This Run" button
- [x] Custom scrollbar styling for dark theme
- [x] Smooth CSS transitions on interactive elements
- [x] Next.js config with Clerk image domains
- [x] Mobile-first responsive layout (bottom nav + top bar on mobile, sidebar on desktop)
- [x] Loading spinners on all data-fetching pages
- [x] TypeScript compiles clean (tsc --noEmit passes)

## File Structure

```
convex/
  schema.ts              — 9 tables (users, assessments, trainingPlans, trainingSessions, runLogs, chatMessages, hydrationLogs, gearChecklist, raceDayChecklist)
  users.ts               — CRUD + subscription updates
  assessments.ts         — Create + AI results update
  trainingPlans.ts       — Create with plan cancellation + week updates
  trainingSessions.ts    — Batch create + mark completed
  runLogs.ts             — Create with session linking + AI feedback
  chatMessages.ts        — Create + list by user
  hydrationLogs.ts       — Upsert per user/date
  gearChecklist.ts       — Create + toggle checked
  raceDayChecklist.ts    — Create + toggle + delete by user

src/app/
  page.tsx               — Root redirect (auth check → dashboard)
  layout.tsx             — Root layout with Providers, fonts
  globals.css            — Dark theme, animations, scrollbar
  assessment/page.tsx    — 5-step quiz + AI analysis + results

  (auth)/
    sign-in/             — Clerk sign-in
    sign-up/             — Clerk sign-up

  (main)/
    layout.tsx           — Sidebar + BottomNav + TopBar + SubscriptionGuard
    dashboard/page.tsx   — Today's session, weekly overview, stats, streak, quotes
    training/page.tsx    — Plan generation, week accordion, session cards
    log/page.tsx         — Run logging with auto-link + AI feedback
    nutrition/page.tsx   — Hydration tracker + AI meal suggestions
    gear/page.tsx        — AI shoe recs + gear checklist
    race-day/page.tsx    — Countdown, pacing, checklists, FAQ, recovery
    coach/page.tsx       — AI chat with full context
    profile/page.tsx     — Profile, assessment, units, subscription, sign out

  api/ai/
    assess/route.ts      — Assessment analysis
    chat/route.ts        — AI coach with context + history
    generate-plan/route.ts — Training plan generation
    run-feedback/route.ts  — Post-run AI feedback
    nutrition/route.ts     — Meal suggestions
    gear/route.ts          — Shoe + gear recommendations
    race-day/route.ts      — Pacing, checklists, FAQ, recovery

  api/webhooks/polar/route.ts — Polar subscription webhooks

src/components/
  providers.tsx           — Clerk + Convex providers
  subscription-guard.tsx  — Trial/paywall logic
  paywall.tsx             — PaywallOverlay + TrialBanner
  assessment/             — SelectCard, ChipSelect, ProgressBar
  ui/                     — Sidebar, BottomNav, TopBar, Confetti

src/lib/
  utils.ts               — Formatting, conversions, date helpers
  subscription.ts        — Trial/access/status helpers
```

## To Deploy

1. Set up Clerk project → get publishable + secret keys
2. Set up Convex project → `npx convex dev` to sync schema
3. Get Anthropic API key
4. Set up Polar product → get checkout URL + webhook secret
5. Fill `.env.local` from `.env.local.example`
6. Deploy to Vercel: `vercel deploy`
7. Configure custom domain (app.strideai.com) in Vercel dashboard
8. Set up Polar webhook URL pointing to `/api/webhooks/polar`
