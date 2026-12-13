import { useState, useContext } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Video,
  ShieldCheck,
  Users,
  MonitorUp,
  MessageCircle,
} from "lucide-react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import CadenceNetwork from "../components/CadenceNetwork.jsx";
import HoverWords from "../components/HoverWords.jsx";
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

export default function AuthenticationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isRegister = searchParams.get("mode") === "register";

  const { handleRegister, handleLogin } = useContext(AuthContext);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const switchMode = (mode) => {
    setError("");
    setPassword("");
    setShowPassword(false);
    setSearchParams({ mode });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (isRegister && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!username.trim()) {
      setError("Please enter your username.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        await handleRegister(name.trim(), username.trim(), password);
      } else {
        await handleLogin(username.trim(), password);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="cad-shell">
      <CadenceNetwork />

      <header className="cad-shell-header">
        <Link to="/" className="cad-brand" aria-label="Cadence home">
          <CadenceMark />
          <span>cadence</span>
        </Link>

        <Link to="/" className="cad-back-link">
          Back to home
          <ArrowRight size={15} />
        </Link>
      </header>

      <section className="cad-auth-layout">
        <div className="cad-auth-intro">
          <div className="cad-eyebrow">
            <span className="cad-pulse-dot" />
            {isRegister ? "Your space to connect" : "Good to see you again"}
          </div>

          <h1>
            {isRegister ? (
              <>
                <HoverWords text="Good things" />
                <br />
                <HoverWords text="happen when" />
                <br />
                <HoverWords text="we" /> <HoverWords text="connect." accent />
              </>
            ) : (
              <>
                <HoverWords text="Welcome" />
                <br />
                <HoverWords text="back to your" />
                <br />
                <HoverWords text="people." accent />
              </>
            )}
          </h1>

          <p className="cad-auth-desc">
            {isRegister
              ? "Bring your people together. Share ideas, have meaningful conversations, and make every meeting count."
              : "Your conversations are just a sign in away. Reconnect with your team, pick up where you left off, and keep things moving."}
          </p>

          <div className="cad-auth-benefits">
            <div className="cad-auth-benefit">
              <span className="cad-auth-benefit-icon">
                <Video size={18} />
              </span>
              <div>
                <strong>Face-to-face conversations</strong>
                <p>Connect through smooth, real-time video calls.</p>
              </div>
            </div>

            <div className="cad-auth-benefit">
              <span className="cad-auth-benefit-icon">
                <MonitorUp size={18} />
              </span>
              <div>
                <strong>Share ideas effortlessly</strong>
                <p>Present your screen and collaborate together.</p>
              </div>
            </div>

            <div className="cad-auth-benefit">
              <span className="cad-auth-benefit-icon">
                <MessageCircle size={18} />
              </span>
              <div>
                <strong>Stay in the conversation</strong>
                <p>Keep the discussion going with live room chat.</p>
              </div>
            </div>
          </div>

          <div className="cad-hero-note">
            <ShieldCheck size={17} />
            {isRegister
              ? "Simple. Personal. Connected."
              : "Good to have you back."}
          </div>
        </div>

        <div className="cad-auth-card">
          <div className="cad-auth-card-head">
            <div className="cad-auth-card-icon">
              <Users size={21} />
            </div>

            <span className="cad-section-label" style={{ marginBottom: 0 }}>
              {isRegister ? "Join Cadence" : "Welcome back"}
            </span>

            <h2>
              {isRegister ? "Create your account" : "Sign in to Cadence"}
            </h2>

            <p>
              {isRegister
                ? "Start bringing your conversations together."
                : "Pick up right where your conversations left off."}
            </p>
          </div>

          <form className="cad-form" onSubmit={handleSubmit}>
            {isRegister && (
              <div className="cad-field">
                <label htmlFor="cad-fullname">Full name</label>
                <input
                  id="cad-fullname"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="cad-field">
              <label htmlFor="cad-username">Username</label>
              <input
                id="cad-username"
                type="text"
                placeholder="Enter your username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="cad-field">
              <label htmlFor="cad-password">Password</label>

              <div className="cad-password-wrap">
                <input
                  id="cad-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />

                <button
                  type="button"
                  className="cad-password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="cad-error-banner" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="cad-submit-btn"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="cad-auth-switch">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("login")}>
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{" "}
                <button type="button" onClick={() => switchMode("register")}>
                  Create one
                </button>
              </>
            )}
          </div>

          <div className="cad-auth-card-foot">
            <ShieldCheck size={15} />
            {isRegister
              ? "Your conversations start here."
              : "Your space is waiting."}
          </div>
        </div>
      </section>

      <footer className="cad-shell-footer">
        <span>© {new Date().getFullYear()} Cadence</span>
        <span>Meet better. Work closer.</span>
      </footer>
    </main>
  );
}
