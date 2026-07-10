import { useNavigate } from "react-router-dom";
import { Mail, ChevronRight } from "lucide-react";
import { getAvatarSrc, getInitials } from "../utils/avatar.js";

/**
 * One row in the conversations list.
 * Props match ConversationOut from the server.
 */

const UserChatCard = ({
    other_user_id,
    first_name,
    last_name,
    email,
    profile_picture,
    last_message,
    last_timestamp,
    unread_count,
}) => {
    const navigate = useNavigate();
    const src = getAvatarSrc(profile_picture);
    const initials = getInitials(first_name, last_name);
    const timeLabel = new Date(last_timestamp).toLocaleString("ro-RO", {
        day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
    });

    return (
        <div className="user-chat-card" onClick={() => navigate(`/chats/${other_user_id}`)}>
            {/* Avatar */}
            <div className="ucc-avatar">
                {src ? <img src={src} alt={initials} /> : initials}
            </div>

            {/* Body */}
            <div className="ucc-body">
                <span className="ucc-name">
                    {first_name} {last_name}
                </span>

                <span className="ucc-email icon-label">
                    <Mail size={11} />{email}
                </span>

                <span className="ucc-last">
                    {last_message}
                </span>
            </div>

            {/* Right column: time + unread badge */}
            <div className="ucc-right">
                <span className="ucc-time">{timeLabel}</span>
                {unread_count > 0 && (
                    <span className="ucc-badge">{unread_count > 99 ? "99+" : unread_count}</span>
                )}
            </div>

            <ChevronRight size={16} style={{ flexShrink: 0, color: "var(--text-muted)", opacity: 0.5 }} />
        </div>
    );
};

export default UserChatCard;
