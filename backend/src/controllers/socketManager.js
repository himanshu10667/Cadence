import { Server } from "socket.io";

// All meeting state is maintained in memory.
const rooms = new Map();

// Merge scene elements by ID and Excalidraw version.
// Deleted elements are retained as tombstones so concurrent edits
// do not accidentally resurrect elements deleted by another participant.
const mergeWhiteboardElements = (current, incoming) => {
    const merged = new Map(current.map((element) => [element.id, element]));

    for (const element of incoming) {
        if (!element || typeof element.id !== "string") continue;

        const previous = merged.get(element.id);

        if (
            !previous ||
            (Number(element.version) || 0) > (Number(previous.version) || 0) ||
            (
                (Number(element.version) || 0) === (Number(previous.version) || 0) &&
                (Number(element.versionNonce) || 0) >
                    (Number(previous.versionNonce) || 0)
            )
        ) {
            merged.set(element.id, element);
        }
    }

    return [...merged.values()];
};

export const connectToSocket = (server) => {
    const io = new Server(server, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
            allowedHeaders: ["*"],
            credentials: true
        },
        // Allows moderately sized whiteboard scenes, including images.
        maxHttpBufferSize: 5e6
    });

    // Broadcast the existing participant event expected by VideoMeet.jsx.
    const broadcastParticipantJoined = (room, socketId) => {
        const clients = [...room.admitted.keys()];
        const participants = Object.fromEntries(room.admitted);

        clients.forEach((clientId) => {
            io.to(clientId).emit(
                "user-joined",
                socketId,
                clients,
                participants
            );
        });
    };

    // End the entire meeting and disconnect admitted and waiting users.
    const endMeeting = (roomId, room) => {
        if (!room || room.ending) return;
        room.ending = true;

        console.log(`Ending meeting: ${roomId}`);

        // Notify admitted participants.
        io.to(roomId).emit("meeting-ended", {
            reason: "host-left"
        });

        // Notify participants who are still waiting.
        for (const socketId of room.waiting.keys()) {
            io.to(socketId).emit("meeting-ended", {
                reason: "host-left"
            });
        }

        const allSocketIds = [
            ...room.admitted.keys(),
            ...room.waiting.keys()
        ];

        // Clear socket membership before disconnecting to prevent
        // disconnect handlers from attempting to end the room again.
        for (const socketId of allSocketIds) {
            const participantSocket = io.sockets.sockets.get(socketId);

            if (participantSocket) {
                participantSocket.data.meetflowRoom = null;
                participantSocket.data.waitingRoom = null;
                participantSocket.data.meetflowRole = null;
                participantSocket.disconnect(true);
            }
        }

        rooms.delete(roomId);
    };

    // Remove a participant who has already been admitted.
    const leaveRoom = (socket) => {
        const roomId = socket.data.meetflowRoom;
        if (!roomId) return;

        const room = rooms.get(roomId);
        if (!room) {
            socket.leave(roomId);
            socket.data.meetflowRoom = null;
            socket.data.meetflowRole = null;
            return;
        }

        // The host leaving ends the meeting for everyone.
        if (socket.id === room.hostId) {
            endMeeting(roomId, room);
            return;
        }

        room.admitted.delete(socket.id);

        socket.to(roomId).emit("user-left", socket.id);
        socket.leave(roomId);

        socket.data.meetflowRoom = null;
        socket.data.meetflowRole = null;

        console.log(
            `Participant ${socket.id} left meeting ${roomId}`
        );

        room.editors.delete(socket.id);

        io.to(roomId).emit("whiteboard-editors", [
            ...room.editors.entries()
        ].map(([id, name]) => ({ id, name })));

        if (room.admitted.size === 0) {
            endMeeting(roomId, room);
        }
    };

    // Remove a participant who has not yet been admitted.
    const leaveWaitingRoom = (socket) => {
        const roomId = socket.data.waitingRoom;
        if (!roomId) return;

        const room = rooms.get(roomId);

        if (room) {
            room.waiting.delete(socket.id);

            io.to(room.hostId).emit(
                "join-request-cancelled",
                socket.id
            );
        }

        socket.data.waitingRoom = null;
    };

    // Check whether the sender is an admitted participant.
    const getAdmittedRoom = (socket) => {
        const roomId = socket.data.meetflowRoom;
        if (!roomId) return null;

        const room = rooms.get(roomId);

        if (!room || !room.admitted.has(socket.id)) {
            return null;
        }

        return { roomId, room };
    };

    io.on("connection", (socket) => {
        console.log("Socket connected:", socket.id);

        socket.on("join-call", (path, displayName) => {
            if (
                typeof path !== "string" ||
                !path.trim() ||
                path.length > 500
            ) {
                return;
            }

            const roomId = path.trim();

            // Ignore duplicate requests.
            if (
                socket.data.meetflowRoom === roomId ||
                socket.data.waitingRoom === roomId
            ) {
                return;
            }

            // Leave any previous meeting or waiting queue.
            if (socket.data.meetflowRoom) {
                leaveRoom(socket);
            }

            if (socket.data.waitingRoom) {
                leaveWaitingRoom(socket);
            }

            if (socket.data.meetflowRoom || socket.data.waitingRoom) {
                return;
            }

            const name =
                typeof displayName === "string" && displayName.trim()
                    ? displayName.trim().slice(0, 40)
                    : "Guest";

            // A new room is created by its first participant.
            if (!rooms.has(roomId)) {
                const room = {
                    hostId: socket.id,
                    admitted: new Map(),
                    waiting: new Map(),
                    messages: [],
                    whiteboardOpen: false,
                    whiteboardElements: [],
                    whiteboardFiles: {},
                    editors: new Map(),
                    ending: false
                };

                rooms.set(roomId, room);

                room.admitted.set(socket.id, name);

                socket.data.meetflowRoom = roomId;
                socket.data.meetflowRole = "host";
                socket.join(roomId);

                console.log(
                    `Host ${socket.id} (${name}) created meeting ${roomId}`
                );

                socket.emit("admitted", {
                    role: "host",
                    name
                });

                socket.emit("whiteboard-state", {
                    open: room.whiteboardOpen,
                    elements: room.whiteboardElements,
                    files: room.whiteboardFiles,
                    editors: []
                });

                broadcastParticipantJoined(room, socket.id);
                return;
            }

            const room = rooms.get(roomId);

            if (!room || room.ending) return;

            // A new participant must wait for host approval.
            room.waiting.set(socket.id, name);

            socket.data.waitingRoom = roomId;

            socket.emit("waiting", {
                name,
                hostName: room.admitted.get(room.hostId) || "Host"
            });

            io.to(room.hostId).emit("join-request", {
                participantId: socket.id,
                name
            });

            console.log(
                `${name} (${socket.id}) is waiting for admission to ${roomId}`
            );
        });

        // Only the actual host can admit a waiting participant.
        socket.on("admit-participant", (participantId) => {
            const roomId = socket.data.meetflowRoom;
            const room = roomId ? rooms.get(roomId) : null;

            if (
                !room ||
                room.ending ||
                socket.id !== room.hostId ||
                socket.data.meetflowRole !== "host" ||
                typeof participantId !== "string" ||
                !room.waiting.has(participantId)
            ) {
                return;
            }

            const name = room.waiting.get(participantId);
            const participantSocket =
                io.sockets.sockets.get(participantId);

            if (!participantSocket) {
                room.waiting.delete(participantId);
                return;
            }

            room.waiting.delete(participantId);

            participantSocket.data.waitingRoom = null;
            participantSocket.data.meetflowRoom = roomId;
            participantSocket.data.meetflowRole = "participant";
            participantSocket.join(roomId);

            room.admitted.set(participantId, name);

            console.log(
                `Host ${socket.id} admitted ${name} (${participantId})`
            );

            participantSocket.emit("admitted", {
                role: "participant",
                name
            });

            participantSocket.emit("whiteboard-state", {
                open: room.whiteboardOpen,
                elements: room.whiteboardElements,
                files: room.whiteboardFiles,
                editors: [...room.editors.entries()].map(([id, editorName]) => ({
                    id,
                    name: editorName
                }))
            });

            broadcastParticipantJoined(room, participantId);

            // Send existing chat history to the newly admitted user.
            room.messages.forEach((message) => {
                participantSocket.emit(
                    "chat-message",
                    message.data,
                    message.sender,
                    message["socket-id-sender"]
                );
            });
        });

        // Only the actual host can reject a waiting participant.
        socket.on("reject-participant", (participantId) => {
            const roomId = socket.data.meetflowRoom;
            const room = roomId ? rooms.get(roomId) : null;

            if (
                !room ||
                room.ending ||
                socket.id !== room.hostId ||
                socket.data.meetflowRole !== "host" ||
                typeof participantId !== "string" ||
                !room.waiting.has(participantId)
            ) {
                return;
            }

            room.waiting.delete(participantId);

            const participantSocket =
                io.sockets.sockets.get(participantId);

            if (participantSocket) {
                participantSocket.data.waitingRoom = null;

                participantSocket.emit("join-rejected", {
                    reason: "The host declined your request to join."
                });

                participantSocket.disconnect(true);
            }

            console.log(
                `Host ${socket.id} rejected participant ${participantId}`
            );
        });

        // Only admitted participants in the same room can exchange signals.
        socket.on("signal", (toId, message) => {
            const current = getAdmittedRoom(socket);

            if (
                !current ||
                typeof toId !== "string" ||
                typeof message !== "string" ||
                !current.room.admitted.has(toId)
            ) {
                return;
            }

            io.to(toId).emit("signal", socket.id, message);
        });

        socket.on("screen-share-stopped", () => {
            const current = getAdmittedRoom(socket);
            if (!current) return;

            socket.to(current.roomId).emit(
                "screen-share-stopped",
                socket.id
            );
        });

        // Any admitted participant can toggle the board for the whole room.
        socket.on("whiteboard-toggle", (open) => {
            const current = getAdmittedRoom(socket);
            if (!current || typeof open !== "boolean") return;

            current.room.whiteboardOpen = open;

            io.to(current.roomId).emit("whiteboard-visibility", {
                open
            });
        });

        // Share drawing changes with other admitted participants.
        socket.on("whiteboard-update", (payload) => {
            const current = getAdmittedRoom(socket);
            if (!current || !payload || typeof payload !== "object") return;

            const { elements, files } = payload;

            if (
                !Array.isArray(elements) ||
                elements.length > 10000 ||
                !files ||
                typeof files !== "object" ||
                Array.isArray(files)
            ) {
                return;
            }

            // Keep the serialized update below the Socket.IO payload limit.
            let payloadSize;
            try {
                payloadSize = Buffer.byteLength(JSON.stringify(payload), "utf8");
            } catch {
                return;
            }

            if (payloadSize > 4_000_000) return;

            current.room.whiteboardElements = mergeWhiteboardElements(
                current.room.whiteboardElements,
                elements
            );

            current.room.whiteboardFiles = {
                ...current.room.whiteboardFiles,
                ...files
            };

            socket.to(current.roomId).emit("whiteboard-update", {
                elements: current.room.whiteboardElements,
                files: current.room.whiteboardFiles
            });
        });

        // The client reports active editing, not ordinary pointer movement.
        socket.on("whiteboard-editing", (active) => {
            const current = getAdmittedRoom(socket);
            if (!current || typeof active !== "boolean") return;

            if (active) {
                current.room.editors.set(
                    socket.id,
                    current.room.admitted.get(socket.id) || "Guest"
                );
            } else {
                current.room.editors.delete(socket.id);
            }

            io.to(current.roomId).emit("whiteboard-editors", [
                ...current.room.editors.entries()
            ].map(([id, name]) => ({ id, name })));
        });

        socket.on("chat-message", (data) => {
            const current = getAdmittedRoom(socket);

            if (
                !current ||
                typeof data !== "string" ||
                !data.trim()
            ) {
                return;
            }

            const message = {
                sender: current.room.admitted.get(socket.id) || "Guest",
                data: data.trim().slice(0, 5000),
                "socket-id-sender": socket.id
            };

            current.room.messages.push(message);

            io.to(current.roomId).emit(
                "chat-message",
                message.data,
                message.sender,
                socket.id
            );
        });

        socket.on("disconnect", () => {
            console.log("Socket disconnected:", socket.id);

            if (socket.data.meetflowRoom) {
                leaveRoom(socket);
            }

            if (socket.data.waitingRoom) {
                leaveWaitingRoom(socket);
            }
        });
    });

    return io;
};
