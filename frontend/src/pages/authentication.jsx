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
import "../App.css";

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
    <main className="mf-auth-page">
      <div className="mf-auth-glow mf-auth-glow-one" />
      <div className="mf-auth-glow mf-auth-glow-two" />

      <header className="mf-auth-navbar">
        <Link to="/" className="mf-brand" aria-label="MeetFlow home">
          <span className="mf-brand-icon">
            <img src="/brand/meetflow-logo-master.png" alt="" />
          </span>
          <span>
            meet<span>flow</span>
          </span>
        </Link>

        <Link to="/" className="mf-auth-back">
          Back to home
          <ArrowRight size={15} />
        </Link>
      </header>

      <section className="mf-auth-layout">
        <div className="mf-auth-intro">
          <div className="mf-auth-eyebrow">
            <span />
            {isRegister ? "YOUR SPACE TO CONNECT" : "GOOD TO SEE YOU AGAIN"}
          </div>

          <h1>
            {isRegister ? (
              <>
                Good things
                <br />
                happen when
                <br />
                we <span>connect.</span>
              </>
            ) : (
              <>
                Welcome
                <br />
                back to your
                <br />
                <span>people.</span>
              </>
            )}
          </h1>

          <p className="mf-auth-description">
            {isRegister
              ? "Bring your people together. Share ideas, have meaningful conversations and make every meeting count."
              : "Your conversations are just a sign-in away. Reconnect with your team, pick up where you left off and keep things moving."}
          </p>

          <div className="mf-auth-benefits">
            <div className="mf-auth-benefit">
              <span><Video size={18} /></span>
              <div>
                <strong>Face-to-face conversations</strong>
                <p>Connect through real-time video calls.</p>
              </div>
            </div>

            <div className="mf-auth-benefit">
              <span><MonitorUp size={18} /></span>
              <div>
                <strong>Share ideas effortlessly</strong>
                <p>Present your screen and collaborate.</p>
              </div>
            </div>

            <div className="mf-auth-benefit">
              <span><MessageCircle size={18} /></span>
              <div>
                <strong>Stay in the conversation</strong>
                <p>Keep the discussion going with chat.</p>
              </div>
            </div>
          </div>

          <div className="mf-auth-trust">
            <ShieldCheck size={17} />
            {isRegister
              ? "Simple. Personal. Connected."
              : "Good to have you back."}
          </div>
        </div>

        <div className="mf-auth-card">
          <div className="mf-auth-card-heading">
            <div className="mf-auth-card-icon">
              <Users size={21} />
            </div>

            <span className="mf-auth-card-label">
              {isRegister ? "JOIN MEETFLOW" : "WELCOME BACK"}
            </span>

            <h2>
              {isRegister ? "Create your account" : "Sign in to MeetFlow"}
            </h2>

            <p>
              {isRegister
                ? "Start bringing your conversations together."
                : "Pick up right where your conversations left off."}
            </p>
          </div>

          <form className="mf-auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <div className="mf-auth-field">
                <label htmlFor="mf-fullname">Full name</label>
                <input
                  id="mf-fullname"
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="mf-auth-field">
              <label htmlFor="mf-username">Username</label>
              <input
                id="mf-username"
                type="text"
                placeholder="Enter your username"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="mf-auth-field">
              <label htmlFor="mf-password">Password</label>

              <div className="mf-password-wrapper">
                <input
                  id="mf-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  autoComplete={
                    isRegister ? "new-password" : "current-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />

                <button
                  type="button"
                  className="mf-password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="mf-auth-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="mf-auth-submit"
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

          <div className="mf-auth-switch">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("login")}>
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don't have an account?{" "}
                <button type="button" onClick={() => switchMode("register")}>
                  Create one
                </button>
              </>
            )}
          </div>

          <div className="mf-auth-card-footer">
            <ShieldCheck size={15} />
            {isRegister
              ? "Your conversations start here."
              : "Your space is waiting."}
          </div>
        </div>
      </section>

      <footer className="mf-auth-footer">
        <span>© {new Date().getFullYear()} MeetFlow</span>
        <span>Meet better. Work closer.</span>
      </footer>
    </main>
  );
}
