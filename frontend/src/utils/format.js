export const formatDateTime = (dt) => {
    if (!dt) return "";
    return new Date(dt).toLocaleString("ro-RO", { dateStyle: "medium", timeStyle: "short" });
};

export const formatDuration = (dep, dest) => {
    if (!dep || !dest) return null;
    const mins = Math.round((new Date(dest) - new Date(dep)) / 60000);
    if (mins <= 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? m + "min" : ""}`.trim() : `${m} min`;
};
