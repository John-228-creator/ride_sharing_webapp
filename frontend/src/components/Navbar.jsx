import { useState, useEffect, useRef } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { invalidate } from "../api/authApi.js";
import { getPassengerById, getDriverById } from "../api/users.js";
import { getUnreadCount } from "../api/chat.js";
import { getStoredAuth } from "../utils/auth.js";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";
import "../styles/Navbar.css";
import "../styles/Chat.css";

const Navbar = () => {
    const navigate = useNavigate();
    const [loggedIn,  setLoggedIn]  = useState(!!localStorage.getItem("token"));
    const [role,      setRole]      = useState(localStorage.getItem("role"));
    const [avatarSrc, setAvatarSrc] = useState(null);
    const [initials,  setInitials]  = useState("");
    const [unread,    setUnread]    = useState(0);
    const notifyWsRef = useRef(null);

    const fetchAvatar = async () => {
        const { passengerId, driverId, role: r } = getStoredAuth();
        if (!passengerId) return;
        try {
            const res  = r === "driver"
                ? await getDriverById(driverId)
                : await getPassengerById(passengerId);
            const user = res.data.data;
            setInitials(getInitials(user.first_name, user.last_name));
            setAvatarSrc(getAvatarSrc(user.profile_picture));
        } catch {}
    };

    /**
     * Close any existing notify socket, then open a fresh one.
     * Always calling closeNotifySocket() first prevents the double-open
     * that was caused by the previous code calling openNotifySocket() both
     * inside the effect body and inside updateAuth.
     */
    const openNotifySocket = () => {
        const token = localStorage.getItem("token");
        if (!token) return;

        // Fetch current count immediately to cover the gap before WS handshake
        getUnreadCount()
            .then(res => setUnread(res.data.data ?? 0))
            .catch(() => {});

        const ws = new WebSocket(
            `ws://localhost:8000/messages/ws/notify?token=${token}`
        );
        notifyWsRef.current = ws;

        ws.onmessage = (e) => {
            try {
                const packet = JSON.parse(e.data);
                if (packet.type === "unread") setUnread(packet.count ?? 0);
            } catch {}
        };

        ws.onclose = () => {
            // Only auto-reconnect if this socket is still the current one
            // (prevents stale timers from re-opening after logout)
            if (notifyWsRef.current !== ws) return;
            notifyWsRef.current = null;
            if (localStorage.getItem("token")) {
                setTimeout(() => {
                    if (localStorage.getItem("token")) openNotifySocket();
                }, 5000);
            }
        };
    };

    const closeNotifySocket = () => {
        const ws = notifyWsRef.current;
        if (ws) {
            ws.onclose = null;   // prevent the auto-reconnect from firing
            ws.close();
            notifyWsRef.current = null;
        }
    };

    useEffect(() => {
        // Auth state change handler — fired when login/logout dispatches "authChanged"
        const updateAuth = () => {
            const loggedNow = !!localStorage.getItem("token");
            const roleNow   = localStorage.getItem("role");
            setLoggedIn(loggedNow);
            setRole(roleNow);

            // Always tear down the old socket first to avoid duplicates
            closeNotifySocket();

            if (loggedNow) {
                fetchAvatar();
                openNotifySocket();
            } else {
                setAvatarSrc(null);
                setInitials("");
                setUnread(0);
            }
        };

        window.addEventListener("authChanged", updateAuth);

        // Initial mount — open socket once if already logged in
        if (loggedIn) {
            fetchAvatar();
            openNotifySocket();
        }

        return () => {
            window.removeEventListener("authChanged", updateAuth);
            closeNotifySocket();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleLogout = async () => {
        const token = localStorage.getItem("token");
        closeNotifySocket();
        if (token) { try { await invalidate({ token }); } catch {} }
        localStorage.clear();
        window.dispatchEvent(new Event("authChanged"));
        navigate("/");
    };

    const link = (to, label) => (
        <NavLink to={to} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            {label}
        </NavLink>
    );

    const chatsLink = (
        <NavLink to="/chats" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
            <span className="nav-badge">
                Chats
                {unread > 0 && (
                    <span className="nav-badge-dot">{unread > 99 ? "99+" : unread}</span>
                )}
            </span>
        </NavLink>
    );

    return (
        <header className="navbar">
            <div className="navbar-top">
                <nav className="navbar-links">
                    {!loggedIn && link("/", "Rute")}
                    {loggedIn && role === "passenger" && (
                        <>{link("/", "Rute")}{link("/my-reservations", "Rezervarile mele")}{chatsLink}</>
                    )}
                    {loggedIn && role === "driver" && (
                        <>{link("/", "Rute")}{link("/my-reservations", "Rezervarile mele")}{link("/my-routes", "Rutele mele")}{chatsLink}</>
                    )}
                </nav>

                <h1 className="navbar-title">Ride sharing</h1>

                <div className="navbar-actions">
                    {loggedIn ? (
                        <>
                            <button className="navbar-avatar-btn" onClick={() => navigate("/profile")} title="Profilul meu">
                                {avatarSrc
                                    ? <img src={avatarSrc} alt="avatar" className="navbar-avatar-img" />
                                    : <span className="navbar-avatar-initials">{initials}</span>
                                }
                            </button>
                            <button onClick={handleLogout}>Logout</button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => navigate("/login")}>Login</button>
                            <button onClick={() => navigate("/register")}>Inregistrare</button>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Navbar;
