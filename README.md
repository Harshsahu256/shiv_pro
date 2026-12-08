# DigitLedger - Backend & Frontend Documentation

A full-stack digit ledger, live cumulative tally, and game calculation application.

## Backend Architecture

The backend is built with **Node.js**, **Express**, and **TypeScript**, with clean modular layered architecture:

```
server/
├── config/
│   ├── env.ts            # Environment variables and path resolution
│   └── database.ts       # Atomic file-persistence engine with crash-safe locking
├── models/
│   ├── record.model.ts   # SavedRecord schemas, interfaces & validators
│   └── draft.model.ts    # Board state & entry models
├── services/
│   ├── calculation.service.ts # Pure business formulas & quick entry parser
│   ├── record.service.ts      # Records CRUD, query filtering, pagination & analytics
│   └── draft.service.ts       # Board session auto-save & reset
├── controllers/
│   ├── record.controller.ts   # HTTP handlers for /api/records
│   ├── draft.controller.ts    # HTTP handlers for /api/draft
│   ├── calculation.controller.ts # Handlers for calculation & parse preview
│   └── stats.controller.ts    # Handlers for aggregated stats
├── routes/
│   ├── record.routes.ts
│   ├── draft.routes.ts
│   ├── calculation.routes.ts
│   ├── stats.routes.ts
│   └── index.ts          # Central /api router
└── middleware/
    ├── errorHandler.ts   # Global error handling
    ├── requestLogger.ts  # API access & latency logging
    └── validate.ts       # Validation helpers
```

## Core Calculations

- **Grand Total**: Sum of all allocated amounts across digits 0–9.
- **Winning Digit Total**: Total amount placed on the selected winning result digit.
- **Lose**: `Winning Digit Total × 10`
- **Profit (Hisab)**: `Grand Total − (Winning Digit Total × 10)`
- **Net PnL**: `Profit`

## API Endpoints

### 1. Saved Records
- **`GET /api/records`**
  - Query parameters:
    - `search`: Filter records by title (case-insensitive substring match)
    - `date`: Filter by `YYYY-MM-DD` date
    - `digit`: Filter by winning result digit (0-9)
    - `sortBy`: `timestamp` | `grandTotal` | `profit`
    - `sortOrder`: `asc` | `desc`
  - Returns: `{ success: true, data: SavedRecord[], meta: { total, limit, offset } }`

- **`GET /api/records/:id`**
  - Returns a single record by ID.

- **`POST /api/records`**
  - Request Body:
    ```json
    {
      "title": "Evening Round 1",
      "resultDigit": 3,
      "digitTotals": {
        "0": 100,
        "1": 200,
        "2": 150,
        "3": 500,
        "4": 0,
        "5": 0,
        "6": 0,
        "7": 0,
        "8": 0,
        "9": 0
      }
    }
    ```
  - Automatically calculates `grandTotal`, `profit` (Hisab), `lose`, and `netPnL`.
  - Returns: HTTP 201 with `{ success: true, data: SavedRecord }`

- **`PUT /api/records/:id`**
  - Updates title, resultDigit, or digit amounts for an existing record.

- **`DELETE /api/records/:id`**
  - Deletes a single record by ID.

- **`DELETE /api/records`**
  - Bulk clears all records.

- **`GET /api/records/export`**
  - Downloads all records as a JSON export.

### 2. Active Board Draft
- **`GET /api/draft`**: Fetches the current unsaved digit board session.
- **`POST /api/draft`**: Persists the active digit amounts, entries, and selected winning digit.
- **`DELETE /api/draft`**: Clears board back to clean zero state.

### 3. Calculation & Quick Entry Engine
- **`POST /api/calculate`**
  - Calculates live totals, lose, and hisab for any combination of digit totals and result digit.
- **`POST /api/calculate/parse-entry`**
  - Validates and parses inputs such as:
    - `1234 = 400` (unspaced combinations)
    - `1 2 3 4 = 400` (spaced combinations)
    - `11223 = 100` (repeated digits counted separately)

### 4. Analytics & Stats
- **`GET /api/stats`**
  - Returns aggregated statistics: total records, turnover, profit/hisab, lose, and digit frequency distribution.

### 5. System Health
- **`GET /api/health`**
  - Returns `{ status: 'ok', uptime: number, timestamp: number }`.

## Running the Application

- **Development**:
  ```bash
  npm run dev
  ```
  Runs `tsx server.ts` at `http://0.0.0.0:3000` with Express handling `/api/*` and Vite middleware handling the frontend.

- **Build**:
  ```bash
  npm run build
  ```
