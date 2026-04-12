# Data Pilot — AI-Powered Data Analytics Chatbot

> Talk to your data. Get instant insights. No coding required.

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.0-black?logo=flask)](https://flask.palletsprojects.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5_Flash-orange?logo=google)](https://ai.google.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-green?logo=supabase)](https://supabase.com)
[![React](https://img.shields.io/badge/React-18-cyan?logo=react)](https://react.dev)

---

## Overview

Data Pilot is a conversational AI analytics platform that lets anyone upload a data file and ask questions about it in plain English — no SQL, no coding, no data expertise required.

**Problem it solves:** Most people have data but cannot use it. Excel requires formula knowledge, Python requires coding, and AI tools are expensive. Data Pilot removes all those barriers.

**Target users:** Students, business analysts, researchers, HR teams, and anyone who needs to extract insights from files without technical skills.


## Features

All features listed below are fully implemented and working:

- Upload CSV, Excel (.xlsx/.xls), PDF, Word (.docx), or JSON files
- Ask questions in plain English and get direct AI-powered answers
- Charts generated automatically (bar, pie, scatter, line) based on the question
- Conversational memory — remembers last 3 questions for follow-up context
- Smart follow-up suggestions after every answer
- Auto-summary generated immediately after file upload
- JWT-based user authentication with per-user data isolation
- Full chat history saved per dataset and reloadable anytime
- Answer caching — same question returns instantly without repeat API calls
- Scanned PDF support via Tesseract OCR
  
---

## Screenshots

**Landing Page**
![Landing](screenshots/landing.png?raw=true)

**Login Page**
![Login](screenshots/login.png?raw=true)

**Dashboard — PDF Analysis**
![Dashboard](screenshots/dashboard.png?raw=true)

---
---

## Tech Stack

| Layer | Technology | Why chosen |
|-------|-----------|------------|
| Frontend | React 18, Chart.js | Component-based UI, easy chart rendering |
| Backend | Python 3.11, Flask 3.0 | Lightweight, fast REST API |
| AI | Google Gemini 2.5 Flash | Best free-tier LLM for intent detection and NL answers |
| Database | PostgreSQL via Supabase | Managed cloud DB, free tier, easy setup |
| Auth | JWT via Flask-JWT-Extended | Stateless, secure, no session table needed |
| Data Processing | Pandas, NumPy | Industry standard for tabular data analysis |
| PDF Extraction | pdfplumber, pytesseract | Handles both text and scanned PDFs |
| Excel | openpyxl | Reads .xlsx without Excel installed |
| Word | python-docx | Extracts paragraphs and tables from .docx |
| ORM | SQLAlchemy | Clean database interaction, easy migrations |

---

## Architecture Overview

```
FRONTEND (React 18) — localhost:3000
  Landing Page, Auth, Upload, Chat, Charts, History
        |
        | HTTP requests with JWT token
        v
BACKEND (Flask API) — localhost:5000
  |
  |-- data_loader.py
  |       CSV / Excel / JSON  →  Pandas DataFrame
  |       PDF / Word          →  Extracted Text
  |       Scanned PDF         →  Tesseract OCR → Text
  |
  |-- query_engine.py
  |       Gemini detects intent from question
  |       Gemini generates plain English answer
  |
  |-- analysis_engine.py
  |       Pandas runs actual computation
  |       (mean, max, min, count, correlation, distribution)
  |
  |-- visualization_engine.py
          Builds Chart.js payload (bar, pie, scatter, line)
        |
        v
  Gemini 2.5 Flash API        Supabase PostgreSQL
  (intent + answers)          (users, datasets, chat_history)
```

**Data flow for tabular files (CSV/Excel/JSON):**
```
User question → Gemini detects intent → Pandas computes → Gemini explains → Chart built
```

**Data flow for document files (PDF/Word):**
```
User question → pdfplumber/OCR extracts text → Gemini reads + answers directly
```

---

## Project Structure

```
Data_Pilot/
|
|-- backend/
|   |-- app.py                    Main Flask app, all API routes
|   |-- models.py                 SQLAlchemy models (User, Dataset, ChatHistory)
|   |-- extensions.py             db, bcrypt, jwt instances
|   |-- requirements.txt          All Python dependencies
|   |-- modules/
|       |-- auth.py               Register and login logic
|       |-- data_loader.py        File loaders for all formats + OCR
|       |-- query_engine.py       Gemini intent detection and answer generation
|       |-- analysis_engine.py    Pandas computations
|       |-- visualization_engine.py  Chart.js payload builder
|       |-- validation.py         Input validation for all routes
|       |-- file_storage.py       File save and delete utilities
|       |-- response_builder.py   Standardized API response format
|
|-- frontend/
|   |-- public/
|   |   |-- index.html            HTML entry point
|   |-- src/
|       |-- api.js                All fetch calls to backend
|       |-- App.js                Root component and routing
|       |-- index.js              React entry point
|       |-- index.css             Global styles
|       |-- App.css               App-level styles
|       |-- components/
|           |-- AuthPage.js       Login and Register UI
|           |-- AuthPage.css
|           |-- DashboardPage.js  Main chat and upload interface
|           |-- DashboardPage.css
|           |-- Hero.js           Landing page
|           |-- Hero.css
|           |-- Navbar.js         Top navigation bar
|           |-- Navbar.css
|
|-- database/
|   |-- schema.sql                Supabase PostgreSQL table definitions
|
|-- screenshots/
|   |-- landing.png
|   |-- login.png
|   |-- dashboard.png
|
|-- .env.example                  Environment variable template (no real credentials)
|-- .gitignore
|-- README.md
```

---

## Setup Instructions

### Prerequisites

- Python 3.11 or above
- Node.js 18 or above
- Tesseract OCR — [download here](https://github.com/UB-Mannheim/tesseract/wiki)
- Supabase account — free tier at [supabase.com](https://supabase.com)
- Google Gemini API key — free at [aistudio.google.com](https://aistudio.google.com)

### Step 1 — Clone the repository

```bash
git clone https://github.com/shri-ram8/Data_Pilot.git
cd Data_Pilot
```

### Step 2 — Backend setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac or Linux

# Install dependencies
pip install -r requirements.txt

# Create your .env file
cp .env.example .env
# Open .env and fill in your actual credentials
```

### Step 3 — Configure environment variables

Open the `.env` file and fill in:

```
GEMINI_API_KEY=your_gemini_api_key
DB_USER=your_supabase_db_user
DB_PASSWORD=your_supabase_db_password
DB_HOST=your_supabase_host
DB_PORT=5432
DB_NAME=postgres
SECRET_KEY=any_random_string
JWT_SECRET_KEY=any_random_string
JWT_ACCESS_TOKEN_EXPIRES_HOURS=24
```

### Step 4 — Run the backend

```bash
python app.py
# Backend runs at http://localhost:5000
```

### Step 5 — Frontend setup

Open a new terminal:

```bash
cd Data_Pilot/frontend

npm install
npm start
# Frontend runs at http://localhost:3000
```

### Step 6 — Open in browser

Go to `http://localhost:3000`, create an account, upload a file, and start asking questions.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /register | Create a new account |
| POST | /login | Login and receive JWT token |
| POST | /upload | Upload a data file |
| POST | /query | Ask a question about a dataset |
| GET | /datasets | List all datasets for the logged-in user |
| GET | /history/:id | Get chat history for a specific dataset |
| DELETE | /dataset/:id | Delete a dataset and its chat history |
| GET | /health | Check if the backend is running |

---

## Supported File Types

| Type | How it is handled |
|------|------------------|
| CSV | Pandas reads it, full analysis and charts |
| Excel (.xlsx / .xls) | Pandas reads first sheet |
| JSON | Converted to table, full Pandas analysis |
| PDF (text-based) | pdfplumber extracts text, Gemini answers |
| PDF (scanned/image) | Tesseract OCR converts to text, Gemini answers |
| Word (.docx) | python-docx extracts paragraphs and tables, Gemini answers |

---

## Future Improvements
- Google and GitHub OAuth login (currently UI-only)
- Email verification on registration
- Voice input using Web Speech API
- Export answers as PDF report
- Deploy to public URL
- RAG for large documents



---

## Authentication

User logs in and receives a JWT token. The token is stored in the browser and sent with every API request via the Authorization header. Flask validates the token on every protected route. Tokens expire after 24 hours. JWT is stateless — no token table is stored in the database.



*Built for Code for Purpose Hackathon. Goal: make data analysis accessible to everyone, not just developers.*
