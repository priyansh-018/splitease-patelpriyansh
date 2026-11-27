# SplitEasy - Shared Expense Tracker (MERN)

SplitEasy is a full-stack MERN expense sharing application built for **Week 2** of the **CodGen Virtual Internship Program**.

The application consists of a **React + Vite + Tailwind CSS** frontend in `client/` and an **Express + MongoDB Atlas + Mongoose** REST API in `server/`.

---

## 📁 Repository Structure

```text
SplitEasy/
├── client/                 # React frontend (Vite + Tailwind CSS)
│   ├── src/
│   │   ├── App.jsx         # Connected to backend API
│   │   └── main.jsx
│   ├── index.html
│   └── package.json
├── server/                 # Express REST API
│   ├── models/
│   │   ├── Person.js       # Person schema (name)
│   │   └── Expense.js      # Expense schema (description, amount, paidBy, date)
│   ├── routes/
│   │   ├── people.js       # /api/people routes
│   │   └── expenses.js     # /api/expenses routes
│   ├── .env.example        # Template for environment variables
│   ├── index.js            # Express server entry point
│   └── package.json
├── README.md
└── package.json            # Root workspace helper scripts
```

---

## 🔌 API Endpoints Built

| Method | Endpoint | Description | Status Code |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/people` | List all people | `200` |
| **POST** | `/api/people` | Add a person `{ name }` (rejects duplicates) | `201` |
| **DELETE** | `/api/people/:id` | Remove person and their associated expenses | `200` |
| **GET** | `/api/expenses` | List all expenses, newest first | `200` |
| **POST** | `/api/expenses` | Add an expense `{ description, amount, paidBy }` | `201` |
| **PUT** | `/api/expenses/:id` | Edit an expense (Stretch Goal) | `200` |
| **DELETE** | `/api/expenses/:id` | Delete an expense | `200` |

### Input Validation
- Returns `400 Bad Request` if:
  - Description is missing or empty.
  - Amount is missing or $\le 0$.
  - Person (`paidBy`) does not exist in the registered people collection.
  - Duplicate person name is submitted.
- Returns `404 Not Found` if an ID does not exist.

---

## 🚀 How to Run Locally

### 1. Configure Server Environment
1. Navigate to the `server/` directory:
   ```bash
   cd server
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open `server/.env` and replace `MONGO_URI` with your **MongoDB Atlas connection string**:
   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/spliteasy?retryWrites=true&w=majority
   ```

### 2. Start the Backend Server
```bash
cd server
npm install
npm run dev
```
The server will start on `http://localhost:5000`.

### 3. Start the Frontend Client
In a new terminal window:
```bash
cd client
npm install
npm run dev
```
The client will start on `http://localhost:5173`.

---

## ✨ Features (Week 2 Completed)
- **Database Persistence:** All members and expenses are stored in MongoDB Atlas and survive page refreshes.
- **Cascading Deletes:** Deleting a person automatically removes all expenses associated with them.
- **Live Settlements:** "Who pays whom" algorithm minimizes debt transactions among group members.
- **Expense Editing (Stretch Goal):** Inline edit button that invokes `PUT /api/expenses/:id`.
- **Date Tracking (Stretch Goal):** Expenses are stored with dates and sorted newest first.
- **Graceful Fallbacks:** Shows clear offline warnings and loading indicators if the backend server is unreachable.
