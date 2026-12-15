# Ascend

**Know exactly what to eat today.** Tell Ascend your goal and your body. In under a minute you get today's meals,
with recipes that fit your calories and protein, a reminder an hour before each one, and real experts when you want
a human.

- Live: https://ascend-cyan-xi.vercel.app
- Walkthrough video: _coming_

## The note

### Idea, who, why now

**Who:** people who train, or want to lose fat, and don't know what to eat each day. Calorie apps make them log
everything. Plan apps hand them a generic PDF. They want to be told: _today, eat this_, in their numbers, with food from
a normal supermarket.

**Why now:**

- Fast AI models write a personal month of recipes for under 1 cent, so a real plan can cost $9.99 (₹299), not a
  nutritionist's fee.
- Pose detection now runs in the browser, so a squat form check is free and private: the video never leaves the phone.
- Fitness is sold by creators. Their followers already trust them, and 8x has the creators.

### The first minute

1. Landing page, then **Build my plan**: **Start free, no account needed** comes first, Google sign-in (it fills in
   your name, email and photo) second. Then 2 short screens: goal, body and how active you are, then food, allergies,
   foods you avoid (beef, pork, alcohol, onion and roots, so halal and Jain work), gym or home, workouts a week and a
   health question (pregnancy stops the plan; diabetes or medication gets a see-your-doctor note). The calorie and
   protein targets update as you type. Inside Instagram, Facebook or
   TikTok, where Google refuses sign-in, it says to open the browser and puts the guest start first.
2. About 8 seconds later: today's 4 meals with recipes, a 30-day schedule, and today's workout on the same screen. No
   card. A guest trial runs on an anonymous account, and Google can save it later.
3. Today greets you by name with what's next ("Next up: lunch at 1:00 pm, …"). Tick meals as you eat, swap a dish
   for any other from that meal's list (same targets, with Undo), open the **grocery list** (every ingredient of the next 7
   days of meals added up, by aisle, to tick off in the shop or share), turn on reminders (1 hour before each meal and 30 minutes
   before each workout, in your time zone). They're browser notifications; Safari on iPhone only allows those for
   Home Screen apps, so there the card explains Add to Home Screen.
   Ate something else? **Snap it** (`/app/today/meal-scan`, also from Ascend AI's camera button): Ascend AI lists what's
   on the plate with portions, calories, protein, carbs and fat. Take out what it got wrong, say how much you ate (half to
   double), or tell it what the meal is and check again. Then "Did you eat this?": yes counts it on Today in place of a
   planned meal (which gets ticked) or as an extra, with a small photo. The meters, Ascend AI and the end-of-trial screen
   all add it up the same way (`dayTotals` in `src/lib/food.ts`). 8 scans a day; the photo for the AI is never kept.
4. **Train** has the week's plan (3 to 7 days, sets and reps by goal) with a technique video for every exercise, at
   the gym or at home with no equipment (a switch at the top). Women get their own weeks, with more glute and leg
   work, and every video in them shows a woman. Under the day's
   workout is the form check (`/app/train/workout-check`): pick one of its exercises and upload a video of a set. The
   phone tracks the body in every frame and measures each rep against the exercise's rules (depth, lockout, hips, back
   line, swinging, tempo, half reps, or the wrong exercise), and that sets the score. Up to 8 still frames, labelled with
   what was measured (never the video, and they aren't kept), go to an AI coach that explains it and may add what the
   phone can't measure, 5 checks a day. The result plays the set back with the faulty joints in red at each rep, a coach
   voice that stops at each fault, your best rep in green and the expert video. Train's History lists every upload; tap one to open
   its result again, video and all, on any phone: the video and the pose go to private storage (signed links only), and
   the phone that filmed it keeps the last 5 to open without a download. Or test squats live: pose detection scores them on the phone.
5. **Ascend AI** (its own tab) is a fitness and diet consultant that already knows you: say Hi and it tells you how
   you're doing, with a real number, and what's next today. It answers in a few short lines, like a text from a coach.
   Ask it for a swap, a pre-gym meal or form tips. It knows tomorrow's meals too, and shows how many of the 30 daily
   messages are left. Eating out? Snap the menu (camera button, or "Eating out?" on Today) and it picks the 3 dishes
   that best fit the meal you're at, with rough calories and protein and how to order each. Picks that name something
   you can't eat are dropped in code (`menuReply` in `src/lib/chat.ts`). The photo is shrunk on the phone and never kept;
   5 scans a day.
6. **Me** opens on Progress: a streak of days on track, the last 4 weeks of ticked meals and finished workouts (Train
   has a Done button for each day), the newest form score, and a weight chart from a weekly weigh-in. Under it, up to
   3 next steps written from those numbers, like "Lunch is the meal you miss most" or "1 of 3 workouts done this week".
   A slow start gets the same steps and a kind word, not a red mark. The rules are code, not AI (`src/lib/progress.ts`).
   The same numbers go out as a **weekly report** email on Sunday evening in your time zone, with the grocery list for
   the week ahead (Resend, via an hourly pg_cron call; stop link in every email, switch in Me).
7. On day 4 the paywall shows your real progress, like "9 of 12 meals followed", never a body promise.
8. **Experts**: pick a day, then a time (shown in your time zone). Booking emails both sides a calendar invite
   (`.ics`) with the call link.

### Money

| Plan | Global | India | Expert calls a month |
|---|---|---|---|
| Pro: the AI plan | $9.99/month | ₹299/month | 0 |
| Coach: the AI plan plus a real coach | $29.99/month | ₹999/month | 2 |

- **Pro margin: about 89% (84% in India)** after Stripe fees and a generous $0.50 (₹40) a month for AI and reminders.
- **Experts are paid per completed 30-minute call:** New $6, Rising $9, Top $12, Doctor $15 (₹200 to ₹500). Top and
  doctor calls use 2 credits, so the most we pay per credit is $9.
- **Coach margin: 34% if both calls are used, 58% at a more typical 60%** (India: 33% and 57%). Unused calls end
  with the month.
- Checkout is live in Stripe test mode: pay with card `4242 4242 4242 4242`, any future date, any CVC.

### First 100 paying users

1. **Creator videos on 8x.** "I let AI plan my meals for a week", with the creator's short link (`/c/<name>`): their
   followers get 7 days free instead of 3, and the creator earns 20% of each referred user's first month. Creators
   apply like experts (links instead of certificates) and can take calls too.
2. **Search:** public plan pages (`/plans/<slug>`) built from real app output, like a home workout week for women,
   with a sitemap.
3. **Experts bring their clients.** A dietitian with 50 clients moves them onto Coach: we handle booking, billing and
   the daily plan, and they get paid per call.
4. **India pricing from day one:** ₹299 a month for Pro, ₹999 for Coach.
5. **Gyms:** a "3 days free" QR code at the front desk, paid in referrals.

## How it's built

Next.js 16 (App Router) on Vercel, Supabase (Postgres with row-level security, anonymous and Google sign-in,
pg_cron), Stripe, AI free first (`src/lib/ai.ts`): chat goes to Groq (gpt-oss and Qwen, keeps nothing), then Gemini's free
plan (never gets the member's name, since it may train on what it's sent). No paid AI: at a free limit a feature fails
politely instead of charging. Meal plans and pictures skip to Gemini first: Groq's free plan allows about 100 requests a day and 8,000
tokens a minute per model, and its Qwen reads 3 pictures at most. Each model's free limit passes to the next. Keys: `GROQ_API_KEY`, `GEMINI_API_KEY`; a missing one is skipped. Web Push, MediaPipe, PostHog (cookieless, through `/lift` on our own
domain; set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and turn on cookieless tracking in the project).

**The AI writes dishes; code owns every number and every safety rule:**

- Calories (Mifflin-St Jeor), protein per kilo, and calorie floors are computed in `src/lib/numbers.ts`. Someone
  underweight never gets a calorie cut: onboarding only offers Build muscle, and the server checks it.
- A dish's calories and protein are added up in code from each ingredient's own numbers, so they're never written to
  match the target. A dish far off its meal's target is asked for again (`src/lib/plan.ts`).
- Every ingredient is checked against the user's allergies and diet in `src/lib/food-rules.ts`. A dish that fails is
  replaced before anyone sees it. Ascend AI's replies go through the same check: a reply that names a food they
  can't eat is rewritten, and gets a warning if it still does.
- The 30-day schedule never repeats a dish within 3 days (`src/lib/schedule.ts`).
- Reminders handle time zones and daylight saving (`src/lib/time.ts`). A database cron job calls the app every 5 minutes.
- Expert tiers, ratings (a Bayesian average, so 3 five-star reviews can't beat a long record), slot times, credits and
  payouts live in `src/lib/experts.ts`. Booking is one locked database function, so 2 taps can't double-book a slot.
- Users can't give themselves a role, a longer trial or a subscription: column grants and row-level security stop it,
  and only the Stripe webhook writes subscriptions. A guest saves the account with Google before paying, so a new
  phone can't lose what they paid for.

**Ascend AI** gets a short picture of the member with every message, a few hundred tokens: body, targets, food rules,
today's meals and workout, and the last 14 days of their track record. `track_records` is a view over ticked meals and
photo meals (one row a day: which meals, protein, calories), so it can't drift from what they logged. The prompt and the context are in
`src/lib/chat.ts`; 30 messages a day per person keeps the AI bill small.

The home page's Progress example runs a made-up member through that same code, and its calculator uses
`src/lib/numbers.ts`, so neither can show a number the app wouldn't.

All of this has unit tests: `pnpm test`.

**The expert side:**

- Experts apply at `/experts/apply` with Google, their certificates and an ID card (resume and phone optional). Files go
  straight from the browser to a private storage bucket through one-time signed links, so they never hit Vercel's 4.5 MB
  request limit. Each file must be 2 MB or smaller: the form checks it (and shrinks big phone photos first), the server
  checks it again, and the bucket refuses anything bigger or of another type.
- The sales team (`SALES_EMAILS`, by Google email) reviews leads at `/app/leads`: details, a call link, the applicant's
  local time and one-hour links to each document. Approving makes the applicant a verified expert.
- Experts get their own app under `/app/expert` with no meals or workouts: Calls (join, cancel, mark done to get paid,
  what each member is working on), Grow (their shareable page, sign-ups and paying members it brought, the next pay
  tier) and Profile (bio and weekly hours). Members only see an expert once they've set hours.
- People who sign up through an expert's page (`/experts/<id>` or their short link `/c/<handle>`, then `/start?ref=…`)
  become that expert's members: a 7-day trial instead of 3 (`profiles.trial_days`), they see them first as "Your
  coach", and the expert earns 20% of their first paid month (written by the Stripe webhook).
- Both sides get a push when a call is booked or cancelled and an hour before it starts.

**Fast, and fine on a bad connection:**

- Each tab is its own route (`/app/today`, `/app/train`, `/app/ai`, `/app/experts`, `/app/me`), with its pages, actions and
  components in that folder. A skeleton (`loading.tsx`) shows the moment a tab is tapped.
- Offline, a tapped tab waits on its skeleton under a "You're offline" bar and loads by itself when the connection is
  back (Next's `useOffline`). A server error shows Try again, never the sign-up page.
- One Auth check and one set of queries per page (React `cache()`), and the proxy checks the session without a network
  call. Functions run in Mumbai, next to the database.

## Run it locally

```bash
pnpm install
pnpm exec supabase start          # needs Docker; applies the migrations
cp .env.example .env.local        # then fill it in (local Supabase keys: pnpm exec supabase status -o env)
pnpm exec next dev --port 3300
```

For Stripe: `pnpm dlx tsx --env-file=.env.local scripts/stripe-setup.mts` creates the products and prices in test mode, and
`stripe listen --forward-to localhost:3300/api/stripe/webhook` prints the webhook secret.

## Not built yet

- Chat with experts (calls only for now), and the social feed.
- Real expert payouts: earnings are recorded per call and per referral; paying out needs Stripe Connect (global) and
  RazorpayX (India).
- A native app, for step counts and steadier reminders on iPhone.
