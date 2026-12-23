const express = require("express");
const session = require("express-session");
const path = require("node:path");
const fs = require("node:fs");
const Database = require("better-sqlite3");

const app = express();
const port = Number(process.env.PORT || 5000);
const databasePath = process.env.DATABASE_PATH || path.join(__dirname, "instance", "xmas-potato.sqlite3");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        player_name TEXT NOT NULL,
        sets_found INTEGER NOT NULL,
        tries INTEGER NOT NULL,
        elapsed_seconds INTEGER NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
`);

const text = {
    en: {
        title: "Xmas Potato", subtitle: "A little Christmas memory challenge",
        nameLabel: "What should we call you?", namePlaceholder: "Your name", start: "Start playing",
        instructions: "Open three gift boxes at a time. Find three identical symbols to collect a set: gifts, snowflakes, or sleighs.",
        sets: "Sets", tries: "Tries", time: "Time", newGame: "New game",
        win: "You found all three trios! Merry Christmas!", miss: "Not a trio. Try another set!",
        match: "A lovely match! Find the next trio.", leaderboard: "Holiday leaderboard",
        rank: "Rank", player: "Player", setsCol: "Sets", triesCol: "Tries", timeCol: "Time",
        empty: "No scores yet. Be the first to play!", saveError: "Could not save your score. Please try again.",
        themeLight: "Switch to light mode", themeDark: "Switch to dark mode",
        created: "Made with JavaScript, potatoes, and holiday spirit.", madeBy: "Created by Roxana",
        artCredit: "Potato mascot artwork",
    },
    ro: {
        title: "Xmas Potato", subtitle: "O mică provocare de memorie de Crăciun",
        nameLabel: "Cum te numești?", namePlaceholder: "Numele tău", start: "Începe jocul",
        instructions: "Deschide câte trei cutii. Găsește trei simboluri identice pentru a completa un set: cadouri, fulgi de nea sau sănii.",
        sets: "Seturi", tries: "Încercări", time: "Timp", newGame: "Joc nou",
        win: "Ai găsit toate cele trei triplete! Crăciun fericit!", miss: "Nu sunt identice. Încearcă alt set!",
        match: "Potrivire frumoasă! Găsește următorul trio.", leaderboard: "Clasamentul de sărbători",
        rank: "Loc", player: "Jucător", setsCol: "Seturi", triesCol: "Încercări", timeCol: "Timp",
        empty: "Nu există scoruri încă. Fii primul care joacă!", saveError: "Scorul nu a putut fi salvat. Încearcă din nou.",
        themeLight: "Activează modul luminos", themeDark: "Activează modul întunecat",
        created: "Creat cu JavaScript, cartofi și spiritul sărbătorilor.", madeBy: "Creat de Roxana",
        artCredit: "Ilustrația cartofului",
    },
};

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.set("trust proxy", 1);
app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: "10kb" }));
app.use("/static", express.static(path.join(__dirname, "static"), { maxAge: 0 }));
app.use(session({
    secret: process.env.SESSION_SECRET || "replace-this-with-a-private-random-secret",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 24 * 30 },
}));

const listScores = db.prepare(
    "SELECT player_name, sets_found, tries, elapsed_seconds FROM scores " +
    "ORDER BY sets_found DESC, tries ASC, elapsed_seconds ASC, id ASC LIMIT 10"
);
const insertScore = db.prepare(
    "INSERT INTO scores (player_name, sets_found, tries, elapsed_seconds) VALUES (?, ?, ?, ?)"
);

function getScores() {
    return listScores.all();
}

app.get("/", (req, res) => {
    const language = req.session.language === "ro" ? "ro" : "en";
    res.render("home", {
        t: text[language],
        language,
        theme: req.session.theme === "dark" ? "dark" : "light",
        playerName: req.session.playerName || "",
        scores: getScores(),
    });
});

app.post("/start", (req, res) => {
    const name = String(req.body.player_name || "").trim().slice(0, 32);
    if (name) req.session.playerName = name;
    res.redirect("/");
});

app.post("/new-game", (req, res) => {
    delete req.session.playerName;
    res.redirect("/");
});

app.post("/score", (req, res) => {
    const playerName = String(req.session.playerName || "").trim().slice(0, 32);
    if (!playerName) return res.status(400).json({ error: "Start a game first." });
    const setsFound = Number(req.body.sets_found);
    const tries = Number(req.body.tries);
    const elapsedSeconds = Number(req.body.elapsed_seconds);
    if (!Number.isInteger(setsFound) || setsFound !== 3 ||
        !Number.isInteger(tries) || tries < 1 || tries > 999 ||
        !Number.isInteger(elapsedSeconds) || elapsedSeconds < 0 || elapsedSeconds > 86400) {
        return res.status(400).json({ error: "Invalid or incomplete score." });
    }
    insertScore.run(playerName, setsFound, tries, elapsedSeconds);
    return res.json({ scores: getScores() });
});

app.post("/language", (req, res) => {
    req.session.language = req.session.language === "ro" ? "en" : "ro";
    res.redirect("/");
});

app.post("/theme", (req, res) => {
    req.session.theme = req.session.theme === "dark" ? "light" : "dark";
    res.redirect("/");
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Xmas Potato listening on port ${port}`);
});
