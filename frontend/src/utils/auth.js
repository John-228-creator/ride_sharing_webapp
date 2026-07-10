const parseAuthMeta = () => {
    const entry = document.cookie.split('; ').find(c => c.startsWith('auth_meta='));
    if (!entry) return null;
    try {
        return JSON.parse(decodeURIComponent(entry.split('=')[1]));
    } catch {
        return null;
    }
};

export const getStoredAuth = () => {
    const m = parseAuthMeta();
    return {
        role: m?.role ?? null,
        passengerId: m?.passenger_id ?? null,
        driverId: m?.role === 'driver' ? m?.id : null,
    };
};

export const isPassenger = () => parseAuthMeta()?.role === 'passenger';
export const isDriver = () => parseAuthMeta()?.role === 'driver';
export const isLoggedAsUser = () => isPassenger() || isDriver();