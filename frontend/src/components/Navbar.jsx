import { useState, useEffect, useRef } from "react";
import { useNavigate, NavLink } from "react-router-dom";
import { logout, getMe } from "../api/authApi.js";
import { getPassengerById, getDriverById } from "../api/users.js";
import { getUnreadCount } from "../api/chat.js";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";
import "../styles/Navbar.css";
import "../styles/Chat.css";


const Navbar = () => {
    const navigate = useNavigate();
    const [loggedIn, setLoggedIn]  = useState(false);
    const [role, setRole] = useState(null);
    const [avatarSrc, setAvatarSrc] = useState(null);
    const [initials, setInitials] = useState("");
    const [unread, setUnread] = useState(0);
    const notifyWsRef = useRef(null);
    const isLoggedInRef = useRef(false);  // stable ref for the WS reconnect closure

    const fetchAvatar = async (role, id) => {
        try {
            const res = role === "driver"
                ? await getDriverById(id)
                : await getPassengerById(id);

            const user = res.data.data;
            setInitials(getInitials(user.first_name, user.last_name));
            setAvatarSrc(getAvatarSrc(user.profile_picture));
        } catch { /* empty */ }
    };

    const openNotifySocket = () => {
        getUnreadCount()
            .then(res => setUnread(res.data.data ?? 0))
            .catch(() => {});

        const ws = new WebSocket("ws://localhost:8000/messages/ws/notify");
        notifyWsRef.current = ws;

        ws.onmessage = (e) => {
            try {
                const packet = JSON.parse(e.data);
                if (packet.type === "unread") setUnread(packet.count ?? 0);
            } catch { /* empty */ }
        };

        ws.onclose = () => {
            if (notifyWsRef.current !== ws) return;
            notifyWsRef.current = null;
            if (isLoggedInRef.current) {
                setTimeout(() => {
                    if (isLoggedInRef.current) openNotifySocket();
                }, 5000);
            }
        };
    };

    const closeNotifySocket = () => {
        const ws = notifyWsRef.current;
        if (ws) {
            ws.onclose = null;
            ws.close();
            notifyWsRef.current = null;
        }
    };

    useEffect(() => {
        const updateAuth = async () => {
            try {
                const res  = await getMe();
                const { id, role } = res.data;

                isLoggedInRef.current = true;
                setLoggedIn(true);
                setRole(role);

                closeNotifySocket();
                fetchAvatar(role, id);
                openNotifySocket();
            } catch {
                // getMe() throws 401 when not logged in
                isLoggedInRef.current = false;
                setLoggedIn(false);
                setRole(null);
                setAvatarSrc(null);
                setInitials("");
                setUnread(0);
                closeNotifySocket();
            }
        };

        window.addEventListener("authChanged", updateAuth);
        updateAuth();  // check auth on mount

        return () => {
            window.removeEventListener("authChanged", updateAuth);
            closeNotifySocket();
        };
    }, []);

    const handleLogout = async () => {
        closeNotifySocket();
        isLoggedInRef.current = false;
        try { await logout(); } catch { /* empty */ }
        setLoggedIn(false);
        setRole(null);
        setAvatarSrc(null);
        setInitials("");
        setUnread(0);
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
                        <>
                            {link("/", "Rute")}
                            {link("/my-reservations", "Rezervarile mele")}
                            {chatsLink}
                        </>
                    )}
                    {loggedIn && role === "driver" && (
                        <>
                            {link("/", "Rute")}
                            {link("/my-reservations", "Rezervarile mele")}
                            {link("/my-routes", "Rutele mele")}
                            {chatsLink}
                        </>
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