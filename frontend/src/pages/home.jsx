import { useContext, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Video,
  VideoIcon,
  Clock3,
  ArrowRight,
  Plus,
  History,
  Users,
  Copy,
  Check,
  LoaderCircle,
  CalendarDays,
  Link2,
} from "lucide-react";

import { AuthContext } from "../contexts/AuthContext.jsx";
import withAuth from "../utils/withAuth.jsx";
import CadenceNetwork from "../components/CadenceNetwork.jsx";
import HoverWords from "../components/HoverWords.jsx";
import ProfileMenu from "../components/ProfileMenu.jsx";
import "../styles/cadenceTheme.css";
import "../styles/landing.css";
import "../styles/cadenceApp.css";

function CadenceMark() {
  return (
    <span className="cad-brand-mark" aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <circle cx="3.5" cy="8" r="2" fill="currentColor" />
        <circle cx="12.5" cy="3.5" r="2" fill="currentColor" />
        <circle cx="12.5" cy="12.5" r="2" fill="currentColor" />
        <path
          d="M5.2 7.1L10.8 4.4M5.2 8.9L10.8 11.6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function HomeComponent() {
  const navigate = useNavigate();

  const location = useLocation();

  const [notification, setNotification] = useState(
    location.state?.notification || null
  );

  useEffect(() => {
      if (location.state?.notification) {
          setNotification(location.state.notification);
      }
  }, [location.state]);

  useEffect(() => {
      if (!notification) return;

      const timeout = window.setTimeout(() => {
          setNotification(null);
      }, 6000);

      return () => window.clearTimeout(timeout);
  }, [notification]);


  const { addToUserHistory, getHistoryOfuser } = useContext(AuthContext);

  const [meetingCode, setMeetingCode] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [copiedCode, setCopiedCode] = useState("");

  useEffect(() => {
    let active = true;

    const fetchHistory = async () => {
      try {
        const history = await getHistoryOfuser();

        if (active) {
          setMeetings(Array.isArray(history) ? history : []);
        }
      } catch {
        if (active) {
          setMeetings([]);
        }
      } finally {
        if (active) {
          setLoadingHistory(false);
        }
      }
    };

    fetchHistory();

    return () => {
      active = false;
    };
  }, [getHistoryOfuser]);

  const openMeeting = async (code) => {
    const cleanCode = code.trim();

    if (!cleanCode) {
      setError("Enter a meeting code to continue.");
      return;
    }

    setError("");
    setJoining(true);

    try {
      await addToUserHistory(cleanCode);
      navigate(`/${encodeURIComponent(cleanCode)}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to join right now. Please try again."
      );
    } finally {
      setJoining(false);
    }
  };

  const createMeeting = async () => {
    const bytes = new Uint8Array(5);

    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      bytes.forEach((_, index) => {
        bytes[index] = Math.floor(Math.random() * 256);
      });
    }

    const randomCode = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0")
    )
      .join("")
      .toUpperCase();

    const code = `MF-${randomCode}`;
    await openMeeting(code);
  };

  const formatDate = (value) => {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  };

  const copyMeetingCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      setError("Could not copy the meeting code.");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/auth?mode=login", { replace: true });
  };

  const recentMeetings = meetings.slice(0, 4);

  return (
    <main className="cad-shell">
      <CadenceNetwork />

      {notification && (
          <div
              role="alert"
              style={{
                  position: "fixed",
                  bottom: "24px",
                  right: "24px",
                  zIndex: 1500,

                  width: "min(380px, calc(100vw - 32px))",
                  padding: "16px",
                  borderRadius: "14px",
                  background: "rgba(18, 21, 24, 0.97)",
                  border: "1px solid rgba(245, 158, 11, 0.4)",
                  color: "#e8ecf0",
                  boxShadow: "0 12px 40px rgba(0,0,0,0.35)"
              }}
          >
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                  <strong>{notification.title}</strong>
                  <button
                      type="button"
                      aria-label="Dismiss notification"
                      onClick={() => setNotification(null)}
                      style={{
                          background: "transparent",
                          border: 0,
                          color: "#9ca3af",
                          cursor: "pointer",
                          fontSize: "18px"
                      }}
                  >
                      ×
                  </button>
              </div>

              <p style={{ margin: "8px 0 0", color: "#b8c0c8", fontSize: "0.9rem" }}>
                  {notification.message}
              </p>
          </div>
      )}


      <header className="cad-shell-header">
        <Link to="/home" className="cad-brand" aria-label="Cadence dashboard">
          <CadenceMark />
          <span>cadence</span>
        </Link>

        <nav className="cad-dash-nav-actions">
          <button
            type="button"
            className="cad-nav-btn"
            onClick={() => navigate("/history")}
          >
            <History size={16} />
            Meeting history
          </button>

          <ProfileMenu />
        </nav>
      </header>

      <div className="cad-dash-content">
        <section className="cad-dash-welcome">
          <div>
            <div className="cad-eyebrow">
              <span className="cad-pulse-dot" />
              Your meeting space
            </div>

            <h1>
              <HoverWords text="Let's make something" />
              <br />
              <HoverWords text="happen today." accent />
            </h1>

            <p>
              Start a conversation, bring your team together, or jump back into
              a recent meeting.
            </p>
          </div>

          <div className="cad-dash-welcome-icon">
            <Users size={30} />
          </div>
        </section>

        <section className="cad-dash-actions">
          <article className="cad-dash-card">
            <div>
              <div className="cad-card-icon">
                <VideoIcon size={21} />
              </div>
              <span className="cad-section-label" style={{ marginBottom: 0 }}>
                Start something new
              </span>
              <h2>Create a meeting</h2>
              <p>Start a new meeting and invite others to join you.</p>
            </div>

            <button
              type="button"
              className="cad-submit-btn"
              onClick={createMeeting}
              disabled={joining}
            >
              {joining ? (
                <LoaderCircle size={18} className="cad-spinner" />
              ) : (
                <Plus size={18} />
              )}
              Create new meeting
              <ArrowRight size={17} />
            </button>
          </article>

          <article className="cad-dash-card">
            <div>
              <div className="cad-card-icon">
                <Link2 size={21} />
              </div>
              <span className="cad-section-label" style={{ marginBottom: 0 }}>
                Have a meeting code?
              </span>
              <h2>Join a meeting</h2>
              <p>Enter the code shared with you to join a room.</p>
            </div>

            <form
              className="cad-join-form"
              onSubmit={(event) => {
                event.preventDefault();
                openMeeting(meetingCode);
              }}
            >
              <input
                type="text"
                placeholder="Enter meeting code"
                value={meetingCode}
                onChange={(event) => setMeetingCode(event.target.value)}
                aria-label="Meeting code"
              />

              <button type="submit" disabled={joining}>
                {joining ? "Joining..." : "Join"}
                {!joining && <ArrowRight size={16} />}
              </button>
            </form>
          </article>
        </section>

        {error && (
          <div className="cad-error-banner" role="alert">
            {error}
          </div>
        )}

        <section className="cad-recent-section">
          <div className="cad-recent-head">
            <div>
              <span className="cad-section-label" style={{ marginBottom: 0 }}>
                Pick up where you left off
              </span>
              <h2>Recent meetings</h2>
            </div>

            <button
              type="button"
              className="cad-nav-btn"
              onClick={() => navigate("/history")}
            >
              View all
              <ArrowRight size={15} />
            </button>
          </div>

          {loadingHistory ? (
            <div className="cad-empty-box">
              <LoaderCircle size={24} className="cad-spinner" />
              <p style={{ marginTop: "0.75rem" }}>Loading your meetings...</p>
            </div>
          ) : recentMeetings.length > 0 ? (
            <div className="cad-meeting-list">
              {recentMeetings.map((meeting, index) => (
                <article
                  className="cad-meeting-row"
                  key={meeting._id || `${meeting.meetingCode}-${index}`}
                >
                  <div className="cad-card-icon" style={{ marginBottom: 0 }}>
                    <Video size={18} />
                  </div>

                  <div className="cad-meeting-info">
                    <strong>{meeting.meetingCode || "Meeting"}</strong>
                    <span>
                      <CalendarDays size={13} />
                      {formatDate(meeting.date)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="cad-icon-btn"
                    onClick={() => copyMeetingCode(meeting.meetingCode)}
                    aria-label={`Copy ${meeting.meetingCode}`}
                    title="Copy meeting code"
                  >
                    {copiedCode === meeting.meetingCode ? (
                      <Check size={16} />
                    ) : (
                      <Copy size={16} />
                    )}
                  </button>

                  <button
                    type="button"
                    className="cad-rejoin-btn"
                    onClick={() =>
                      navigate(`/${encodeURIComponent(meeting.meetingCode)}`)
                    }
                  >
                    Rejoin
                    <ArrowRight size={14} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="cad-empty-box">
              <div className="cad-card-icon" style={{ margin: "0 auto" }}>
                <Clock3 size={22} />
              </div>
              <h3>No meetings yet</h3>
              <p>
                Your recent meetings will show up here. Start your first
                conversation!
              </p>
            </div>
          )}
        </section>
      </div>

      <footer className="cad-shell-footer">
        <span>© {new Date().getFullYear()} Cadence</span>
        <span>Meet better. Work closer.</span>
      </footer>
    </main>
  );
}

const AuthenticatedHome = withAuth(HomeComponent);
export default AuthenticatedHome;
