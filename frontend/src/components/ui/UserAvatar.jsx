import { getAvatarSrc, getInitials } from "../../utils/avatar.js";

/**
 * Renders a round avatar: photo if available, otherwise coloured initials.
 * Props:
 *   profile_picture  - base64 string | null
 *   first_name, last_name - strings
 *   size   - pixel size (default 86)
 *   border - CSS border string (default "3px solid var(--primary)")
 *   className - optional extra class
 */
const UserAvatar = ({
    profile_picture,
    first_name,
    last_name,
    size = 86,
    border = "3px solid var(--primary)",
    className = "",
}) => {
    const src      = getAvatarSrc(profile_picture);
    const initials = getInitials(first_name, last_name);
    const style    = { width: size, height: size, border };

    if (src) {
        return (
            <img
                src={src}
                alt={initials}
                className={`profile-avatar-img ${className}`}
                style={style}
            />
        );
    }
    return (
        <div
            className={`profile-avatar-placeholder ${className}`}
            style={{ ...style, fontSize: size * 0.35, letterSpacing: 2 }}
        >
            {initials}
        </div>
    );
};

export default UserAvatar;
