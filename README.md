# Echo 🎧

Spotify Wrapped, but every week, and it introduces you to your music twin.

- **Weekly Echo:** a swipeable recap of your week (minutes, top artist, mood arc, replay confession)
- **Twin of the Week:** one match, not a swipe feed. Matching favors about 70% overlap plus new music for you
- **Taste Guide (AI agent):** Claude with tools (`get_my_stats`, `find_twins`, `compare_profiles`, `build_blend`) that explains matches, builds Blend playlists and writes openers

## Run it

```bash
# Demo mode (no setup): open public/index.html in a browser. The Guide uses a local mock agent.

# Real AI agent:
cp .env.example .env     # add your ANTHROPIC_API_KEY
npm start                # http://localhost:3000
```

## Structure

| File | What it does |
|---|---|
| `public/data.js` | Mock users + matching logic (cosine on genres, Jaccard on artists), shared by browser and server |
| `public/index.html` | The whole UI |
| `server.js` | Static server + `/api/agent` tool-calling loop against the Claude API |

## Roadmap

1. ✅ Prototype with mock data
2. Spotify OAuth (check current API limits) with a Last.fm import fallback
3. Real database, accounts, chat, Blend export to Spotify
4. City-based concert buddies, safety tools (opt-in matching, block/report)
