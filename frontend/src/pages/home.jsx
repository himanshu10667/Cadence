import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Video,
  VideoIcon,
  Clock3,
  LogOut,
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
import "../App.css";

export function HomeComponent() {
  const navigate = useNavigate();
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

    const randomCode = Array.from(bytes, byte =>
      byte.toString(16).padStart(2, "0")
    ).join("").toUpperCase();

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
    <main className="mf-dashboard">
      <header className="mf-dashboard-nav">
        <a href="/" className="mf-brand" aria-label="MeetFlow home">
          <span className="mf-brand-icon">
            <img src="/brand/meetflow-logo-master.png" alt="" />
          </span>
          <span>meet<span>flow</span></span>
        </a>

        <nav className="mf-dashboard-nav-actions">
          <button
            className="mf-dashboard-history-link"
            onClick={() => navigate("/history")}
          >
            <History size={17} />
            Meeting history
          </button>

          <button className="mf-dashboard-logout" onClick={logout}>
            <LogOut size={17} />
            <span>Log out</span>
          </button>
        </nav>
      </header>

      <div className="mf-dashboard-content">
        <section className="mf-dashboard-welcome">
          <div>
            <div className="mf-dashboard-eyebrow">
              <span />
              YOUR MEETING SPACE
            </div>

            <h1>
              Let's make something
              <br />
              <span>happen today.</span>
            </h1>

            <p>
              Start a conversation, bring your team together,
              or jump back into a recent meeting.
            </p>
          </div>

          <div className="mf-dashboard-welcome-icon">
            <Users size={36} />
          </div>
        </section>

        <section className="mf-dashboard-actions">
          <article className="mf-dashboard-create">
            <div className="mf-dashboard-action-icon">
              <VideoIcon size={23} />
            </div>

            <div>
              <span className="mf-dashboard-card-label">START SOMETHING NEW</span>
              <h2>Create a meeting</h2>
              <p>
                Start a new meeting and invite others to join you.
              </p>
            </div>

            <button
              className="mf-dashboard-primary"
              onClick={createMeeting}
              disabled={joining}
            >
              {joining ? (
                <LoaderCircle size={18} className="mf-dashboard-spinner" />
              ) : (
                <Plus size={19} />
              )}
              Create new meeting
              <ArrowRight size={17} />
            </button>
          </article>

          <article className="mf-dashboard-join">
            <div className="mf-dashboard-action-icon secondary">
              <Link2 size={22} />
            </div>

            <div>
              <span className="mf-dashboard-card-label">HAVE A MEETING CODE?</span>
              <h2>Join a meeting</h2>
              <p>Enter the code shared with you to join a room.</p>
            </div>

            <form
              className="mf-dashboard-join-form"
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
                {!joining && <ArrowRight size={17} />}
              </button>
            </form>
          </article>
        </section>

        {error && (
          <div className="mf-dashboard-error" role="alert">
            {error}
          </div>
        )}

        <section className="mf-dashboard-recent">
          <div className="mf-dashboard-section-heading">
            <div>
              <span className="mf-dashboard-card-label">PICK UP WHERE YOU LEFT OFF</span>
              <h2>Recent meetings</h2>
            </div>

            <button
              className="mf-dashboard-view-all"
              onClick={() => navigate("/history")}
            >
              View all
              <ArrowRight size={16} />
            </button>
          </div>

          {loadingHistory ? (
            <div className="mf-dashboard-empty">
              <LoaderCircle size={24} className="mf-dashboard-spinner" />
              <p>Loading your meetings...</p>
            </div>
          ) : recentMeetings.length > 0 ? (
            <div className="mf-dashboard-meeting-list">
              {recentMeetings.map((meeting, index) => (
                <article
                  className="mf-dashboard-meeting"
                  key={meeting._id || `${meeting.meetingCode}-${index}`}
                >
                  <div className="mf-dashboard-meeting-icon">
                    <Video size={20} />
                  </div>

                  <div className="mf-dashboard-meeting-info">
                    <strong>{meeting.meetingCode || "Meeting"}</strong>
                    <span>
                      <CalendarDays size={13} />
                      {formatDate(meeting.date)}
                    </span>
                  </div>

                  <button
                    className="mf-dashboard-copy"
                    onClick={() => copyMeetingCode(meeting.meetingCode)}
                    aria-label={`Copy ${meeting.meetingCode}`}
                    title="Copy meeting code"
                  >
                    {copiedCode === meeting.meetingCode ? (
                      <Check size={17} />
                    ) : (
                      <Copy size={17} />
                    )}
                  </button>

                  <button
                    className="mf-dashboard-rejoin"
                    onClick={() => navigate(`/${encodeURIComponent(meeting.meetingCode)}`)}
                  >
                    Rejoin
                    <ArrowRight size={15} />
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="mf-dashboard-empty">
              <div className="mf-dashboard-empty-icon">
                <Clock3 size={25} />
              </div>
              <h3>No meetings yet</h3>
              <p>
                Your recent meetings will show up here.
                Start your first conversation!
              </p>
            </div>
          )}
        </section>

        <footer className="mf-dashboard-footer">
          <span>© {new Date().getFullYear()} MeetFlow</span>
          <span>Meet better. Work closer.</span>
        </footer>
      </div>
    </main>
  );
}

const AuthenticatedHome = withAuth(HomeComponent);
export default AuthenticatedHome;
