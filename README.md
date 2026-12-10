# ContractFlow

Minimal contract management SaaS — React + Vite + Tailwind, with light/dark mode.

    npm install
    npm run dev       # http://localhost:5173
    npm run build     # static output in dist/

Features: sign up / sign in, dashboard (KPIs, status donut, 6-month activity chart), contracts (search, filter, sort,
paginate, bulk delete, CSV export), create/edit, detail page with renew / terminate / reinstate, counterparties,
categories, renewals & expiry (auto-computed statuses), document upload per contract, ⌘K search, notifications,
settings (theme, profile, workspace, password, JSON backup/import, sample data).

Data is stored in the browser (localStorage + IndexedDB for files); there is no backend. Statuses
"Expiring Soon" / "Expired" are derived from the end date.
