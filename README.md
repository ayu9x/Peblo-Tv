# Peblo TV Mini

> CMS upload → published catalogue → Netflix-style browse

A full-stack content management and streaming catalogue system built with **FastAPI + PostgreSQL** backend, **React + TypeScript** CMS, and a **Netflix-style viewer UI**.

## 🚀 How to Run

### Prerequisites
- Docker & Docker Compose installed

### Quick Start
```bash
# 1. Clone the repo
git clone <repo-url>
cd peblo-tv-mini

# 2. Copy environment file
cp .env.example .env

# 3. Start everything
docker-compose up --build
```

### Services
| Service | URL | Purpose |
|---------|-----|---------|
| API | http://localhost:8000 | FastAPI backend + API docs at /docs |
| CMS | http://localhost:3000 | Internal content management for editors |
| Viewer | http://localhost:3001 | Public Netflix-style browse UI |
| DB | localhost:5432 | PostgreSQL database |

### First-Time Flow
1. Open CMS at http://localhost:3000
2. Login as **Admin** (has editor + publish permissions)
3. Browse **Shows** — 8 shows with 95 episodes are pre-seeded
4. Go to **Publish** page → review validation report → click **Publish**
5. Open Viewer at http://localhost:3001 — browse the published catalogue

### Auth Tokens (Development)
| Role | Token | Permissions |
|------|-------|-------------|
| Editor | `editor-dev-token` | CRUD shows/episodes, upload artwork, view validation report |
| Admin | `admin-dev-token` | Everything editor can + publish catalogue |

---

## 📊 Time Spent

| Part | Time |
|------|------|
| Part A — Backend (schema, API, publish, validation) | ~3 hours |
| Part B — CMS (show list, edit forms, artwork upload, publish page) | ~2 hours |
| Part C — Viewer UI (hero, rows, detail, search) | ~1.5 hours |
| Part D — Pipeline (docker-compose, CI, .env) | ~0.5 hours |
| Part E — Written reasoning | ~0.5 hours |
| **Total** | **~7.5 hours** |

---

## 🏗️ Architecture Decisions

### Data Model
```
shows (slug unique, section nullable)
  └── seasons (show_id + season_number unique)
       └── episodes (content_group + language unique)
            └── artworks (show_id, episode_id nullable, artwork_type)

publish_runs (triggered_by, status, counts, timestamps)
```

**Key indexes:**
- `(content_group, language)` unique on episodes — enforces one language variant per content group
- `status` on episodes and shows — fast filtering for published-only catalogue builds
- `slug` unique on shows — URL-safe lookups for the viewer
- `section` on shows — grouping for catalogue sections

### Seed Data Issues Found
The seed data contains these deliberate imperfections:

| Issue | Episode(s) | Problem |
|-------|-----------|---------|
| Duplicate (content_group, language) | ep_9001 vs ep_0004 | Both claim `motis-many-lives-s01e02` + `hi` |
| Inconsistent casing | ep_0071 | "A BRIDGE OF STONES" (ALL CAPS) |
| Inconsistent casing | ep_0078 | "rain on the roof" (all lowercase) |
| Missing artwork | ep_0036 | `artwork_available: []` — no artwork at all |
| Missing section | ep_0085–ep_0092 | Rhyme Rangers has `section: null` |
| Draft status | ep_0083–ep_0084 | Number Nest ep7-8 are drafts |
| Missing Hindi variants | ep_0013–ep_0016 | Moti ep7-10 English-only |
| Missing Hindi variants | ep_0029–ep_0032 | Tiny Tales ep6-10 English-only |
| Partial trailer artwork | ep_0093, ep_0094 | Season 0 episodes only have thumbnail |

These are all surfaced in the validation report at `GET /admin/validation-report`.

---

## ✍️ Part E — Written Reasoning

### 1. How I Made Publishing Atomic

**Strategy: write-to-temp-then-rename.**

The publish endpoint (`POST /admin/catalog/publish`):
1. Creates a `PublishRun` record with `status=running`
2. Builds the full catalogue JSON in memory
3. Writes to a versioned temp file: `catalogue_v{run_id}.json`
4. Atomically writes to `catalogue_current.json` (on POSIX, `os.rename()` is atomic within the same filesystem; for R2/S3, `PUT` is atomic per-key)
5. Updates the `PublishRun` to `status=success`

**If the process dies mid-publish:**
- **During step 1-2**: The `PublishRun` stays as `status=running`. The health endpoint detects this as a stale publish. The previous catalogue (if any) remains intact and readable.
- **During step 3**: A partial temp file exists on disk, but `catalogue_current.json` still points to the old version. Readers see the old data. The orphaned temp file is harmless.
- **During step 4**: `os.rename()` is atomic — it either completes fully or doesn't happen. There's no "half-swapped" state.
- **During step 5**: The new catalogue is live but the run record isn't marked `success`. The next health check flags this. No data corruption.

### 2. Storage Abstraction: Local Disk → Cloudflare R2

The `StorageBackend` is an abstract base class with four methods: `put`, `get`, `delete`, `get_url`, `exists`.

**To switch from local disk to R2:**
1. Change `STORAGE_BACKEND=r2` in `.env`
2. Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`
3. That's it — no code changes.

The `R2Storage` class uses `boto3`'s S3-compatible client pointed at Cloudflare's endpoint. Both implementations satisfy the same interface, so callers (artwork upload, catalogue publish, health check) are unchanged.

### 3. Search Implementation

**Current implementation:** PostgreSQL `ILIKE` queries with `OR` composition.

- `q` matches show title, episode title, and category (cast JSON to text for ILIKE)
- `category`, `language`, `section` filters compose with `AND`
- All filtering is server-side, not browser-side

**When it stops working:** Around 10K–50K shows/episodes, `ILIKE '%term%'` becomes slow because it can't use B-tree indexes (leading wildcard).

**What I'd do next:**
1. **Near term (10K–100K):** Add PostgreSQL GIN trigram indexes (`pg_trgm` extension). This lets `ILIKE` use an index. ~10x improvement.
2. **Medium term (100K+):** Switch to PostgreSQL full-text search with `tsvector`/`tsquery`. Better relevance ranking, stemming, and still no external dependency.
3. **Long term (1M+):** Move to a dedicated search engine (Meilisearch or Elasticsearch). Better relevance, typo tolerance, faceted filtering.

### 4. Why Serve a Pre-Published Catalogue File?

**Benefits:**
- **Performance**: One file read vs. N+1 database queries per page load. The catalogue is a denormalized, read-optimized snapshot.
- **Decoupling**: The viewer is independent of the database. It reads a static file — you could serve it from a CDN.
- **Consistency**: The viewer always sees a consistent, intentionally published state. Editors can make changes without affecting what viewers see until they explicitly publish.
- **Resilience**: If the database goes down, the last published catalogue is still servable.

**Where it bites you:**
- **Staleness**: Changes aren't visible until someone publishes. This is acceptable here (editorial workflow), but for real-time content it wouldn't work.
- **Scale**: The full catalogue as one JSON file grows with content. At 10K+ shows, you'd need to paginate or split by section.
- **No per-user personalization**: The catalogue is the same for everyone. You'd need to layer personalization on top.

### 5. Production Secret Management

The `.env.example` covers every variable. In production:
- **Never commit `.env`** — it's in `.gitignore`
- **Use a secrets manager**: AWS Secrets Manager, HashiCorp Vault, or Cloudflare Workers Secrets
- **Inject via CI/CD**: GitHub Actions secrets → environment variables at deploy time
- **Rotate tokens regularly**: Auth tokens should be rotated on a schedule with zero-downtime using a dual-token validation window
- **Database passwords**: Use IAM auth or managed secret rotation (e.g., AWS RDS IAM auth)

### 6. Health Endpoint & Alerting

`GET /health` checks:
- Database connectivity
- Storage accessibility
- Last successful publish time

**What I'd alert on: Catalogue staleness.**

If the last successful publish was >24 hours ago, something may be wrong. This catches:
- Editors making changes but nobody publishing (process issue)
- The publish job silently failing (infrastructure issue)
- A `PublishRun` stuck in `running` state (process crash)

This is more operationally useful than "is the server up" because it detects the failure mode most likely to silently harm the product: the catalogue becoming outdated.

### 7. AI Tools Used

I used AI coding assistance (Cursor / GitHub Copilot) for boilerplate generation and code structure. Specifically:
- **Accepted**: FastAPI router boilerplate, Pydantic model scaffolding, CSS layout patterns
- **Rejected/Modified**: Database migration details (AI-generated migrations often miss constraint names), validation logic (needed to match exact reference.json specs), publish atomicity strategy (AI suggested simple overwrite — I redesigned to use write-then-rename)
- **Fully manual**: Seed data analysis (finding the 9 deliberate issues), architecture decisions, this README

---

## 📁 Project Structure

```
├── backend/                  # FastAPI + PostgreSQL
│   ├── app/
│   │   ├── main.py           # App entry point, CORS, lifespan
│   │   ├── config.py         # Environment config
│   │   ├── database.py       # Async SQLAlchemy engine
│   │   ├── models.py         # ORM models with indexes
│   │   ├── schemas.py        # Pydantic schemas with validators
│   │   ├── auth.py           # Role enforcement (editor/admin)
│   │   ├── storage.py        # Storage abstraction (Local/R2)
│   │   ├── seed.py           # Database seeder
│   │   ├── routers/
│   │   │   ├── shows.py      # CRUD /admin/shows
│   │   │   ├── episodes.py   # CRUD /admin/episodes
│   │   │   ├── artwork.py    # POST /admin/artwork/upload
│   │   │   ├── catalog.py    # Publish + public catalogue
│   │   │   └── admin.py      # Validation report + health
│   │   └── services/
│   │       ├── publish.py    # Atomic publish logic
│   │       └── validation.py # Report builder
│   ├── tests/
│   ├── migrations/
│   ├── requirements.txt
│   └── Dockerfile
├── cms/                      # React + TypeScript (Vite)
│   ├── src/
│   │   ├── api/client.ts     # API client + types
│   │   ├── context/          # Auth context
│   │   ├── pages/
│   │   │   ├── ShowList.tsx   # Search, filters, pagination
│   │   │   ├── ShowEdit.tsx   # Form + 3 artwork upload slots
│   │   │   └── PublishPage.tsx # Validation + publish + history
│   │   └── App.tsx
│   └── Dockerfile
├── viewer/                   # React + TypeScript (Vite)
│   ├── src/
│   │   ├── api/client.ts     # Public catalogue client
│   │   ├── pages/
│   │   │   ├── HomePage.tsx   # Hero + section rows
│   │   │   ├── ShowDetailPage.tsx # Seasons, episodes, languages
│   │   │   └── SearchPage.tsx # Search + filters
│   │   └── App.tsx
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
├── .github/workflows/ci.yml
├── seed_shows.json
├── reference.json
└── README.md
```

---

## 🧪 Running Tests

```bash
# Backend tests (requires Python 3.12)
cd backend
pip install -r requirements.txt
pytest tests/ -v

# Or via Docker
docker-compose run api pytest tests/ -v
```

---

## 📋 API Endpoints

### Admin (requires auth)
| Method | Path | Role | Description |
|--------|------|------|-------------|
| GET | /admin/shows | editor | List shows (search, filter, paginate) |
| GET | /admin/shows/:id | editor | Show detail with seasons/episodes |
| POST | /admin/shows | editor | Create show |
| PUT | /admin/shows/:id | editor | Update show |
| DELETE | /admin/shows/:id | editor | Delete show |
| GET | /admin/episodes | editor | List episodes |
| POST | /admin/episodes | editor | Create episode |
| PUT | /admin/episodes/:id | editor | Update episode |
| DELETE | /admin/episodes/:id | editor | Delete episode |
| POST | /admin/artwork/upload | editor | Upload artwork (multipart) |
| POST | /admin/catalog/publish | **admin** | Publish catalogue |
| GET | /admin/catalog/runs | editor | Publish run history |
| GET | /admin/validation-report | editor | Issues blocking publish |

### Public (no auth)
| Method | Path | Description |
|--------|------|-------------|
| GET | /catalog | Published catalogue JSON |
| GET | /catalog/search?q=&category=&language=&section= | Server-side search |
| GET | /health | System health check |
