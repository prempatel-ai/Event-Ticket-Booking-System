# Event Ticket Booking System

## Project Overview
TODO: Describe the Event Ticket Booking System, core rules, and goals.

## Tech Stack
TODO: List backend, database, frontend, testing, and deployment technologies.

## Architecture
TODO: Summarize the layered backend architecture, concurrency model, and SPA structure.

## Local Setup (Backend)
1. Start local PostgreSQL 16 via Docker Compose from the repository root:
   ```bash
   docker compose up -d db
   ```
2. Create a Python 3.13 virtual environment, install dependencies, and copy `.env`:
   ```bash
   cd backend
   python -m venv .venv
   # macOS/Linux: source .venv/bin/activate
   # Windows PowerShell: .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   cp .env.example .env   # PowerShell: copy .env.example .env
   ```
3. Run migrations, seed the admin account and demo events, and start Django:
   ```bash
   python manage.py migrate
   python manage.py seed_admin --email admin@example.com --password <your-password> --name Admin
   python manage.py seed_demo_events
   python manage.py runserver
   ```

## Deployment (Render)
Deploy the backend via `render.yaml` following the step-by-step guide in [docs/deploy.md](docs/deploy.md).
- **Demo admin email:** `<set by owner>`
- **Demo admin password:** `<set by owner>`
- After deploy, verify end-to-end with `python backend/scripts/smoke_test.py --base-url <url> --admin-email <email> --admin-password <password>`.

## Local Setup (Frontend)
1. Install Node.js 24+ and install dependencies inside `frontend/`:
   ```bash
   cd frontend
   npm install
   cp .env.example .env   # PowerShell: copy .env.example .env
   ```
2. Install Chromium for the pixel-parity harness:
   ```bash
   npx playwright install chromium
   ```
3. Start the Vite dev server (port 5173, `VITE_API_MODE=mock` by default in this phase):
   ```bash
   npm run dev
   ```

## API Summary
TODO: Summarize auth, event, and booking endpoints and the JSON error envelope.

## Running Tests
- **Backend (`backend/`):**
  ```bash
  pytest --cov=apps --cov-report=json:reports/coverage.json
  python scripts/check_coverage.py
  python scripts/repeat_concurrency.py 5
  ```
- **Frontend (`frontend/`):**
  ```bash
  npm test
  npm run lint
  npm run build
  npm run extract-design
  npm run parity -- --only shell-desktop,shell-mobile
  ```

## Test Report
TODO: Record the final backend and frontend test counts and coverage summary.

## Screenshots
TODO: Add screenshots of the working application.

## Assumptions
TODO: List all documented product and engineering assumptions.

## Known Limitations
TODO: List known limitations and deferred improvements.

## Live Links
TODO: Add deployed Render API and Vercel frontend URLs.

## My AI Usage
TODO: Document AI tools used, how they were used, and reflection on workflow impact.
