# 🚀 Data Pilot — AI-Powered Data Analytics Chatbot

> **Talk to your data. Get instant insights. No coding required.**

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.0-black?logo=flask)](https://flask.palletsprojects.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5_Flash-orange?logo=google)](https://ai.google.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-green?logo=supabase)](https://supabase.com)
[![React](https://img.shields.io/badge/React-18-cyan?logo=react)](https://react.dev)

---

## 🎯 Problem Statement

Non-technical users struggle to extract meaningful insights from data files. Traditional tools like Excel require formula knowledge, Python requires coding skills, and BI tools are expensive and complex.

**Data Pilot solves this** — upload any file, ask questions in plain English, get instant AI-powered answers with charts.

---

## 💡 Solution

Data Pilot is a conversational AI analytics platform that lets anyone — regardless of technical background — upload a dataset and have a natural conversation with it.

---

## ✨ Features

| Feature                      | Description                                            |
| ---------------------------- | ------------------------------------------------------ |
| 📁 **Multi-format Upload**   | CSV, Excel, PDF, Word (.docx), JSON                    |
| 🤖 **AI-Powered Q&A**        | Ask anything in plain English                          |
| 📊 **Auto Visualizations**   | Bar, Pie, Scatter, Line charts generated automatically |
| 🧠 **Conversational Memory** | Remembers last 3 questions for follow-up context       |
| 💡 **Smart Follow-ups**      | Suggests 3 relevant next questions after every answer  |
| 📝 **Auto Summary**          | Instant dataset overview on upload                     |
| 🔐 **JWT Authentication**    | Secure login, per-user data isolation                  |
| 💾 **Chat History**          | All Q&A saved and reloadable per dataset               |
| ⚡ **Answer Cache**          | Same question = instant response (no repeat API calls) |
| 🔍 **OCR Support**           | Scanned/image-based PDFs handled via Tesseract OCR     |

---

## Screenshots

**Landing Page**
![Landing](screenshots/landing.png)
`
**Login Page**
![Login](screenshots/login.png)

**Dashboard — PDF Analysis**
![Dashboard](screenshots/dashboard.png)

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (React)                      │
│         Auth • Upload • Chat • Charts • History          │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP + JWT
                         ▼
┌─────────────────────────────────────────────────────────┐
│                  BACKEND (Flask API)                     │
│                                                          │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────┐  │
│  │ data_loader │  │ query_engine │  │analysis_engine │  │
│  │             │  │              │  │                │  │
│  │ CSV → Pandas│  │Gemini Intent │  │ Pandas Compute │  │
│  │ Excel→Pandas│  │  Detection   │  │ mean/max/min   │  │
│  │ PDF → OCR   │  │              │  │ distribution   │  │
│  │ Word→ Text  │  │Gemini Answer │  │ correlation    │  │
│  │ JSON→Pandas │  │  Generation  │  │                │  │
│  └─────────────┘  └──────────────┘  └────────────────┘  │
│                                                          │
│  ┌──────────────────────────────────────────────────┐    │
│  │           visualization_engine                    │    │
│  │     Bar • Pie • Scatter • Line Chart Builder     │    │
│  └──────────────────────────────────────────────────┘    │
└────────────────────────┬────────────────────────────────┘
                         │
          ┌──────────────┴──────────────┐
          ▼                             ▼
┌─────────────────┐          ┌──────────────────────┐
│  Gemini 2.5     │          │  Supabase PostgreSQL  │
│  Flash API      │          │                       │
│                 │          │  users                │
│  Intent detect  │          │  datasets             │
│  Answer gen     │          │  chat_history         │
│  Auto summary   │          │                       │
└─────────────────┘          └──────────────────────┘
```

---

## 🧠 How It Works

### For CSV / Excel / JSON (Tabular Data):

```
User Question
     ↓
Gemini detects intent (mean? max? chart? count?)
     ↓
Pandas runs the actual computation
     ↓
Gemini explains the result in plain English
     ↓
Chart auto-generated if needed
```

### For PDF / Word (Documents):

```
User Question
     ↓
pdfplumber extracts text
     ↓  (if scanned PDF)
Tesseract OCR converts image → text
     ↓
Gemini reads full document + answers directly
     ↓
Follow-up suggestions generated
```

---

## 🛠️ Tech Stack

| Layer               | Technology                                |
| ------------------- | ----------------------------------------- |
| **Frontend**        | React 18, Chart.js, Babel (no build tool) |
| **Backend**         | Python 3.11, Flask 3.0                    |
| **AI**              | Google Gemini 2.5 Flash                   |
| **Database**        | PostgreSQL via Supabase                   |
| **Auth**            | JWT (Flask-JWT-Extended)                  |
| **Data Processing** | Pandas, NumPy                             |
| **PDF Extraction**  | pdfplumber, Tesseract OCR, pytesseract    |
| **Excel Support**   | openpyxl                                  |
| **Word Support**    | python-docx                               |
| **ORM**             | SQLAlchemy                                |

---

## 📂 Project Structure

```
Data_Pilot/
│
├── backend/                    # Flask API
│   ├── app.py                  # Main entry point, all routes
│   ├── models.py               # SQLAlchemy models (User, Dataset, ChatHistory)
│   ├── extensions.py           # db, bcrypt, jwt instances
│   ├── requirements.txt        # Python dependencies
│   └── modules/
│       ├── auth.py             # Register / Login logic
│       ├── data_loader.py      # CSV / Excel / PDF / Word / JSON loaders + OCR
│       ├── query_engine.py     # Gemini intent detection + answer generation
│       ├── analysis_engine.py  # Pandas computations (mean, max, min, etc.)
│       ├── visualization_engine.py  # Chart.js payload builder
│       ├── validation.py       # Input validation
│       ├── file_storage.py     # File save / delete
│       └── response_builder.py # Standardized API responses
│
├── frontend/                   # React frontend
│   ├── index.html              # Entry point
│   └── src/
│       ├── api.js              # All fetch calls to backend
│       ├── App.jsx             # Root component + routing
│       ├── Auth.jsx            # Login / Register UI
│       ├── Dashboard.jsx       # Main chat + upload UI
│       └── style.css           # Styling
│
├── database/
│   └── schema.sql              # Supabase PostgreSQL schema
│
├── .env.example                # Environment variables template
├── .gitignore
└── README.md
```

---

## ⚙️ How to Run

### Prerequisites

- Python 3.11+
- Node.js (optional — frontend is pure HTML/React CDN)
- Tesseract OCR — [Download here](https://github.com/UB-Mannheim/tesseract/wiki)
- Supabase account (free tier works)
- Google Gemini API key (free tier works)

### Backend Setup

```bash
# 1. Clone the repo
git clone https://github.com/shri-ram8/Data_Pilot.git
cd Data_Pilot/backend

# 2. Create virtual environment
python -m venv venv
venv\Scripts\activate      # Windows
source venv/bin/activate   # Mac/Linux

# 3. Install dependencies
pip install -r requirements.txt

# 4. Set up environment variables
cp .env.example .env
# Edit .env with your actual keys

# 5. Run the backend
python app.py
```

### Frontend Setup

```bash
# Open frontend/index.html directly in browser
# OR use Live Server extension in VS Code
# No build step needed!
```

### Environment Variables

```env
GEMINI_API_KEY=your_gemini_api_key
DB_USER=your_supabase_db_user
DB_PASSWORD=your_supabase_db_password
DB_HOST=your_supabase_host
DB_PORT=5432
DB_NAME=postgres
SECRET_KEY=your_flask_secret
JWT_SECRET_KEY=your_jwt_secret
JWT_ACCESS_TOKEN_EXPIRES_HOURS=24
```

---

## 📊 Supported File Types

| File Type              | What It Does                                                |
| ---------------------- | ----------------------------------------------------------- |
| **CSV**                | Full Pandas analysis — mean, max, min, charts, distribution |
| **Excel (.xlsx/.xls)** | Same as CSV — reads first sheet                             |
| **JSON**               | Converts to table — full Pandas analysis                    |
| **PDF**                | Extracts text/tables → Gemini answers questions             |
| **Word (.docx)**       | Extracts paragraphs/tables → Gemini answers questions       |
| **Scanned PDF**        | Tesseract OCR converts image to text → Gemini answers       |

---

## 🔌 API Endpoints

| Method | Endpoint       | Description                  |
| ------ | -------------- | ---------------------------- |
| POST   | `/register`    | Create new account           |
| POST   | `/login`       | Login, get JWT token         |
| POST   | `/upload`      | Upload dataset file          |
| POST   | `/query`       | Ask a question about dataset |
| GET    | `/datasets`    | List all user datasets       |
| GET    | `/history/:id` | Get chat history for dataset |
| DELETE | `/dataset/:id` | Delete dataset + history     |
| GET    | `/health`      | API health check             |

---

## 🔐 Authentication Flow

```
User registers / logs in
        ↓
Flask generates JWT token (24hr expiry)
        ↓
Token stored in browser localStorage
        ↓
Every API request sends: Authorization: Bearer <token>
        ↓
Flask validates token on every protected route
```

> JWT is stateless — no token table needed in database.

Future Improvements

- [ ] Voice input (Web Speech API)
- [ ] Export answers as PDF report
- [ ] Multi-sheet Excel support
- [ ] RAG (vector search) for large documents
- [ ] Deploy on Railway / Render for public access
- [ ] Dark / Light mode toggle
- [ ] Anomaly detection in datasets
- [ ] Multi-language support

> _Built for hackathon — demonstrating how AI can democratize data analytics for everyone._
