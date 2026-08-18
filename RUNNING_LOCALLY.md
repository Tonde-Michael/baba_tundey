# Running Baba Tunde Online Store in Visual Studio Code

## 1. Install the tools (once)

- **Node.js 18 or newer** — https://nodejs.org (choose the LTS installer). This also installs `npm`.
- **Git** — https://git-scm.com/downloads
- **Visual Studio Code** — https://code.visualstudio.com

Check they work: open a terminal and run

```sh
node -v
npm -v
git --version
```

## 2. Get the project files

**Option A — GitHub (recommended, keeps Lovable and your PC in sync)**

1. In Lovable, top-right menu → **GitHub → Connect to GitHub**, then **Create repository**.
2. Copy the repository URL from GitHub (green **Code** button).
3. On your PC:

```sh
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_FOLDER>
```

**Option B — ZIP download**

In Lovable use the **Download / Export** option (or on GitHub: **Code → Download ZIP**), then unzip it somewhere like `C:\Projects\baba-tunde`.

## 3. Open in VS Code

`File → Open Folder…` and pick the project folder (the one containing `package.json`).

Helpful extensions: **ESLint**, **Tailwind CSS IntelliSense**, **ES7+ React snippets**.

## 4. Install dependencies

In VS Code open the terminal (`Ctrl + `` ` `` or `Terminal → New Terminal`) and run:

```sh
npm install
```

## 5. Environment variables

The app needs a `.env` file in the project root with the backend keys:

```
VITE_SUPABASE_PROJECT_ID="zffqfpdecdamgxciyeny"
VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_-gP_fby_2zSpuWdBZCNGew_oaNE9xnU"
VITE_SUPABASE_URL="https://zffqfpdecdamgxciyeny.supabase.co"
```

If you cloned from GitHub the file is usually already there. If it is missing, create a new file named exactly `.env` and paste the three lines above. These are public keys — safe in the browser; data is protected by database access rules.

## 6. Run it

```sh
npm run dev
```

Open the URL it prints — normally **http://localhost:8080**. Edits you save reload instantly.

Your local app talks to the **same live backend** as the published site, so log in with your real codes (e.g. `ADM001`).

## 7. Other useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Check code quality |

## 8. Pushing changes back to Lovable

Only works with the GitHub option:

```sh
git add .
git commit -m "Describe your change"
git push
```

Lovable picks the changes up automatically. Before starting a new local session, run `git pull` so you have whatever you changed inside Lovable.

## Troubleshooting

- **`npm` not recognised** — Node.js is not installed or the terminal was open before installing it. Close and reopen VS Code.
- **Blank page / "supabase url undefined"** — the `.env` file is missing or misnamed (it must be `.env`, not `env.txt`). Restart `npm run dev` after creating it.
- **Port 8080 already in use** — stop the other program, or run `npm run dev -- --port 5173`.
- **Weird dependency errors** — delete the `node_modules` folder and `package-lock.json`, then run `npm install` again.
