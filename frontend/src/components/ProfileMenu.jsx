import { useContext, useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, UserRound } from "lucide-react";
import { AuthContext } from "../contexts/AuthContext.jsx";

export default function ProfileMenu() {
    const { userData, getCurrentUser, logout } = useContext(AuthContext);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(!userData);
    const menuRef = useRef(null);

    useEffect(() => {
        let active = true;

        if (!userData) {
            getCurrentUser()
                .catch((error) => {
                    console.error("Could not load profile:", error);
                })
                .finally(() => {
                    if (active) setLoading(false);
                });
        } else {
            setLoading(false);
        }

        return () => {
            active = false;
        };
    }, [userData, getCurrentUser]);

    useEffect(() => {
        const handlePointerDown = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setOpen(false);
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const displayName = loading
        ? "Loading profile…"
        : userData?.name || "Account";

    const displayUsername = userData?.username
        ? `@${userData.username}`
        : "";

    return (
        <div ref={menuRef} style={{ position: "relative", flexShrink: 0 }}>
            <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={open}
                onClick={() => setOpen((current) => !current)}
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    padding: "6px 10px",
                    borderRadius: "999px",
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: open
                        ? "rgba(245,158,11,0.12)"
                        : "rgba(255,255,255,0.04)",
                    color: "#e8ecf0",
                    cursor: "pointer",
                    font: "inherit"
                }}
            >
                <span style={{
                    width: "34px",
                    height: "34px",
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    background: "rgba(245,158,11,0.15)",
                    color: "#f59e0b"
                }}>
                    <UserRound size={18} />
                </span>
                <span style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    maxWidth: "130px",
                    lineHeight: 1.3
                }}>
                    <span style={{
                        fontSize: "0.82rem",
                        fontWeight: 650,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: "130px"
                    }}>
                        {displayName}
                    </span>
                    {displayUsername && (
                        <span style={{
                            color: "#9ca3af",
                            fontSize: "0.7rem"
                        }}>
                            {displayUsername}
                        </span>
                    )}
                </span>
                <ChevronDown
                    size={15}
                    style={{
                        color: "#9ca3af",
                        transform: open ? "rotate(180deg)" : "none",
                        transition: "transform 160ms ease"
                    }}
                />
            </button>

            {open && (
                <div
                    role="menu"
                    style={{
                        position: "absolute",
                        top: "calc(100% + 10px)",
                        right: 0,
                        width: "min(260px, calc(100vw - 32px))",
                        padding: "10px",
                        borderRadius: "15px",
                        background: "rgba(18,21,24,0.98)",
                        border: "1px solid rgba(245,158,11,0.22)",
                        boxShadow: "0 16px 42px rgba(0,0,0,0.42)",
                        backdropFilter: "blur(18px)",
                        zIndex: 1500
                    }}
                >
                    <div style={{
                        padding: "10px 10px 13px",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        marginBottom: "7px"
                    }}>
                        <div style={{
                            color: "#e8ecf0",
                            fontWeight: 650,
                            fontSize: "0.9rem",
                            overflowWrap: "anywhere"
                        }}>
                            {displayName}
                        </div>
                        <div style={{
                            color: "#9ca3af",
                            fontSize: "0.78rem",
                            marginTop: "4px",
                            overflowWrap: "anywhere"
                        }}>
                            {displayUsername || "Signed-in account"}
                        </div>
                    </div>

                    <button
                        type="button"
                        role="menuitem"
                        onClick={logout}
                        style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            padding: "11px 10px",
                            border: 0,
                            borderRadius: "9px",
                            background: "transparent",
                            color: "#fca5a5",
                            cursor: "pointer",
                            font: "inherit",
                            fontSize: "0.86rem",
                            textAlign: "left"
                        }}
                        onMouseEnter={(event) => {
                            event.currentTarget.style.background = "rgba(239,68,68,0.1)";
                        }}
                        onMouseLeave={(event) => {
                            event.currentTarget.style.background = "transparent";
                        }}
                    >
                        <LogOut size={16} />
                        Log out
                    </button>
                </div>
            )}
        </div>
    );
}
