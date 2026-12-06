# CampusVoice frontend

React, React Router, Tailwind CSS, Axios and Recharts. The root [setup guide](../documentation/SETUP_AND_EXECUTION.md) covers the API, SQLite database, and demo accounts.

From this directory, run `npm ci`, then `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`. Vite proxies `/api` to the local backend at `127.0.0.1:8000`. Run `npm run lint` and `npm run build` to verify the frontend. The [verification guide](../documentation/TESTING_AND_VERIFICATION.md) includes the optional Chrome smoke suite.
