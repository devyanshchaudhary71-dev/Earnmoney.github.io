# private bot (vexorials asia ) — Bot Dashboard

Web-based dashboard for managing and customizing **private bot (vexorials asia )** configuration via **GitHub Pages** and `bot_config.json`.

## Project Files

- `index.html` — Dashboard layout, AI prompt agent panel, stats cards, access control, welcome/goodbye settings, and user badges UI.
- `style.css` — Dark theme styling and responsive layout.
- `app.js` — State management, AI prompt parser/patcher, JSON file loader, and `bot_config.json` exporter.
- `bot_config.json` — Default bot configuration including prefix, team details, access lists, welcome/goodbye notices, user badges, and custom commands.
- `README.md` — Setup and usage guide.

## How to Use

1. **Enable GitHub Pages**:
   - Open repository **Settings** -> **Pages**.
   - Under **Build and deployment**, select **Deploy from a branch**.
   - Choose branch **`main`** and folder **`/ (root)`**, then save.
2. **Customize with AI Prompt Agent**:
   - Enter an instruction in the **AI Bot Customizer Agent** input (for example: `Add Ban command`, `Set prefix to ?`, or `Set team name to Team VXR`).
   - Click **Run Prompt** to apply the patch to the dashboard state.
3. **Export & Sync with Bot**:
   - Click **Export Config** to download the updated `bot_config.json`.
   - Place the updated `bot_config.json` in your bot directory and restart `bot.py`.

## Security Note

- Keep your Discord Bot Token, OAuth secrets, and server-side AI API keys out of client-side files (`index.html`, `style.css`, `app.js`) and public commits.
- 
