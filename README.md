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

Cadence follows a client-server architecture for application features and uses peer-to-peer WebRTC connections for real-time media.

### System Architecture

```mermaid
flowchart TB
    subgraph BROWSERS["Participant Browsers"]
        subgraph BROWSER_A["Browser A"]
            UI_A["React Frontend"]
            RTC_A["WebRTC Peer"]
        end

        subgraph BROWSER_B["Browser B"]
            UI_B["React Frontend"]
            RTC_B["WebRTC Peer"]
        end
    end

    subgraph BACKEND["Node.js Backend"]
        API["Express REST API"]
        SOCKET["Socket.IO Server"]
        ROOMS["In-Memory Room Management"]
    end

    DB[("MongoDB Atlas")]

    UI_A <-->|"HTTP requests / responses"| API
    UI_B <-->|"HTTP requests / responses"| API
    API <-->|"Accounts, sessions and meeting history"| DB

    UI_A <-->|"Real-time events and signaling"| SOCKET
    UI_B <-->|"Real-time events and signaling"| SOCKET
    SOCKET <--> ROOMS

    RTC_A <-->|"Direct audio, video and screen streams"| RTC_B
```

The main responsibilities are:

- **React frontend:** Renders the application interface and manages client-side state.
- **Express REST API:** Handles registration, login, profile requests, logout, and meeting history.
- **MongoDB Atlas:** Stores user accounts, session tokens, and meeting history.
- **Socket.IO:** Coordinates room activity, participant admission, WebRTC signaling, chat, and whiteboard synchronization.
- **WebRTC:** Establishes direct peer-to-peer connections for audio, video, and screen sharing.

WebRTC media streams travel directly between participants when a peer connection is established. They are not routed through the Express API or MongoDB. Socket.IO is used to exchange the signaling information needed to establish those connections.

### WebRTC Communication

Cadence uses WebRTC with a mesh topology for participant-to-participant media communication.

- `RTCPeerConnection` manages each peer connection.
- SDP (Session Description Protocol) describes the media session and connection capabilities.
- ICE (Interactive Connectivity Establishment) candidates help peers discover viable network paths.
- Google STUN is configured for connection discovery.
- `getUserMedia()` accesses the camera and microphone.
- `getDisplayMedia()` captures the screen for screen sharing.
- Socket.IO carries signaling data between participants; WebRTC carries the media streams.

With N participants, the maximum number of peer-to-peer connections in a full mesh is:

\[
\frac{N(N-1)}{2}
\]

This approach is suitable for smaller meetings but becomes increasingly resource-intensive as the number of participants grows.

### Meeting Room Management

The backend manages active meeting rooms using an in-memory `Map`.

Each room maintains information such as:

- Host and admitted participants.
- Participants waiting for admission.
- Room chat messages.
- Whiteboard visibility and synchronized elements.
- Active whiteboard editors.

The first participant creates the room and becomes its host. Subsequent participants wait until the host admits them. If the host leaves or ends the meeting, the room is ended for its participants.

Room state is maintained in server memory rather than persisted in MongoDB.

### Collaborative Whiteboard

The meeting whiteboard is powered by Excalidraw.

Whiteboard updates are synchronized through Socket.IO. The backend merges updates using element IDs, version numbers, and version nonces, while retaining deletion tombstones to help clients converge on the latest scene.

---

## Project Structure

The repository contains two main applications: a React frontend and a Node.js backend.

```text
Cadence/
├── backend/
│   ├── package.json
│   ├── package-lock.json
│   └── src/
│       ├── app.js
│       ├── controllers/
│       │   ├── socketManager.js
│       │   └── user.controller.js
│       ├── models/
│       │   ├── meeting.model.js
│       │   └── user.model.js
│       └── routes/
│           └── users.routes.js
│
├── frontend/
│   ├── public/
│   │   ├── brand/
│   │   │   └── meetflow-logo-master.png
│   │   ├── app-icon-192.png
│   │   ├── app-icon-512.png
│   │   ├── apple-touch-icon.png
│   │   ├── background.jpg
│   │   ├── cadence-favicon.svg
│   │   ├── cadence-favicon-v2.svg
│   │   ├── cadence-social-preview.png
│   │   ├── favicon-32.png
│   │   ├── favicon.ico
│   │   └── group.png
│   ├── src/
│   │   ├── assets/
│   │   │   ├── logo.png
│   │   │   ├── main_logo.svg
│   │   │   └── react.svg
│   │   ├── components/
│   │   │   ├── CadenceBrand.jsx
│   │   │   ├── CadenceNetwork.jsx
│   │   │   ├── HoverWords.jsx
│   │   │   ├── ProfileMenu.jsx
│   │   │   ├── WhiteboardPanel.jsx
│   │   │   └── WhiteboardPanel.module.css
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── authentication.jsx
│   │   │   ├── history.jsx
│   │   │   ├── home.jsx
│   │   │   ├── landing.jsx
│   │   │   └── VideoMeet.jsx
│   │   ├── shared-theme/
│   │   │   ├── AppTheme.jsx
│   │   │   └── ColorModeSelect.jsx
│   │   ├── styles/
│   │   │   ├── cadenceApp.css
│   │   │   ├── cadenceTheme.css
│   │   │   ├── landing.css
│   │   │   └── videoComponent.module.css
│   │   ├── utils/
│   │   │   └── withAuth.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── environment.js
│   │   ├── index.css
│   │   └── main.jsx
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── README.md
│   ├── vercel.json
│   └── vite.config.js
│
└── README.md
```

### Important Backend Files

- `backend/src/app.js` — Initializes Express, connects to MongoDB, mounts API routes, and serves the production frontend.
- `backend/src/controllers/user.controller.js` — Handles registration, login, profile, logout, and meeting history.
- `backend/src/controllers/socketManager.js` — Manages meeting rooms, participant admission, WebRTC signaling, chat, and whiteboard synchronization.
- `backend/src/models/` — Defines the MongoDB schemas for users and meeting history.
- `backend/src/routes/users.routes.js` — Defines the user-related REST API endpoints.

### Important Frontend Areas

- `frontend/src/components/` — Reusable interface and collaboration components.
- `frontend/src/contexts/AuthContext.jsx` — Manages authentication state.
- `frontend/src/pages/` — Landing, authentication, dashboard, meeting, and history pages.
- `frontend/src/styles/` — Application and component styling.
- `frontend/src/utils/` — Shared utilities and route protection.
- `frontend/src/environment.js` — Frontend backend connection configuration.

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
### Authentication Flow

The following flow illustrates registration, login, and session validation.

```mermaid
flowchart TD
    A["User"] --> B{"Choose an action"}

    B -->|"Register"| C["Submit name, username and password"]
    C --> D["Validate registration details"]
    D --> E["Hash password using bcrypt"]
    E --> F["Create user account in MongoDB"]

    B -->|"Login"| G["Submit username and password"]
    G --> H["Find user by username"]
    H --> I["Compare password using bcrypt"]
    I --> J{"Credentials valid?"}
    J -->|"No"| K["Return authentication error"]
    J -->|"Yes"| L["Generate random session token"]

    F --> L
    L --> M["Store token and 48-hour expiry"]
    M --> N["Return token to frontend"]
    N --> O["Store token in local storage"]
    O --> P["Send token to profile endpoint"]
    P --> Q{"Token valid and unexpired?"}
    Q -->|"No"| R["Return unauthorized response"]
    Q -->|"Yes"| S["Restore authenticated session"]
```

Cadence uses random database-backed session tokens rather than JWTs. Passwords are hashed using bcrypt before storage. A successful login replaces the previous active token for that account. Authenticated requests are validated against the stored token and its expiry.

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

## Meeting Lifecycle

Cadence uses a host-controlled admission process to manage meeting participation.

```mermaid
flowchart TD
    A["Participant requests to join"] --> B{"Does the room exist?"}

    B -->|"No"| C["Create meeting room"]
    C --> D["First participant becomes host"]
    D --> H["Meeting in progress"]

    B -->|"Yes"| E["Add participant to waiting room"]
    E --> F["Notify host of join request"]
    F --> G{"Host decision"}

    G -->|"Reject"| I["Notify participant of rejection"]
    G -->|"Admit"| J["Add participant to admitted room"]
    J --> H

    H --> K["WebRTC audio, video and screen sharing"]
    H --> L["Real-time chat"]
    H --> M["Collaborative whiteboard"]

    K --> N{"Has the host left or ended the meeting?"}
    L --> N
    M --> N

    N -->|"No"| H
    N -->|"Yes"| O["End meeting for all participants"]
    O --> P["Disconnect participants and clean up room"]
```

### Meeting Room Behaviour

- The first participant to create a room becomes its host.
- New participants are placed in a waiting room until admitted.
- Only the host can admit or reject waiting participants.
- Admitted participants can exchange WebRTC signaling data and use the room's real-time collaboration features.
- If the host leaves, the meeting ends for everyone.
- Room state is maintained in server memory and is cleared when the meeting ends.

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
