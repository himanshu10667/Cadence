import { User } from "../models/user.model.js";
import httpStatus from "http-status";
import bcrypt, { hash } from 'bcrypt';
import crypto from 'node:crypto';
import { Meeting } from "../models/meeting.model.js";

const SESSION_DURATION_MS = 48 * 60 * 60 * 1000;

const createSessionExpiry = () => new Date(Date.now() + SESSION_DURATION_MS);

const findActiveUser = (token) => {
    if (!token) return null;

    return User.findOne({
        token,
        expiresAt: { $gt: new Date() }
    });
};

const login = async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) { // checks if username and password are provided
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Username and password are required" });
    }

    try {
        const user = await User.findOne({ username }); // finds user by username
        if (!user) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "User not found" });
        }
        if (await bcrypt.compare(password, user.password)) {
            const token = crypto.randomBytes(20).toString('hex');
            user.token = token;
            user.expiresAt = createSessionExpiry();
            await user.save();
            return res.status(httpStatus.OK).json({ message: "User logged in successfully", token: token });
        } else {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Invalid credentials" });
        }
    } catch(e) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Internal Server Error" });
    }
}

const register = async (req, res) => {
    const { name, username, password } = req.body;

    // Validate required fields
    if (!name || !username || !password) {
        return res.status(httpStatus.BAD_REQUEST).json({ message: "Name, username, and password are required" });
    }

    try {
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(409).json({ message: "Username already taken" });
        }

        // register new user
        const hashedPassword = await bcrypt.hash(password, 10);

        const token = crypto.randomBytes(20).toString('hex'); // log the user in right away

        const newUser = new User({
            name: name,
            username: username,
            password: hashedPassword,
            token: token,
            expiresAt: createSessionExpiry()
        });

        await newUser.save(); // saves new user to database
        res.status(httpStatus.CREATED).json({ message: "User registered successfully", token: token });
    } catch(e) {
        res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Internal Server Error" });
    }
}

const getProfile = async (req, res) => {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;

    if (!token) {
        return res.status(httpStatus.UNAUTHORIZED).json({
            message: "Authentication token is required"
        });
    }

    try {
        const user = await findActiveUser(token).select("name username");

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid or expired session"
            });
        }

        return res.status(httpStatus.OK).json({
            name: user.name,
            username: user.username
        });
    } catch (error) {
        console.error("Profile lookup failed:", error);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Unable to retrieve profile"
        });
    }
};

const getuserHistory = async (req, res) => {
    const { token } = req.query;

    try {
        const user = await findActiveUser(token);

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid or expired session"
            });
        }

        const meetings = await Meeting.find({ user_id: user.username });
        return res.status(httpStatus.OK).json(meetings);
    } catch (e) {
        console.error("Meeting history lookup failed:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Unable to retrieve meeting history"
        });
    }
}

const addToHistory = async (req, res) => {
    const { token, meeting_code } = req.body;

    try {
        const user = await findActiveUser(token);

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid or expired session"
            });
        }

        const newMeeting = new Meeting({
            user_id: user.username,
            meetingCode: meeting_code
        });

        await newMeeting.save();
        return res.status(httpStatus.CREATED).json({
            message: "Meeting added to history successfully"
        });
    } catch (e) {
        console.error("Adding meeting to history failed:", e);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Unable to update meeting history"
        });
    }
};

const logout = async (req, res) => {
    const authorization = req.headers.authorization || "";
    const token = authorization.startsWith("Bearer ")
        ? authorization.slice(7)
        : null;

    if (!token) {
        return res.status(httpStatus.UNAUTHORIZED).json({
            message: "Authentication token is required"
        });
    }

    try {
        const user = await User.findOneAndUpdate(
            { token },
            { $unset: { token: 1, expiresAt: 1 } }
        );

        if (!user) {
            return res.status(httpStatus.UNAUTHORIZED).json({
                message: "Invalid or expired session"
            });
        }

        return res.status(httpStatus.OK).json({
            message: "Logged out successfully"
        });
    } catch (error) {
        console.error("Logout failed:", error);
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Unable to log out"
        });
    }
};

export { login, register, getuserHistory, addToHistory, getProfile, logout };
