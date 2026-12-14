import { createContext, useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import httpStatus from "http-status";

import { server } from "../environment";

export const AuthContext = createContext({});

const client = axios.create({
    baseURL: `${server}/api/v1/users`
});

export default function AuthProvider({ children }) {
    const [userData, setUserData] = useState(null);
    const [authStatus, setAuthStatus] = useState("checking");
    const navigate = useNavigate();

    const getCurrentUser = useCallback(async () => {
        const token = localStorage.getItem("token");

        if (!token) {
            setUserData(null);
            setAuthStatus("unauthenticated");
            return null;
        }

        try {
            const request = await client.get("/profile", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            setUserData(request.data);
            setAuthStatus("authenticated");
            return request.data;
        } catch (error) {
            if (error.response?.status === httpStatus.UNAUTHORIZED) {
                localStorage.removeItem("token");
                setUserData(null);
                setAuthStatus("unauthenticated");
            } else {
                // Preserve the token if the server is unavailable.
                setAuthStatus("error");
            }

            throw error;
        }
    }, []);

    // Restore and validate an existing session on application startup.
    useEffect(() => {
        getCurrentUser().catch((error) => {
            console.error("Initial authentication check failed:", error);
        });
    }, [getCurrentUser]);

    const handleRegister = async (name, userName, password) => {
        try {
            const request = await client.post("/register", {
                name,
                username: userName,
                password
            });

            if (
                request.status === httpStatus.CREATED &&
                request.data.token
            ) {
                localStorage.setItem("token", request.data.token);
                await getCurrentUser();
                navigate("/home", { replace: true });
            }

            return request.data.message;
        } catch (error) {
            throw error;
        }
    };

    const handleLogin = async (userName, password) => {
        try {
            const request = await client.post("/login", {
                username: userName,
                password
            });

            if (
                request.status === httpStatus.OK &&
                request.data.token
            ) {
                localStorage.setItem("token", request.data.token);
                await getCurrentUser();
                navigate("/home", { replace: true });
            }
        } catch (error) {
            throw error;
        }
    };

    const logout = async () => {
        const token = localStorage.getItem("token");

        try {
            if (token) {
                await client.post(
                    "/logout",
                    {},
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );
            }
        } catch (error) {
            console.error("Backend logout request failed:", error);
        } finally {
            // Always clear this browser's local session.
            localStorage.removeItem("token");
            setUserData(null);
            setAuthStatus("unauthenticated");
            navigate("/auth?mode=login", { replace: true });
        }
    };

    const getHistoryOfuser = async () => {
        try {
            const request = await client.get("/get_all_activity", {
                params: {
                    token: localStorage.getItem("token")
                }
            });
            return request.data;
        } catch (error) {
            throw error;
        }
    };

    const addToUserHistory = async (meetingCode) => {
        try {
            const request = await client.post("/add_to_activity", {
                token: localStorage.getItem("token"),
                meeting_code: meetingCode
            });
            return request;
        } catch (error) {
            throw error;
        }
    };

    const data = {
        userData,
        setUserData,
        authStatus,
        isAuthenticated: authStatus === "authenticated",
        authLoading: authStatus === "checking",
        addToUserHistory,
        getHistoryOfuser,
        getCurrentUser,
        logout,
        handleRegister,
        handleLogin
    };

    return (
        <AuthContext.Provider value={data}>
            {children}
        </AuthContext.Provider>
    );
}
