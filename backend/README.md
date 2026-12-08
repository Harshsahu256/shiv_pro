# DigitLedger Backend (Node.js + Express + MongoDB)

A dedicated, production-ready backend service for **DigitLedger** — the Digit Board (0–9), Live PnL, Result Settlement, and Hisab tracking system.

---

## 🏗️ Architecture & Technologies

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB
- **ODM:** Mongoose
- **Port:** `5000` (does not conflict with Vite frontend on port `3000`)
- **Design Pattern:** Modular 3-tier architecture (Routes → Controllers → Services → Models)

---

## 📁 Folder Structure

```
backend/
├── src/
│   ├── config/
│   │   └── db.js            # Mongoose connection & connection state handling
│   ├── models/
│   │   ├── Record.js        # Mongoose schema for settled records
│   │   └── Draft.js         # Mongoose schema for active unsaved board state
│   ├── controllers/
│   │   ├── recordController.js   # CRUD handlers for records
│   │   ├── summaryController.js  # Summary cards handler (Grand Total, Lose, Hisab)
│   │   └── draftController.js    # Unsaved board draft persistence
│   ├── services/
│   │   └── recordService.js      # Authoritative PnL math & MongoDB queries
│   ├── routes/
│   │   ├── recordRoutes.js       # /api/records endpoints
│   │   ├── summaryRoutes.js      # /api/summary endpoints
│   │   └── draftRoutes.js        # /api/draft endpoints
│   ├── middleware/
│   │   └── errorHandler.js       # Central error & validation formatter
│   ├── utils/
│   │   └── calculations.js       # Authoritative Grand Total, Lose, Hisab math
│   ├── app.js                    # Express application configuration
│   └── server.js                 # Standalone server entry point
├── tests/
│   └── api.test.js               # Test suite for math & endpoints
├── .env.example                  # Template environment variables
├── .env                          # Local environment variables
├── .gitignore
├── package.json
└── README.md
```

---

## ⚙️ Prerequisites & Starting MongoDB Locally

To persist data to your local MongoDB database:

### 1. Ensure MongoDB is Running
Make sure your local MongoDB daemon is running at `mongodb://127.0.0.1:27017`:

- **Linux (Ubuntu/Debian):**
  ```bash
  sudo systemctl start mongod
  sudo systemctl status mongod
  ```
- **macOS (Homebrew):**
  ```bash
  brew services start mongodb-community
  ```
- **Windows:**
  ```cmd
  net start MongoDB
  ```
- **Docker (Instant container):**
  ```bash
  docker run -d -p 27017:27017 --name digitledger-mongo mongo:latest
  ```

---

## 🚀 Running the Backend

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies (if not already installed):**
   ```bash
   npm install
   ```

3. **Configure Environment:**
   Ensure `backend/.env` has:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/digitledger
   CLIENT_URL=http://localhost:3000
   ```

4. **Start the server:**
   - **Production:**
     ```bash
     npm start
     ```
   - **Development (with auto-reload):**
     ```bash
     npm run dev
     ```

5. **Run Verification Tests:**
   ```bash
   npm test
   ```

---

## 📡 REST API Documentation

### 1. Health & Database Status
- **`GET /api/health`**
  - **Description:** Returns backend health and current MongoDB connection state.
  - **Response:**
    ```json
    {
      "status": "ok",
      "service": "DigitLedger Backend API",
      "database": {
        "type": "MongoDB",
        "connected": true,
        "state": "connected",
        "targetUri": "mongodb://127.0.0.1:27017/digitledger"
      }
    }
    ```

### 2. Settled Records
- **`GET /api/records`**
  - **Query Parameters:**
    - `search` (string): Search title
    - `date` (string): Filter by `YYYY-MM-DD`
    - `digit` (number 0-9): Filter by winning result digit
  - **Response:**
    ```json
    {
      "success": true,
      "data": [
        {
          "id": "67be0c52f1e29c001234abcd",
          "title": "Morning Round 1",
          "resultDigit": 7,
          "digitTotals": { "0": 100, "1": 200, "7": 50 },
          "grandTotal": 350,
          "lose": 500,
          "profit": -150,
          "hisab": -150,
          "dateFormatted": "26 Feb 2026",
          "timeFormatted": "10:30 AM",
          "dateISO": "2026-02-26",
          "timestamp": 1772097000000
        }
      ],
      "meta": { "total": 1 }
    }
    ```

- **`POST /api/records`**
  - **Description:** Saves a new settled record.
  - **Request Body:**
    ```json
    {
      "title": "Evening Round 2",
      "resultDigit": 3,
      "digitTotals": { "0": 500, "1": 500, "3": 100 },
      "dateFormatted": "26 Feb 2026",
      "timeFormatted": "04:15 PM",
      "dateISO": "2026-02-26"
    }
    ```
  - **Response:** `201 Created` with saved document.

- **`GET /api/records/:id`**
  - **Description:** Retrieve single record by ID.

- **`DELETE /api/records/:id`**
  - **Description:** Delete a specific record.

- **`DELETE /api/records`**
  - **Description:** Clear all records.

### 3. Summary Cards (GRAND TOTAL | LOSE | HISAB)
- **`GET /api/summary`**
  - **Query Parameters:** `date` (optional `YYYY-MM-DD`)
  - **Response:**
    ```json
    {
      "success": true,
      "data": {
        "grandTotal": 4550,
        "lose": 500,
        "hisab": 4050,
        "formatted": {
          "grandTotal": "₹4,550",
          "lose": "₹500",
          "hisab": "₹4,050"
        },
        "totalRecords": 8,
        "digitFrequency": { "0": 1, "1": 0, "2": 2, "3": 1, "7": 4 }
      }
    }
    ```

### 4. Board Draft State
- **`GET /api/draft`**: Fetch current active digit board state
- **`POST /api/draft`**: Persist active digit board state
- **`DELETE /api/draft`**: Reset active digit board state

---

## 🧮 Mathematical Rules Preserved
1. **Grand Total:** $\sum_{i=0}^{9} \text{Amount}_i$
2. **Lose:** $\text{Amount}_{\text{Winning Digit}} \times 10$
3. **Hisab (Profit):** $\text{Grand Total} - \text{Lose}$
   - If positive (+): Blinks green
   - If negative (−): Blinks red
   - If zero: Neutral, no blinking
