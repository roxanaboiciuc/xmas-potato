# Xmas Potato

A small Flask Christmas game. Find three gifts, three snowflakes, and three sleighs in the 3×3 board. Players enter a name before playing; completed scores are ranked by sets found, then fewest attempts, then fastest time. Repeated names are allowed and each completed game is recorded independently.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python main.py
```

Open http://127.0.0.1:5000. Set `SECRET_KEY` to a private random value when deploying. The SQLite leaderboard is stored in the `instance/` folder by default. For persistent production scores, configure `DATABASE_PATH` to a persistent disk location.

## Deploy on Render

Create a Python web service connected to this repository. Use `pip install -r requirements.txt` as the build command and `gunicorn main:app` as the start command. Set `SECRET_KEY` in the service environment. Attach a persistent disk and set `DATABASE_PATH` to a path on that disk if scores should survive redeployments.

## Mascot artwork

The header currently uses a potato and Santa emoji as a temporary mascot. Replace it with the selected artwork by placing the licensed image at `static/images/potato-santa.png`, then update the mascot markup in `templates/base.html`. The chosen artwork is [on Vecteezy](https://www.vecteezy.com/vector-art/73534023-a-cute-potato-character-wears-a-santa-hat-and-is-wrapped-in-colorful-christmas-lights-the-background-is-a-dark-enhancing-the-vibrant-colors-of-the-lights); follow its license and attribution requirements when adding the downloaded file.
