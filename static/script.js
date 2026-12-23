(() => {
    const grid = document.getElementById("game-grid");
    const panel = document.getElementById("game-panel");
    if (!grid || !panel) return;

    const english = panel.dataset.language === "en";
    const text = {
        win: panel.dataset.win, miss: panel.dataset.miss, match: panel.dataset.match,
        saveError: panel.dataset.saveError, sets: panel.dataset.setsLabel,
        tries: panel.dataset.triesLabel, time: panel.dataset.timeLabel,
        rank: panel.dataset.rankLabel, player: panel.dataset.playerLabel,
        scoreSets: panel.dataset.scoreSetsLabel, scoreTries: panel.dataset.scoreTriesLabel,
        scoreTime: panel.dataset.scoreTimeLabel, empty: panel.dataset.emptyLabel,
        closed: english ? "Closed gift box" : "Cutie cadou închisă",
        startGreeting: panel.dataset.startGreeting, finishedGreeting: panel.dataset.finishedGreeting
    };
    const symbols = ["🎁", "❄️", "🛷"];
    const message = document.getElementById("game-message");
    const setsCount = document.getElementById("sets-count");
    const triesCount = document.getElementById("tries-count");
    const timeCount = document.getElementById("time-count");
    const board = document.getElementById("leaderboard");
    const greeting = document.getElementById("player-greeting");
    let cards = [], chosen = [], sets = 0, tries = 0, busy = false, saved = false;
    let startedAt = Date.now();
    let timerInterval = null;

    const duration = seconds => String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    const escapeText = value => String(value);

    function renderLeaderboard(scores) {
        board.replaceChildren();
        if (!scores || scores.length === 0) {
            const empty = document.createElement("p");
            empty.className = "leaderboard-empty";
            empty.textContent = text.empty;
            board.append(empty);
            return;
        }
        const headings = [text.rank, text.player, text.scoreSets, text.scoreTries, text.scoreTime];
        const header = document.createElement("div");
        header.className = "leaderboard-row leaderboard-head";
        headings.forEach(label => { const cell = document.createElement("span"); cell.textContent = label; header.append(cell); });
        board.append(header);
        scores.forEach((score, index) => {
            const row = document.createElement("div");
            row.className = "leaderboard-row";
            [String(index + 1), escapeText(score.player_name), score.sets_found + "/3", String(score.tries), duration(score.elapsed_seconds)]
                .forEach((value, i) => { const cell = i === 1 ? document.createElement("strong") : document.createElement("span"); cell.textContent = value; row.append(cell); });
            board.append(row);
        });
    }

    async function saveResult(elapsed) {
        if (saved) return;
        saved = true;
        try {
            const response = await fetch("/score", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({sets_found: sets, tries, elapsed_seconds: elapsed})
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "score error");
            renderLeaderboard(result.scores);
        } catch (_error) {
            message.textContent = text.saveError;
            saved = false;
        }
    }

    function startGame() {
        cards = [...symbols, ...symbols, ...symbols].sort(() => Math.random() - 0.5);
        chosen = []; sets = 0; tries = 0; busy = false; saved = false; startedAt = Date.now();
        if (timerInterval !== null) window.clearInterval(timerInterval);
        setsCount.textContent = "0/3"; triesCount.textContent = "0"; timeCount.textContent = "00:00";
        message.textContent = "";
        if (greeting) greeting.textContent = text.startGreeting + panel.dataset.playerName + "!";
        grid.replaceChildren(...cards.map((symbol, index) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "gift-box";
            button.textContent = "🎁";
            button.setAttribute("aria-label", text.closed);
            button.addEventListener("click", () => reveal(index, button));
            return button;
        }));
        timerInterval = window.setInterval(() => {
            if (sets < 3) timeCount.textContent = duration(Math.floor((Date.now() - startedAt) / 1000));
        }, 1000);
    }

    function reveal(index, button) {
        if (busy || button.classList.contains("revealed") || button.classList.contains("matched")) return;
        button.textContent = cards[index];
        button.classList.add("revealed");
        button.setAttribute("aria-label", cards[index]);
        chosen.push({index, button});
        if (chosen.length < 3) return;
        tries++;
        triesCount.textContent = String(tries);
        busy = true;
        const trio = chosen;
        if (trio.every(item => cards[item.index] === cards[trio[0].index])) {
            trio.forEach(item => {
                item.button.classList.remove("revealed");
                item.button.classList.add("matched");
                item.button.disabled = true;
            });
            sets++;
            setsCount.textContent = sets + "/3";
            chosen = [];
            busy = false;
            if (sets === 3) {
                const elapsed = Math.floor((Date.now() - startedAt) / 1000);
                window.clearInterval(timerInterval);
                timeCount.textContent = duration(elapsed);
                if (greeting) greeting.textContent = text.finishedGreeting + panel.dataset.playerName + "!";
                message.textContent = text.win;
                saveResult(elapsed);
            } else message.textContent = text.match;
        } else {
            message.textContent = text.miss;
            window.setTimeout(() => {
                trio.forEach(item => {
                    item.button.textContent = "🎁";
                    item.button.classList.remove("revealed");
                    item.button.setAttribute("aria-label", text.closed);
                });
                chosen = [];
                busy = false;
            }, 900);
        }
    }

    document.getElementById("new-game")?.addEventListener("click", startGame);
    startGame();
})();
