# LOCKIN — Stop Guessing. Start Locking In.

> **Engineering Branch Discovery & 4-Year Career Roadmap Platform**  
> **Live Website:** [https://lockin-sepia.vercel.app](https://lockin-sepia.vercel.app)

---

## 1. Project Overview

**LOCKIN** is a full-stack engineering branch discovery and 4-year academic roadmap platform designed primarily for 12th-grade students and undergraduate engineering students.

**Core Promise:** *Choose your branch. Understand your future. Know what to do next.*

LOCKIN addresses two core student challenges:
1. **Undecided Students:** Helps students who have not yet chosen an engineering discipline explore major branches, compare subjects and career paths, and discover suitable fits through an interactive suitability quiz.
2. **Enrolled / Decided Students:** Provides a structured, semester-by-semester roadmap across all 4 years (Semesters 1–8) covering core subjects, industry tools, portfolio projects, verified learning resources, internships, and placement preparation.

---

## 2. Live Deployment

- **Production App (Vercel):** [https://lockin-sepia.vercel.app](https://lockin-sepia.vercel.app)
- **GitHub Repository:** [https://github.com/Jayashree-ku/LOCKIN](https://github.com/Jayashree-ku/LOCKIN)

---

## 3. Screenshots

All screenshots below are captured directly from the live deployed application at [lockin-sepia.vercel.app](https://lockin-sepia.vercel.app).

### Authentication (Login & Sign Up)
| Login Page | Sign Up Page |
|---|---|
| ![LOCKIN Login Page](./screenshots/login.png) | ![LOCKIN Sign Up Page](./screenshots/signup.png) |

### Student Dashboard & Branch Discovery
| Student Dashboard | Explore Engineering Branches |
|---|---|
| ![LOCKIN Student Dashboard](./screenshots/dashboard.png) | ![LOCKIN Branch Discovery](./screenshots/discover.png) |

### Branch Details & 4-Year Semester Roadmap
| Branch Details (AI & Data Science) | 4-Year Semester Roadmap |
|---|---|
| ![LOCKIN Branch Details](./screenshots/branch-details.png) | ![LOCKIN 4-Year Roadmap](./screenshots/roadmap.png) |

### Learn Hub & Portfolio Projects
| LOCKIN Learn Hub | Portfolio Project Ideas |
|---|---|
| ![LOCKIN Learn Hub](./screenshots/learn-hub.png) | ![LOCKIN Portfolio Projects](./screenshots/projects.png) |

---

## 4. Key Features

- **Server-Protected Authentication (`/login`, `/signup`, `/forgot-password`, `/auth/callback`):**
  - Supabase Auth integration using `@supabase/ssr` with Next.js middleware route protection.
  - Unauthenticated requests to protected student routes redirect to `/login` with `?next=` preservation.
  - Account creation, sign-in, password reset, and sign-out flows.
- **Student Onboarding (`/onboarding`) & Career Suitability Quiz (`/quiz`):**
  - Captures academic level, branch selection or undecided status, favorite subjects, and work interests.
  - Interactive multi-question quiz that recommends top-matching engineering branches.
- **Branch Discovery (`/discover`) & Branch Details (`/branches/[slug]`):**
  - Covers Computer Science & Engineering, AI & Data Science, Information Science & Engineering, Electronics & Communication, Electrical & Electronics, Mechanical Engineering, and Civil Engineering.
  - Search, category filtering, branch bookmarking, and multi-tab deep dives (Overview, Subjects, Skills, Careers, Projects, Higher Studies).
- **4-Year Semester Roadmap (`/roadmap`):**
  - Shared structured reference pathways organized across Years 1–4 and Semesters 1–8.
  - Filterable by year and milestone type (`skill`, `technology`, `project`, `internship`, `career_prep`, `academic`) with per-student completion tracking.
- **LOCKIN Learn Hub (`/learn`):**
  - Verified educational resources (official documentation, university courses, tutorials, coding practice platforms) filterable by type, difficulty, and free/paid status, with resource bookmarking.
- **Portfolio Projects (`/projects`):**
  - Branch-aligned engineering projects with difficulty badges, required tech stacks, implementation guidance, and progress status tracking (`Not Started`, `In Progress`, `Completed`).
- **Student Dashboard (`/dashboard`) & Profile (`/profile`):**
  - Displays selected branch, current academic year, roadmap completion progress, recommended next moves, saved branches, and saved learning resources.
- **Normalized PostgreSQL Schema with Row Level Security (`supabase/`):**
  - 14 relational tables separating shared curriculum/reference data from private student profiles, preferences, bookmarks, and progress, protected by Supabase RLS policies.

---

## 5. Technologies Used

| Category | Technologies |
|---|---|
| **Frontend Framework** | Next.js `14.2.18` (App Router), React `18`, TypeScript `5` |
| **Styling & UI** | Tailwind CSS `3`, PostCSS, Autoprefixer, `clsx`, `tailwind-merge` |
| **Animations & Icons** | Framer Motion, Lucide React, `canvas-confetti` |
| **Backend & Database** | Supabase (PostgreSQL with Row Level Security) |
| **Authentication** | Supabase Auth (`@supabase/supabase-js`, `@supabase/ssr`) |
| **Hosting & Version Control** | Vercel, Git & GitHub |

---

## 6. Project Structure

```text
lockin/
├── screenshots/                     # Deployed app screenshots for documentation
├── src/
│   ├── app/
│   │   ├── (auth)/                  # Login, Sign Up, and Forgot Password pages
│   │   ├── auth/callback/           # Supabase OAuth / email verification callback route
│   │   ├── branches/[slug]/         # Dynamic branch details hub
│   │   ├── dashboard/               # Student overview dashboard
│   │   ├── discover/                # Branch search, filters, and exploration
│   │   ├── learn/                   # Verified learning resources hub
│   │   ├── onboarding/              # Student onboarding wizard
│   │   ├── profile/                 # Student profile and saved items
│   │   ├── projects/                # Curated portfolio projects
│   │   ├── quiz/                    # Engineering branch suitability quiz
│   │   ├── roadmap/                 # 4-year semester-by-semester roadmap
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx                 # Landing page
│   ├── components/
│   │   ├── landing/                 # Hero, dual-track, popular branches, how-it-works
│   │   ├── navigation/              # Navbar, Sidebar, Footer
│   │   └── shared/                  # Background visuals and shared artwork
│   ├── lib/
│   │   ├── context/AuthContext.tsx  # Client auth state and student progress actions
│   │   ├── data/                    # Reference branches, roadmaps, quiz, and resources
│   │   ├── supabase/                # Browser, server, and middleware Supabase clients
│   │   └── types.ts
│   └── middleware.ts                # Next.js SSR session refresh & route protection
├── supabase/
│   ├── migrations/                  # PostgreSQL schema & RLS policies
│   └── seed.sql                     # Starter branches, roadmaps, skills, resources, projects
├── .env.example                     # Example environment variables template
├── next.config.js
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

---

## 7. Installation & Setup Instructions

### Prerequisites
- **Node.js** 18+ and **npm**
- A **Supabase** account and project ([supabase.com](https://supabase.com/))
- A **Vercel** account for deployment ([vercel.com](https://vercel.com/))

### 1. Clone the Repository
```bash
git clone https://github.com/Jayashree-ku/LOCKIN.git
cd LOCKIN
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Supabase Database (Optional for Demo Testing, Required for Live Persistence)
1. Open your project in the **Supabase Dashboard** → **SQL Editor**.
2. Run the schema migration script:
   `supabase/migrations/20261113000000_init_lockin_schema.sql`
3. Run the starter seed script:
   `supabase/seed.sql`

### 4. Configure Environment Variables
Create a `.env.local` file in the root directory (see `.env.example`) and add your Supabase project credentials from **Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

> **Note:** Never commit `.env.local` or secret keys to version control. `.env.local` is already ignored in `.gitignore`.

### 5. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 6. Build for Production
```bash
npm run build
npm start
```

### 7. Deploying to Vercel
1. Import the `Jayashree-ku/LOCKIN` repository in Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables** (for Production and Preview).
3. Trigger a deployment (or redeploy after updating environment variables so `NEXT_PUBLIC_*` values are bundled at build time).
