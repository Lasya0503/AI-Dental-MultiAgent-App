# DentaAI

DentaAI is a healthcare research prototype for dental imaging, clinician-led consultation, and oral screening workflows. It is not a certified medical diagnostic device and does not provide medical advice or AI-generated diagnoses, predictions, or confidence scores.

## Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: FastAPI, SQLAlchemy, PyMySQL
- Database: MySQL
- Authentication: Argon2 password hashing and JWT in HttpOnly cookies

## Start locally

Configure backend `.env` and `frontend/.env.local` using the provided example files. Keep database credentials and JWT secrets out of source control. The API connects using the restricted application account; do not put MySQL root credentials in the application configuration.

```powershell
cd C:\Users\sidda\dental-ai-system\backend
.\venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

In another terminal:

```powershell
cd C:\Users\sidda\dental-ai-system\frontend
npm run dev
```

- Frontend: http://localhost:3000
- Backend: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs

## Database state and migrations

The current MySQL database has 14 tables and one Alembic revision, `20261214_0002`. The second migration was reviewed and manually applied by an authorized administrator. The application database account is restricted to data operations. Do not run Alembic migrations with that account, modify its credentials, or apply additional migrations without administrator review and approval.

The additive migration scripts are in `database/migrations/`. They are reference records for already-applied changes; they must not be rerun against the current database.

## Implemented workflows

- Public patient registration; login, logout, session verification, and role-protected workspaces.
- Patient profile and medical-history persistence.
- Doctor applications, administrator approval, patient assignment, and assignment revocation.
- Patient-owned dental and oral-screening uploads, protected local storage, and authorized image retrieval.
- Dental assessments, FDI tooth selection, oral screening history, persistent consultation messages, and shared consultation state.
- Assignment-scoped clinician review, clinician-authored report drafts, audit logging, and patient report access.
- Role-specific patient, doctor, and administrator dashboards and navigation.

Image uploads accept JPEG and PNG up to 10 MB. Files are stored outside public frontend assets and are served through authenticated, ownership-checked API routes.

The camera and FDI controls collect workflow inputs only. Dental diagnosis, automated oral cancer screening, AI consultation responses, and confidence scoring are **awaiting model integration**. The app does not generate or simulate clinical results.

## Administrator bootstrap

Public registration cannot create doctors or administrators. To create the initial administrator, run the local script interactively from the backend directory. It uses the configured application database connection and never asks for or uses MySQL root credentials:

```powershell
.\venv\Scripts\python.exe -m scripts.create_admin
```

Use the administrator interface to approve doctor applications and manage assignments.

## Validation

From `backend`:

```powershell
.\venv\Scripts\python.exe -m compileall -q app tests
.\venv\Scripts\python.exe -m pytest -q
```

The clinical integration test uses synthetic accounts against the configured MySQL database, exercises patient/doctor/admin permissions and workflow APIs, and removes its test records and uploads during cleanup. Do not run it against production data.

From `frontend`:

```powershell
npm test
npm run lint
npm run build
```

`npm test` currently runs the configured Node test runner smoke test; the API workflow coverage is in the backend integration test.
