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
const existingColumns = db.pragma("table_info(scores)").map(column => column.name);
if (!existingColumns.includes("game_mode")) {
    db.exec("ALTER TABLE scores ADD COLUMN game_mode TEXT NOT NULL DEFAULT 'trio'");
}

const text = {
    en: {
        title: "Xmas Potato", subtitle: "A little Christmas game",
        homeIntro: "Choose a game and see how you do on its own leaderboard.",
        trioTitle: "Find the Trio",
        trioDescription: "Open three gift boxes at a time. Find three identical gifts, snowflakes, or sleighs.",
        memoryTitle: "Find the Potato",
        memoryDescription: "Study the gift boxes, remember where the potato is hiding, then find it.",
        choose: "Play this game", chooseGame: "Choose a game",
        nameLabel: "What should we call you?", namePlaceholder: "Your name", start: "Start playing",
        instructions: "Open three gift boxes at a time. Find three identical symbols to collect a set: gifts, snowflakes, or sleighs.",
        sets: "Sets", tries: "Tries", time: "Time", newGame: "Choose another game",
        win: "You found all three trios! Merry Christmas!", miss: "Not a trio. Try another set!",
        match: "A lovely match! Find the next trio.", trioLeaderboard: "Find the Trio leaderboard", leaderboardTitle: "Leaderboard",
        memoryLeaderboard: "Gift Memory leaderboard", rank: "Rank", player: "Player",
        setsCol: "Sets", triesCol: "Tries", timeCol: "Time", empty: "No scores yet. Be the first to play!",
        saveError: "Could not save your score. Please try again.",
        themeLight: "Switch to light mode", themeDark: "Switch to dark mode",
        created: "Made with JavaScript, potatoes, and holiday spirit.", madeBy: "Created by Roxana & enhanced by AI 🤓",
        startGreeting: "Good luck, ", finishedGreeting: "Well done, ",
        memoryInstructions: "Look closely! The boxes will show their contents briefly. Remember where the potato is, then tap that box.",
        preview: "Remember the boxes!", round: "Round", of: "of", potatoes: "Potatoes found",
        misses: "Misses", memoryMiss: "No potato there. Try another box.",
        memoryCorrect: "You found it! Get ready for the next round.",
        memoryWin: "Memory game complete! Potatoes found: ",
        memoryTryAgain: "Look closely and try again.", findPotato: "Now find the potato!",
        closedBox: "Closed gift box", back: "Back to games",
    },
    ro: {
        title: "Xmas Potato", subtitle: "Un mic joc de Crăciun",
        homeIntro: "Alege un joc și vezi cum te clasezi în propriul lui clasament.",
        trioTitle: "Găsește tripletele",
        trioDescription: "Deschide câte trei cutii. Găsește trei cadouri, fulgi de nea sau sănii identice.",
        memoryTitle: "Găsește cartoful",
        memoryDescription: "Studiază cutiile, ține minte unde se ascunde cartoful și găsește-l.",
        choose: "Joacă acest joc", chooseGame: "Alege un joc",
        nameLabel: "Cum te numești?", namePlaceholder: "Numele tău", start: "Începe jocul",
        instructions: "Deschide câte trei cutii. Găsește trei simboluri identice pentru a completa un set: cadouri, fulgi de nea sau sănii.",
        sets: "Seturi", tries: "Încercări", time: "Timp", newGame: "Alege alt joc",
        win: "Ai găsit toate cele trei triplete! Crăciun fericit!", miss: "Nu sunt identice. Încearcă alt set!",
        match: "Potrivire frumoasă! Găsește următorul trio.", trioLeaderboard: "Clasament — Găsește tripletele", leaderboardTitle: "Clasament",
        memoryLeaderboard: "Clasament — Memoria cadourilor", rank: "Loc", player: "Jucător",
        setsCol: "Seturi", triesCol: "Încercări", timeCol: "Timp", empty: "Nu există scoruri încă. Fii primul care joacă!",
        saveError: "Scorul nu a putut fi salvat. Încearcă din nou.",
        themeLight: "Activează modul luminos", themeDark: "Activează modul întunecat",
        created: "Creat cu JavaScript, cartofi și spiritul sărbătorilor.", madeBy: "Creat de Roxana & îmbunătățit de AI 🤓",
        startGreeting: "Mult noroc, ", finishedGreeting: "Felicitări, ",
        memoryInstructions: "Privește cu atenție! Cutiile își vor arăta conținutul pentru scurt timp. Ține minte unde este cartoful și apoi alege cutia.",
        preview: "Memorează cutiile!", round: "Runda", of: "din", potatoes: "Cartofi găsiți",
        misses: "Ratări", memoryMiss: "Cartoful nu este aici. Mai încearcă o cutie.",
        memoryCorrect: "L-ai găsit! Pregătește-te pentru runda următoare.",
        memoryWin: "Joc încheiat! Cartofi găsiți: ",
        memoryTryAgain: "Privește cu atenție și mai încearcă.", findPotato: "Acum găsește cartoful!",
        closedBox: "Cutie cadou închisă", back: "Înapoi la jocuri",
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
    "SELECT player_name, game_mode, sets_found, tries, elapsed_seconds FROM scores " +
    "WHERE game_mode = ? ORDER BY sets_found DESC, tries ASC, elapsed_seconds ASC, id ASC LIMIT 10"
);
const insertScore = db.prepare(
    "INSERT INTO scores (player_name, game_mode, sets_found, tries, elapsed_seconds) VALUES (?, ?, ?, ?, ?)"
);
const getScores = mode => listScores.all(mode);

app.get("/", (req, res) => {
    const language = req.session.language === "ro" ? "ro" : "en";
    const selectedGame = ["trio", "memory"].includes(req.session.selectedGame) ? req.session.selectedGame : "";
    res.render("home", {
        t: text[language],
        language,
        theme: req.session.theme === "dark" ? "dark" : "light",
        playerName: req.session.playerName || "",
        selectedGame,
        scores: selectedGame ? getScores(selectedGame) : [],
        trioScores: getScores("trio"),
        memoryScores: getScores("memory"),
    });
});

app.get("/home", (req, res) => {
    delete req.session.playerName;
    delete req.session.selectedGame;
    res.redirect("/");
});

app.post("/choose-game", (req, res) => {
    const mode = String(req.body.game_mode || "");
    if (!["trio", "memory"].includes(mode)) return res.redirect("/");
    req.session.selectedGame = mode;
    delete req.session.playerName;
    res.redirect("/");
});

app.post("/start", (req, res) => {
    const name = String(req.body.player_name || "").trim().slice(0, 32);
    if (name && ["trio", "memory"].includes(req.session.selectedGame)) req.session.playerName = name;
    res.redirect("/");
});

app.post("/new-game", (req, res) => {
    delete req.session.playerName;
    delete req.session.selectedGame;
    res.redirect("/");
});

app.post("/score", (req, res) => {
    const playerName = String(req.session.playerName || "").trim().slice(0, 32);
    const mode = req.session.selectedGame;
    if (!playerName || !["trio", "memory"].includes(mode)) {
        return res.status(400).json({ error: "Start a game first." });
    }
    const setsFound = Number(req.body.sets_found);
    const tries = Number(req.body.tries);
    const elapsedSeconds = Number(req.body.elapsed_seconds);
    const maxRounds = mode === "memory" ? 5 : 3;
    const complete = mode === "trio" ? setsFound === 3 : setsFound >= 0;
    if (!Number.isInteger(setsFound) || !complete || setsFound > maxRounds ||
        !Number.isInteger(tries) || tries < (mode === "trio" ? 1 : 0) || tries > 999 ||
        !Number.isInteger(elapsedSeconds) || elapsedSeconds < 0 || elapsedSeconds > 86400) {
        return res.status(400).json({ error: "Invalid or incomplete score." });
    }
    insertScore.run(playerName, mode, setsFound, tries, elapsedSeconds);
    return res.json({ scores: getScores(mode) });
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
