(() => {
    const panel = document.getElementById("game-panel");
    if (!panel) return;

    const mode = panel.dataset.gameMode;
    const english = panel.dataset.language === "en";
    const text = {
        win: panel.dataset.win, miss: panel.dataset.miss, match: panel.dataset.match,
        saveError: panel.dataset.saveError, sets: panel.dataset.setsLabel,
        tries: panel.dataset.triesLabel, time: panel.dataset.timeLabel,
        rank: panel.dataset.rankLabel, player: panel.dataset.playerLabel,
        scoreSets: panel.dataset.scoreSetsLabel, scoreTries: panel.dataset.scoreTriesLabel,
        scoreTime: panel.dataset.scoreTimeLabel, empty: panel.dataset.emptyLabel,
        closed: panel.dataset.closedBox, startGreeting: panel.dataset.startGreeting,
        finishedGreeting: panel.dataset.finishedGreeting,
        memoryInstructions: panel.dataset.memoryInstructions, preview: panel.dataset.preview,
        round: panel.dataset.roundLabel, of: panel.dataset.ofLabel,
        potatoes: panel.dataset.potatoesLabel, misses: panel.dataset.missesLabel,
        memoryMiss: panel.dataset.memoryMiss, memoryCorrect: panel.dataset.memoryCorrect,
        memoryWin: panel.dataset.memoryWin, findPotato: panel.dataset.findPotato
    };
    const greeting = document.getElementById("player-greeting");
    let timerInterval = null;
    let startedAt = Date.now();

    const duration = seconds =>
        String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");

    function renderLeaderboard(scores, maxPoints) {
        const board = document.getElementById(mode === "memory" ? "memory-leaderboard" : "trio-leaderboard");
        if (!board) return;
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
        headings.forEach(label => {
            const cell = document.createElement("span");
            cell.textContent = label;
            header.append(cell);
        });
        board.append(header);
        scores.forEach((score, index) => {
            const row = document.createElement("div");
            row.className = "leaderboard-row";
            const values = [
                String(index + 1),
                String(score.player_name),
                score.sets_found + "/" + maxPoints,
                String(score.tries),
                duration(score.elapsed_seconds)
            ];
            values.forEach((value, cellIndex) => {
                const cell = cellIndex === 1 ? document.createElement("strong") : document.createElement("span");
                cell.textContent = value;
                row.append(cell);
            });
            board.append(row);
        });
    }

    async function saveResult(points, misses, elapsed, maxPoints) {
        try {
            const response = await fetch("/score", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({sets_found: points, tries: misses, elapsed_seconds: elapsed})
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "score error");
            renderLeaderboard(result.scores, maxPoints);
        } catch (_error) {
            const message = document.getElementById(mode === "memory" ? "memory-message" : "game-message");
            if (message) message.textContent = text.saveError;
        }
    }

    function startTimer(timeElement) {
        if (timerInterval !== null) window.clearInterval(timerInterval);
        startedAt = Date.now();
        timeElement.textContent = "00:00";
        timerInterval = window.setInterval(() => {
            timeElement.textContent = duration(Math.floor((Date.now() - startedAt) / 1000));
        }, 1000);
    }

    function finishTimer(timeElement) {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        window.clearInterval(timerInterval);
        timeElement.textContent = duration(elapsed);
        if (greeting) greeting.textContent = text.finishedGreeting + panel.dataset.playerName + "!";
        return elapsed;
    }

    function startTrio() {
        const grid = document.getElementById("game-grid");
        const message = document.getElementById("game-message");
        const setsCount = document.getElementById("sets-count");
        const triesCount = document.getElementById("tries-count");
        const timeCount = document.getElementById("time-count");
        const symbols = ["🎁", "❄️", "🛷"];
        let cards = [], chosen = [], sets = 0, tries = 0, busy = false;

        function begin() {
            cards = [...symbols, ...symbols, ...symbols].sort(() => Math.random() - 0.5);
            chosen = []; sets = 0; tries = 0; busy = false;
            if (greeting) greeting.textContent = text.startGreeting + panel.dataset.playerName + "!";
            setsCount.textContent = "0/3";
            triesCount.textContent = "0";
            message.textContent = "";
            grid.replaceChildren(...cards.map((symbol, index) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "gift-box";
                button.textContent = "🎁";
                button.setAttribute("aria-label", text.closed);
                button.addEventListener("click", () => reveal(index, button));
                return button;
            }));
            startTimer(timeCount);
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
                    const elapsed = finishTimer(timeCount);
                    message.textContent = text.win;
                    saveResult(sets, tries, elapsed, 3);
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

        begin();
    }

    function startMemory() {
        const grid = document.getElementById("memory-grid");
        const message = document.getElementById("memory-message");
        const roundCount = document.getElementById("memory-round");
        const foundCount = document.getElementById("memory-found");
        const missesCount = document.getElementById("memory-misses");
        const timeCount = document.getElementById("memory-time");
        let round = 0, found = 0, misses = 0, busy = false;
        const decorations = ["🎁", "🎁", "🎁", "❄️", "❄️", "❄️", "🛷", "🛷"];

        function beginRound() {
            if (round === 5) {
                const elapsed = finishTimer(timeCount);
                message.textContent = text.memoryWin + found + "/5.";
                saveResult(found, misses, elapsed, 5);
                return;
            }
            round++;
            roundCount.textContent = String(round);
            message.textContent = text.preview;
            busy = true;
            const potatoIndex = Math.floor(Math.random() * 9);
            const contents = decorations.slice();
            contents.splice(potatoIndex, 0, "🥔");
            grid.replaceChildren(...contents.map((symbol, index) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "gift-box previewing";
                button.textContent = symbol;
                button.disabled = true;
                button.setAttribute("aria-label", symbol);
                button.addEventListener("click", () => chooseBox(index, symbol, button, potatoIndex, contents));
                return button;
            }));
            window.setTimeout(() => {
                grid.querySelectorAll(".gift-box").forEach(button => {
                    button.classList.remove("previewing");
                    button.textContent = "🎁";
                    button.disabled = false;
                    button.setAttribute("aria-label", text.closed);
                });
                busy = false;
                message.textContent = text.findPotato;
            }, 1100);
        }

        function chooseBox(index, symbol, button, potatoIndex, contents) {
            if (busy) return;
            busy = true;
            if (index === potatoIndex) {
                found++;
                foundCount.textContent = found + "/5";
                button.textContent = symbol;
                button.classList.add("matched");
                button.setAttribute("aria-label", symbol);
                message.textContent = text.memoryCorrect;
            } else {
                misses++;
                missesCount.textContent = String(misses);
                button.textContent = "✖";
                button.classList.add("wrong-pick");
                button.disabled = true;
                const potato = grid.children[potatoIndex];
                potato.textContent = contents[potatoIndex];
                potato.classList.add("previewing");
                message.textContent = text.memoryMiss;
            }
            grid.querySelectorAll(".gift-box").forEach(tile => { tile.disabled = true; });
            window.setTimeout(beginRound, 850);
        }

        if (greeting) greeting.textContent = text.startGreeting + panel.dataset.playerName + "!";
        message.textContent = text.memoryInstructions;
        foundCount.textContent = "0/5";
        missesCount.textContent = "0";
        startTimer(timeCount);
        beginRound();
    }

    if (mode === "memory") startMemory();
    else startTrio();
})();
