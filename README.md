# Hostel Management System

A full-stack MERN project: **MongoDB + Express + React (Vite) + Node.js**, with JWT login and two roles.

| Role | Can do |
|------|--------|
| **Admin (warden)** | Live dashboard with charts, create student accounts (with photo + ID + room), verify IDs, room map, allocate / vacate rooms, answer complaints, raise and record fees, post notices, export students to CSV |
| **Student** | 3-step sign-up with photo and ID upload, resident ID card (printable, with QR), see own room, file and track complaints, view and pay fees, read notices, edit profile, light / dark mode |
| **Visitor (no login)** | Public landing page with live, animated counts of free beds, students and rooms |

### What's new in v2

- **Landing page** (`/`) with a live bed map: one square per bed, filled when taken. Numbers come from `GET /api/public/stats` (totals only, no personal data) and refresh every 30 seconds.
- **Photo + ID uploads** (sign-up, profile, admin). Photos are public image files. ID scans are **private**: only the owner and admins can open them (`GET /api/files/id/:userId`, needs the login token). Only the **last 4 characters of the ID number** are stored. Files are checked by their real content, not just the extension, limited to 5 MB, and cleaned up when a sign-up fails or an account is deleted.
- **Hostel ID** generated automatically (`HST-2026-0001`, ...) and shown on a printable resident card.
- **Admin "New student account" page**: creates the login, hostel ID, photo, ID proof and (optionally) a bed in one step. If you leave the password empty a random one is generated and shown once.
- **ID verification**: admin opens the scan, marks it verified; re-uploading resets it.
- **Animated dashboard**: counting numbers, occupancy ring, per-block bars, six-month fee chart, complaints by category, ID check queue, newest students.
- **Room map** view next to the table view, light / dark theme, skeleton loading, CSV export.
- **Hardening**: `helmet` security headers, rate limits on every route (stricter on login/register), response compression, `GET /api/health`.

Everything the user types (email, password, profile, complaints, payments...) is saved in MongoDB. Passwords are stored **hashed** (bcrypt), never as plain text.

---

## Folder structure

```
hostel-management-system/
├── backend/
│   ├── config/db.js            MongoDB connection
│   ├── models/                 User, Room, Allocation, Complaint, Payment, Notice, Counter
│   ├── controllers/            business logic for each feature
│   ├── utils/upload.js         photo / ID upload rules (multer + content check)
│   ├── uploads/                saved photos (public) and ID scans (private)
│   ├── routes/index.js         all API routes + who may call them
│   ├── middleware/             auth (JWT + roles), error handling
│   ├── test/api.test.js        end-to-end API test (npm test)
│   ├── seed.js                 creates admin + sample rooms/students
│   ├── app.js / server.js
│   └── .env.example
├── frontend/                   React app (Vite)
│   └── src/ pages/admin, pages/student, components, context, api.js
├── postman/HostelManagementSystem.postman_collection.json
└── README.md
```

---

## 1. Prerequisites

- **Node.js 18+** (check with `node -v`)
- **MongoDB**: pick one
  - **MongoDB Atlas** (free cloud database), or
  - **MongoDB Community Server** installed locally (+ MongoDB Compass to view data)

## 2. Backend setup

```powershell
cd backend
npm install
copy .env.example .env        # (Mac/Linux: cp .env.example .env)
```

Open `backend/.env` and set `MONGO_URI`:

- **Local MongoDB:** `mongodb://127.0.0.1:27017/hostel_management` (already the default)
- **Atlas:** `mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/hostel_management?retryWrites=true&w=majority`
  - In Atlas: **Database Access** > create a user, **Network Access** > add your IP.
  - If your password contains special characters (`@ # /`), URL-encode them.

Also change `JWT_SECRET` to any long random string. Then:

```powershell
npm run seed      # creates the admin account + sample rooms, students, notice
npm run dev       # starts the API on http://localhost:5000  (npm start for production)
```

You should see `MongoDB connected` and `Server running on http://localhost:5000`.

**Seeded logins**

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@hostel.com` | `Admin@123` |
| Student | `arun@student.com` | `Student@123` (14 sample students, 10 already in rooms) |

(Admin email/password come from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`. New sign-ups through the website are always **students**; the only way to create an admin is the seed script.)

### Connecting to your MongoDB Atlas cluster (step by step)

1. Atlas > **Database Access** > *Add New Database User* > username + password, role *Read and write to any database*.
2. Atlas > **Network Access** > *Add IP Address* > *Add Current IP Address* (for a hosted backend, e.g. Render, use `0.0.0.0/0`).
3. Atlas > your cluster > **Connect** > **Drivers** > copy the `mongodb+srv://...` string.
4. Paste it into `backend/.env` as `MONGO_URI`, put the database name before the `?` and your real password in place of `<password>`:
   `MONGO_URI=mongodb+srv://myuser:MyPass123@your-cluster.xxxxx.mongodb.net/hostel_management?retryWrites=true&w=majority`
5. `npm run seed` then `npm run dev`. The console prints `MongoDB Atlas connected: ...`. If it doesn't, the error now ends with a **Hint:** that names the likely cause (wrong password, IP not allowed, wrong host).
6. Open `http://localhost:5000/api/health`: it should say `"database": "connected"`.

Check the data in Atlas > **Browse Collections** > `hostel_management` > `users` (each student has `studentId`, `photo`, `idDocument.numberMasked`).

## 3. Frontend setup

In a second terminal:

```powershell
cd frontend
npm install
npm run dev       # http://localhost:5173
```

During development Vite forwards `/api` requests to the backend on port 5000, so there is nothing else to configure. If your backend runs on a different port, set `VITE_PROXY_TARGET` (e.g. `VITE_PROXY_TARGET=http://localhost:3000 npm run dev`).

For a production build: `npm run build`, and set `VITE_API_URL` to your deployed API URL first (see `frontend/.env.example`).

## 4. See the data in MongoDB

After someone registers or logs in, the records appear in the `hostel_management` database:

| Collection | Holds |
|-----------|-------|
| `users` | admins and students (password hash, room reference) |
| `rooms` | rooms, capacity, rent, occupants |
| `allocations` | history of who stayed in which room |
| `complaints`, `payments`, `notices` | exactly what the names say |

- **Atlas:** your cluster > **Browse Collections**
- **Local:** open **MongoDB Compass**, connect to `mongodb://127.0.0.1:27017`
- **VS Code:** install the *MongoDB for VS Code* extension and connect with the same string

## 5. Postman

1. Postman > **Import** > `postman/HostelManagementSystem.postman_collection.json`
2. Make sure the backend is running and `npm run seed` has been run.
3. Right-click the collection > **Run collection**. The 53 requests run in order; test scripts automatically save tokens and IDs into collection variables (`adminToken`, `studentToken`, `roomId`, ...).
4. Change the `baseUrl` collection variable if your API is not on `http://localhost:5000/api`.

The folder **10. Uploads, IDs & public stats** has the file requests. In *Body > form-data*, click **Select Files** on the `photo` / `idFile` rows before sending (Postman cannot ship file paths inside a collection). Requests that need a file you didn't pick will answer `400`, which is the correct API behaviour.

For manual testing: send `POST /api/auth/login`, copy the `token`, then add the header `Authorization: Bearer <token>` (or use the **Auth > Bearer Token** tab).

## 6. API reference

Base URL: `http://localhost:5000/api`. "Any" = any logged-in user.

| Method | Endpoint | Who | Purpose |
|-------:|----------|-----|---------|
| POST | `/auth/login` | public | Login, returns JWT |
| GET | `/public/stats` | public | Free beds, students, rooms by type (totals only) |
| GET | `/health` | public | API + database status |
| POST | `/auth/register` | public | Student sign-up. JSON, or `multipart/form-data` with `photo`, `idFile`, `idType`, `idNumber` |
| PUT | `/auth/me/photo` | any | Upload own photo (`photo`) |
| DELETE | `/auth/me/photo` | any | Remove own photo |
| PUT | `/auth/me/id-document` | any | Upload ID proof (`idFile`, `idType`, `idNumber`) |
| GET | `/files/id/:userId` | owner / admin | Open the private ID scan |
| GET / PUT | `/auth/me` | any | View / update own profile |
| PUT | `/auth/change-password` | any | Change password |
| GET | `/dashboard/stats` | admin | Totals, occupancy, fees, complaints |
| GET | `/rooms` (`?block=&type=&status=&q=`) | any | List rooms (`status`: available, vacant, partial, full) |
| GET | `/rooms/:id` | any | One room with occupants |
| POST / PUT / DELETE | `/rooms`, `/rooms/:id` | admin | Create / edit / delete (empty rooms only) |
| GET / POST | `/students` (`?q=&allocated=&idStatus=verified\|pending\|missing`) | admin | List / create students. POST accepts multipart (`photo`, `idFile`) and optional `roomId`; without `password` a random one is returned once as `temporaryPassword` |
| PUT / DELETE | `/students/:id/photo` | admin | Replace / remove a student's photo |
| PUT | `/students/:id/id-document` | admin | Upload an ID scan for a student |
| PUT | `/students/:id/verify-id` `{verified}` | admin | Mark the ID verified / not verified |
| GET / PUT / DELETE | `/students/:id` | admin | View / edit / delete (frees the bed) |
| POST | `/allocations` `{studentId, roomId}` | admin | Allocate a bed |
| PUT | `/allocations/:id/vacate` | admin | Vacate a bed |
| GET | `/allocations` (`?status=active`) | admin | All allocations |
| GET | `/allocations/my` | student | Own room history |
| POST | `/complaints` | student | File a complaint |
| GET | `/complaints` (`?status=`) | any | Admin: all. Student: own |
| PUT | `/complaints/:id` | admin | Set status + response |
| DELETE | `/complaints/:id` | any | Admin: any. Student: own open complaint |
| POST | `/payments` | admin | Raise a fee for one student |
| POST | `/payments/bulk` `{month}` | admin | Raise room rent for every allocated student |
| GET | `/payments` (`?status=&month=`) | any | Admin: all. Student: own |
| PUT | `/payments/:id/pay` | any | Record payment (student: own only), issues receipt no. |
| DELETE | `/payments/:id` | admin | Delete fee record |
| GET | `/notices` | any | Read notices |
| POST / DELETE | `/notices`, `/notices/:id` | admin | Post / delete |

Errors are JSON: `{ "message": "..." }` with sensible status codes (400 validation, 401 not logged in, 403 wrong role, 404, 409 duplicate).

## 7. Tests

```powershell
cd backend
npm test
```

Runs 86 end-to-end checks (auth, roles, room allocation, complaints, payments, notices, dashboard, photo/ID uploads, file-type and size rejection, private ID access, verification flow, auto student IDs, plus a "two students grab the last bed at the same instant" check). It uses a **separate** database, `hostel_test` (override with `TEST_MONGO_URI`), and **wipes it first**, so it never touches your real data.

The simultaneous-allocation check relies on MongoDB's guarantee that a single-document update is atomic. It was written for real MongoDB (local or Atlas). Some MongoDB-compatible look-alikes do not give that guarantee; if you ever run the tests against one, use `SKIP_RACE_TEST=1 npm test` to skip that one check.

## 8. Design notes

- **Roles & security:** JWT bearer tokens; `protect` verifies the token, `authorize("admin")` guards admin routes. Passwords hashed with bcrypt (10 rounds) and excluded from queries by default.
- **No double-booking:** a bed is claimed with one atomic MongoDB update, so two simultaneous allocations can't both take the last bed.
- **Fees:** one fee per student / month / description (unique index), so "raise fees for all" is safe to run twice.
- **Payments are simulated:** "Pay now" only records the payment and a receipt number. To take real money, integrate a gateway such as Razorpay inside `paymentController.markPaid`.

## 9. Going live

- **Uploads folder:** photos and ID scans are saved in `backend/uploads/`. Hosts such as Render or Railway wipe the disk on every deploy unless you attach a persistent disk. For a real deployment, either mount a disk at `backend/uploads` or move the files to cloud storage (Cloudinary / S3) inside `utils/upload.js`.
- Set a long random `JWT_SECRET`, `CLIENT_URL` to your frontend address, and change the seeded admin password.
- Build the frontend with `VITE_API_URL=https://your-api.example.com/api npm run build`.

## 10. Ideas to extend

Room-change requests, visitor log, mess menu and attendance, e-mail/SMS reminders for pending fees, PDF receipts, Razorpay for real payments.
