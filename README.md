# Cadence

**Meet better. Work closer.**

Cadence is a real-time collaborative meeting platform built with React, Node.js, Express, Socket.IO, WebRTC, and MongoDB. It brings video meetings, screen sharing, real-time chat, participant admission, and a collaborative whiteboard into one application.

**Live application:** https://cadence-meet.onrender.com

---

## Features

### Video Meetings
- Real-time audio and video communication using WebRTC.
- Peer-to-peer connections between meeting participants.
- Camera and microphone controls.
- Screen sharing.
- Meeting rooms accessible through unique meeting links.

### Meeting Management
- Host-controlled waiting room.
- Participants request admission before joining a meeting.
- Hosts can admit or reject waiting participants.
- The host can end the meeting for everyone.
- Participants are notified when someone leaves or the meeting ends.

### Real-Time Collaboration
- In-meeting chat with messages synchronized across participants.
- Collaborative whiteboard powered by Excalidraw.
- Shared whiteboard visibility and synchronized drawing updates.
- Active whiteboard editor presence.
- Previously shared room chat and whiteboard state are sent to newly admitted participants while the room remains active.

### Authentication and User Accounts
- User registration and login.
- Password hashing using bcrypt.
- Database-backed authentication tokens.
- Session restoration across page reloads.
- Automatic session expiry after 48 hours.
- Logout and meeting history.

### User Experience
- Responsive interface.
- Cadence branding and custom visual theme.
- Landing page, authentication, dashboard, and meeting history views.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 7, React Router 7 |
| UI | Material UI, Emotion, CSS Modules |
| Real-Time Communication | Socket.IO, WebRTC |
| Collaborative Whiteboard | Excalidraw |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | bcrypt, Node.js Crypto |
| HTTP Client | Axios |
| Icons | Lucide |
| Deployment | Render |

---

## Architecture

Cadence uses a React frontend and an Express backend. Socket.IO handles real-time coordination, while WebRTC manages peer-to-peer audio and video communication.

### System Overview

- **Frontend:** React and Vite provide the user interface.
- **REST API:** Express handles authentication, profiles, and meeting history.
- **Database:** MongoDB Atlas stores user accounts, session tokens, and meeting history.
- **Socket.IO:** Coordinates meeting rooms, participant admission, signaling, chat, and whiteboard synchronization.
- **WebRTC:** Establishes peer-to-peer media connections between participants.

### WebRTC Communication

- `RTCPeerConnection` manages peer connections.
- SDP is used to exchange session descriptions.
- ICE candidates help establish network connectivity.
- Google STUN is configured for connection discovery.
- `getUserMedia()` accesses the camera and microphone.
- `getDisplayMedia()` captures the screen for screen sharing.

Cadence currently uses a mesh topology. With N participants, the maximum number of peer connections is:

\[
\frac{N(N-1)}{2}
\]

This approach is suitable for smaller meetings but becomes resource-intensive as the number of participants increases.

### Collaborative Whiteboard

The meeting whiteboard is powered by Excalidraw.

Whiteboard updates are synchronized through Socket.IO. The backend merges updates using element IDs, version numbers, and version nonces, while retaining deletion tombstones to help clients converge on the latest scene.

---

## Project Structure

The repository is organized into two main applications:

- `backend/` — Express server, REST API, database models, and Socket.IO room management.
- `frontend/` — React application, pages, components, authentication context, and styles.

Key backend files:

- `backend/src/app.js` — Server initialization, database connection, API mounting, and static frontend serving.
- `backend/src/controllers/user.controller.js` — Registration, login, profile, logout, and meeting history.
- `backend/src/controllers/socketManager.js` — Meeting rooms, participant admission, WebRTC signaling, chat, and whiteboard synchronization.
- `backend/src/models/user.model.js` — User and session data.
- `backend/src/models/meeting.model.js` — Meeting history records.
- `backend/src/routes/users.routes.js` — User API routes.

Key frontend directories:

- `frontend/src/components/` — Reusable UI and collaboration components.
- `frontend/src/contexts/` — Authentication state management.
- `frontend/src/pages/` — Landing, authentication, dashboard, meeting, and history pages.
- `frontend/src/styles/` — Application and component styling.
- `frontend/src/utils/` — Shared utilities and route protection.

---
## Getting Started

### Prerequisites

Make sure you have:

- Node.js 22 or a compatible modern version.
- npm.
- A MongoDB Atlas account and database cluster.
- A modern browser with camera and microphone support.

### 1. Clone the Repository

    git clone https://github.com/himanshu10667/Cadence.git
    cd Cadence

### 2. Configure Environment Variables

Create a `.env` file in the project root directory:

    DB_USER=your_mongodb_username
    DB_PASSWORD=your_mongodb_password
    DB_CLUSTER=your_cluster_hostname
    DB_NAME=meetflow

Replace the values with your MongoDB Atlas credentials.

The cluster hostname may look like:

    cluster0.xxxxx.mongodb.net

The application constructs the MongoDB connection URI using these variables.

**Important:** Never commit your `.env` file or expose your database credentials.

### 3. Install Dependencies

Install backend dependencies:

    npm install --prefix backend

Install frontend dependencies:

    npm install --prefix frontend

### 4. Start the Backend

    npm run dev --prefix backend

The backend starts on port `8080` by default.

### 5. Start the Frontend

Open another terminal in the project root:

    npm run dev --prefix frontend

Vite starts the frontend, normally at:

    http://localhost:5173

The development frontend connects to the backend on port `8080`.

### Local Network Testing

The frontend development configuration uses the browser's hostname to connect to the backend on port `8080`.

To test from another device, ensure both devices are on a reachable network and the required ports are accessible.

Camera and microphone access generally require HTTPS or localhost. Use a secure development setup when testing from another device if your browser blocks media permissions.

Open the Vite URL in your browser and register an account to get started.

---
## REST API

All user-related endpoints are served under:

    /api/v1/users

| Method | Endpoint | Description |
|---|---|---|
| POST | `/register` | Register a new user account. |
| POST | `/login` | Authenticate a user and create a session. |
| GET | `/profile` | Retrieve the authenticated user's profile. |
| POST | `/logout` | Invalidate the current session. |
| POST | `/add_to_activity` | Add a meeting to the user's history. |
| GET | `/get_all_activity` | Retrieve the user's meeting history. |

### Authentication

Cadence uses database-backed session tokens rather than JWT.

- Passwords are hashed using bcrypt before storage.
- Successful registration and login generate a random session token.
- Authenticated requests use the `Authorization: Bearer <token>` header where applicable.
- Sessions expire after 48 hours.
- The frontend stores the token in local storage and validates it through the profile endpoint when the application starts.

---
## Database Models

Cadence uses MongoDB with Mongoose schemas for user accounts and meeting history.

### User Collection

| Field | Type | Description |
|---|---|---|
| `name` | String | User's display name. |
| `username` | String | Unique username used for login. |
| `password` | String | bcrypt password hash. |
| `token` | String | Database-backed session token. |
| `expiresAt` | Date | Session expiration timestamp. |

### Meeting Collection

| Field | Type | Description |
|---|---|---|
| `user_id` | String | Username associated with the meeting. |
| `meetingCode` | String | Required meeting room identifier. |
| `date` | Date | Meeting activity timestamp; defaults to the current date and time. |

---

## API Request Examples

The following examples use the local development server.

### Register

**POST** `/api/v1/users/register`

Request body:

    {
      "name": "Alex",
      "username": "alex",
      "password": "your-password"
    }

A successful registration returns a session token.

### Login

**POST** `/api/v1/users/login`

Request body:

    {
      "username": "alex",
      "password": "your-password"
    }

A successful login returns a new session token.

### Get Profile

**GET** `/api/v1/users/profile`

Request header:

    Authorization: Bearer <token>

Returns the authenticated user's name and username.

### Add Meeting to History

**POST** `/api/v1/users/add_to_activity`

Request body:

    {
      "token": "<token>",
      "meeting_code": "meeting-room-id"
    }

### Get Meeting History

**GET** `/api/v1/users/get_all_activity?token=<token>`

Returns the authenticated user's meeting history.

### Logout

**POST** `/api/v1/users/logout`

Request header:

    Authorization: Bearer <token>

Invalidates the current session.

---

## Socket.IO Events

Socket.IO provides real-time communication between the backend and participants in a meeting room.

### Client-to-Server Events

| Event | Purpose |
|---|---|
| `join-call` | Request to join a meeting room. |
| `admit-participant` | Allow a waiting participant to enter the meeting. |
| `reject-participant` | Reject a waiting participant. |
| `signal` | Exchange WebRTC signaling data between participants. |
| `chat-message` | Send a chat message to the room. |
| `screen-share-stopped` | Notify the room that screen sharing has stopped. |
| `whiteboard-toggle` | Change whiteboard visibility. |
| `whiteboard-update` | Send whiteboard scene updates. |
| `whiteboard-editing` | Update active whiteboard editor presence. |

### Server-to-Client Events

| Event | Purpose |
|---|---|
| `waiting` | Notify a participant that they are waiting for admission. |
| `join-request` | Notify the host about a participant requesting admission. |
| `admitted` | Confirm that a participant has been admitted. |
| `join-rejected` | Notify a participant that their request was rejected. |
| `join-request-cancelled` | Notify the host that a waiting participant has left. |
| `user-joined` | Notify participants when someone joins the meeting. |
| `user-left` | Notify participants when someone leaves. |
| `meeting-ended` | Notify participants that the host has ended the meeting. |
| `signal` | Forward WebRTC signaling data to another participant. |
| `chat-message` | Broadcast a room chat message. |
| `screen-share-stopped` | Notify participants that screen sharing has stopped. |
| `whiteboard-visibility` | Broadcast whiteboard visibility changes. |
| `whiteboard-update` | Broadcast synchronized whiteboard updates. |
| `whiteboard-editors` | Broadcast active whiteboard editor information. |
| `whiteboard-state` | Send the current whiteboard state to an admitted participant. |

The `disconnect` event is also handled by the server to clean up participant and room state when a socket disconnects.

---
## Production Build and Deployment

Cadence can be deployed as a single Node.js web service on Render.

### Build Locally

Install dependencies if you have not already:

    npm install --prefix backend
    npm install --prefix frontend

Build the frontend:

    npm run build --prefix frontend

This generates the production frontend in `frontend/dist`.

Start the backend:

    npm start --prefix backend

The Express server serves the built frontend and handles API and Socket.IO requests.

### Deploy on Render

Create a Web Service connected to the Cadence GitHub repository and configure:

| Setting | Value |
|---|---|
| Runtime | Node |
| Root Directory | Leave blank |
| Build Command | `npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend` |
| Start Command | `npm start --prefix backend` |

Add the following environment variables in the Render dashboard:

- `DB_USER`
- `DB_PASSWORD`
- `DB_CLUSTER`
- `DB_NAME`

Render provides the `PORT` environment variable automatically.

After deployment, the application is available at:

https://cadence-meet.onrender.com

---
## Current Limitations

- **Mesh scalability:** Every participant establishes peer-to-peer connections with other participants. This increases bandwidth and processing requirements as meeting size grows.
- **No TURN server:** The application currently uses a STUN server for connection discovery. Some restrictive networks may prevent direct peer-to-peer connections.
- **In-memory meeting state:** Room information, chat messages, and whiteboard state are maintained in server memory and are not persisted across server restarts.
- **Single-instance room management:** Meeting state is maintained in a local in-memory Map, which limits horizontal scaling across multiple backend instances.
- **Session management:** A new login replaces the previous active session token for the same account.

## Future Improvements

- Introduce a TURN server to improve connectivity across restrictive networks.
- Explore an SFU-based architecture for larger meetings.
- Persist chat messages and whiteboard sessions.
- Improve session management to support multiple active devices.
- Add automated tests for API endpoints and real-time meeting workflows.
- Introduce application monitoring, logging, and performance metrics.

---

## License

This project is licensed under the ISC License.
