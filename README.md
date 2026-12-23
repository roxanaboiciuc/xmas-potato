# Xmas Potato

A small Christmas game built with Node.js, Express, EJS, and SQLite. Find three gifts, three snowflakes, and three sleighs in the 3×3 board. Players enter a name before playing; completed scores are ranked by sets found, then fewest attempts, then fastest time. Repeated names are allowed and each completed game is recorded independently.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm start
```

Open http://localhost:5000. Set `SESSION_SECRET` to a private random value when deploying. The SQLite leaderboard is stored in `instance/xmas-potato.sqlite3` by default. For persistent production scores, configure `DATABASE_PATH` to a file on a persistent disk.

## Deploy on Render

Create a Node web service connected to this repository. Use `npm install` as the build command and `npm start` as the start command. Set `SESSION_SECRET` in the service environment. Attach a persistent disk and set `DATABASE_PATH` to a file on that disk if scores should survive redeployments.

## Mascot artwork

The header currently uses a potato and Santa emoji as a temporary mascot. Replace it with the selected artwork by placing the licensed image at `static/images/potato-santa.png`, then update the mascot markup in `views/home.ejs`. The chosen artwork is [on Vecteezy](https://www.vecteezy.com/vector-art/73534023-a-cute-potato-character-wears-a-santa-hat-and-is-wrapped-in-colorful-christmas-lights-the-background-is-a-dark-enhancing-the-vibrant-colors-of-the-lights); follow its license and attribution requirements when adding the downloaded file.
