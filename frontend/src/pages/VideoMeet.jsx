import React, { useRef, useState, useEffect, useCallback } from "react";
import { TextField, Button, IconButton, Badge } from "@mui/material";
import io from "socket.io-client";
import { Link, useNavigate } from "react-router-dom";
import styles from "../styles/videoComponent.module.css";
import { ArrowRight, Video as LucideVideo } from "lucide-react";
import CadenceNetwork from "../components/CadenceNetwork.jsx";
import CadenceBrand from "../components/CadenceBrand.jsx";
import HoverWords from "../components/HoverWords.jsx";
import "../styles/cadenceTheme.css";
import "../styles/landing.css";
import "../styles/cadenceApp.css";

import VideocamOffTwoToneIcon from '@mui/icons-material/VideocamOffTwoTone';
import VideocamTwoToneIcon from '@mui/icons-material/VideocamTwoTone';
import CallEndTwoToneIcon from '@mui/icons-material/CallEndTwoTone';
import MicOffTwoToneIcon from '@mui/icons-material/MicOffTwoTone';
import MicNoneTwoToneIcon from '@mui/icons-material/MicNoneTwoTone';
import ScreenShare from '@mui/icons-material/ScreenShareTwoTone';
import ScreenShareOff from '@mui/icons-material/StopScreenShareTwoTone';
import ChatIcon from '@mui/icons-material/Chat';
import PersonIcon from '@mui/icons-material/Person';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { PenTool } from "lucide-react";
import WhiteboardPanel from "../components/WhiteboardPanel.jsx";
import '../App.css';

import { IS_PROD, server } from "../environment";

const server_url = server;
var connections = {};
let audioCtx = null; // reuse a single AudioContext to avoid browser limit exhaustion

const peerConfigConnections = {
    "iceServers": [
        {
            "urls": "stun:stun.l.google.com:19302"
        }
    ]
}

export default function VideoMeetComponent() {

    var socketRef = useRef();
    let socketIdRef = useRef();
    let showModalRef = useRef(true);

    let localVideoRef = useRef();
    const videoRef = useRef([]);

    let [videoAvailable, setVideoAvailable] = useState(true); // video hardware available
    let [audioAvailable, setAudioAvailable] = useState(true); // audio hardware available
    let [video, setVideo] = useState(true); // video is currently on or off
    let [audio, setAudio] = useState(true); // audio is currently on or off
    let [screen, setScreen] = useState(); // screen share active or not
    let [showModal, setModal] = useState(true);
    const [whiteboardOpen, setWhiteboardOpen] = useState(false);

    // Resizable participant / whiteboard workspace.
    const [participantPaneWidth, setParticipantPaneWidth] = useState(32);
    const meetingLayoutRef = useRef(null);
    const isResizingWhiteboardRef = useRef(false);

    const [whiteboardScene, setWhiteboardScene] = useState({
        elements: [],
        files: {}
    });

    const [whiteboardEditors, setWhiteboardEditors] = useState([]);

    const whiteboardApiRef = useRef(null);
    const whiteboardEditTimerRef = useRef(null);
    const lastWhiteboardSceneRef = useRef({
        elements: [],
        files: {}
    });
    let [screenAvailable, setScreenAvailable] = useState(); // does browser support screen sharing
    let [messages, setMessages] = useState([]); // all chat messages
    let [message, setMessage] = useState(""); // current chat message
    let [newMessages, setNewMessages] = useState(0); // unread messages
    let [askForUsername, setaskForUsername] = useState(true); // for guest mode login
    let [username, setUsername] = useState(""); // for guest mode
    let [videos, setVideos] = useState([]);
    const screenStreamRef = useRef(null);
    const stopScreenShareRef = useRef(null);
    const [localScreenStream, setLocalScreenStream] = useState(null);

    // Waiting-room and host-admission state.
    const [waitingForHost, setWaitingForHost] = useState(false);
    const [isHost, setIsHost] = useState(false);
    const [pendingRequests, setPendingRequests] = useState([]);
    const [waitingRoomExpanded, setWaitingRoomExpanded] = useState(false);
    const waitingRoomTimerRef = useRef(null);
    const [joinStatusMessage, setJoinStatusMessage] = useState("");

    // Clear the auto-collapse timer if the meeting component unmounts.
    useEffect(() => {
        return () => {
            if (waitingRoomTimerRef.current) {
                clearTimeout(waitingRoomTimerRef.current);
            }
        };
    }, []);
    const [meetingEnded, setMeetingEnded] = useState(false);

    // Preserve the admitted session when temporarily returning to the lobby.
    const sessionAdmittedRef = useRef(false);
    const temporarilyInLobbyRef = useRef(false);
    const leavingToLobbyRef = useRef(false);

    // Keep the socket message handler synchronized with chat visibility.
    useEffect(() => {
        showModalRef.current = showModal;

        if (showModal) {
            setNewMessages(0);
        }
    }, [showModal]);

    // Clean up the whiteboard editing timer on unmount.
    useEffect(() => {
        return () => {
            if (whiteboardEditTimerRef.current) {
                clearTimeout(whiteboardEditTimerRef.current);
            }
        };
    }, []);

    // Request camera and microphone permissions.
    const getPermissions = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true
            });

            setVideoAvailable(true);
            setAudioAvailable(true);
            setVideo(true);
            setAudio(true);

            window.localStream = stream;

            if (localVideoRef.current) {
                localVideoRef.current.srcObject = stream;
            }

            setScreenAvailable(
                Boolean(navigator.mediaDevices.getDisplayMedia)
            );

            return stream;
        } catch (error) {
            setVideoAvailable(false);
            setAudioAvailable(false);
            setVideo(false);
            setAudio(false);

            console.error(
                "Media permission denied or device not found:",
                error
            );
            return null;
        }
    }, []);

    useEffect(() => {
        getPermissions();
    }, [getPermissions]);

    // Attach the existing camera stream to the conference video
    // after React replaces the lobby preview with the meeting view.
    useEffect(() => {
        const videoElement = localVideoRef.current;
        const stream = window.localStream;

        if (videoElement && stream) {
            videoElement.srcObject = stream;
            videoElement.play().catch((error) => {
                console.error("Local video playback failed:", error);
            });
        }
    }, [askForUsername]);

    // Browser Back genuinely leaves the meeting and returns to its lobby.
    useEffect(() => {
        const handleBrowserBack = () => {
            if (meetingEnded) return;

            // From the lobby, Back returns to the dashboard.
            if (askForUsername || !sessionAdmittedRef.current) {
                routeTo("/home");
                return;
            }

            // Keep the user on this meeting URL instead of navigating away.
            window.history.pushState(
                { cadenceMeeting: true },
                "",
                window.location.href
            );

            leavingToLobbyRef.current = true;
            sessionAdmittedRef.current = false;
            temporarilyInLobbyRef.current = false;

            // Disable, but do not stop, the camera and microphone.
            const stream = window.localStream;
            stream?.getVideoTracks().forEach(track => {
                track.enabled = false;
            });
            stream?.getAudioTracks().forEach(track => {
                track.enabled = false;
            });

            // Stop screen sharing before closing peer connections.
            stopScreenShareRef.current?.();

            // Close all peer connections and clear meeting media.
            Object.values(connections).forEach(peer => {
                try {
                    peer.close();
                } catch (error) {
                    console.error("Peer cleanup failed:", error);
                }
            });

            connections = {};
            setVideos([]);
            videoRef.current = [];
            setMessages([]);
            setNewMessages(0);
            setMessage("");
            setPendingRequests([]);
            setIsHost(false);

            // This disconnect invokes the existing backend leave logic.
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }

            // The host's meeting-ended event is handled separately below.
            setaskForUsername(true);
        };

        window.addEventListener("popstate", handleBrowserBack);

        return () => {
            window.removeEventListener("popstate", handleBrowserBack);
        };
    }, [askForUsername, meetingEnded]);

    // Clean up sockets, peer connections and media when leaving this page.
useEffect(() => {
    const videoElement = localVideoRef.current;

    return () => {
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        Object.values(connections).forEach((peer) => {
            try {
                peer.close();
            } catch (error) {
                console.error("Peer cleanup failed:", error);
            }
        });
        connections = {};

        const activeStream =
            window.localStream || videoElement?.srcObject;

        if (activeStream) {
            activeStream.getTracks().forEach((track) => track.stop());
        }

        window.localStream = null;

        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach(track => track.stop());
            screenStreamRef.current = null;
        }

        if (audioCtx && audioCtx.state !== "closed") {
            audioCtx.close().catch((error) => {
                console.error("Audio context cleanup failed:", error);
            });
            audioCtx = null;
        }
    };
}, []);

    // Generate a silent audio track when a real microphone is unavailable.
    const silence = () => {
        if (!audioCtx || audioCtx.state === "closed") {
            audioCtx = new AudioContext();
        }

        const oscillator = audioCtx.createOscillator();
        const destination = oscillator.connect(
            audioCtx.createMediaStreamDestination()
        );

        oscillator.start();
        audioCtx.resume();

        return Object.assign(
            destination.stream.getAudioTracks()[0],
            { enabled: false }
        );
    };

    // Generate a black video track when a real camera is unavailable.
    const black = ({ width = 640, height = 480 } = {}) => {
        const canvas = Object.assign(
            document.createElement("canvas"),
            { width, height }
        );

        canvas.getContext("2d").fillRect(0, 0, width, height);

        const stream = canvas.captureStream();

        return Object.assign(
            stream.getVideoTracks()[0],
            { enabled: false }
        );
    };


    //TODO
    let gotMessageFromServer = (fromId, message) => {
        var signal = JSON.parse(message);

        if (fromId !== socketIdRef.current) {
            if (signal.sdp) {
                connections[fromId].setRemoteDescription(new RTCSessionDescription(signal.sdp)).then(() => {
                    if (signal.sdp.type === "offer") {
                        connections[fromId].createAnswer().then((description) => {
                            connections[fromId].setLocalDescription(description).then(() => {
                                socketRef.current.emit("signal", fromId, JSON.stringify({ "sdp": connections[fromId].localDescription }))
                            }).catch(e => console.log(e));
                        }).catch(e => console.log(e));
                    }
                }).catch(e => console.log(e));
            }
            if (signal.ice) {
                connections[fromId].addIceCandidate(new RTCIceCandidate(signal.ice)).catch(e => console.log(e));
            }
        }
    }

    // TODO
    let addMessage = (data, sender, socketIdSender) => {
        setMessages((prevMessages) => [
            ...prevMessages,
            { sender: sender, data: data }
        ]);

        if (socketIdSender !== socketIdRef.current && !showModalRef.current) {
            setNewMessages((prevMessages) => prevMessages + 1);
        }
    }


    useEffect(() => {
        const handlePointerMove = (event) => {
            if (!isResizingWhiteboardRef.current || !meetingLayoutRef.current) {
                return;
            }

            const bounds = meetingLayoutRef.current.getBoundingClientRect();
            if (!bounds.width) return;

            const nextWidth =
                ((event.clientX - bounds.left) / bounds.width) * 100;

            // Keep both the participant column and board comfortably usable.
            setParticipantPaneWidth(
                Math.min(65, Math.max(20, nextWidth))
            );
        };

        const stopResizing = () => {
            isResizingWhiteboardRef.current = false;
            document.body.style.cursor = "";
            document.body.style.userSelect = "";
        };

        window.addEventListener("pointermove", handlePointerMove);
        window.addEventListener("pointerup", stopResizing);
        window.addEventListener("pointercancel", stopResizing);

        return () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerup", stopResizing);
            window.removeEventListener("pointercancel", stopResizing);
            stopResizing();
        };
    }, []);

    const handleResizePointerDown = (event) => {
        if (event.button !== 0) return;

        event.preventDefault();
        isResizingWhiteboardRef.current = true;
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";
    };

    const handleResizeKeyDown = (event) => {
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            setParticipantPaneWidth(width => Math.max(20, width - 2));
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            setParticipantPaneWidth(width => Math.min(65, width + 2));
        }
    };

    const toggleWhiteboard = () => {
        if (!socketRef.current?.connected) return;

        const nextOpen = !whiteboardOpen;

        setModal(false);
        socketRef.current.emit("whiteboard-toggle", nextOpen);
    };

    const handleWhiteboardChange = ({ elements, files }) => {
        if (!socketRef.current?.connected) return;

        const scene = {
            elements: [...elements],
            files: files || {}
        };

        lastWhiteboardSceneRef.current = scene;

        socketRef.current.emit("whiteboard-update", scene);
        socketRef.current.emit("whiteboard-editing", true);

        if (whiteboardEditTimerRef.current) {
            clearTimeout(whiteboardEditTimerRef.current);
        }

        whiteboardEditTimerRef.current = setTimeout(() => {
            socketRef.current?.emit("whiteboard-editing", false);
            whiteboardEditTimerRef.current = null;
        }, 2000);
    };

    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url);

        socketRef.current.on("signal", gotMessageFromServer);

        socketRef.current.on("chat-message", addMessage);

        // Receive the initial whiteboard state after admission.
        socketRef.current.on("whiteboard-state", (scene) => {
            if (!scene) return;

            const nextScene = {
                elements: scene.elements || [],
                files: scene.files || {}
            };

            lastWhiteboardSceneRef.current = nextScene;
            setWhiteboardScene(nextScene);
            setWhiteboardOpen(Boolean(scene.open));
            setWhiteboardEditors(scene.editors || []);
        });

        // Receive room-wide whiteboard visibility changes.
        socketRef.current.on("whiteboard-visibility", ({ open } = {}) => {
            if (typeof open === "boolean") {
                setWhiteboardOpen(open);
            }
        });

        // Receive drawing updates from other participants.
        socketRef.current.on("whiteboard-update", ({ elements, files } = {}) => {
            if (!Array.isArray(elements)) return;

            const nextScene = {
                elements,
                files: files || {}
            };

            lastWhiteboardSceneRef.current = nextScene;
            setWhiteboardScene(nextScene);
        });

        // Receive the current list of active editors.
        socketRef.current.on("whiteboard-editors", (editors) => {
            if (Array.isArray(editors)) {
                setWhiteboardEditors(editors);
            }
        });

        socketRef.current.on("screen-share-stopped", (participantId) => {
            setVideos(currentVideos => {
                const updatedVideos = currentVideos.filter(video =>
                    !(video.socketId === participantId && video.isScreen)
                );

                videoRef.current = updatedVideos;
                return updatedVideos;
            });
        });

        // A participant has connected but is waiting for host approval.
        socketRef.current.on("waiting", ({ name, hostName } = {}) => {
            setWaitingForHost(true);
            setJoinStatusMessage("");
            console.log(`${name || "Participant"} is waiting for ${hostName || "the host"}.`);
        });

        // The server confirms that this socket has been admitted.
        socketRef.current.on("admitted", ({ role } = {}) => {
            sessionAdmittedRef.current = true;
            temporarilyInLobbyRef.current = false;
            leavingToLobbyRef.current = false;

            const admittedStream = window.localStream;
            admittedStream?.getVideoTracks().forEach(track => {
                track.enabled = video;
            });
            admittedStream?.getAudioTracks().forEach(track => {
                track.enabled = audio;
            });

            window.history.pushState(
                { cadenceMeeting: true },
                "",
                window.location.href
            );

            setWaitingForHost(false);
            setIsHost(role === "host");
            setPendingRequests([]);
            setJoinStatusMessage("");
            setMeetingEnded(false);
            setaskForUsername(false);
        });

        // Host receives requests from participants waiting to enter.
        socketRef.current.on("join-request", ({ participantId, name } = {}) => {
            if (!participantId) return;

            setPendingRequests((current) => {
                if (current.some((request) => request.participantId === participantId)) {
                    return current;
                }

                return [...current, {
                    participantId,
                    name: name || "Guest"
                }];
            });

            // A new request opens the widget and restarts its 5-second timer.
            setWaitingRoomExpanded(true);

            if (waitingRoomTimerRef.current) {
                clearTimeout(waitingRoomTimerRef.current);
            }

            waitingRoomTimerRef.current = setTimeout(() => {
                setWaitingRoomExpanded(false);
                waitingRoomTimerRef.current = null;
            }, 5000);
        });

        // Remove a request if the waiting participant disconnects.
        socketRef.current.on("join-request-cancelled", (participantId) => {
            setPendingRequests((current) =>
                current.filter((request) => request.participantId !== participantId)
            );
        });

        // The host declined this participant's request.
        socketRef.current.on("join-rejected", ({ reason } = {}) => {
            handleEndCall({
                destination: "dashboard",
                notification: {
                    type: "warning",
                    title: "Meeting request declined",
                    message: reason || "The host declined your request to join this meeting."
                }
            });
        });

        // The host's own Back action ends the room, but keeps their
        // local camera preview available in the lobby.
        socketRef.current.on("meeting-ended", () => {
            if (leavingToLobbyRef.current) {
                leavingToLobbyRef.current = false;
                setMeetingEnded(false);
                setWaitingForHost(false);
                setaskForUsername(true);
                return;
            }

            // The host left, so the server has ended the meeting.
            Object.values(connections).forEach((peer) => {
                try {
                    peer.close();
                } catch (error) {
                    console.error("Peer cleanup failed:", error);
                }
            });

            connections = {};
            setVideos([]);
            videoRef.current = [];

            if (window.localStream) {
                window.localStream.getTracks().forEach((track) => track.stop());
                window.localStream = null;
            }

            if (screenStreamRef.current) {
                screenStreamRef.current.getTracks().forEach((track) => track.stop());
                screenStreamRef.current = null;
                setLocalScreenStream(null);
            }

            setScreen(false);
            setWaitingForHost(false);
            setMeetingEnded(true);
        });

        socketRef.current.on("user-left", (id) => {
            setVideos((videos) => videos.filter((video) => video.socketId !== id));
            videoRef.current = videoRef.current.filter((video) => video.socketId !== id);
            if (connections[id]) {
                try {
                    connections[id].close();
                } catch (error) {
                    console.error("Failed to close peer connection:", error);
                }
                delete connections[id];
            }
        });

        socketRef.current.on("user-joined", (id, clients, participants = {}) => {
            // Refresh names for participants whose video tiles already exist.
            setVideos((currentVideos) =>
                currentVideos.map((video) => ({
                    ...video,
                    name: participants[video.socketId] || video.name || "Participant"
                }))
            );

            clients.forEach((socketListId) => {
                if (
                    socketListId === socketRef.current.id ||
                    connections[socketListId]
                ) {
                    return;
                }

                connections[socketListId] = new RTCPeerConnection(peerConfigConnections);

                connections[socketListId].onicecandidate = (event) => { // it is to establish a direct connection between the two peers
                    if (event.candidate !== null) {
                        socketRef.current.emit("signal", socketListId, JSON.stringify({ 'ice': event.candidate }));
                    }
                }

                connections[socketListId].onaddstream = (event) => {
                    console.log('onaddstream from', socketListId, event);

                    const streamId = event.stream.id;
                    const videoExists = videoRef.current.some(
                        video => video.socketId === socketListId &&
                            video.streamId === streamId
                    );

                    if (!videoExists) {
                        // The first stream from a participant is their camera.
                        // An additional stream is their screen share.
                        const isScreen = videoRef.current.some(
                            video => video.socketId === socketListId && !video.isScreen
                        );

                        const newVideo = {
                            socketId: socketListId,
                            streamId,
                            isScreen,
                            name: participants[socketListId] || "Participant",
                            stream: event.stream,
                            autoPlay: true,
                            playsinline: true,
                        };

                        setVideos(currentVideos => {
                            const updatedVideos = [...currentVideos, newVideo];
                            videoRef.current = updatedVideos;
                            return updatedVideos;
                        });
                    }
                };

                if (window.localStream !== undefined && window.localStream !== null) {
                    connections[socketListId].addStream(window.localStream);

                } else {
                    // TODO
                    let blackSilence = (...args) => new MediaStream([black(...args), silence()]);
                    window.localStream = blackSilence();
                    connections[socketListId].addStream(window.localStream);
                }
            });

            if (id === socketIdRef.current) {
                for (let id2 in connections) {
                    if (id2 === socketIdRef.current) continue;

                    connections[id2].createOffer().then((description) => {
                        connections[id2].setLocalDescription(description)
                            .then(() => {
                                socketRef.current.emit("signal", id2, JSON.stringify({ "sdp": connections[id2].localDescription }))
                            })
                            .catch(e => console.log(e))
                    })
                }
            }
        });

        socketRef.current.on("connect", () => {
            socketIdRef.current = socketRef.current.id;
            socketRef.current.emit("join-call", window.location.href, username.trim() || "Guest");
        });
    }

    let routeTo = useNavigate();

    let getMedia = () => {
        connectToSocketServer();
    }

    let connect = async () => {
        setJoinStatusMessage("");
        setWaitingForHost(false);
        setMeetingEnded(false);

        // This participant is already admitted; simply restore their media.
        if (sessionAdmittedRef.current && socketRef.current?.connected) {
            const stream = window.localStream;

            stream?.getVideoTracks().forEach(track => {
                track.enabled = video;
            });
            stream?.getAudioTracks().forEach(track => {
                track.enabled = audio;
            });

            temporarilyInLobbyRef.current = false;
            setaskForUsername(false);
            return;
        }

        if (!window.localStream && (videoAvailable || audioAvailable)) {
            await getPermissions();
        }

        getMedia();
    }

    let handleVideo = () => {
        setVideo(prev => {
            const next = !prev;
            if (window.localStream) {
                window.localStream.getVideoTracks().forEach(track => {
                    track.enabled = next;
                });
            }
            return next;
        });
    }

    let handlleAudio = () => {
        setAudio(prev => {
            const next = !prev;
            if (window.localStream) {
                window.localStream.getAudioTracks().forEach(track => {
                    track.enabled = next;
                });
            }
            return next;
        });
    }

    // Share the screen as a separate stream; keep the webcam and microphone active.
    let getDisplayMediaSuccess = (stream) => {
        screenStreamRef.current = stream;
        setLocalScreenStream(stream);

        const renegotiate = (peer) => {
            peer.createOffer()
                .then(description => peer.setLocalDescription(description))
                .then(() => {
                    socketRef.current?.emit(
                        "signal",
                        peer.__meetflowRemoteId,
                        JSON.stringify({ sdp: peer.localDescription })
                    );
                })
                .catch(error => console.error("Screen-share negotiation failed:", error));
        };

        for (const id in connections) {
            if (id === socketIdRef.current) continue;

            try {
                connections[id].__meetflowRemoteId = id;
                connections[id].addStream(stream);
                renegotiate(connections[id]);
            } catch (error) {
                console.error("Could not share screen with participant:", error);
            }
        }

        let stopped = false;

        const stopScreenShare = () => {
            if (stopped) return;
            stopped = true;

            setScreen(false);
            setLocalScreenStream(null);
            screenStreamRef.current = null;

            // Explicitly notify everyone that this participant stopped sharing.
            socketRef.current?.emit("screen-share-stopped");

            for (const id in connections) {
                if (id === socketIdRef.current) continue;

                try {
                    connections[id].removeStream(stream);
                    connections[id].__meetflowRemoteId = id;
                    renegotiate(connections[id]);
                } catch (error) {
                    console.error("Could not stop screen share for participant:", error);
                }
            }

            stream.getTracks().forEach(track => {
                track.onended = null;
                if (track.readyState !== "ended") track.stop();
            });
        };

        stopScreenShareRef.current = stopScreenShare;

        stream.getVideoTracks().forEach(track => {
            track.onended = stopScreenShare;
        });
    };

    const getDisplayMediaSuccessRef = useRef(getDisplayMediaSuccess);
    getDisplayMediaSuccessRef.current = getDisplayMediaSuccess;

    useEffect(() => {
        if (!screen || !navigator.mediaDevices?.getDisplayMedia) return;

        navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
            .then((stream) => getDisplayMediaSuccessRef.current(stream))
            .catch((error) => {
                console.error("Screen sharing failed:", error);
                setScreen(false);
            });
    }, [screen])

    let handleScreen = () => {
        if (screen) {
            stopScreenShareRef.current?.();
        } else {
            setScreen(true);
        }
    }

    // Host actions for managing waiting-room requests.
    const admitParticipant = (participantId) => {
        if (!isHost || !socketRef.current || !participantId) return;

        socketRef.current.emit("admit-participant", participantId);

        setPendingRequests((current) =>
            current.filter((request) => request.participantId !== participantId)
        );
    };

    const rejectParticipant = (participantId) => {
        if (!isHost || !socketRef.current || !participantId) return;

        socketRef.current.emit("reject-participant", participantId);

        setPendingRequests((current) =>
            current.filter((request) => request.participantId !== participantId)
        );
    };

    let sendMessage = () => {
        if (!message || !message.trim()) return;
        if (socketRef.current) {
            socketRef.current.emit("chat-message", message.trim(), username || "Guest");
            setMessage("");
        }
    }

    let handleEndCall = ({ destination = "lobby", notification = null } = {}) => {
        // Mark this as an intentional departure. If the host ends the room,
        // ignore the meeting-ended event on this same client.
        leavingToLobbyRef.current = destination === "lobby";
        sessionAdmittedRef.current = false;
        temporarilyInLobbyRef.current = false;

        // Stop camera, microphone and any remaining local media tracks.
        const activeLocalStream =
            window.localStream || localVideoRef.current?.srcObject;

        if (activeLocalStream) {
            activeLocalStream.getTracks().forEach(track => track.stop());
        }

        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach(track => track.stop());
            screenStreamRef.current = null;
            setLocalScreenStream(null);
        }

        setScreen(false);

        // Close all peer connections.
        Object.values(connections).forEach(pc => {
            try {
                pc.close();
            } catch (error) {
                console.error("Failed to close peer connection:", error);
            }
        });
        connections = {};

        // Disconnect immediately so the server removes this socket from the room.
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }

        // Close the shared AudioContext.
        if (audioCtx && audioCtx.state !== "closed") {
            audioCtx.close();
            audioCtx = null;
        }

        window.localStream = null;

        // Clear meeting-specific UI state.
        setVideos([]);
        videoRef.current = [];
        setMessages([]);
        setNewMessages(0);
        setMessage("");
        setPendingRequests([]);
        setIsHost(false);
        setWaitingForHost(false);
        setMeetingEnded(false);
        setJoinStatusMessage("");

        if (destination === "dashboard") {
            leavingToLobbyRef.current = false;
            routeTo(
                "/home",
                notification ? { state: { notification } } : undefined
            );
            return;
        }

        // Stay on the same meeting URL, but return to its join lobby.
        setaskForUsername(true);
    }



    return (
        <div>
            {meetingEnded ? (
                <main className="cad-shell">
                    <CadenceNetwork opacity={0.8} />
                    <section className="cad-lobby-layout">
                        <div className="cad-lobby-panel">
                            <div className="cad-eyebrow">Meeting ended</div>
                            <h1>
                                <HoverWords text="The host has" />{" "}
                                <HoverWords text="left." accent />
                            </h1>
                            <p>
                                This meeting has ended. Everyone has been disconnected.
                            </p>
                            <button
                                type="button"
                                className="cad-submit-btn"
                                onClick={() => routeTo("/home")}
                            >
                                Return to dashboard
                                <ArrowRight size={17} />
                            </button>
                        </div>
                    </section>
                </main>
            ) : waitingForHost ? (
                <main className="cad-shell">
                    <CadenceNetwork opacity={0.8} />
                    <header className="cad-shell-header">
                        <CadenceBrand to="/home" label="Cadence dashboard" />
                    </header>
                    <section className="cad-lobby-layout">
                        <div className="cad-lobby-panel">
                            <div className="cad-eyebrow">
                                <span className="cad-pulse-dot" />
                                Waiting room
                            </div>
                            <h1>
                                <HoverWords text="You're almost" />{" "}
                                <HoverWords text="there." accent />
                            </h1>
                            <p>
                                Your request has been sent. Please wait while the host admits you into the meeting.
                            </p>
                            <p style={{ color: "#fbbf24", marginTop: "1.5rem" }}>
                                Waiting for host approval...
                            </p>
                            <button
                                type="button"
                                className="cad-submit-btn"
                                onClick={() => handleEndCall({ destination: "dashboard" })}
                            >
                                Leave waiting room
                                <ArrowRight size={17} />
                            </button>
                        </div>
                    </section>
                </main>
            ) : askForUsername === true ?
                <main className="cad-shell">
                    <CadenceNetwork opacity={0.9} />

                    <header className="cad-shell-header">
                        <CadenceBrand to="/home" label="Cadence dashboard" />
                        <Link to="/home" className="cad-back-link">
                            Dashboard
                            <ArrowRight size={15} />
                        </Link>
                    </header>

                    <section className="cad-lobby-layout">
                        <div className="cad-lobby-stage">
                            <div className="cad-lobby-stage-bar">
                                <div className="cad-window-dots">
                                    <i />
                                    <i />
                                    <i />
                                </div>
                                <span>Camera preview</span>
                                <span className="cad-live-pill">
                                    <i /> READY
                                </span>
                            </div>
                            <div className="cad-lobby-video-wrap">
                                <video ref={localVideoRef} autoPlay muted playsInline></video>
                            </div>
                        </div>

                        <div className="cad-lobby-panel">
                            <div className="cad-eyebrow">
                                <span className="cad-pulse-dot" />
                                Ready to join
                            </div>
                            <h1>
                                <HoverWords text="Step into your" />{" "}
                                <HoverWords text="room." accent />
                            </h1>
                            <p>
                                Check your camera preview and enter your display name to join the conversation.
                            </p>

                            {joinStatusMessage && (
                                <div
                                    role="alert"
                                    style={{
                                        marginTop: "18px",
                                        marginBottom: "18px",
                                        padding: "14px 16px",
                                        borderRadius: "12px",
                                        background: "rgba(245, 158, 11, 0.10)",
                                        border: "1px solid rgba(245, 158, 11, 0.35)",
                                        color: "#fbbf24",
                                        fontSize: "0.9rem",
                                        lineHeight: 1.5
                                    }}
                                >
                                    <strong style={{ display: "block", marginBottom: "4px" }}>
                                        Request declined
                                    </strong>
                                    {joinStatusMessage}
                                </div>
                            )}

                            <form
                                className="cad-form"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    if (username.trim()) connect();
                                }}
                            >
                                <div className="cad-field">
                                    <label htmlFor="lobby-username">Display name</label>
                                    <input
                                        id="lobby-username"
                                        type="text"
                                        placeholder="Enter your name"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                    />
                                </div>

                                <button type="submit" className="cad-submit-btn">
                                    <LucideVideo size={17} />
                                    Join room
                                    <ArrowRight size={17} />
                                </button>
                            </form>
                        </div>
                    </section>

                    <footer className="cad-shell-footer">
                        <span>© {new Date().getFullYear()} Cadence</span>
                        <span>Meet better. Work closer.</span>
                    </footer>
                </main> :
                <div
                    ref={meetingLayoutRef}
                    className={`${styles.meetVideoContainer} ${showModal ? styles.chatOpen : ""} ${whiteboardOpen ? styles.whiteboardOpen : ""}`}
                    style={whiteboardOpen ? {
                        "--participant-pane-width": `${participantPaneWidth}%`
                    } : undefined}
                >
                    <CadenceNetwork opacity={0.22} />

                    {isHost && (
                        <>
                            {waitingRoomExpanded && (
                                <div style={{
                                    position: "fixed",
                                    bottom: "82px",
                                    left: "18px",
                                    zIndex: 1200,
                                    width: "min(340px, calc(100vw - 36px))",
                                    maxHeight: "min(420px, calc(100vh - 110px))",
                                    overflowY: "auto",
                                    padding: "16px",
                                    borderRadius: "16px",
                                    background: "rgba(18, 21, 24, 0.97)",
                                    border: "1px solid rgba(245, 158, 11, 0.3)",
                                    color: "#e8ecf0",
                                    boxShadow: "0 12px 40px rgba(0,0,0,0.4)",
                                    backdropFilter: "blur(16px)"
                                }}>
                                    <div style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        marginBottom: "10px"
                                    }}>
                                        <h3 style={{ margin: 0, fontSize: "1rem" }}>
                                            Waiting room ({pendingRequests.length})
                                        </h3>
                                        <IconButton
                                            size="small"
                                            aria-label="Collapse waiting room"
                                            onClick={() => {
                                                if (waitingRoomTimerRef.current) {
                                                    clearTimeout(waitingRoomTimerRef.current);
                                                    waitingRoomTimerRef.current = null;
                                                }
                                                setWaitingRoomExpanded(false);
                                            }}
                                            sx={{ color: "rgba(255,255,255,0.65)" }}
                                        >
                                            <CloseRoundedIcon fontSize="small" />
                                        </IconButton>
                                    </div>

                                    {pendingRequests.length === 0 ? (
                                        <p style={{
                                            margin: 0,
                                            color: "#9ca3af",
                                            fontSize: "0.9rem"
                                        }}>
                                            No pending requests.
                                        </p>
                                    ) : (
                                        pendingRequests.map((request) => (
                                            <div
                                                key={request.participantId}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    gap: "10px",
                                                    padding: "10px 0",
                                                    borderTop: "1px solid rgba(255,255,255,0.08)"
                                                }}
                                            >
                                                <span style={{ overflowWrap: "anywhere" }}>
                                                    {request.name}
                                                </span>
                                                <div style={{
                                                    display: "flex",
                                                    gap: "6px",
                                                    flexShrink: 0
                                                }}>
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        onClick={() => admitParticipant(request.participantId)}
                                                        sx={{
                                                            background: "#f59e0b",
                                                            color: "#111",
                                                            "&:hover": { background: "#fbbf24" }
                                                        }}
                                                    >
                                                        Admit
                                                    </Button>
                                                    <Button
                                                        size="small"
                                                        variant="outlined"
                                                        color="error"
                                                        onClick={() => rejectParticipant(request.participantId)}
                                                    >
                                                        Reject
                                                    </Button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}

                            <div style={{
                                position: "fixed",
                                bottom: "18px",
                                left: "18px",
                                zIndex: 1201
                            }}>
                                <IconButton
                                    aria-label={
                                        waitingRoomExpanded
                                            ? "Collapse waiting room"
                                            : "Expand waiting room"
                                    }
                                    onClick={() => {
                                        if (waitingRoomTimerRef.current) {
                                            clearTimeout(waitingRoomTimerRef.current);
                                            waitingRoomTimerRef.current = null;
                                        }
                                        setWaitingRoomExpanded(current => !current);
                                    }}
                                    sx={{
                                        width: "54px",
                                        height: "54px",
                                        color: "#111",
                                        background: "#f59e0b",
                                        border: "1px solid rgba(255,255,255,0.18)",
                                        boxShadow: "0 8px 28px rgba(0,0,0,0.4)",
                                        "&:hover": {
                                            background: "#fbbf24",
                                            transform: "translateY(-2px)"
                                        }
                                    }}
                                >
                                    <Badge
                                        badgeContent={pendingRequests.length}
                                        color="error"
                                        max={99}
                                        invisible={pendingRequests.length === 0}
                                        overlap="circular"
                                    >
                                        <PersonIcon />
                                    </Badge>
                                </IconButton>
                            </div>
                        </>
                    )}

                    {showModal ? <div className={styles.chatRoom}>
                        <div className={styles.chatContainer}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '18px 24px 14px',
                                borderBottom: '1px solid rgba(255,255,255,0.06)',
                                flexShrink: 0,
                            }}>
                                <h1 style={{
                                    margin: 0,
                                    fontSize: '1.3rem',
                                    fontWeight: 700,
                                    color: '#fff',
                                    padding: 0,
                                    border: 'none',
                                }}>Chat</h1>
                                <IconButton
                                    onClick={() => { setModal(false); }}
                                    sx={{
                                        color: 'rgba(255,255,255,0.5)',
                                        '&:hover': { color: '#fbbf24', background: 'rgba(245,158,11,0.12)' },
                                    }}
                                    size="small"
                                >
                                    <CloseRoundedIcon />
                                </IconButton>
                            </div>

                            <div className={styles.chattingDisplay}>

                                {messages.length > 0 ? messages.map((item, index) => {
                                    return (
                                        <div key={index} style={{
                                            padding: '10px 14px',
                                            background: 'rgba(255,255,255,0.04)',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(255,255,255,0.05)',
                                        }}>
                                            <p style={{
                                                fontWeight: 600,
                                                fontSize: '0.85rem',
                                                color: '#fbbf24',
                                                margin: '0 0 4px 0',
                                            }}>{item.sender}</p>
                                            <p style={{
                                                margin: 0,
                                                fontSize: '0.9rem',
                                                color: 'rgba(255,255,255,0.85)',
                                                lineHeight: 1.5,
                                            }}>{item.data}</p>
                                        </div>
                                    )
                                }) : <p style={{
                                    color: 'rgba(255,255,255,0.3)',
                                    textAlign: 'center',
                                    marginTop: '2rem',
                                    fontSize: '0.9rem',
                                }}>Start a conversation</p>}

                            </div>
                            <div className={styles.chattingArea}>
                                <TextField
                                    value={message || ""}
                                    onChange={(e) => setMessage(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            sendMessage();
                                        }
                                    }}
                                    id="chat-input"
                                    placeholder="Type a message..."
                                    variant="outlined"
                                    fullWidth
                                    size="small"
                                    sx={{
                                        '& .MuiOutlinedInput-root': {
                                            backgroundColor: 'rgba(255,255,255,0.05)',
                                            borderRadius: '12px',
                                            color: '#fff',
                                            fontSize: '0.9rem',
                                            '& fieldset': { borderColor: 'rgba(255,255,255,0.1)' },
                                            '&:hover fieldset': { borderColor: 'rgba(245,158,11,0.3)' },
                                            '&.Mui-focused fieldset': { borderColor: '#fbbf24' },
                                        },
                                        '& .MuiInputBase-input::placeholder': {
                                            color: 'rgba(255,255,255,0.3)',
                                            opacity: 1,
                                        },
                                    }}
                                />
                                <IconButton
                                    onClick={sendMessage}
                                    sx={{
                                        background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                        color: '#fff',
                                        borderRadius: '12px',
                                        width: '42px',
                                        height: '42px',
                                        flexShrink: 0,
                                        '&:hover': {
                                            background: 'linear-gradient(135deg, #fbbf24, #f59e0b)',
                                        },
                                    }}
                                >
                                    <SendRoundedIcon fontSize="small" />
                                </IconButton>
                            </div>
                        </div>
                    </div> : <></>}


                    <div className={styles.buttonContainers}>
                        <IconButton
                            onClick={handleVideo}
                            sx={{
                                color: video ? '#fff' : '#ff5e62',
                                background: video ? 'rgba(255,255,255,0.08)' : 'rgba(255,94,98,0.15)',
                                borderRadius: '14px',
                                width: '52px',
                                height: '52px',
                                transition: 'all 0.2s ease',
                                '&:hover': { background: video ? 'rgba(255,255,255,0.14)' : 'rgba(255,94,98,0.25)' },
                            }}
                        >
                            {video ? <VideocamTwoToneIcon /> : <VideocamOffTwoToneIcon />}
                        </IconButton>

                        <IconButton
                            onClick={handlleAudio}
                            sx={{
                                color: audio ? '#fff' : '#ff5e62',
                                background: audio ? 'rgba(255,255,255,0.08)' : 'rgba(255,94,98,0.15)',
                                borderRadius: '14px',
                                width: '52px',
                                height: '52px',
                                transition: 'all 0.2s ease',
                                '&:hover': { background: audio ? 'rgba(255,255,255,0.14)' : 'rgba(255,94,98,0.25)' },
                            }}
                        >
                            {audio ? <MicNoneTwoToneIcon /> : <MicOffTwoToneIcon />}
                        </IconButton>

                        <IconButton
                            onClick={handleEndCall}
                            sx={{
                                background: 'linear-gradient(135deg, #ff5e62, #d63031)',
                                color: '#fff',
                                borderRadius: '14px',
                                width: '56px',
                                height: '56px',
                                boxShadow: '0 4px 18px rgba(255,94,98,0.35)',
                                transition: 'all 0.2s ease',
                                '&:hover': {
                                    background: 'linear-gradient(135deg, #e64c50, #b52828)',
                                    transform: 'scale(1.05)',
                                },
                            }}
                        >
                            <CallEndTwoToneIcon />
                        </IconButton>

                        {screenAvailable === true ?
                            <IconButton
                                onClick={handleScreen}
                                sx={{
                                    color: screen ? '#fbbf24' : '#fff',
                                    background: screen ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.08)',
                                    borderRadius: '14px',
                                    width: '52px',
                                    height: '52px',
                                    transition: 'all 0.2s ease',
                                    '&:hover': { background: screen ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.14)' },
                                }}
                            >
                                {screen ? <ScreenShare /> : <ScreenShareOff />}
                            </IconButton> : <></>}

                        <IconButton
                            onClick={toggleWhiteboard}
                            aria-label="Toggle collaborative whiteboard"
                            title="Whiteboard"
                            sx={{
                                color: whiteboardOpen ? "#fbbf24" : "#fff",
                                background: whiteboardOpen
                                    ? "rgba(245,158,11,0.15)"
                                    : "rgba(255,255,255,0.08)",
                                borderRadius: "14px",
                                width: "52px",
                                height: "52px",
                                "&:hover": {
                                    background: "rgba(245,158,11,0.2)"
                                }
                            }}
                        >
                            <PenTool />
                        </IconButton>

                        <Badge
                            badgeContent={newMessages}
                            invisible={showModal || newMessages === 0}
                            max={99}
                            sx={{
                                '& .MuiBadge-badge': {
                                    background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                                    color: '#fff',
                                    fontWeight: 700,
                                    fontSize: '0.7rem',
                                    minWidth: '20px',
                                    height: '20px',
                                    borderRadius: '10px',
                                    boxShadow: '0 2px 8px rgba(245,158,11,0.4)',
                                },
                            }}
                        >
                            <IconButton
                                onClick={() => {
                                    if (whiteboardOpen) {
                                        socketRef.current?.emit("whiteboard-toggle", false);
                                    }

                                    setModal(current => !current);
                                }}
                                sx={{
                                    color: showModal ? '#fbbf24' : '#fff',
                                    background: showModal ? 'rgba(245,158,11,0.15)' : 'rgba(255,255,255,0.08)',
                                    borderRadius: '14px',
                                    width: '52px',
                                    height: '52px',
                                    transition: 'all 0.2s ease',
                                    '&:hover': { background: showModal ? 'rgba(245,158,11,0.25)' : 'rgba(255,255,255,0.14)' },
                                }}
                            >
                                <ChatIcon />
                            </IconButton>
                        </Badge>
                    </div>

                    <div className={styles.conferenceView}>
                        <div className={styles.videoTile}>
                            <video
                                className={styles.localParticipantVideo}
                                ref={(element) => {
                                    localVideoRef.current = element;

                                    const stream = window.localStream;

                                    if (element && stream && element.srcObject !== stream) {
                                        element.srcObject = stream;

                                        element.play().catch((error) => {
                                            console.error("Local meeting video playback failed:", error);
                                        });
                                    }
                                }}
                                autoPlay
                                muted
                                playsInline
                            />
                            <span className={styles.participantLabel}>You · {username.trim() || "Guest"}</span>
                        </div>

                        {localScreenStream && (
                            <div className={`${styles.videoTile} ${styles.screenShareTile}`}>
                                <video
                                    className={styles.screenShareVideo}
                                    ref={(element) => {
                                        if (element && element.srcObject !== localScreenStream) {
                                            element.srcObject = localScreenStream;
                                        }
                                    }}
                                    autoPlay
                                    muted
                                    playsInline
                                />
                                <span className={styles.participantLabel}>You · Screen</span>
                            </div>
                        )}

                        {videos.map((participant) => (
                            <div
                                className={`${styles.videoTile} ${participant.isScreen ? styles.screenShareTile : ""}`}
                                key={`${participant.socketId}-${participant.streamId}`}
                            >
                                <video
                                    data-socket={participant.socketId}
                                    ref={(ref) => {
                                        if (
                                            ref &&
                                            participant.stream &&
                                            ref.srcObject !== participant.stream
                                        ) {
                                            ref.srcObject = participant.stream;
                                        }
                                    }}
                                    autoPlay
                                    playsInline
                                />
                                <span className={styles.participantLabel}>
                                    {participant.name || "Participant"}{participant.isScreen ? " · Screen" : ""}
                                </span>
                            </div>
                        ))}
                    </div>

                    {whiteboardOpen && (
                        <div
                            className={styles.whiteboardResizeHandle}
                            role="separator"
                            aria-orientation="vertical"
                            aria-label="Resize participant and whiteboard panels"
                            aria-valuemin={20}
                            aria-valuemax={65}
                            aria-valuenow={Math.round(participantPaneWidth)}
                            tabIndex={0}
                            onPointerDown={handleResizePointerDown}
                            onKeyDown={handleResizeKeyDown}
                        >
                            <span />
                        </div>
                    )}

                    <WhiteboardPanel
                        open={whiteboardOpen}
                        onClose={() => {
                            socketRef.current?.emit("whiteboard-toggle", false);
                        }}
                        initialData={whiteboardScene}
                        editors={whiteboardEditors}
                        onSceneChange={handleWhiteboardChange}
                        onApiReady={(api) => {
                            whiteboardApiRef.current = api;
                        }}
                    />

                </div>}
        </div>
    );
}