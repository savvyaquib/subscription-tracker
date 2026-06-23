# SubTrack — Subscription Tracker

A full-stack Node.js/Express web application for tracking subscriptions. Dark orange/black premium design.

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables

Copy `.env.example` to `.env.development.local` and fill in your values:

```bash
cp .env.example .env.development.local
```

**Required fields:**
```env
PORT=5500
SERVER_URL="http://localhost:5500"
NODE_ENV="development"

DB_URI="mongodb+srv://USER:PASS@cluster.mongodb.net/subtrack?retryWrites=true&w=majority"

JWT_SECRET="your_very_long_random_secret_here"
JWT_EXPIRES_IN="7d"
```

### 3. Start the server

**Development (with auto-reload):**
```bash
npm run dev
```

**Production:**
```bash
npm start
```

### 4. Open in browser
Visit: **http://localhost:5500**

---

## 📁 Project Structure

```
subtrack/
├── app.js                          # Main Express server
├── package.json
├── .env.example                    # Environment template
│
├── public/                         # Static frontend assets
│   ├── index.html                  # Single-page application
│   ├── css/
│   │   └── style.css              # Dark orange/black theme
│   └── js/
│       └── app.js                 # Frontend logic (vanilla JS)
│
├── config/
│   ├── env.js                     # Environment variable exports
│   └── upstash.js                 # Upstash workflow client (optional)
│
├── database/
│   └── mongodb.js                 # MongoDB connection
│
├── models/
│   ├── user.model.js              # User schema
│   └── subscription.model.js     # Subscription schema
│
├── controllers/
│   ├── auth.controller.js         # Sign up / sign in / sign out
│   ├── user.controller.js         # Get / update user
│   └── subscription.controller.js # Full CRUD + cancel
│
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   └── subscription.routes.js
│
└── middlewares/
    ├── auth.middleware.js          # JWT verification
    └── error.middleware.js        # Global error handler
```

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Auth | Body |
|--------|----------|------|------|
| POST | `/api/v1/auth/sign-up` | No | `{ name, email, password }` |
| POST | `/api/v1/auth/sign-in` | No | `{ email, password }` |
| POST | `/api/v1/auth/sign-out` | No | — |

### Users
| Method | Endpoint | Auth | Body |
|--------|----------|------|------|
| GET | `/api/v1/users/:id` | Yes | — |
| PUT | `/api/v1/users/:id` | Yes | `{ name?, email? }` |

### Subscriptions
| Method | Endpoint | Auth | Body |
|--------|----------|------|------|
| POST | `/api/v1/subscriptions` | Yes | See below |
| GET | `/api/v1/subscriptions/user/:id` | Yes | — |
| GET | `/api/v1/subscriptions/:id` | Yes | — |
| PUT | `/api/v1/subscriptions/:id` | Yes | Partial update |
| PUT | `/api/v1/subscriptions/:id/cancel` | Yes | — |
| DELETE | `/api/v1/subscriptions/:id` | Yes | — |

**Subscription body fields:**
```json
{
  "name": "Netflix Premium",
  "price": 15.99,
  "currency": "USD",
  "frequency": "monthly",
  "category": "entertainment",
  "paymentMethod": "Credit Card",
  "startDate": "2025-01-01"
}
```

**Enum values:**
- `currency`: `USD` | `EUR` | `GBP`
- `frequency`: `daily` | `weekly` | `monthly` | `yearly`
- `category`: `sports` | `news` | `entertainment` | `lifestyle` | `technology` | `finance` | `politics` | `other`
- `status`: `active` | `cancelled` | `expired` (auto-set)

---

## ✨ Features

- **Auth** — JWT sign up, sign in, sign out with HttpOnly cookie
- **Subscriptions** — Create, view, cancel, delete
- **Analytics** — Monthly/yearly cost, spend by category, upcoming renewals
- **Profile** — Update name and email
- **Filters** — By status (active/cancelled/expired) and category
- **Responsive** — Works on mobile with bottom nav bar
- **Dark theme** — Premium black/orange design

---

## 🔧 Optional Features

### Email Reminders (Upstash Workflow)
Set `QSTASH_URL`, `QSTASH_TOKEN`, and `EMAIL_PASSWORD` in your `.env` to enable automated renewal reminder emails via Upstash Workflow.

### Rate Limiting / Bot Protection (Arcjet)
Set `ARCJET_KEY` and set `ARCJET_ENV="production"` to enable Arcjet security rules. Leave blank to disable (recommended for local dev).

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js (ESM)
- **Database**: MongoDB + Mongoose
- **Auth**: JWT + bcryptjs
- **Frontend**: Vanilla HTML/CSS/JS (no build step needed)
- **Fonts**: Syne (display) + Plus Jakarta Sans (body)
