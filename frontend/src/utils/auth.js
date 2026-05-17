export const decodeToken = (token) => {
    try {
        return JSON.parse(atob(token.split('.')[1]));
    } catch {
        return null;
    }
};

export const getStoredAuth = () => ({
    token:       localStorage.getItem('token'),
    role:        localStorage.getItem('role'),
    passengerId: localStorage.getItem('passenger_id') ? parseInt(localStorage.getItem('passenger_id')) : null,
    driverId:    localStorage.getItem('driver_id')    ? parseInt(localStorage.getItem('driver_id'))    : null,
});

export const isLoggedIn        = () => !!localStorage.getItem('token');
export const isPassenger       = () => localStorage.getItem('role') === 'passenger';
export const isDriver          = () => localStorage.getItem('role') === 'driver';

// True for any authenticated user - drivers ARE passengers and have full
// access to passenger-facing features (routes, reservations, ratings).
export const isLoggedAsUser    = () => isPassenger() || isDriver();