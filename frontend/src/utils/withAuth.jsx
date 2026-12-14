import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";

const withAuth = (WrappedComponent) => {
  const AuthComponent = (props) => {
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

    if (authStatus !== "authenticated") {
      return <Navigate to="/" replace />;
    }

    return <WrappedComponent {...props} />;
  };

  AuthComponent.displayName = `withAuth(${
    WrappedComponent.displayName || WrappedComponent.name || "Component"
  })`;

  return AuthComponent;
};

export default withAuth;
