import { useEffect } from "react";
import {
  ArrowRight,
  Video,
  Users,
  MonitorUp,
  MessageCircle,
  ShieldCheck,
  Play,
} from "lucide-react";
import { Link } from "react-router-dom";
import CadenceNetwork from "../components/CadenceNetwork.jsx";
import CadenceBrand from "../components/CadenceBrand.jsx";
import HoverWords from "../components/HoverWords.jsx";
import "../styles/cadenceTheme.css";
import "../styles/landing.css";

const features = [
  {
    icon: Video,
    title: "Crystal-clear video",
    description:
      "Stay connected with smooth, natural video conversations that feel like being in the same room.",
  },
  {
    icon: Users,
    title: "Meet as a team",
    description:
      "Bring everyone together in one shared space, wherever they are joining from.",
  },
  {
    icon: MonitorUp,
    title: "Share your screen",
    description:
      "Present ideas, walk through your work, and collaborate in real time with a single click.",
  },
  {
    icon: MessageCircle,
    title: "Chat in real time",
    description:
      "Share links, notes, and quick replies without interrupting the person speaking.",
  },
];

const steps = [
  {
    step: "STEP 01",
    title: "Open a room",
    description:
      "Start a fresh meeting space in seconds or jump right in as a guest with no setup required.",
  },
  {
    step: "STEP 02",
    title: "Share your link",
    description:
      "Send your room code or link to teammates, friends, or clients so they can join from any browser.",
  },
  {
    step: "STEP 03",
    title: "Talk and collaborate",
    description:
      "Turn on your camera, share your screen, and keep the conversation moving effortlessly.",
  },
];

export default function LandingPage() {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const elements = Array.from(document.querySelectorAll(".cad-horizon"));
    if (prefersReducedMotion) {
      elements.forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "translate3d(0, 0, 0)";
      });
      return;
    }

    let rafId = null;

    const updateHorizon = () => {
      rafId = null;
      const vh = window.innerHeight;

      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        // Progress goes from 0 (at bottom edge of screen) to 1 (risen into comfortable view)
        const start = vh * 1.02;
        const end = vh * 0.58;
        const raw = (start - rect.top) / (start - end);
        const progress = Math.min(1, Math.max(0, raw));

        // Smooth ease-out curve
        const eased = 1 - Math.pow(1 - progress, 3);
        const translateY = (1 - eased) * 85;
        const opacity = 0.08 + eased * 0.92;

        el.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
        el.style.opacity = opacity.toFixed(3);
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateHorizon);
      }
    };

    updateHorizon();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <main className="cad-landing">
      <CadenceNetwork />

      <header className="cad-navbar">
        <CadenceBrand to="/" label="Cadence home" />

        <nav className="cad-nav-links" aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <Link
            to="/guestLink"
            className="cad-nav-guest"
            target="_blank"
            rel="noopener noreferrer"
          >
            Join as guest
          </Link>
          <Link
            to="/auth?mode=login"
            target="_blank"
            rel="noopener noreferrer"
          >
            Sign in
          </Link>
          <Link
            to="/auth?mode=register"
            className="cad-nav-cta"
            target="_blank"
            rel="noopener noreferrer"
          >
            Get started <ArrowRight size={15} />
          </Link>
        </nav>
      </header>

      <section className="cad-hero">
        <div className="cad-hero-content">
          <div className="cad-eyebrow">
            <span className="cad-pulse-dot" />
            Your space to connect
          </div>

          <h1>
            <HoverWords text="Great conversations" />
            <br />
            <HoverWords text="start" />{" "}
            <HoverWords text="here." accent />
          </h1>

          <p className="cad-hero-tagline"><HoverWords text="Meet better. Work closer." accent /></p>

          <p className="cad-hero-sub">
            Bring your people together, share ideas, and make every conversation
            count. Cadence keeps your meetings simple, personal, and effortless.
          </p>

          <div className="cad-hero-actions">
            <Link
              to="/auth?mode=register"
              className="cad-btn-primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              Start a meeting <ArrowRight size={17} />
            </Link>

            <Link
              to="/guestLink"
              className="cad-btn-secondary"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Play size={15} /> Join as guest
            </Link>
          </div>

          <div className="cad-hero-note">
            <ShieldCheck size={17} />
            Simple. Personal. Connected.
          </div>
        </div>

        <div className="cad-hero-visual">
          <div className="cad-preview-card">
            <div className="cad-preview-topbar">
              <div className="cad-window-dots">
                <i />
                <i />
                <i />
              </div>
              <span>Meet better. Work closer.</span>
              <span className="cad-live-pill">
                <i /> LIVE
              </span>
            </div>

            <img
              src="/group.png"
              alt="People connecting through a video call"
              className="cad-preview-image"
            />

            <div className="cad-preview-caption">
              <div>
                <strong>Closer, wherever you are.</strong>
                <span>Good conversations have no distance.</span>
              </div>
              <div className="cad-preview-badge">
                <Video size={19} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cad-section" id="features">
        <div className="cad-section-header cad-horizon">
          <span className="cad-section-label">Made for real connections</span>
          <h2>
            <HoverWords text="Everything you need to" />{" "}
            <HoverWords text="meet better." accent />
          </h2>
          <p>
            Less friction, more conversation. The tools you need to make every
            meeting count.
          </p>
        </div>

        <div className="cad-feature-grid">
          {features.map(({ icon: Icon, title, description }) => (
            <article className="cad-card cad-horizon" key={title}>
              <div className="cad-card-icon">
                <Icon size={20} />
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="cad-section" id="how-it-works">
        <div className="cad-section-header cad-horizon">
          <span className="cad-section-label">Simple by design</span>
          <h2>
            <HoverWords text="From link to live call in" />{" "}
            <HoverWords text="seconds." accent />
          </h2>
          <p>
            No complicated setup or downloads. Just open a room and bring
            everyone in.
          </p>
        </div>

        <div className="cad-flow-grid">
          {steps.map(({ step, title, description }) => (
            <article className="cad-flow-step cad-horizon" key={step}>
              <div className="cad-flow-index">{step}</div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="cad-footer">
        <div className="cad-footer-inner">
          <div className="cad-footer-cta cad-horizon">
            <div>
              <h2><HoverWords text="Ready for your next conversation?" /></h2>
              <p>Start a fresh meeting room or jump straight in as a guest.</p>
            </div>
            <div className="cad-hero-actions" style={{ marginBottom: 0 }}>
              <Link
                to="/auth?mode=register"
                className="cad-btn-primary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Create account <ArrowRight size={17} />
              </Link>
              <Link
                to="/guestLink"
                className="cad-btn-secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Join as guest
              </Link>
            </div>
          </div>

          <div className="cad-footer-bottom">
            <CadenceBrand to="/" label="Cadence home" />

            <div className="cad-footer-links">
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <Link
                to="/auth?mode=login"
                target="_blank"
                rel="noopener noreferrer"
              >
                Sign in
              </Link>
              <Link
                to="/guestLink"
                target="_blank"
                rel="noopener noreferrer"
              >
                Join as guest
              </Link>
            </div>

            <span>
              Meet better. Work closer. · © {new Date().getFullYear()} Cadence
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
