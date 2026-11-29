# SyllabusTrack

A syllabus coverage tracker with a React frontend, Express REST API, and MongoDB.

## Requirements

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB Atlas connection string

## Start the project

1. Copy `backend/.env.example` to `backend/.env`. Set a MongoDB URI and replace both JWT secrets with long, different random strings. Keep `COOKIE_SECURE=false` for local HTTP development.
2. Install dependencies from the project root:

   ```sh
   npm install
   npm run install:all
   ```

3. Create the first HOD account by temporarily adding `HOD_NAME`, `HOD_EMAIL`, and `HOD_PASSWORD` (8+ characters) to `backend/.env`, then run:

   ```sh
   npm run seed:hod --prefix backend
   ```

   Remove those three seed variables after the account is created. The seed command refuses to overwrite an existing email.

4. Run both applications:

   ```sh
   npm run dev
   ```

   Open `http://localhost:5173`. The API listens on `http://localhost:5000` and provides `GET /api/health`.

For MongoDB Atlas, use the connection string as `MONGODB_URI`; ensure the database user's permissions and Atlas network access allow the connection.

## Deploy to Vercel and Render

The frontend and API deploy separately because Vercel serves the React site while the Express API connects to MongoDB. `frontend/vercel.json` keeps React Router routes working on refresh, and the root `render.yaml` describes a Render web service for the API.

1. In Render, create a **Blueprint** from this GitHub repository and set the requested secrets: `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL`. Use new, long JWT secrets. `CLIENT_URL` is the exact Vercel site origin, for example `https://your-project.vercel.app`. The Render service uses `backend/`, `npm ci`, `npm start`, and `/api/health`.
2. In Vercel, import the same repository as a separate project and set its **Root Directory** to `frontend`. Use the Vite build (`npm run build`) and output directory `dist`. Add `VITE_API_URL` with the Render service URL plus `/api`, for example `https://syllabustrack-api.onrender.com/api`.
3. Deploy both and make sure Render's `CLIENT_URL` matches the final Vercel URL exactly. If that URL changes, update `CLIENT_URL` and redeploy the API.

Both sites must use HTTPS in production. The Render Blueprint sets `COOKIE_SECURE=true`, which enables the cross-site secure refresh cookie needed when the sites have different origins. Set the Atlas network access list to allow the API host to reach MongoDB. Keep the database URL and JWT secrets only in Render environment settings; never put them in Vercel or commit `.env` files. Render's free service may sleep while idle, causing the first API request after a quiet period to take longer.

## Roles and workflow

- **HOD:** first account is created with the seed command. Can create/delete subjects, add/delete topics with unit and planned date, view reports, assign account roles through `PATCH /api/users/:userId/role`, and assign teachers to a subject.
- **Teacher:** role assigned by the HOD; can see assigned subjects, add/edit/delete topics, and mark topic coverage with the actual date. Subject creation is HOD-only.
- **Student:** self-registers, sees subjects and curriculum coverage, and marks topics as revised. Topic coverage is shared from the teacher's actual completion date.
- **Open Resource Library:** search Wikibooks for open textbooks, open the original book online, and save selected books against a subject or one of its topics. Students can remove resources they added; teachers and HODs can curate assigned subjects.

To add a teacher, let them register first (new accounts start as students), promote them to **Teacher** from the HOD **People & roles** page, then assign them to a subject from that subject's page. The Postman collection also includes the role and assignment endpoints.

Registration intentionally creates student accounts only. This prevents a visitor from selecting the HOD role during signup.

## API outline

All protected requests accept `Authorization: Bearer <accessToken>`. Access tokens last 15 minutes. The rotating refresh token is an HTTP-only cookie at `/api/auth` and lasts seven days.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create a student account |
| POST | `/api/auth/login` | Public | Sign in |
| POST | `/api/auth/refresh` | Refresh cookie | Rotate session and issue access token |
| POST | `/api/auth/logout` | Public | Revoke refresh session |
| GET | `/api/auth/me` | Signed in | Current account |
| GET | `/api/subjects` | Signed in | Subject list and aggregate counts |
| POST / DELETE | `/api/subjects[/:id]` | HOD | Manage subjects |
| GET | `/api/subjects/:subjectId/topics` | Signed in | Topics with current student's progress |
| POST / DELETE | `/api/topics[/:id]` | HOD | Manage planned topics |
| PATCH | `/api/topics/:topicId/progress` | Student | `{ "action": "revised" | "reset" }` |
| PATCH | `/api/topics/:topicId/coverage` | Assigned teacher | `{ "action": "covered" | "reset" }` |
| PATCH | `/api/subjects/:id/teachers` | HOD | `{ "teacherId": "..." }` |
| GET | `/api/users?role=teacher` | HOD | List teacher accounts for subject assignment |
| GET | `/api/reports[/:subjectId]` | Signed in | Aggregated syllabus coverage report |
| GET | `/api/library/search?q=biology` | Signed in | Search live Wikibooks open-book catalog |
| GET | `/api/subjects/:subjectId/resources` | Signed in | Saved links for a subject |
| POST | `/api/subjects/:subjectId/resources` | Signed in | Save an approved Wikibooks page, optionally for a topic |
| DELETE | `/api/resources/:id` | Resource owner, assigned teacher, or HOD | Remove a saved link |
| PATCH | `/api/users/:userId/role` | HOD | Assign `student`, `teacher`, or `hod` |

MongoDB schemas validate required fields and lengths. Unique indexes prevent duplicate emails, subject codes per owner, and per-student topic progress. The report uses a MongoDB aggregation pipeline; errors are returned as JSON with appropriate HTTP status codes.

## Postman

Import the API collection in `postman/SyllabusTrack.postman_collection.json`. Set `baseUrl` to `http://localhost:5000/api` locally, or the deployed backend URL plus `/api`; log in to capture an access token and use it on protected requests. In Postman, enable cookie handling so the refresh-token cookie can be sent to `/auth/refresh`.

The collection is provided for the capstone submission; import and run its requests in Postman, then include the exported collection and any required evidence with your submission.

Wikibooks content is collaboratively authored and openly licensed, and its original pages remain the source of truth. See the [Wikibooks welcome page](https://en.wikibooks.org/wiki/Wikibooks:Welcome) and [copyright guide](https://en.wikibooks.org/wiki/Help:Copyrights) for project and attribution details.
