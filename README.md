# Momentum Extension

An Edge new-tab dashboard for Microsoft 365. It shows a clock, a daily focus, your tasks, today's calendar, a focus timer, weather, a photo, and quotes. There is no server. Your data stays in Microsoft 365. Sign-in tokens stay on the computer where you sign in.

Demo mode needs no account. It uses sample data and does not touch the network.

## Screenshots

Add these images before you publish. Until then, the links below are placeholders.

| New tab | Task drawer | Settings |
| --- | --- | --- |
| ![New tab](docs/screenshots/new-tab.png) | ![Task drawer](docs/screenshots/task-drawer.png) | ![Settings](docs/screenshots/settings.png) |

## What's on the page

| Widget | Source |
| --- | --- |
| Clock and greeting | Microsoft 365 profile, or the name you set |
| Daily focus, saved as a high-importance To Do task due today, tagged `#focus` | Microsoft To Do |
| Top tasks (3, 5, or 7): overdue, then due today, then high importance | Microsoft To Do |
| Task drawer (press **T**): open tasks, `#tag` filters, edit, due dates, delete, undo | Microsoft To Do |
| Up next: current meeting, countdown, Teams join link, rest of today | Outlook calendar |
| Focus timer (25, 50, or 90 min): can set Teams to Do Not Disturb | Graph presence API |
| Balance mode: hides work widgets outside your Outlook working hours | Outlook mailbox settings |
| World clocks | Settings |
| Weather | Open-Meteo (no key) |
| Daily background photo | Unsplash (free access key, optional) |
| Daily quote | Built-in quotes, or your own in Settings |
| Quick links | Settings, synced by Edge |

## How to run

No build step. Load the folder that contains `manifest.json`.

1. Open `edge://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose this folder.
4. Open a new tab and choose **Keep changes** if Edge asks.

### Preview with sample data

Edge assigns an extension ID when you load the folder. On the extension card, copy that ID, then open:

```
chrome-extension://<extension-id>/newtab.html?demo
```

Demo mode saves nothing and contacts nothing.

### Use your own Microsoft 365 tenant

1. In Microsoft Entra, register a single-page application. See [SETUP.md](SETUP.md).
2. Open **Settings** on the new tab.
3. Paste your Application (client) ID and your tenant ID (a GUID or `yourdomain.onmicrosoft.com`). `common` also works for a multi-tenant registration.
4. Click **Sign in**.
5. Optional: add an Unsplash access key for the daily photo. Leave it blank and the rest of the page still works.

There is no `.env` file. `.env.example` lists the three values you paste into Settings. Do not commit them.

## How it is built

- Manifest V3, plain HTML, CSS, and JavaScript modules.
- Sign-in is OAuth authorization code with PKCE, through `chrome.identity.launchWebAuthFlow`. No client secret.
- Tokens stay in `chrome.storage.local`. Settings sync through `chrome.storage.sync`.
- `background.js` only fires the focus-timer notification.

```
manifest.json      Extension definition
newtab.html        The page
css/styles.css     Styling
background.js      Timer notification
js/app.js          Startup
js/auth.js         Microsoft sign-in
js/graph.js        Microsoft Graph helper
js/todo.js         To Do access
js/settings.js     Settings dialog
js/store.js        Storage and cache
js/demo.js         Sample data for ?demo
js/widgets/*.js    One file per widget
```

## License

MIT. See [LICENSE](LICENSE).
