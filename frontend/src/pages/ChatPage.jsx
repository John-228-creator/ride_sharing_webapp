import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { getPassengerById } from "../api/users.js";
import { isLoggedAsUser } from "../utils/auth.js";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";
import useChat from "../hooks/useChat.js";
import ChatWindow from "../components/ChatWindow.jsx";
import "../styles/Chat.css";

const ChatPage = () => {
    const { userId }  = useParams();
    const navigate    = useNavigate();
    const otherUserId = parseInt(userId, 10);

    const [otherUser, setOtherUser] = useState(null);
    const { messages, send, connected, isOtherOnline, error } = useChat(otherUserId);

    useEffect(() => {
        if (!isLoggedAsUser()) { navigate("/login"); return; }
        getPassengerById(otherUserId)
            .then(res => setOtherUser(res.data.data))
            .catch(() => {});
    }, [otherUserId]);

    const src      = getAvatarSrc(otherUser?.profile_picture);
    const initials = getInitials(otherUser?.first_name, otherUser?.last_name);

    return (
        <div className="chat-page">
            {/* Header */}
            <div className="chat-header">
                <button
                    className="add-passenger-form-button btn-secondary"
                    style={{ width: "auto", padding: "0 14px", height: "36px", fontSize: "0.82rem", flexShrink: 0 }}
                    onClick={() => navigate("/chats")}
                >
                    <ArrowLeft size={14} />
                </button>

                <div className="ucc-avatar" style={{ width: 42, height: 42, fontSize: "0.9rem" }}>
                    {src ? <img src={src} alt={initials} /> : initials}
                </div>

                {otherUser && (
                    <div className="chat-header-info">
                        <span className="chat-header-name">
                            {otherUser.first_name} {otherUser.last_name}
                        </span>
                        {/* isOtherOnline reflects the OTHER person's actual WS connection */}
                        <span className={`chat-header-status ${isOtherOnline ? "online" : ""}`}>
                            {isOtherOnline ? "Online" : "Offline"}
                        </span>
                    </div>
                )}
            </div>

            <ChatWindow
                messages={messages}
                send={send}
                connected={connected}
                error={error}
            />
        </div>
    );
};

export default ChatPage;
