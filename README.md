# Family Welfare Fund — Admin Panel

Professional React.js admin panel for a Family Welfare Fund system, backed by a Google Apps Script Web App + Google Sheets.

## Tech Stack
- React.js (CRA)
- Tailwind CSS
- React Router v6
- Axios
- html2canvas (image download)
- jsPDF (PDF download)
- react-hot-toast, react-icons

## Pages
1. Login
2. Dashboard
3. Members
4. Add Member
5. Add Payment
6. Receipt Preview (with download / print / WhatsApp share)
7. Expenses
8. Reports

## Setup
```bash
cd adminpanel
npm install
npm start
```

App runs on `http://localhost:3000`.

## Configure backend

Open `src/api/api.js` and set your deployed Google Apps Script Web App URL:

```js
export const API_URL = "YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL";
```

## Folder Structure
```
adminpanel/
├── public/
│   └── index.html
├── src/
│   ├── api/
│   │   └── api.js
│   ├── components/
│   │   ├── Layout.js
│   │   ├── Navbar.js
│   │   ├── ProtectedRoute.js
│   │   ├── Sidebar.js
│   │   └── StatCard.js
│   ├── context/
│   │   └── AuthContext.js
│   ├── pages/
│   │   ├── AddMember.js
│   │   ├── AddPayment.js
│   │   ├── Dashboard.js
│   │   ├── Expenses.js
│   │   ├── Login.js
│   │   ├── Members.js
│   │   ├── Receipt.js
│   │   └── Reports.js
│   ├── utils/
│   │   └── format.js
│   ├── App.js
│   ├── index.css
│   └── index.js
├── package.json
├── postcss.config.js
└── tailwind.config.js
```

## API Contract

All requests are POST with JSON body. The Apps Script reads `e.postData.contents` and switches on `action`.

| Action        | Body                                  | Response                                    |
|---------------|---------------------------------------|---------------------------------------------|
| login         | `{username, password}`                | `{success, user:{name,role}, message?}`     |
| getDashboard  | `{}`                                  | `{success, data:{totalMembers,...,recentPayments}}` |
| addMember     | `{member:{...}}`                      | `{success, message?}`                       |
| getMembers    | `{}`                                  | `{success, data:[...]}`                     |
| addPayment    | `{payment:{...}}`                     | `{success, message?}`                       |
| getPayments   | `{}`                                  | `{success, data:[...]}`                     |
| addExpense    | `{expense:{...}}`                     | `{success, message?}`                       |
| getExpenses   | `{}`                                  | `{success, data:[...]}`                     |

## Google Apps Script (backend template)

Create a new Apps Script project bound to a Google Sheet with tabs:
`Users`, `Members`, `Payments`, `Expenses`. Paste the script in `apps-script.gs` (see file in this repo) and deploy as Web App (Anyone with the link, execute as: Me). Copy the URL into `API_URL`.

## Deploy
```bash
npm run build
```
Deploy `build/` to Vercel, Netlify, or Firebase Hosting.
