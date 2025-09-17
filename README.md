# Test Automation UI (Frontend-only)

This is a frontend-only Angular project that provides:
- Upload page with Excel/CSV parsing (uses `xlsx`)
- Execution page (mock execution using parsed steps)
- Report page with summary cards and details table

## Run locally

1. Ensure Node.js (>=18) and npm are installed.
2. Unzip the project and open terminal in project folder.
3. Install dependencies:

```bash
npm install
```

4. Run the development server:

```bash
npm start
# or
ng serve
```

5. Open http://localhost:4200

Notes:
- Export buttons for PDF/Excel are demo-only; JSON export will download the report json.
- This is frontend-only (no backend). Execution is simulated on the client.
