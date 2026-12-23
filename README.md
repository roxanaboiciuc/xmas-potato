# Xmas Potato 🥔

A small holiday game site built with Node.js, Express, EJS, and SQLite. Choose between two games on the home page:

- **Find the Trio:** uncover three gifts, three snowflakes, and three sleighs.
- **Find the Potato:** study a 3×3 board, then find the hidden potato in each of five rounds.

Each game asks for a player name and keeps its own leaderboard. Find the Trio ranks by fewest tries, then fastest time. Find the Potato ranks by potatoes found, then fewest misses, then fastest time. Repeated names are allowed and each completed game is recorded independently.

## Run locally

Requires Node.js 22.16.0 or newer in the Node 22 release line.

```bash
npm install
npm start
```

Open http://localhost:5000. Set `SESSION_SECRET` to a private random value when deploying. The SQLite leaderboard is stored in `instance/xmas-potato.sqlite3` by default. For persistent production scores, configure `DATABASE_PATH` to a file on a persistent disk.

## Deploy on Render

Create a Node web service connected to this repository. Use `npm install` as the build command and `npm start` as the start command. Set `SESSION_SECRET` in the service environment. Attach persistent storage and set `DATABASE_PATH` to a file on that disk if scores should survive redeployments.
https://xmas-potato.onrender.com/