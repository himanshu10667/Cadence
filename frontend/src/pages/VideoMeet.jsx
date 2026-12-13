import React, { useRef, useState, useEffect, useCallback } from "react";
import { TextField, Button, IconButton, Badge } from "@mui/material";
import io from "socket.io-client";
import { useNavigate } from "react-router-dom";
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
    let [screenAvailable, setScreenAvailable] = useState(); // does browser support screen sharing
    let [messages, setMessages] = useState([]); // all chat messages
    let [message, setMessage] = useState(""); // current chat message
    let [newMessages, setNewMessages] = useState(0); // unread messages
    let [askForUsername, setaskForUsername] = useState(true); // for guest mode login
    let [username, setUsername] = useState(""); // for guest mode
    let [videos, setVideos] = useState([]);
    const screenStreamRef = useRef(null);
    const [localScreenStream, setLocalScreenStream] = useState(null);

    // Keep the socket message handler synchronized with chat visibility.
    useEffect(() => {
        showModalRef.current = showModal;

        if (showModal) {
            setNewMessages(0);
        }
    }, [showModal]);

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
        if (askForUsername) return;

        const videoElement = localVideoRef.current;
        const stream = window.localStream;

        if (videoElement && stream) {
            videoElement.srcObject = stream;
            videoElement.play().catch((error) => {
                console.error("Local video playback failed:", error);
            });
        }
    }, [askForUsername]);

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


    let connectToSocketServer = () => {
        socketRef.current = io.connect(server_url);

        socketRef.current.on("signal", gotMessageFromServer);

        socketRef.current.on("chat-message", addMessage);

        socketRef.current.on("screen-share-stopped", (participantId) => {
            setVideos(currentVideos => {
                const updatedVideos = currentVideos.filter(video =>
                    !(video.socketId === participantId && video.isScreen)
                );

                videoRef.current = updatedVideos;
                return updatedVideos;
            });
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
        setaskForUsername(false);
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

        const stopScreenShare = () => {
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
        setScreen(!screen);
    }

    let sendMessage = () => {
        if (!message || !message.trim()) return;
        if (socketRef.current) {
            socketRef.current.emit("chat-message", message.trim(), username || "Guest");
            setMessage("");
        }
    }

    let handleEndCall = () => {
        // 1. Stop all local media tracks (camera/mic/screen)
        try {
            let tracks = localVideoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
        } catch (error) {
            console.error("Failed to stop local media tracks:", error);
        }

        if (screenStreamRef.current) {
            screenStreamRef.current.getTracks().forEach(track => track.stop());
            screenStreamRef.current = null;
            setLocalScreenStream(null);
        }

        // 2. Close all RTCPeerConnections — stops media flow and frees bandwidth/CPU
        Object.values(connections).forEach(pc => {
            try {
                pc.close();
            } catch (error) {
                console.error("Failed to close peer connection:", error);
            }
        });
        connections = {}; // clear module-level object so stale refs don't persist into next call

        // 3. Explicitly disconnect the socket — server fires 'disconnect' immediately
        //    instead of waiting for the default timeout (~30s), so other users see you leave right away
        if (socketRef.current) {
            socketRef.current.disconnect();
        }

        // 4. Close the shared AudioContext if it exists
        if (audioCtx && audioCtx.state !== 'closed') {
            audioCtx.close();
            audioCtx = null;
        }

        // 5. Clear the window-level stream reference
        window.localStream = null;

        // 6. Reset all UI state so stale data doesn't persist if user rejoins
        setVideos([]);
        videoRef.current = [];   // clear the ref too — prevents ghost video canvases
        setMessages([]);         // clear chat history
        setNewMessages(0);       // reset unread badge
        setMessage("");          // clear unsent chat input

        routeTo("/home");
    }



    return (
        <div>
            {askForUsername === true ?
                <main className="cad-shell">
                    <CadenceNetwork opacity={0.9} />

                    <header className="cad-shell-header">
                        <CadenceBrand to="/home" label="Cadence dashboard" />
                        <a href="/home" className="cad-back-link">
                            Dashboard
                            <ArrowRight size={15} />
                        </a>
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
                <div className={`${styles.meetVideoContainer} ${showModal ? styles.chatOpen : ""}`}>
                    <CadenceNetwork opacity={0.22} />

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
                                onClick={() => { setModal(!showModal); }}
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

                </div>}
        </div>
    );
}