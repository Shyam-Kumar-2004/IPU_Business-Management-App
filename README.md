# Idiyappam Parambariya Unavagam · Business Register

A modern, responsive, offline-first multi-branch restaurant business register built with React and Vite.

## Features
- **Owner PIN Lock**: Quick numeric keypad & keyboard unlock (default PIN: `1234`, changeable in Settings).
- **Dashboard**: Daily and monthly KPIs, live branch collection status, and interactive SVG charts.
- **Daily Stock & Sales Register**: Automatic opening stock carry-over from previous closing, `+/-` steppers, live stock validation, and Cash/UPI/Other collection balancing.
- **Branch & Common Expenses**: Category tracking, quick-fill chips, duplicate entry prevention, inline editing, and COGS vs. stock purchase separation.
- **Daily Closing & P&L**: Consolidated multi-branch Profit & Loss, Print/PDF support, and CSV export.
- **Annual & Monthly Reports**: Year-over-Year comparison, branch-wise performance, and top/lowest-selling items.
- **Backup & Restore**: JSON file export/import, text backup, branch renaming, and Light/Dark/System theme.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & GitHub Pages Deployment
This repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) configured for GitHub Pages:
1. Push to the `main` branch of `https://github.com/Shyam-Kumar-2004/IPU_Business-Management-App.git`.
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The site will automatically build and deploy to `https://shyam-kumar-2004.github.io/IPU_Business-Management-App/`.
