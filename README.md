# 🚀 FindYourTeam — AI-Powered Developer Collaboration & Stipend Platform

**FindYourTeam** is a skill-based collaboration network connecting **college students** and **working professionals** to co-build side projects, hackathons, open-source tools, and early-stage MVPs.

Unlike traditional freelancing marketplaces with bidding wars, FindYourTeam focuses on **team formation and transparent collaboration**—supporting **Unpaid Collaborations**, **Paid Stipends**, and **Revenue-Share** projects, enhanced with **AI-assisted project scoping**, **real-time WebSocket team rooms**, and **Redis caching**.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js (Vite), Tailwind CSS, React Router, Axios, Socket.io Client | Responsive UI, real-time notifications, team workspace |
| **Backend** | Node.js, Express.js, JWT, bcrypt | REST API, role-based authorization, business logic |
| **Database** | PostgreSQL 16 + Prisma ORM | Relational data modeling, transactions, array filtering |
| **Real-Time** | Socket.io + Redis Pub/Sub | Instant application alerts, live team chat, online presence |
| **Caching & Rate Limit** | Redis 7 | Caching project feeds & AI match results, API rate limiting |
| **AI Integration** | Gemini API (`@google/genai`) or OpenAI API | Structured project scope generation, skill-match analysis, chat summaries |
| **DevOps / Infra** | Docker & Docker Compose | One-command multi-container local & cloud deployment |

---

## 🏗️ System Architecture

```text
┌──────────────────────────────────────────────────────────┐
│               React + Tailwind + Socket.io               │
└─────────────────────────────┬────────────────────────────┘
                              │ HTTP (REST) & WS
┌─────────────────────────────▼────────────────────────────┐
│               Node.js + Express + Socket.io              │
│  ┌──────────────┐  ┌────────────────┐  ┌──────────────┐  │
│  │ Auth & RBAC  │  │ Project & Role │  │  AI Service  │  │
│  │ Middleware   │  │  Transactions  │  │ (JSON/Text)  │  │
│  └──────────────┘  └────────────────┘  └──────────────┘  │
└───────────┬─────────────────┬──────────────────┬─────────┘
            │                 │                  │
            ▼                 ▼                  ▼
    ┌───────────────┐ ┌───────────────┐  ┌───────────────┐
    │ PostgreSQL 16 │ │    Redis 7    │  │  Gemini / LLM │
    │ (Prisma ORM)  │ │ Cache/PubSub  │  │      API      │
    └───────────────┘ └───────────────┘  └───────────────┘
```

---

## 📁 Recommended Monorepo Folder Structure

```text
findyourteam/
├── docker-compose.yml
├── .env.example
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── prisma/
│   │   └── schema.prisma
│   └── src/
│       ├── index.js                 # Express + HTTP + Socket.io server entry
│       ├── config/
│       │   ├── db.js                # Prisma client instance
│       │   ├── redis.js             # Redis client & Pub/Sub setup
│       │   └── ai.js                # Gemini / OpenAI SDK config
│       ├── middleware/
│       │   ├── auth.middleware.js   # JWT verification
│       │   └── rateLimit.middleware.js
│       ├── routes/
│       │   ├── auth.routes.js
│       │   ├── project.routes.js
│       │   ├── application.routes.js
│       │   └── ai.routes.js
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── project.controller.js
│       │   ├── application.controller.js
│       │   └── ai.controller.js
│       └── sockets/
│           └── socketHandler.js     # Real-time notifications & team chat
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── api/axios.js
        ├── context/
        │   ├── AuthContext.jsx
        │   └── SocketContext.jsx
        ├── components/
        │   ├── Navbar.jsx
        │   ├── ProjectCard.jsx
        │   ├── AIProjectModal.jsx
        │   └── TeamChatRoom.jsx
        └── pages/
            ├── ExploreProjects.jsx
            ├── CreateProject.jsx
            ├── ProjectDetails.jsx
            ├── Dashboard.jsx
            └── Profile.jsx
```

---

## 🗄️ PostgreSQL Database Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Persona {
  STUDENT
  PROFESSIONAL
}

enum ProjectStage {
  IDEA
  PROTOTYPE
  HACKATHON
  ACTIVE_MVP
}

enum CompensationType {
  UNPAID_COLLAB
  PAID_STIPEND
  REVENUE_SHARE
}

enum StipendPeriod {
  MONTHLY
  FIXED
}

enum ProjectStatus {
  OPEN
  FULL
  CLOSED
}

enum ApplicationStatus {
  PENDING
  ACCEPTED
  REJECTED
}

model User {
  id           String        @id @default(uuid())
  name         String
  email        String        @unique
  passwordHash String
  persona      Persona       @default(STUDENT)
  bio          String?
  skills       String[]
  weeklyHours  Int           @default(10)
  githubUrl    String?
  portfolioUrl String?
  createdAt    DateTime      @default(now())

  ownedProjects Project[]     @relation("ProjectOwner")
  applications  Application[]
  messages      Message[]
}

model Project {
  id               String           @id @default(uuid())
  ownerId          String
  owner            User             @relation("ProjectOwner", fields: [ownerId], references: [id])
  title            String
  description      String
  stage            ProjectStage     @default(IDEA)
  compensationType CompensationType @default(UNPAID_COLLAB)
  stipendAmount    Int?             // e.g., 8000 (null if UNPAID_COLLAB)
  currency         String           @default("INR") // "INR" | "USD"
  stipendPeriod    StipendPeriod?   // MONTHLY | FIXED
  techStack        String[]
  weeklyHoursReq   Int              @default(8)
  status           ProjectStatus    @default(OPEN)
  milestones       Json?            // AI-generated or manual checklist
  createdAt        DateTime         @default(now())

  roles            ProjectRole[]
  applications     Application[]
  messages         Message[]
}

model ProjectRole {
  id           String        @id @default(uuid())
  projectId    String
  project      Project       @relation(fields: [projectId], references: [id], onDelete: Cascade)
  roleName     String        // e.g., "Frontend Developer", "UI/UX Designer"
  slotsTotal   Int           @default(1)
  slotsFilled  Int           @default(0)

  applications Application[]
}

model Application {
  id          String            @id @default(uuid())
  projectId   String
  project     Project           @relation(fields: [projectId], references: [id], onDelete: Cascade)
  roleId      String
  role        ProjectRole       @relation(fields: [roleId], references: [id], onDelete: Cascade)
  applicantId String
  applicant   User              @relation(fields: [applicantId], references: [id])
  pitch       String
  status      ApplicationStatus @default(PENDING)
  createdAt   DateTime          @default(now())

  @@unique([projectId, applicantId]) // Prevent duplicate applications to the same project
}

model Message {
  id        String   @id @default(uuid())
  projectId String
  project   Project  @relation(fields: [projectId], references: [id], onDelete: Cascade)
  senderId  String
  sender    User     @relation(fields: [senderId], references: [id])
  content   String
  createdAt DateTime @default(now())
}
```

---

## 🤖 AI Features Specification

1. **AI Project Scope & Role Generator (`POST /api/ai/generate-project`)**
   * **Input:** A rough 1–2 sentence idea + compensation preference.
   * **Output (Structured JSON):** Polished project title, detailed description, recommended `techStack` array, `roles` array (`roleName`, `slotsTotal`), and a 4-step `milestones` checklist.
2. **AI Skill-Match Analyzer & Pitch Writer (`POST /api/ai/match-analysis`)**
   * **Input:** `userId` and `projectId`.
   * **Output:** Match percentage, 2 concise bullets on strengths/skill gaps, and a personalized 3-sentence application pitch.
   * **Redis Optimization:** Cache output in Redis at `ai:match:${userId}:${projectId}` for `24 hours` to avoid redundant LLM API calls.
3. **AI Team Chat Catch-Up (`POST /api/ai/summarize-chat/:projectId`)**
   * **Input:** Fetches the last 50 `Message` rows for an accepted team member.
   * **Output:** Bullet-point summary of decisions made and pending action items.

---

## 🗺️ Step-by-Step Build Roadmap

### Phase 1: Project Initialization & Docker Infrastructure (Day 1)
- [ ] Create root directory `findyourteam/` with `backend/` and `frontend/` folders.
- [ ] Create `docker-compose.yml` defining 4 services:
  - `postgres` (`postgres:16-alpine`, port `5432`, persistent volume)
  - `redis` (`redis:7-alpine`, port `6379`)
  - `backend` (Node.js 20, port `5000`, depends on `postgres` and `redis`)
  - `frontend` (React Vite, port `5173`)
- [ ] Configure `.env` with `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, and `GEMINI_API_KEY` (or `OPENAI_API_KEY`).
- [ ] Verify `docker compose up -d postgres redis` runs cleanly.

### Phase 2: Database Setup & Authentication (Days 2–3)
- [ ] Initialize Express server in `backend/` with `prisma`, `@prisma/client`, `bcryptjs`, `jsonwebtoken`, `cors`, and `dotenv`.
- [ ] Add the Prisma schema above and run `npx prisma migrate dev --name init`.
- [ ] Build Auth Endpoints:
  - `POST /api/auth/register` (save `persona`: `STUDENT` or `PROFESSIONAL`, `skills`, `weeklyHours`, `githubUrl`).
  - `POST /api/auth/login` (return HTTP-only cookie or JWT token).
  - `GET /api/auth/me` & `PUT /api/auth/profile` (update skills, bio, availability).

### Phase 3: Project Posts, Stipend Model & Role Management (Days 4–5)
- [ ] Build Project Endpoints:
  - `POST /api/projects` — Create a project along with nested `ProjectRole` records and stipend details (`UNPAID_COLLAB`, `PAID_STIPEND` with amount/period, or `REVENUE_SHARE`).
  - `GET /api/projects` — Support query filters:
    - `?tech=React,Node.js` (Postgres `hasSome` / `hasEvery`)
    - `?compensation=PAID_STIPEND`
    - `?minStipend=5000`
    - `?persona=PROFESSIONAL` (find projects created by working professionals)
    - `?stage=HACKATHON`
  - `GET /api/projects/:id` — Fetch full project details, owner profile, roles, and remaining open slots.

### Phase 4: Application Workflow with Atomic Transactions (Days 6–7)
- [ ] Build Application Endpoints:
  - `POST /api/projects/:id/apply` — Validate that the user is not the project owner, the role still has `slotsFilled < slotsTotal`, and create an `Application`.
  - `GET /api/projects/:id/applications` — Owner-only route to view applicants, their skills, GitHub links, and pitches.
  - `PATCH /api/applications/:appId/status` — Owner accepts or rejects an application inside a **`prisma.$transaction`**:
    1. Update `Application.status` to `ACCEPTED`.
    2. Increment `ProjectRole.slotsFilled` by `1`.
    3. If all roles in the project have `slotsFilled === slotsTotal`, automatically update `Project.status` to `FULL`.

### Phase 5: AI Integration Layer (Days 8–9)
- [ ] Set up `backend/src/config/ai.js` using `@google/genai` (or `openai`) with JSON schema enforcement.
- [ ] Implement `POST /api/ai/generate-project` and connect it to an **"✨ Auto-Fill with AI"** button on the Create Project page.
- [ ] Implement `POST /api/ai/match-analysis` with Redis caching (`SETEX` 86400s) and display a **"Check AI Fit & Draft Pitch"** widget on the Project Details page.
- [ ] Add Redis-based rate limiting on `/api/ai/*` routes (e.g., max 15 requests/hour per user).

### Phase 6: Redis Caching & Socket.io Real-Time Features (Days 10–11)
- [ ] **Feed Caching:** Cache `GET /api/projects` responses in Redis (`TTL: 60s`) and invalidate keys whenever a project is created or updated.
- [ ] **Socket.io Setup:** Attach Socket.io to the Node.js HTTP server with JWT socket authentication and `@socket.io/redis-adapter`.
- [ ] **Real-Time Events:**
  - `new_application` → Notify project owner immediately when someone applies.
  - `application_updated` → Notify applicant immediately when accepted/rejected.
  - `join_team_room` & `send_message` → Persist chat messages to PostgreSQL `Message` table and broadcast to all accepted team members + project owner.
- [ ] Add `POST /api/ai/summarize-chat/:projectId` inside the team chat room UI.

### Phase 7: React Frontend & Polish (Days 12–14)
- [ ] Build clean, responsive Tailwind UI pages:
  - **Explore Feed:** Search bar, stipend filter toggle (`All`, `Paid Stipend`, `Unpaid Collab`, `Rev-Share`), skill badges, and creator persona tag (`Student` vs. `Working Pro`).
  - **Project Details:** Open role slots tracker (`2/3 filled`), AI Fit Analyzer, and one-click Apply modal.
  - **Creator & Applicant Dashboard:** Tabbed view for *"My Posted Projects"*, *"Incoming Requests"*, *"My Applications"*, and *"Active Team Rooms"*.
  - **Team Workspace:** Real-time Socket.io chat, AI Catch-Up summary button, and interactive milestone checklist.

### Phase 8: Containerization & Deployment (Day 15)
- [ ] Finalize multi-stage `Dockerfile` for both `frontend` and `backend`.
- [ ] Run full end-to-end test via `docker compose up --build`.
- [ ] Deploy PostgreSQL & Redis (Neon/Supabase + Upstash), Backend (Render/Railway), and Frontend (Vercel).

---

## ⚙️ Quick Start (Local Development)

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/findyourteam.git
cd findyourteam

# 2. Configure environment variables
cp .env.example .env

# 3. Start PostgreSQL, Redis, Backend, and Frontend with Docker
docker compose up --build

# 4. Run Prisma database migrations
docker compose exec backend npx prisma migrate dev
```

---

## 📝 Resume Bullet Points (After Completion)

> **FindYourTeam — AI-Powered Developer Collaboration & Stipend Platform** *(React.js, Node.js, Express, PostgreSQL, Prisma, Redis, Socket.io, Docker, Gemini API)*
> * Engineered a full-stack collaboration platform connecting students and working professionals across unpaid, stipend-based, and revenue-share projects using **PostgreSQL** and **Prisma** transactional slot management.
> * Integrated **LLM-powered project scoping** (structured JSON generation of roles, tech stack, and milestones) and **personalized skill-match analysis**, caching AI responses in **Redis** to cut redundant API calls.
> * Built real-time application notifications and private team chat rooms using **Socket.io** with **Redis Pub/Sub**, and containerized the 4-service stack via **Docker Compose**.