# Data Pilot — AI-Powered Data Analytics Chatbot

> Talk to your data. Get instant insights. No coding required.

[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.0-black?logo=flask)](https://flask.palletsprojects.com)
[![Gemini AI](https://img.shields.io/badge/Gemini-2.5_Flash-orange?logo=google)](https://ai.google.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-green?logo=supabase)](https://supabase.com)
[![React](https://img.shields.io/badge/React-18-cyan?logo=react)](https://react.dev)

---

## The Problem

Most people have data but can't use it. Excel needs formula knowledge. Python needs coding skills. AI tools cost money and take weeks to learn.

We built Data Pilot to fix that. Upload any file, ask a question in plain English, get an answer instantly — no technical knowledge needed.

---

## What It Does

Data Pilot is a conversational AI analytics platform. You upload a file, and the system lets you have a natural conversation with your data. It understands what you're asking, runs the actual analysis, and explains the result in simple language.

For tabular data like CSV and Excel, it uses Pandas for computation and Gemini to explain results. For documents like PDF and Word, it reads the full content and answers directly using Gemini. Scanned PDFs are handled with Tesseract OCR.

---

## Features

- Upload CSV, Excel, PDF, Word, or JSON files
- Ask questions in plain English and get direct answers
- Charts are generated automatically based on the question
- Remembers the last 3 questions for follow-up context
- Suggests relevant next questions after every answer
- Auto-generates a summary when a file is uploaded
- JWT-based authentication with per-user data isolation
- Full chat history saved and reloadable per dataset
- Same question asked twice returns instantly from cache
- Scanned PDFs are processed using OCR

---

## Screenshots

**Landing Page**
![Landing](screenshots/landing.png)

**Login Page**
![Login](screenshots/login.png)

**Dashboard — PDF Analysis**
![Dashboard](screenshots/dashboard.png)

## Architecture

```
FRONTEND (React 18)
  Auth, Upload, Chat, Charts, History
        |
        | HTTP + JWT
        v
BACKEND (Flask)
  |
  |-- data_loader.py      CSV/Excel/JSON -> Pandas | PDF/Word -> Text | Scanned PDF -> OCR
  |-- query_engine.py     Gemini intent detection + answer generation
  |-- analysis_engine.py  Pandas computation (mean, max, min, count, correlation)
  |-- visualization_engine.py  Chart.js payload builder (bar, pie, scatter, line)
        |
        |-- Gemini 2.5 Flash API
        |-- Supabase PostgreSQL (users, datasets, chat_history)
```

---

## How It Works

**For CSV / Excel / JSON:**

```
User asks a question
Gemini detects the intent (mean, max, chart, count, etc.)
Pandas runs the actual computation on the data
Gemini explains the result in plain English
Chart is generated if needed
```

**For PDF / Word:**

```
User asks a question
pdfplumber extracts text from the document
If scanned, Tesseract OCR converts image to text first
Gemini reads the full content and answers directly
Follow-up suggestions are generated
```

---

## Tech Stack

| Layer           | Technology                             |
| --------------- | -------------------------------------- |
| Frontend        | React 18, Chart.js                     |
| Backend         | Python 3.11, Flask 3.0                 |
| AI              | Google Gemini 2.5 Flash                |
| Database        | PostgreSQL via Supabase                |
| Auth            | JWT via Flask-JWT-Extended             |
| Data Processing | Pandas, NumPy                          |
| PDF Extraction  | pdfplumber, pytesseract, Tesseract OCR |
| Excel           | openpyxl                               |
| Word            | python-docx                            |
| ORM             | SQLAlchemy                             |

---

## Project Structure

```
Data_Pilot/
|
|-- backend/
|   |-- app.py                   Main Flask app, all API routes
|   |-- models.py                SQLAlchemy models
|   |-- extensions.py            db, bcrypt, jwt setup
|   |-- requirements.txt
|   |-- modules/
|       |-- auth.py
|       |-- data_loader.py       Handles CSV, Excel, PDF, Word, JSON + OCR
|       |-- query_engine.py      Gemini intent + answer
|       |-- analysis_engine.py   Pandas computations
|       |-- visualization_engine.py
|       |-- validation.py
|       |-- file_storage.py
|       |-- response_builder.py
|
|-- frontend/
|   |-- public/
|   |   |-- index.html
|   |-- src/
|       |-- api.js               All backend API calls
|       |-- App.js               Root component
|       |-- index.js             Entry point
|       |-- index.css
|       |-- App.css
|       |-- components/
|           |-- AuthPage.js      Login and Register UI
|           |-- AuthPage.css
|           |-- DashboardPage.js Main chat and upload interface
|           |-- DashboardPage.css
|           |-- Hero.js          Landing page
|           |-- Hero.css
|           |-- Navbar.js
|           |-- Navbar.css
|
|-- database/
|   |-- schema.sql               Supabase table definitions
|
|-- .env.example
|-- .gitignore
|-- README.md
```

---

## How to Run

### Requirements

- Python 3.11 or above
- Node.js 18 or above
- Tesseract OCR installed — [download here](https://github.com/UB-Mannheim/tesseract/wiki)
- A Supabase account (free tier is enough)
- A Google Gemini API key (free tier is enough)

### Backend

```bash
git clone https://github.com/shri-ram8/Data_Pilot.git
cd Data_Pilot/backend

python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac or Linux

pip install -r requirements.txt

cp .env.example .env
# Fill in your actual keys in .env

python app.py
# Runs on http://localhost:5000
```

### Frontend

```bash
cd Data_Pilot/frontend

npm install
npm start
# Runs on http://localhost:3000
```

### Environment Variables

```
GEMINI_API_KEY=your_key
DB_USER=your_supabase_user
DB_PASSWORD=your_supabase_password
DB_HOST=your_supabase_host
DB_PORT=5432
DB_NAME=postgres
SECRET_KEY=any_random_string
JWT_SECRET_KEY=any_random_string
JWT_ACCESS_TOKEN_EXPIRES_HOURS=24
```

---

## API Endpoints

| Method | Endpoint     | Description                      |
| ------ | ------------ | -------------------------------- |
| POST   | /register    | Create account                   |
| POST   | /login       | Login, returns JWT token         |
| POST   | /upload      | Upload a file                    |
| POST   | /query       | Ask a question about the dataset |
| GET    | /datasets    | List all datasets for the user   |
| GET    | /history/:id | Get chat history for a dataset   |
| DELETE | /dataset/:id | Delete a dataset and its history |
| GET    | /health      | Check if backend is running      |

---

## Supported File Types

| Type                 | How it's handled                                     |
| -------------------- | ---------------------------------------------------- |
| CSV                  | Pandas — full analysis and charts                    |
| Excel (.xlsx / .xls) | Pandas — reads first sheet                           |
| JSON                 | Pandas — converts list of objects to table           |
| PDF                  | pdfplumber extracts text, Gemini answers             |
| Word (.docx)         | python-docx extracts paragraphs, Gemini answers      |
| Scanned PDF          | Tesseract OCR converts image to text, Gemini answers |

---

## Authentication

Login generates a JWT token stored in the browser. Every API request sends it in the Authorization header. Flask validates the token on every protected route. Tokens expire after 24 hours. No token table in the database — JWT is stateless by design.

---

## What We'd Add Next

- Voice input using Web Speech API
- Export chat answers as a PDF report
- Multi-sheet Excel support
- Vector search (RAG) for large documents
- Deploy to Railway or Render for public access
- Anomaly detection on uploaded datasets

---

---

_Built for a hackathon. The goal was to make data analysis accessible to anyone, not just developers._
