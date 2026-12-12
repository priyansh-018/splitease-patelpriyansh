# SplitEasy - Shared Expense Tracker (MERN)

SplitEasy is a full-stack MERN expense-splitting application built across the **CodGen Virtual Internship Program (MERN Full Stack Track)**.

Users can sign up and log in with JWT authentication, create private groups (2 to 6 members), record shared or custom-split expenses, view real-time balances, and settle debts with minimum transactions.

**Live App (Frontend):** https://spliteasy-azure-sigma.vercel.app/  
*(Add your Render `/api/health` URL here once deployed: `https://<your-render-service>.onrender.com/api/health`)*

> **Note on Free Hosting (Cold Start):** On Render's free tier, the backend server sleeps after 15 minutes of inactivity. The very first request after a break may take up to ~60 seconds while the server wakes up.

---

## 📁 Repository Structure

```text
SplitEasy/
├── client/                     # React frontend (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── App.jsx             # Auth, Groups dashboard, Expense & Settle Up screens
│   │   └── main.jsx
│   ├── .env.example            # Template for VITE_API_URL
│   ├── index.html
│   └── package.json
├── server/                     # Express REST API
│   ├── middleware/
│   │   └── auth.js             # JWT Bearer token verification
│   ├── models/
│   │   ├── User.js             # User schema (name, email, hashed password)
│   │   ├── Group.js            # Group schema (name, owner, members[])
│   │   └── Expense.js          # Expense schema (group, description, amount, paidBy, splitAmong, isSettlement, date)
│   ├── routes/
│   │   ├── auth.js             # /api/auth routes
│   │   ├── groups.js           # /api/groups & /api/groups/:id/settlements routes
│   │   └── expenses.js         # /api/groups/:id/expenses routes
│   ├── utils/
│   │   └── settlements.js      # Pure calculateSettlements(members, expenses) logic
│   ├── tests/
│   │   └── settlements.test.js # Automated Node unit tests for settle-up logic
│   ├── .env.example            # Template for PORT, MONGO_URI, JWT_SECRET, CLIENT_URL
│   ├── index.js                # Express server entry point + CORS
│   └── package.json
├── README.md
├── vercel.json                 # Vercel build & SPA rewrite config
└── package.json                # Root workspace helper scripts
```

---

## 🔌 API Endpoints

### Health & Authentication
| Method | Endpoint | Description | Login Needed |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/health` | Server and MongoDB connection status | No |
| **POST** | `/api/auth/register` | Create account `{ name, email, password }`, return `{ token, user }` | No |
| **POST** | `/api/auth/login` | Log in `{ email, password }`, return `{ token, user }` | No |
| **GET** | `/api/auth/me` | Return currently logged-in user | Yes |

### Groups, Expenses & Settlements (Require `Authorization: Bearer <token>`)
| Method | Endpoint | Description | Login Needed |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/groups` | List only the logged-in user's groups | Yes |
| **POST** | `/api/groups` | Create a group `{ name, members }` (2 to 6 members) | Yes |
| **PUT** | `/api/groups/:id` | Rename a group or add a member | Yes |
| **DELETE** | `/api/groups/:id` | Delete a group and all its expenses | Yes |
| **GET** | `/api/groups/:id/expenses` | List a group's expenses, newest first | Yes |
| **POST** | `/api/groups/:id/expenses` | Add an expense (`paidBy` must be a member; optional `splitAmong`) | Yes |
| **PUT** | `/api/groups/:id/expenses/:expenseId` | Edit an expense in the group | Yes |
| **DELETE** | `/api/groups/:id/expenses/:expenseId` | Delete an expense in the group | Yes |
| **GET** | `/api/groups/:id/settlements` | Return `{ total, sharePerPerson, balances, payments }` | Yes |
| **POST** | `/api/groups/:id/settlements/pay` | Record a settlement payment (`Mark as paid`) | Yes |

---

## 🚀 How to Run Locally

### 1. Configure Environment Variables
- **Server (`server/.env`):** Copy `server/.env.example` to `server/.env` and set:
  ```env
  PORT=5000
  MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/spliteasy?retryWrites=true&w=majority
  JWT_SECRET=your_super_secret_key
  CLIENT_URL=http://localhost:5173
  ```
- **Client (`client/.env`):** Optional locally (defaults to `http://localhost:5000/api`). See `client/.env.example`.

### 2. Run Backend Tests
```bash
cd server
npm install
npm test
```

### 3. Start Backend & Frontend
In Terminal 1 (Server):
```bash
cd server
npm run dev
```
In Terminal 2 (Client):
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## ☁️ Production Deployment (Render + Vercel)

1. **Database (MongoDB Atlas):** Allow network access from anywhere (`0.0.0.0/0`) so Render can connect.
2. **Backend (Render):**
   - Create a Web Service from this repo with **Root Directory**: `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:** `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your Vercel URL without trailing slash).
3. **Frontend (Vercel):**
   - Deploy from this repo (configured via `vercel.json` for `client/`).
   - Add **`VITE_API_URL`** set to `https://<your-render-service>.onrender.com/api`, then redeploy.

---

## 📸 Screenshots
*(Add screenshots of your Login screen, Groups list, and Settle Up page here before final submission.)*
