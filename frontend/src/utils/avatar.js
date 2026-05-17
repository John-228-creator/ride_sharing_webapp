/** Returns a base64 data-URL for a profile picture, or null. */
export const getAvatarSrc = (profile_picture) =>
    profile_picture ? `data:image/jpeg;base64,${profile_picture}` : null;

/** Returns uppercase initials from first + last name. */
export const getInitials = (first_name, last_name) =>
    `${first_name?.[0] ?? ""}${last_name?.[0] ?? ""}`;
