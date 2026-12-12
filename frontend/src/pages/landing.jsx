import { createElement } from "react";
import {
  ArrowRight,
  Video,
  Users,
  MonitorUp,
  MessageCircle,
  ShieldCheck,
  Zap,
  Play,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import "../App.css";

const features = [
  {
    icon: Video,
    title: "Crystal-clear video",
    description:
      "Stay connected with smooth, real-time video conversations.",
  },
  {
    icon: Users,
    title: "Meet as a team",
    description:
      "Bring people together in one space, wherever they are.",
  },
  {
    icon: MonitorUp,
    title: "Share your screen",
    description:
      "Present ideas, collaborate and walk through your work.",
  },
  {
    icon: MessageCircle,
    title: "Chat in real time",
    description:
      "Keep conversations flowing without interrupting the meeting.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <main className="mf-landing">
      <header className="mf-navbar">
        <Link to="/" className="mf-brand" aria-label="MeetFlow home">
          <span className="mf-brand-icon">
            <img src="/brand/meetflow-logo-master.png" alt="" />
          </span>
          <span>meet<span>flow</span></span>
        </Link>

        <nav className="mf-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <button
            className="mf-nav-guest"
            onClick={() => navigate("/guestLink")}
          >
            Join as guest
          </button>
          <Link to="/auth?mode=login" className="mf-nav-login" target="_blank" rel="noopener noreferrer">
            Sign in
          </Link>
          <Link to="/auth?mode=register" className="mf-nav-cta" target="_blank" rel="noopener noreferrer">
            Get started <ArrowRight size={16} />
          </Link>
        </nav>
      </header>

      <section className="mf-hero">
        <div className="mf-hero-content">
          <div className="mf-eyebrow">
            <span className="mf-status-dot" />
            YOUR SPACE TO CONNECT
          </div>

          <h1>
            Great conversations
            <br />
            start <span>here.</span>
          </h1>

          <p className="mf-hero-description">
            Bring your people together, share ideas and make
            every conversation count. Meetings should feel
            effortless.
          </p>

          <div className="mf-hero-actions">
            <Link to="/auth?mode=register" className="mf-primary-button" target="_blank" rel="noopener noreferrer">
              Start a meeting <ArrowRight size={18} />
            </Link>

            <button
              className="mf-secondary-button"
              onClick={() => navigate("/guestLink")}
            >
              <Play size={16} /> Join as guest
            </button>
          </div>

          <div className="mf-hero-note">
            <ShieldCheck size={17} />
            Simple. Personal. Connected.
          </div>
        </div>

        <div className="mf-hero-visual">
          <div className="mf-visual-glow" />

          <div className="mf-visual-card">
            <div className="mf-visual-topbar">
              <div className="mf-window-dots">
                <i /><i /><i />
              </div>
              <span>meetflow · your meeting space</span>
              <span className="mf-live-indicator">
                <i /> LIVE
              </span>
            </div>

            <img
              src="/group.png"
              alt="People connecting through a video call"
              className="mf-hero-image"
            />

            <div className="mf-visual-caption">
              <div>
                <strong>Closer, wherever you are.</strong>
                <span>Good conversations have no distance.</span>
              </div>
              <div className="mf-visual-icon">
                <Video size={21} />
              </div>
            </div>
          </div>

          <div className="mf-floating-card mf-floating-top">
            <span className="mf-floating-icon">
              <Zap size={17} />
            </span>
            <div>
              <strong>Easy connection</strong>
              <span>Just one click away</span>
            </div>
          </div>

          <div className="mf-floating-card mf-floating-bottom">
            <span className="mf-avatar-stack">
              <i>J</i><i>A</i><i>M</i>
            </span>
            <div>
              <strong>Better together</strong>
              <span>Bring everyone in</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mf-features" id="features">
        <div className="mf-section-heading">
          <span>MADE FOR REAL CONNECTIONS</span>
          <h2>Everything you need to <span>meet better.</span></h2>
          <p>
            Less friction, more conversation. The tools you need
            to make every meeting count.
          </p>
        </div>

        <div className="mf-feature-grid">
          {features.map(({ icon: Icon, title, description }) => (
            <article className="mf-feature-card" key={title}>
              <div className="mf-feature-icon">
                {createElement(Icon, { size: 22 })}
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="mf-footer">
        <Link to="/" className="mf-brand">
          <span className="mf-brand-icon">
            <img src="/brand/meetflow-logo-master.png" alt="" />
          </span>
          <span>meet<span>flow</span></span>
        </Link>
        <p>Meet better. Work closer.</p>
        <span>© {new Date().getFullYear()} MeetFlow</span>
      </footer>
    </main>
  );
}
