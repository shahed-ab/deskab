# DeskAB — AI-Powered Enterprise Document Intelligence & Support Desk

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61dafb.svg?style=flat&logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2-646CFF.svg?style=flat&logo=vite)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-22+-green.svg?style=flat&logo=node.js)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21-lightgrey.svg?style=flat&logo=express)](https://expressjs.com/)
[![MongoDB Atlas](https://img.shields.io/badge/MongoDB-Atlas_Vector_Search-47A248.svg?style=flat&logo=mongodb)](https://www.mongodb.com/atlas)
[![Google Gemini](https://img.shields.io/badge/Google_AI-Gemini_3.5_Flash-orange.svg?style=flat&logo=google)](https://ai.google.dev/)
[![Stripe](https://img.shields.io/badge/Stripe-Subscription_Billing-635BFF.svg?style=flat&logo=stripe)](https://stripe.com/)
[![License](https://img.shields.io/badge/License-MIT-purple.svg?style=flat)](LICENSE)

> **DeskAB** transforms scattered corporate documentation (SOPs, contracts, customer policies, onboarding guides, and technical runbooks) into a single, deterministic, trustworthy AI knowledge base. Every generated answer is grounded in your company's own documents and backed by clickable, page-level source citations.

---

## Table of Contents
- [Executive Overview](#executive-overview)
- [Key Architectural Highlights](#key-architectural-highlights)
- [System Architecture](#system-architecture)
- [Feature Showcase](#feature-showcase)
- [Pages & User Experience](#pages--user-experience)
- [Tech Stack](#tech-stack)
- [Project Directory Structure](#project-directory-structure)
- [Getting Started (Local Development)](#getting-started-local-development)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Environment Configuration](#environment-configuration)
  - [Running the Application](#running-the-application)
  - [Testing](#testing)
- [REST API Reference](#rest-api-reference)
- [Production Deployment Guide](#production-deployment-guide)
  - [Deploying Backend (Render / Railway)](#1-deploying-backend-render--railway)
  - [Deploying Frontend (Vercel)](#2-deploying-frontend-vercel)
  - [Production Post-Deployment Wiring](#3-production-post-deployment-wiring)
- [Security & Compliance](#security--compliance)
- [License](#license)

---

## Executive Overview

Support and operations teams lose hundreds of hours searching across fragmented PDFs, Word documents, and knowledge wikis. Generic LLMs sound confident but hallucinate unverified policies and cannot cite the page of origin.

**DeskAB solves this through Strict Retrieval-Augmented Generation (RAG):**
1. **Zero Hallucination Guarantee**: If an answer cannot be proven by the retrieved sources, DeskAB explicitly returns *"I couldn't find this in your documents"* rather than fabricating facts.
2. **Page-Aware Citations**: Answers contain hyperlinked bracketed citations (`[1]`, `[2]`) that open a slide-over **Source Inspector** displaying the exact original page, matching chunk, and neighboring text context.
3. **Scoped Queries**: Users can scope chats across the entire knowledge base or restrict queries to specific selected documents.
4. **Data Isolation**: Multi-tenant architecture guarantees that all vector searches, database records, and chat transcripts are strictly isolated by `userId`.

---

## Key Architectural Highlights

- **Page-Preserving Parser Pipeline**: Handles multi-page PDFs, DOCX files, Markdown, and TXT files, chunking by logical paragraph boundaries while strictly maintaining page provenance.
- **768-Dimensional Embeddings**: Integrated with **Google AI `gemini-embedding-001`** (with automatic cosine similarity fallback) for semantic document retrieval.
- **Low-Latency Token Streaming**: Answers stream in real time via **Server-Sent Events (SSE)** using Google Gemini 3.5 Flash or Anthropic Claude.
- **Dual Authentication Suite**: Google OAuth 2.0 one-click authentication alongside JWT access tokens and secure httpOnly rotating refresh token cookies.
- **SaaS Billing Engine**: Built-in **Stripe Checkout**, Stripe Customer Portal, and Webhook fulfillment for subscription management.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client (React + Vite + Tailwind)"]
        UI["App Shell & Navigation"]
        ChatUI["Streaming Chat & Source Inspector"]
        DocsUI["Drag-and-Drop Ingestion & Quotas"]
        AuthUI["Google OAuth & Session Guard"]
    end

    subgraph API ["Server (Node.js + Express + TypeScript)"]
        AuthCtrl["Auth & OAuth Controller"]
        DocCtrl["Document Ingestion Pipeline"]
        ChatCtrl["RAG & SSE Streaming Controller"]
        BillingCtrl["Stripe Payments Controller"]
        SecMiddleware["Rate Limiters + Helmet + Auth Guard"]
    end

    subgraph External ["External Services"]
        Atlas[("MongoDB Atlas & Vector Search")]
        GeminiAI["Google Gemini 3.5 Flash (LLM)"]
        GeminiEmbed["Google AI gemini-embedding-001"]
        GoogleOAuth["Google Cloud OAuth 2.0"]
        StripeAPI["Stripe API & Webhooks"]
    end

    UI --> SecMiddleware
    ChatUI -- SSE Stream --> ChatCtrl
    DocsUI -- Multipart Upload --> DocCtrl
    AuthUI --> AuthCtrl

    DocCtrl -->|1. Parse & Chunk| DocCtrl
    DocCtrl -->|2. Generate Embeddings| GeminiEmbed
    DocCtrl -->|3. Save Chunks & Metadata| Atlas

    ChatCtrl -->|Vector Similarity Query| Atlas
    ChatCtrl -->|Stream Grounded Answer| GeminiAI
    AuthCtrl -->|User Profile Exchange| GoogleOAuth
    BillingCtrl -->|Checkout & Portal| StripeAPI
```

---

## Feature Showcase

### 1. Document Ingestion & Chunking Engine
- Drag-and-drop document upload with real-time file validation (PDF, DOCX, TXT, MD up to 10 MB).
- Enterprise storage quota tracking (e.g. 500 MB workspace quota).
- Background chunker ensures sentences and paragraphs never cross page boundaries.
- Live ingestion progress indicator (`parsing` → `chunking` → `embedding` → `ready`).

### 2. Conversational RAG with Verifiable Citations
- Real-time token streaming with sub-second time-to-first-token.
- Dynamic starter suggestion chips tailored to your actual uploaded document titles.
- Interactive citation chips (`[1]`, `[2]`) in chat messages.
- Slide-over **Source Inspector** displaying document title, page number, similarity score, ranking, matched passage, and adjacent context.

### 3. Analytics & Operational Dashboard
- 7-day and 30-day interactive area charts tracking query volume.
- Performance KPI cards: Total Documents, Chunks Indexed, Total Queries, and Answer Satisfaction Rate.
- Quick-action shortcuts to start conversations or jump to recent uploads.

### 4. Audit History & Compliance
- Grouped chronological history (Today, Yesterday, Last 7 Days, Earlier).
- Search chat history across conversation titles, questions, and referenced documents.
- Star favorite conversations, copy links, or export conversation audit transcripts as structured JSON.

### 5. Settings & Workspace Customization
- Profile management with avatar upload and timezone configuration.
- Citation display toggle, answer length preferences (`short`, `balanced`, `detailed`), and history recording switch.
- Security tab with password change and session status checklist.
- Subscription tab with current plan details, renewal dates, and Stripe Customer Portal integration.
- Danger zone with document wipe modal and account deletion with email confirmation.

---

## Pages & User Experience

DeskAB features a pixel-crafted, responsive user interface with native Light and Dark theme modes:

| Page Route | Access Level | Description |
| :--- | :--- | :--- |
| **`/`** | Public | Marketing landing page with hero mockup, workflow steps, pricing grid, and CTAs. |
| **`/auth`** | Public | One-click **Continue with Google** OAuth and secure JWT sign-in. |
| **`/auth/callback`** | Public | OAuth redirect handler synchronizing tokens and loading user profile. |
| **`/dashboard`** | Protected | Summary metrics, 7/30-day analytics charts, and recent knowledge activity. |
| **`/documents`** | Protected | Document management table, file upload dropzone, status polling, and quota bars. |
| **`/chat`** | Protected | Main conversational interface with document scope selector and live SSE streaming. |
| **`/chat/:id`** | Protected | Direct link to specific conversation with full historical thread and citations. |
| **`/history`** | Protected | Searchable, filterable audit log of all previous queries with JSON export. |
| **`/settings`** | Protected | Profile, security, billing portal, preferences, and account deletion. |
| **`/privacy` & `/terms`** | Public | Legal and compliance disclosures. |
| **`*`** | Public | Custom 404 page with navigation fallback. |

---

## Tech Stack

### Frontend
- **Framework**: [React 18](https://react.dev/) + [Vite 6](https://vitejs.dev/)
- **Routing**: [React Router v7](https://reactrouter.com/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) with `@tailwindcss/vite`
- **Component Primitives**: [shadcn/ui](https://ui.shadcn.com/) patterns + [Lucide Icons](https://lucide.dev/)
- **State & Theme**: Custom Context API (`AuthContext`, `ThemeContext`) with light, dark, and system detection

### Backend
- **Runtime**: [Node.js](https://nodejs.org/) (ES Modules) + [Express](https://expressjs.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/) with `tsx` development runner
- **Database & ODM**: [MongoDB Atlas](https://www.mongodb.com/atlas) with [Mongoose](https://mongoosejs.com/)
- **Document Parsing**: `pdf-parse` (page-aware), `mammoth` (DOCX extraction)
- **Security**: [Helmet](https://helmetjs.github.io/), CORS with credentials, `express-rate-limit`, httpOnly cookies, bcrypt hashing, cryptographically signed 512-bit JWTs

### AI & Vector Services
- **Embeddings**: Google AI `gemini-embedding-001` (768-dimensional normalized vectors) with local unit fallback
- **LLM Streaming**: Google AI `gemini-3.5-flash` via official `@google/genai` SDK
- **Alternative LLM**: Anthropic Claude 3.5 Sonnet via `@anthropic-ai/sdk`
- **Vector Search**: MongoDB Atlas `$vectorSearch` with in-memory Cosine Similarity fallback

### Payments & Infrastructure
- **Payments**: [Stripe](https://stripe.com/) Checkout Sessions & Billing Portal
- **Deployment**: [Vercel](https://vercel.com/) (Frontend) + [Render](https://render.com/) or [Railway](https://railway.app/) (Backend)

---

## Project Directory Structure

```text
deskab/
├── client/                     # Frontend Vite + React application
│   ├── public/                 # Favicon and static assets
│   ├── src/
│   │   ├── app/                # Route Pages (Landing, Dashboard, Documents, Chat, etc.)
│   │   ├── components/         # Reusable UI components & AppShell layout
│   │   ├── features/           # Domain features (Chat, Source Inspector, Documents)
│   │   ├── lib/                # API clients, AuthContext, ThemeContext, utils
│   │   ├── App.tsx             # Route definitions & AuthGuard protection
│   │   ├── main.tsx            # React application entry point
│   │   └── index.css           # Global design system tokens & Tailwind imports
│   ├── vercel.json             # Vercel SPA routing rewrite configuration
│   └── package.json
│
├── server/                     # Backend Express + Node.js API
│   ├── src/
│   │   ├── config/             # Database connection & Atlas configuration
│   │   ├── controllers/        # Express route controllers (Auth, Chat, Docs, Payments)
│   │   ├── middleware/         # JWT AuthGuard, Multer uploads, Rate Limiters
│   │   ├── models/             # Mongoose Schemas (User, Document, Chunk, Conversation, Message)
│   │   ├── routes/             # REST route declarations (/api/auth, /api/documents, etc.)
│   │   ├── services/           # Ingestion, Parser, Chunker, Embedder, LLM streaming
│   │   ├── tests/              # Unit and integration test suites
│   │   ├── utils/              # JWT signing, password hashing, and token helpers
│   │   ├── app.ts              # Express app setup and middleware chain
│   │   └── index.ts            # Server listener entry point
│   └── package.json
│
├── package.json                # Monorepo workspace configuration
├── tsconfig.json
├── eslint.config.mjs
└── README.md
```

---

## Getting Started (Local Development)

### Prerequisites
- **Node.js**: v18.0.0 or later (v20+ or v22+ recommended)
- **npm**: v9.0.0 or later
- **MongoDB Atlas Cluster**: Free or paid Atlas cluster with replica set enabled
- **Google AI Studio API Key**: For Gemini LLM and Embedding models

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/shahed-ab/deskab.git
   cd deskab
   ```

2. **Install all dependencies** across workspaces:
   ```bash
   npm install
   ```

### Environment Configuration

1. **Backend Environment**:
   Create `server/.env` (copy from `server/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   SERVER_URL=http://localhost:5000
   
   # MongoDB Atlas Connection
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/deskab?retryWrites=true&w=majority
   
   # JWT Cryptographic Secrets (minimum 64 characters)
   JWT_ACCESS_SECRET=your_512_bit_jwt_access_secret_here
   JWT_REFRESH_SECRET=your_512_bit_jwt_refresh_secret_here
   
   # Google AI (Gemini)
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash
   EMBEDDING_PROVIDER=google
   EMBEDDING_MODEL=gemini-embedding-001
   EMBEDDING_DIMENSIONS=768
   
   # Google OAuth 2.0 Credentials
   GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   
   # Stripe Subscription Payments
   STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
   STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
   STRIPE_WEBHOOK_SECRET=whsec_your_stripe_webhook_secret
   
   # Document Ingestion Thresholds
   MIN_SCORE=0.60
   MAX_FILE_MB=10
   USER_QUOTA_MB=500
   ```

2. **Frontend Environment**:
   Create `client/.env` (copy from `client/.env.example`):
   ```env
   VITE_API_URL=http://localhost:5000
   VITE_GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
   VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key
   ```

### Running the Application

To run both backend and frontend concurrently in development mode:
```bash
npm run dev
```

- **Frontend Client**: Accessible at [http://localhost:5173](http://localhost:5173)
- **Backend API**: Accessible at [http://localhost:5000](http://localhost:5000)
- **API Health Check**: Accessible at [http://localhost:5000/api/health](http://localhost:5000/api/health)

To run services individually:
```bash
npm run dev:server   # Starts Express backend with tsx hot-reload
npm run dev:client   # Starts Vite React dev server
```

### Testing

Run the full suite of unit and integration tests:
```bash
npm test
```
Tests validate:
- Authentication & JWT token rotation
- PDF, DOCX, and Markdown parsing & page isolation
- Chunker boundary isolation & 768-dim vector embeddings
- RAG retrieval, citation parser, and not-found fallbacks
- Dashboard calculation formulas and latency averages
- User profile, settings, and danger zone safeguards

---

## REST API Reference

### Authentication
- `POST /api/auth/register` — Create a new account with email & password.
- `POST /api/auth/login` — Authenticate and receive access token + refresh cookie.
- `POST /api/auth/refresh` — Refresh expired access token via httpOnly cookie.
- `POST /api/auth/logout` — Revoke token and clear session cookies.
- `GET  /api/auth/me` — Retrieve the current authenticated user's profile.
- `GET  /api/auth/google` — Initiate Google OAuth 2.0 consent flow.
- `GET  /api/auth/google/callback` — Handle Google OAuth redirect and issue JWTs.

### Documents & Ingestion
- `GET    /api/documents` — List user documents with search, filter, and pagination.
- `POST   /api/documents` — Multipart file upload (PDF, DOCX, MD, TXT).
- `GET    /api/documents/stats` — Retrieve document count and storage quota usage.
- `GET    /api/documents/:id` — Retrieve document details and ingestion status.
- `POST   /api/documents/:id/retry` — Retry a failed ingestion pipeline.
- `DELETE /api/documents/:id` — Delete a document and purge all associated chunks.

### RAG Chat & Retrieval
- `POST   /api/chat` — Send question and receive Server-Sent Events (SSE) stream.
- `GET    /api/chat/conversations` — Retrieve conversation history with latest previews.
- `GET    /api/chat/conversations/:id` — Retrieve full conversation message thread.
- `PATCH  /api/chat/conversations/:id` — Update conversation title or starred status.
- `DELETE /api/chat/conversations/:id` — Delete a conversation thread.
- `GET    /api/chat/chunks/:id` — Retrieve specific chunk passage for Source Inspector.
- `POST   /api/chat/feedback` — Submit thumbs-up / thumbs-down rating on an answer.

### Payments & Subscription
- `POST /api/payments/create-checkout-session` — Generate Stripe Checkout URL.
- `POST /api/payments/customer-portal` — Generate Stripe Customer Billing Portal session.
- `GET  /api/payments/status` — Get active subscription status and renewal date.
- `POST /api/payments/webhook` — Stripe webhook listener for subscription events.

---

## Production Deployment Guide

### 1. Deploying Backend (Render / Railway)

1. Connect your repository (`shahed-ab/deskab`) to **Render** or **Railway**.
2. Create a new **Web Service**:
   - **Root Directory**: `server`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
3. Add the environment variables from your `server/.env`.
4. Deploy the service and note your assigned public URL (e.g. `https://deskab-api.onrender.com`).

### 2. Deploying Frontend (Vercel)

1. Connect your repository to **Vercel**.
2. Select the **`client`** folder as the **Root Directory**.
3. Set **Framework Preset** to `Vite`.
4. Build command: `npm run build` (Output Directory: `dist`).
5. Configure Environment Variables:
   - `VITE_API_URL`: Your backend URL (e.g., `https://deskab-api.onrender.com`)
   - `VITE_GOOGLE_CLIENT_ID`: Your Google OAuth Client ID
   - `VITE_STRIPE_PUBLISHABLE_KEY`: Your Stripe publishable key
6. Deploy to receive your live production URL (e.g. `https://deskab.vercel.app`).

### 3. Production Post-Deployment Wiring

- **Google Cloud Console**:
  - Add `https://deskab.vercel.app` to **Authorized JavaScript origins**.
  - Add `https://deskab-api.onrender.com/api/auth/google/callback` to **Authorized redirect URIs**.
- **Backend Configuration**:
  - Set `CLIENT_URL` on Render to `https://deskab.vercel.app`.
  - Set `SERVER_URL` on Render to `https://deskab-api.onrender.com`.
- **Stripe Dashboard**:
  - Add a webhook endpoint for `https://deskab-api.onrender.com/api/payments/webhook`.

---

## Security & Compliance

- **No Shared Knowledge**: Every chunk search is hardcoded with `{ userId: userObjectId }` filtering; cross-tenant document bleeding is architecturally prevented.
- **Untrusted Content Sanitization**: Ingestion strips dangerous characters; prompt instructions guard against prompt injections embedded in uploaded documents.
- **Rate Limiting**: Protects authentication endpoints (10 req/15 min), chat streaming (30 req/min), and file uploads (20 uploads/15 min).
- **Hardened Headers**: Helmet enforces strict cross-origin policies and security headers.
- **Credential Storage**: Passwords hashed with `bcryptjs` (salt rounds: 12); refresh tokens hashed and revocable via token versioning.

---

## License

This project is licensed under the [MIT License](LICENSE).
