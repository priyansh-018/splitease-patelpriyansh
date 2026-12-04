# SplitEasy - Shared Expense Tracker (MERN)

SplitEasy is a multi-user full-stack MERN expense sharing application built for **Week 3** of the **CodGen Virtual Internship Program**.

Users can register and log in securely with JWT authentication, create their own private groups (2 to 6 members), and track expenses, balances, and smart settlements inside each group.

---

## 📁 Repository Structure

```text
SplitEasy/
├── client/                     # React frontend (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── App.jsx             # Login/Register, Groups list, Expense page
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── server/                     # Express REST API
│   ├── middleware/
│   │   └── auth.js             # JWT Bearer token verification
│   ├── models/
│   │   ├── User.js             # User schema (name, email, hashed password)
│   │   ├── Group.js            # Group schema (name, owner, members[])
│   │   └── Expense.js          # Expense schema (group, description, amount, paidBy, date)
│   ├── routes/
│   │   ├── auth.js             # /api/auth routes
│   │   ├── groups.js           # /api/groups routes
│   │   └── expenses.js         # /api/groups/:id/expenses routes
│   ├── .env.example            # Template for PORT, MONGO_URI, JWT_SECRET
│   ├── index.js                # Express server entry point
│   └── package.json
├── README.md
└── package.json                # Root workspace helper scripts
```

---

## 🔌 API Endpoints

### Authentication
| Method | Endpoint | Description | Login Needed |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Create account `{ name, email, password }`, return `{ token, user }` | No |
| **POST** | `/api/auth/login` | Log in `{ email, password }`, return `{ token, user }` | No |
| **GET** | `/api/auth/me` | Return currently logged-in user | Yes |

### Groups & Expenses (All require `Authorization: Bearer <token>`)
| Method | Endpoint | Description | Login Needed |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/groups` | List only the logged-in user's groups | Yes |
| **POST** | `/api/groups` | Create a group `{ name, members }` (2 to 6 members) | Yes |
| **PUT** | `/api/groups/:id` | Rename a group or add a member (Stretch Goal) | Yes |
| **DELETE** | `/api/groups/:id` | Delete a group and all its expenses | Yes |
| **GET** | `/api/groups/:id/expenses` | List a group's expenses, newest first | Yes |
| **POST** | `/api/groups/:id/expenses` | Add an expense (`paidBy` must be a group member) | Yes |
| **PUT** | `/api/groups/:id/expenses/:expenseId` | Edit an expense in the group | Yes |
| **DELETE** | `/api/groups/:id/expenses/:expenseId` | Delete an expense in the group | Yes |

- Returns `401 Unauthorized` when the Bearer token is missing or invalid.
- Returns `400 Bad Request` for invalid input or duplicate registrations/members.
- Returns `404 Not Found` when a group/expense does not exist or belongs to another user.

---

## 🚀 How to Run Locally

### 1. Configure Server Environment
1. Copy `server/.env.example` to `server/.env`:
   ```bash
   cp server/.env.example server/.env
   ```
2. Update `server/.env` with your MongoDB Atlas URI and JWT secret:
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/spliteasy?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_key
   ```

### 2. Start the Backend Server
```bash
cd server
npm install
npm run dev
```
The server runs on `http://localhost:5000`.

### 3. Start the Frontend Client
In a new terminal window:
```bash
cd client
npm install
npm run dev
```
The client runs on `http://localhost:5173`.
