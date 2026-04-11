"""
Flask Application — Main Entry Point
Features: Auth, Upload, Query with Cache + Conversational Memory, History, Delete, Auto Summary
Supports: CSV, Excel, PDF, Word, JSON
"""

import json
import os
from datetime import timedelta

from flask import Flask, request
from flask_cors import CORS
from flask_jwt_extended import jwt_required, get_jwt_identity
from dotenv import load_dotenv

load_dotenv()

from extensions import db, bcrypt, jwt
from modules.auth              import register_user, login_user
from modules.validation        import (validate_register_input, validate_login_input,
                                       validate_upload, validate_query)
from modules.file_storage      import save_csv_file, delete_csv_file
from modules.data_loader       import load_file, preprocess, get_schema_info, build_columns_meta
from modules.query_engine      import get_gemini_intent, get_gemini_answer, get_auto_summary
from modules.analysis_engine   import run_analysis
from modules.visualization_engine import build_chart_data
from modules.response_builder  import success_response, error_response
from models import Dataset, ChatHistory


def get_file_type(filename: str) -> str:
    """Returns file category: 'tabular' or 'text' based on extension."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext in ("pdf", "docx"):
        return "text"
    return "tabular"


def create_app() -> Flask:
    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = (
        f"postgresql://{os.getenv('DB_USER')}:"
        f"{os.getenv('DB_PASSWORD')}@"
        f"{os.getenv('DB_HOST')}:"
        f"{os.getenv('DB_PORT')}/"
        f"{os.getenv('DB_NAME')}"
        f"?sslmode=require"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["SECRET_KEY"]     = os.getenv("SECRET_KEY", "dev-secret")
    app.config["JWT_SECRET_KEY"] = os.getenv("JWT_SECRET_KEY", "dev-jwt-secret")
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(
        hours=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", 24))
    )

    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    CORS(app, resources={r"/*": {"origins": "*"}})

    with app.app_context():
        db.create_all()

    register_routes(app)
    return app


def register_routes(app: Flask):

    # ── 1. Register ───────────────────────────────────────────────────────────
    @app.route("/register", methods=["POST"])
    def register():
        data  = request.get_json(silent=True) or {}
        check = validate_register_input(data)
        if not check["valid"]:
            return error_response(check["error"])
        result = register_user(data["username"], data["email"], data["password"])
        if not result["success"]:
            return error_response(result["error"], 409)
        return success_response({"message": result["message"], "user": result["user"]}, 201)

    # ── 2. Login ──────────────────────────────────────────────────────────────
    @app.route("/login", methods=["POST"])
    def login():
        data  = request.get_json(silent=True) or {}
        check = validate_login_input(data)
        if not check["valid"]:
            return error_response(check["error"])
        result = login_user(data["email"], data["password"])
        if not result["success"]:
            return error_response(result["error"], 401)
        return success_response({"token": result["token"], "user": result["user"]})

    # ── 3. Upload ─────────────────────────────────────────────────────────────
    @app.route("/upload", methods=["POST"])
    @jwt_required()
    def upload():
        user_id = int(get_jwt_identity())
        file    = request.files.get("file")

        check = validate_upload(file)
        if not check["valid"]:
            return error_response(check["error"])

        saved = save_csv_file(file)

        try:
            df = load_file(saved["file_path"], saved["original_filename"])
            df = preprocess(df)
        except Exception as e:
            delete_csv_file(saved["file_path"])
            return error_response(f"Could not parse file: {str(e)}")

        dataset = Dataset(
            user_id      = user_id,
            filename     = saved["original_filename"],
            stored_name  = saved["stored_name"],
            file_path    = saved["file_path"],
            row_count    = len(df),
            column_count = len(df.columns),
            columns_meta = build_columns_meta(df),
        )
        db.session.add(dataset)
        db.session.commit()

        df_info = {
            "filename":  saved["original_filename"],
            "file_type": get_file_type(saved["original_filename"]),
            "rows":      len(df),
            "cols":      len(df.columns),
            "columns":   list(df.columns),
        }
        schema      = get_schema_info(df)
        sample_rows = df.head(3).to_dict(orient="records")

        auto_summary = get_auto_summary(df_info, schema, sample_rows)

        return success_response({
            "message":      "File uploaded and processed successfully.",
            "dataset":      dataset.to_dict(),
            "auto_summary": auto_summary,
        }, 201)

    # ── 4. Query ──────────────────────────────────────────────────────────────
    @app.route("/query", methods=["POST"])
    @jwt_required()
    def query():
        user_id = int(get_jwt_identity())
        data    = request.get_json(silent=True) or {}

        check = validate_query(data.get("question"), data.get("dataset_id"))
        if not check["valid"]:
            return error_response(check["error"])

        question   = data["question"].strip()
        dataset_id = int(data["dataset_id"])

        dataset = Dataset.query.filter_by(id=dataset_id, user_id=user_id).first()
        if not dataset:
            return error_response("Dataset not found.", 404)

        # ── CACHE CHECK ───────────────────────────────────────────────────────
        cached = ChatHistory.query.filter_by(
            user_id    = user_id,
            dataset_id = dataset_id,
            question   = question
        ).first()

        if cached:
            print(f"[CACHE HIT] '{question}'")
            return success_response({
                "answer":     cached.answer,
                "chart_data": json.loads(cached.chart_data) if cached.chart_data else None,
                "data":       None,
                "cached":     True,
                "chat_id":    cached.id,
            })

        # ── LOAD FILE ─────────────────────────────────────────────────────────
        try:
            df = load_file(dataset.file_path, dataset.filename)
            df = preprocess(df)
        except Exception as e:
            return error_response(f"Could not load dataset: {str(e)}")

        file_type   = get_file_type(dataset.filename)
        schema      = get_schema_info(df)
        sample_rows = df.head(3).to_dict(orient="records")

        df_info = {
            "filename":  dataset.filename,
            "file_type": file_type,
            "rows":      len(df),
            "cols":      len(df.columns),
            "columns":   list(df.columns),
        }

        # ── TEXT FILE (PDF / Word) — send full text to Gemini directly ────────
        if file_type == "text":
            full_text = " ".join(df["content"].dropna().tolist()) if "content" in df.columns else df.to_string()
            answer = get_text_answer(question, full_text, df_info)
            chart_payload = None

        # ── TABULAR FILE (CSV / Excel / JSON) — normal analysis flow ─────────
        else:
            # Conversational memory
            recent_history = (
                ChatHistory.query
                .filter_by(dataset_id=dataset_id, user_id=user_id)
                .order_by(ChatHistory.created_at.desc())
                .limit(3).all()
            )
            conversation_history = [
                {"question": h.question, "answer": h.answer}
                for h in reversed(recent_history)
            ]
            print(f"[MEMORY] {len(conversation_history)} previous Q&A pairs")

            print(f"\n[QUERY] '{question}'")
            intent = get_gemini_intent(question, schema, sample_rows, conversation_history)
            print(f"[INTENT] {intent.get('intent_type')} | cols={intent.get('relevant_columns')}")

            analysis_result = run_analysis(df, intent)
            chart_payload   = build_chart_data(intent, analysis_result)
            answer          = get_gemini_answer(question, intent, analysis_result, df_info, conversation_history)

        print(f"[ANSWER] {answer[:120]}")

        # ── SAVE TO HISTORY ───────────────────────────────────────────────────
        chat = ChatHistory(
            user_id    = user_id,
            dataset_id = dataset_id,
            question   = question,
            answer     = answer,
            chart_data = json.dumps(chart_payload) if chart_payload else None,
        )
        db.session.add(chat)
        db.session.commit()

        return success_response({
            "answer":     answer,
            "chart_data": chart_payload,
            "data":       None,
            "cached":     False,
            "chat_id":    chat.id,
        })

    # ── 5. List datasets ──────────────────────────────────────────────────────
    @app.route("/datasets", methods=["GET"])
    @jwt_required()
    def list_datasets():
        user_id  = int(get_jwt_identity())
        datasets = Dataset.query.filter_by(user_id=user_id).order_by(Dataset.uploaded_at.desc()).all()
        return success_response({"datasets": [d.to_dict() for d in datasets]})

    # ── 6. Chat history ───────────────────────────────────────────────────────
    @app.route("/history/<int:dataset_id>", methods=["GET"])
    @jwt_required()
    def chat_history(dataset_id):
        user_id = int(get_jwt_identity())
        dataset = Dataset.query.filter_by(id=dataset_id, user_id=user_id).first()
        if not dataset:
            return error_response("Dataset not found.", 404)
        history = (
            ChatHistory.query
            .filter_by(dataset_id=dataset_id, user_id=user_id)
            .order_by(ChatHistory.created_at.asc())
            .all()
        )
        return success_response({"history": [h.to_dict() for h in history]})

    # ── 7. Delete dataset ─────────────────────────────────────────────────────
    @app.route("/dataset/<int:dataset_id>", methods=["DELETE"])
    @jwt_required()
    def delete_dataset(dataset_id):
        user_id = int(get_jwt_identity())
        dataset = Dataset.query.filter_by(id=dataset_id, user_id=user_id).first()
        if not dataset:
            return error_response("Dataset not found.", 404)
        delete_csv_file(dataset.file_path)
        db.session.delete(dataset)
        db.session.commit()
        return success_response({"message": "Dataset deleted."})

    # ── 8. Health check ───────────────────────────────────────────────────────
    @app.route("/health", methods=["GET"])
    def health():
        return success_response({"status": "ok", "service": "TalkWithData API"})

    # ── 9. Test Gemini ────────────────────────────────────────────────────────
    @app.route("/test-gemini", methods=["GET"])
    def test_gemini():
        schema = {
            "SepalLengthCm": {"dtype": "float64", "sample_values": [5.1, 4.9, 4.7]},
            "Species":       {"dtype": "object",  "sample_values": ["Iris-setosa"]}
        }
        result = get_gemini_intent("what is the mean sepal length", schema, [])
        return json.dumps(result)


# ── Text file Q&A (PDF / Word) — Gemini reads full content ───────────────────
def get_text_answer(question: str, full_text: str, df_info: dict) -> str:
    """
    For PDF and Word files — sends the full extracted text to Gemini
    and asks it to answer the user's question directly.
    """
    import os
    from google import genai

    client   = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
    filename = df_info.get("filename", "document")
    rows     = df_info.get("rows", "?")

    # Limit text to ~8000 chars to stay within token limits
    text_preview = full_text[:8000]
    if len(full_text) > 8000:
        text_preview += "\n...[document continues]"

    prompt = f"""You are an AI assistant helping a user analyze a document.

Document name: {filename}
Total lines/rows extracted: {rows}

Document content:
\"\"\"
{text_preview}
\"\"\"

User question: "{question}"

RULES:
- Answer ONLY based on the document content above
- Give a DIRECT, CLEAR answer — lead with the answer first
- If the answer is not in the document, say "This information is not found in the document."
- Use **bold** for important names, numbers, or key facts
- Keep the answer under 150 words
- Be friendly and simple — a non-technical person should understand
- Do NOT say "based on the document" or "according to the text" — just answer directly
- End with 2 follow-up questions the user might ask, formatted as:

💡 **You might also ask:**
- Question 1?
- Question 2?
"""

    try:
        response = client.models.generate_content(
            model    = "gemini-2.5-flash",
            contents = prompt
        )
        return response.text.strip()
    except Exception as e:
        print(f"[TEXT ANSWER ERROR]: {e}")
        return f"I could not process your question. Please try again. (Error: {str(e)})"


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)
