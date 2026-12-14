import { useContext } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LandingPage from "./pages/landing.jsx";
import AuthenticationPage from "./pages/authentication.jsx";
import AuthProvider, { AuthContext } from "./contexts/AuthContext.jsx";
import AppTheme from "./shared-theme/AppTheme.jsx";
import VideoMeetComponent from "./pages/VideoMeet.jsx";
import HomeComponent from "./pages/home.jsx";
import History from "./pages/history.jsx";
import { SpeedInsights } from "@vercel/speed-insights/react";

function PublicOnlyRoute({ children }) {
  const { authStatus, getCurrentUser } = useContext(AuthContext);

  if (authStatus === "checking") {
    return <div>Checking your session...</div>;
  }

  if (authStatus === "error") {
    return (
      <div style={{ textAlign: "center", padding: "3rem" }}>
        <p>Unable to verify your session. Check your connection and try again.</p>
        <button onClick={() => getCurrentUser().catch(console.error)}>
          Retry
        </button>
      </div>
    );
  }

  if (authStatus === "authenticated") {
    return <Navigate to="/home" replace />;
  }

  return children;
}

function App() {
  return (
    <>
      <SpeedInsights />
      <AppTheme>
        <Router>
          <AuthProvider>
            <Routes>
              <Route
                path="/"
                element={
                  <PublicOnlyRoute>
                    <LandingPage />
                  </PublicOnlyRoute>
                }
              />
              <Route
                path="/auth"
                element={
                  <PublicOnlyRoute>
                    <AuthenticationPage />
                  </PublicOnlyRoute>
                }
              />
              <Route path="/home" element={<HomeComponent />} />
              <Route path="/history" element={<History />} />
              <Route path="/:url" element={<VideoMeetComponent />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </Router>
      </AppTheme>
    </>
  );
}

export default App;
