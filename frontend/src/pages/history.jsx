import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  Video,
} from "lucide-react";
import { AuthContext } from "../contexts/AuthContext";
import CadenceBrand from "../components/CadenceBrand.jsx";
import HoverWords from "../components/HoverWords.jsx";
import CadenceNetwork from "../components/CadenceNetwork.jsx";
import ProfileMenu from "../components/ProfileMenu.jsx";
import withAuth from "../utils/withAuth.jsx";
import "../styles/cadenceTheme.css";
import "../styles/landing.css";
import "../styles/cadenceApp.css";

function History() {
  const { getHistoryOfuser } = useContext(AuthContext);
  const [meetings, setMeetings] = useState([]);
  const routeTo = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await getHistoryOfuser();
        setMeetings(Array.isArray(history) ? history : []);
      } catch {
        setMeetings([]);
      }
    };
    fetchHistory();
  }, [getHistoryOfuser]);

  const formatDate = (dateString) => {
    if (!dateString) return "Date unavailable";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  return (
    <main className="cad-shell">
      <CadenceNetwork />
      <header className="cad-shell-header">
        <CadenceBrand to="/home" label="Cadence dashboard" />

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "12px"
        }}>
          <button
            type="button"
            className="cad-nav-btn"
            onClick={() => routeTo("/home")}
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </button>
          <ProfileMenu />
        </div>
      </header>

      <div className="cad-dash-content">
        <section className="cad-dash-welcome">
          <div>
            <div className="cad-eyebrow">
              <span className="cad-pulse-dot" />
              Your activity
            </div>
            <h1>
              <HoverWords text="Meeting" /> <HoverWords text="history." accent />
            </h1>
            <p>Review your past rooms or jump back into any conversation.</p>
          </div>
        </section>

        {meetings.length > 0 ? (
          <div className="cad-meeting-list">
            {meetings.map((e, i) => (
              <article
                className="cad-meeting-row"
                key={e._id || `${e.meetingCode}-${i}`}
              >
                <div className="cad-card-icon" style={{ marginBottom: 0 }}>
                  <Video size={18} />
                </div>

                <div className="cad-meeting-info">
                  <strong>{e.meetingCode}</strong>
                  <span>
                    <CalendarDays size={13} />
                    {formatDate(e.date)}
                  </span>
                </div>

                <button
                  type="button"
                  className="cad-rejoin-btn"
                  onClick={() => routeTo(`/${encodeURIComponent(e.meetingCode)}`)}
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
            <h3>No meeting history yet</h3>
            <p>Your past meetings will appear here once you join a room.</p>
          </div>
        )}
      </div>

      <footer className="cad-shell-footer">
        <span>© {new Date().getFullYear()} Cadence</span>
        <span>Meet better. Work closer.</span>
      </footer>
    </main>
  );
}

const AuthenticatedHistory = withAuth(History);
export default AuthenticatedHistory;
