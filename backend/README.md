# CSV Analyst — Backend

A Flask REST API for AI-powered CSV analysis using Gemini + Pandas.

---

## Project Structure

```
csv_analyst/
├── app.py                        # Main Flask app, all routes
├── extensions.py                 # db, bcrypt, jwt (avoids circular imports)
├── models.py                     # SQLAlchemy models: User, Dataset, ChatHistory
├── requirements.txt
├── .env.example                  # Copy to .env and fill in your values
├── uploads/                      # CSV files saved here (auto-created)
└── modules/
    ├── auth.py                   # Register / login / bcrypt
    ├── validation.py             # Input and file validation
    ├── file_storage.py           # Save/delete CSVs on disk
    ├── data_loader.py            # CSV → Pandas, preprocessing, schema
    ├── query_engine.py           # Gemini prompt builder + API call
    ├── analysis_engine.py        # Pandas computation dispatcher
    ├── visualization_engine.py   # Chart.js JSON builder
    └── response_builder.py       # Standardized JSON responses
```

---

## Setup

### 1. Install dependencies
```bash
pip install -r requirements.txt
```

### 2. Create PostgreSQL database
```sql
CREATE DATABASE csv_analyst;
```

### 3. Configure environment
```bash
cp .env.example .env
# Edit .env — fill in DB credentials and Gemini API key
```

### 4. Run
```bash
python app.py
# Server starts at http://localhost:5000
```

Tables are auto-created on first run via `db.create_all()`.

---

## API Reference

All endpoints return:
```json
{ "success": true/false, ...data or "error": "message" }
```

### Auth

#### POST /register
```json
// Request
{ "username": "alice", "email": "alice@example.com", "password": "secret123" }

// Response 201
{ "success": true, "message": "Account created.", "user": { "id": 1, ... } }
```

#### POST /login
```json
// Request
{ "email": "alice@example.com", "password": "secret123" }

// Response 200
{ "success": true, "token": "<JWT>", "user": { "id": 1, ... } }
```

All subsequent requests require:
```
Authorization: Bearer <JWT token>
```

---

### Datasets

#### POST /upload
```
Content-Type: multipart/form-data
Body: file=<CSV file>
```
```json
// Response 201
{
  "success": true,
  "dataset": {
    "id": 1,
    "filename": "sales.csv",
    "row_count": 500,
    "column_count": 8,
    "columns_meta": "...",
    "uploaded_at": "2024-01-01T12:00:00"
  }
}
```

#### GET /datasets
Returns all datasets belonging to the authenticated user.

#### DELETE /dataset/<id>
Deletes the dataset and its chat history. Removes the CSV file from disk.

---

### Query

#### POST /query
```json
// Request
{ "question": "What is the average sales by region?", "dataset_id": 1 }

// Response 200
{
  "success": true,
  "answer": "The average sales grouped by region shows... [Gemini explanation]",
  "chart_data": {
    "type": "bar",
    "data": { "labels": [...], "datasets": [...] },
    "options": { ... }
  },
  "data": [ { "label": "North", "value": 45200.5 }, ... ],
  "intent": {
    "intent_type": "aggregation",
    "relevant_columns": ["region", "sales"],
    "chart_type": "bar",
    ...
  },
  "chat_id": 7
}
```

**`chart_data`** is a ready-to-use Chart.js config — pass it directly to `new Chart(ctx, chartData)` on the frontend.

#### GET /history/<dataset_id>
Returns full chat history for a dataset.

---

## Connecting the Frontend

When your friend builds the frontend, here's what they need:

### 1. Login and store the token
```javascript
const res  = await fetch('http://localhost:5000/login', {
  method:  'POST',
  headers: { 'Content-Type': 'application/json' },
  body:    JSON.stringify({ email, password }),
});
const { token } = await res.json();
localStorage.setItem('token', token);
```

### 2. Authenticated requests
```javascript
const headers = {
  'Authorization': `Bearer ${localStorage.getItem('token')}`,
  'Content-Type':  'application/json',
};
```

### 3. Upload CSV
```javascript
const form = new FormData();
form.append('file', csvFile);
const res = await fetch('http://localhost:5000/upload', {
  method:  'POST',
  headers: { 'Authorization': `Bearer ${token}` },
  body:    form,
});
```

### 4. Ask a question and render chart
```javascript
const res  = await fetch('http://localhost:5000/query', {
  method:  'POST',
  headers: { ...headers },
  body:    JSON.stringify({ question, dataset_id }),
});
const { answer, chart_data } = await res.json();

// Display answer text
document.getElementById('answer').textContent = answer;

// Render chart with Chart.js
if (chart_data) {
  const ctx = document.getElementById('myChart').getContext('2d');
  new Chart(ctx, chart_data);   // chart_data is already the full Chart.js config
}
```

### CORS
CORS is enabled for all origins (`*`) during development.
Before going to production, restrict it:
```python
# In app.py
CORS(app, resources={r"/*": {"origins": "https://your-frontend-domain.com"}})
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | Flask secret key | dev-secret |
| `JWT_SECRET_KEY` | JWT signing key | dev-jwt-secret |
| `JWT_ACCESS_TOKEN_EXPIRES_HOURS` | Token lifetime | 24 |
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_NAME` | Database name | csv_analyst |
| `DB_USER` | DB username | postgres |
| `DB_PASSWORD` | DB password | — |
| `GEMINI_API_KEY` | Google Gemini API key | — |
| `GEMINI_MODEL` | Model name | gemini-1.5-flash |
| `MAX_FILE_SIZE_MB` | Max CSV upload size | 10 |

---

## Notes for your friend (Frontend developer)

- `chart_data` from `/query` is a **complete Chart.js config** — just pass it to `new Chart(ctx, chart_data)`.
- `data` in the response is also the raw array (for custom rendering if needed).
- All errors come back as `{ "success": false, "error": "..." }`.
- JWT tokens expire after 24 hours (configurable) — redirect to login on 401.
- The `columns_meta` field from `/upload` is a JSON string of column names, types, and samples — useful to display a schema preview.
