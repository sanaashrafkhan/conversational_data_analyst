# Conversational Data Analyst

A full-stack React and Node.js banking analytics application. Users ask business questions in natural language and receive validated, structured insights backed by SQLite.

## Architecture

- `frontend/`: React 19 + TypeScript chat interface, Recharts visualisations, CSV export and answer/chart/data copy actions.
- `backend/`: Node.js + Express + TypeScript API.
- `backend/src/queryEngine.ts`: allowlisted intent parser and fixed SQL templates. It does not send model-generated SQL to SQLite.
- `backend/src/db.ts`: SQLite access and connection lifecycle.
- `backend/schema.sql`: relational schema for branches, customers, onboarding applications and transactions.
- `backend/src/seed.ts`: deterministic sample banking data.

## Setup

Requirements: Node.js 20 or newer.

```bash
npm install
npm run install:all
npm run seed
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:3001`.

Copy `.env.example` to `.env` in the backend folder and adjust values if needed.

## Example questions

- Show monthly onboarding applications by customer segment.
- Which branches have the highest rejection rate?
- Compare retail and SME onboarding volumes.
- Show the top five customers by transaction value.

## Completed functionality

Chat UI, input validation, allowlisted NL-to-insight routing, SQLite execution, text/KPI/table/bar/line outputs, copying, CSV export, loading states and structured API errors.

## Assumptions and limitations

The LLM is mocked by a strict local intent parser to make the exercise deterministic and safe. It supports the documented question families rather than arbitrary SQL or general banking analysis. The default SQLite store is local; chart SVG copying is supported in modern browsers.

## Productionisation

Replace the parser with an audited LLM or hybrid semantic router that outputs only a small typed intent and parameters. Move to managed PostgreSQL, add authentication and row-level authorization, parameterized repositories, migrations, observability, rate limiting, API quotas, TLS, test coverage and CI/CD. Deploy frontend and backend separately behind a reverse proxy.

## Automated test

```bash
npm test
```

The Vitest suite confirms that monthly onboarding produces chart data and that unsupported or SQL-injection-like input is rejected rather than executed.

## AI disclosure

GitHub Copilot was used to generate and review the TypeScript implementation and test setup. Architectural decisions, query allowlisting, UI structure and requirements mapping were directed and personally reviewed.
