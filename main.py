import os
import sqlite3
import time
from pathlib import Path

from flask import Flask, jsonify, redirect, render_template, request, session, url_for

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "change-this-secret-in-production")
database_path = Path(os.environ.get("DATABASE_PATH", str(Path(app.instance_path) / "xmas-potato.sqlite3")))

TEXT = {
    "en": {
        "title": "Xmas Potato", "subtitle": "A little Christmas memory challenge",
        "name_label": "What should we call you?", "name_placeholder": "Your name",
        "start": "Start playing", "welcome": "Find the Trio",
        "instructions": "Open three gift boxes at a time. Find three identical symbols to collect a set: gifts, snowflakes, or sleighs.",
        "sets": "Sets", "tries": "Tries", "time": "Time", "new_game": "New game",
        "win": "You found all three trios! Merry Christmas!", "miss": "Not a trio. Try another set!",
        "match": "A lovely match! Find the next trio.", "leaderboard": "Holiday leaderboard",
        "rank": "Rank", "player": "Player", "sets_col": "Sets", "tries_col": "Tries",
        "time_col": "Time", "empty": "No scores yet. Be the first to play!",
        "save_error": "Could not save your score. Please try again.",
        "theme_light": "Switch to light mode", "theme_dark": "Switch to dark mode",
        "language": "Switch language", "created": "Made with Python, potatoes, and holiday spirit.",
        "made_by": "Created by Roxana", "art_credit": "Potato mascot artwork",
    },
    "ro": {
        "title": "Xmas Potato", "subtitle": "O mică provocare de memorie de Crăciun",
        "name_label": "Cum te numești?", "name_placeholder": "Numele tău",
        "start": "Începe jocul", "welcome": "Găsește tripletele",
        "instructions": "Deschide câte trei cutii. Găsește trei simboluri identice pentru a completa un set: cadouri, fulgi de nea sau sănii.",
        "sets": "Seturi", "tries": "Încercări", "time": "Timp", "new_game": "Joc nou",
        "win": "Ai găsit toate cele trei triplete! Crăciun fericit!", "miss": "Nu sunt identice. Încearcă alt set!",
        "match": "Potrivire frumoasă! Găsește următorul trio.", "leaderboard": "Clasamentul de sărbători",
        "rank": "Loc", "player": "Jucător", "sets_col": "Seturi", "tries_col": "Încercări",
        "time_col": "Timp", "empty": "Nu există scoruri încă. Fii primul care joacă!",
        "save_error": "Scorul nu a putut fi salvat. Încearcă din nou.",
        "theme_light": "Activează modul luminos", "theme_dark": "Activează modul întunecat",
        "language": "Schimbă limba", "created": "Creat cu Python, cartofi și spiritul sărbătorilor.",
        "made_by": "Creat de Roxana", "art_credit": "Ilustrația cartofului",
    },
}


def get_db():
    database_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(database_path)
    connection.row_factory = sqlite3.Row
    connection.execute("""
        CREATE TABLE IF NOT EXISTS scores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            player_name TEXT NOT NULL,
            sets_found INTEGER NOT NULL,
            tries INTEGER NOT NULL,
            elapsed_seconds INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)
    return connection


def leaderboard(limit=10):
    with get_db() as connection:
        rows = connection.execute(
            "SELECT player_name, sets_found, tries, elapsed_seconds FROM scores "
            "ORDER BY sets_found DESC, tries ASC, elapsed_seconds ASC, id ASC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(row) for row in rows]


@app.context_processor
def common_template_values():
    language = session.get("language", "en")
    return {"t": TEXT.get(language, TEXT["en"]), "language": language}


@app.route("/", methods=["GET", "POST"])
def home():
    if request.method == "POST":
        name = request.form.get("player_name", "").strip()[:32]
        if name:
            session["player_name"] = name
            session["game_started_at"] = time.time()
            return redirect(url_for("home"))
    return render_template(
        "home.html",
        player_name=session.get("player_name"),
        scores=leaderboard(),
    )


@app.post("/score")
def save_score():
    player_name = session.get("player_name", "").strip()[:32]
    if not player_name:
        return jsonify({"error": "Start a game first."}), 400
    data = request.get_json(silent=True) or {}
    try:
        sets_found = max(0, min(3, int(data.get("sets_found", 0))))
        tries = max(1, min(999, int(data.get("tries", 1))))
        elapsed_seconds = max(0, min(86400, int(data.get("elapsed_seconds", 0))))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid score."}), 400
    if sets_found != 3:
        return jsonify({"error": "A game must be completed before saving."}), 400
    with get_db() as connection:
        connection.execute(
            "INSERT INTO scores (player_name, sets_found, tries, elapsed_seconds) VALUES (?, ?, ?, ?)",
            (player_name, sets_found, tries, elapsed_seconds),
        )
    return jsonify({"scores": leaderboard()})


@app.post("/language")
def toggle_language():
    session["language"] = "ro" if session.get("language", "en") == "en" else "en"
    return redirect(url_for("home"))


@app.post("/theme")
def toggle_theme():
    session["theme"] = "light" if session.get("theme", "light") == "dark" else "dark"
    return redirect(url_for("home"))


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "5000")))
