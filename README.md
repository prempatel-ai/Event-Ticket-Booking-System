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
TODO: Document Node setup, environment variables, and Vite dev server steps.

## API Summary
TODO: Summarize auth, event, and booking endpoints and the JSON error envelope.

## Running Tests
TODO: Document pytest and Vitest commands including coverage and concurrency tests.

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
