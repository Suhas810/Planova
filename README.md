# Planova AI

### Your vision. Our intelligence.

Planova AI is an AI-powered event and celebration planning platform designed to help users organize events, manage budgets, coordinate tasks, and turn ideas into actionable plans.

The project combines a modern React frontend, a FastAPI backend, PostgreSQL persistence, and Hugging Face inference to support a structured event-planning workflow.

> **Project status:** Under active development.

## Overview

Planning an event involves coordinating budgets, timelines, vendors, guests, and countless small decisions. Planova AI aims to bring these activities into one workspace and use AI to help users create practical, organized event plans.

## Features

- **Event Management** — Create and manage celebrations and events.
- **AI Event Planner** — Generate event concepts, preparation timelines, budget suggestions, and task checklists.
- **Budget Management** — Organize planned expenses and track actual spending.
- **Timeline & Tasks** — Manage preparation milestones, priorities, and task completion.
- **Vendor Management** — Organize vendor details, estimated costs, and booking status.
- **Guest Management** — Track guest details and RSVP status.
- **PostgreSQL Persistence** — Store event information and related planning data.
- **Responsive Interface** — A React-based interface for navigating the planning workflow.

*Feature availability depends on the current implementation and configured backend services.*

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Icons | Lucide React |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| AI | Hugging Face Inference Providers |
| AI Model | `Qwen/Qwen2.5-7B-Instruct` |
| Database | PostgreSQL |
| ORM | SQLAlchemy 2.x |
| Migrations | Alembic |
| Testing | Pytest |
| Version Control | Git and GitHub |

## Architecture

```text
planora/
├── frontend/              # React + TypeScript application
│   └── src/
│       ├── components/
│       ├── features/
│       ├── pages/
│       ├── services/
│       ├── types/
│       └── App.tsx
│
├── backend/               # FastAPI application
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   ├── db/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
│
├── database/
│   ├── migrations/
│   ├── seeds/
│   ├── schema.sql
│   └── README.md
│
├── docs/
├── GEMINI.md
├── .gitignore
└── README.md
```

The actual repository may contain additional files and modules as development progresses.

## Getting Started

### Prerequisites

Install the following tools:

- [Node.js](https://nodejs.org/)
- [Python](https://www.python.org/)
- [Git](https://git-scm.com/)
- A PostgreSQL database, local or hosted
- A Hugging Face account and inference token for AI functionality

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/planora.git
cd planora
```

Replace `YOUR_USERNAME` with your GitHub username and adjust the repository URL if needed.

### 2. Configure the backend

Open a terminal in the project root:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Create `backend/.env` using the existing environment template as a reference.

Configure the required environment variables:

```dotenv
ENVIRONMENT=development
HOST=127.0.0.1
PORT=8000
FRONTEND_ORIGIN=http://localhost:5173

HF_TOKEN=your_huggingface_token
HF_MODEL_ID=Qwen/Qwen2.5-7B-Instruct
HF_API_BASE_URL=https://router.huggingface.co/v1
HF_TIMEOUT_SECONDS=45.0

DATABASE_URL=your_postgresql_connection_string
```

Replace the placeholders with your own configuration. Use the database URL format supported by the project's SQLAlchemy configuration.

**Security:** Never commit `.env` files, Hugging Face tokens, database passwords, or other secrets.

### 3. Configure the database

Ensure PostgreSQL is available and `DATABASE_URL` points to your intended development database.

From the project root, activate the backend virtual environment if needed, then run:

```powershell
python -m alembic upgrade head
```

Verify the migration status:

```powershell
python -m alembic current
```

Run migrations only against a database you control. Review the database documentation before applying schema changes to an existing database.

### 4. Start the backend

From the `backend/` directory, with the virtual environment activated:

```powershell
python -m uvicorn app.main:app --reload
```

The API should be available at:

- API base: `http://127.0.0.1:8000`
- Interactive API documentation: `http://127.0.0.1:8000/docs`
- Health check: `http://127.0.0.1:8000/api/v1/health`

Confirm the health endpoint matches the routes configured in your current implementation.

### 5. Start the frontend

Open a second terminal in the project root:

```powershell
cd frontend
npm install
```

If the frontend requires a backend URL environment variable, create `frontend/.env` using its existing environment template and configure the appropriate API base URL.

Start the development server:

```powershell
npm run dev
```

Open the local URL displayed by Vite, usually `http://localhost:5173`.

## Running Tests

### Backend

From the `backend/` directory:

```powershell
python -m pytest -v
```

### Frontend

From the `frontend/` directory:

```powershell
npm run build
```

Run any additional frontend test commands configured in `package.json`.

## Environment Variables

| Variable | Purpose |
|---|---|
| `HF_TOKEN` | Authenticates Hugging Face inference requests |
| `HF_MODEL_ID` | Selects the AI model |
| `HF_API_BASE_URL` | Configures the inference API endpoint |
| `HF_TIMEOUT_SECONDS` | Sets the AI request timeout |
| `DATABASE_URL` | PostgreSQL connection string |
| `FRONTEND_ORIGIN` | Allowed frontend origin for CORS |
| `ENVIRONMENT` | Application environment |
| `HOST` | Backend bind address |
| `PORT` | Backend port |

Use the environment variable names expected by the current application configuration.

## Security Considerations

- Keep API tokens and database credentials server-side.
- Validate incoming requests using backend schemas.
- Enforce authorization before accessing user-owned resources.
- Use appropriate database permissions and row-level security when required by the selected architecture.
- Avoid exposing stack traces or sensitive configuration in API responses.
- Review authentication, authorization, and deployment security before production use.

## Development Roadmap

- [x] Project structure and development setup
- [x] React frontend foundation
- [x] FastAPI backend foundation
- [x] PostgreSQL models and migration architecture
- [x] Hugging Face integration implementation
- [x] Full-stack integration implementation
- [ ] Authentication and user data isolation
- [ ] UI/UX refinement and accessibility review
- [ ] End-to-end verification with a configured PostgreSQL database and live AI provider
- [ ] Production deployment and monitoring

Checkboxes describe implementation progress and should be updated as features are independently verified.

## Contributing

Contributions, suggestions, and issue reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make a focused change.
4. Run the relevant tests.
5. Open a pull request describing the change.

## License

No license has been specified yet. Add a `LICENSE` file before distributing the project under an open-source license.

---

**Planova AI — Your vision. Our intelligence.**
