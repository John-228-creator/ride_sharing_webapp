import axios from 'axios';

const usersApi = axios.create({
    baseURL: "http://localhost:8000",
    headers: {"Content-Type": "application/json"},
});

// Attach the JWT to every request automatically
usersApi.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

const passengerRoute    = '/passengers';
const driversRoute      = '/drivers';
const ratingsRoute      = '/ratings';
const routesRoute       = '/routes';
const reservationsRoute = '/reservations';

// -----------------------------------------------------------------------------------
// Shared helper: builds a multipart/form-data payload for user profile updates.
// fields    - plain key/value pairs (undefined/null/"" are skipped)
// picture   - new File | null
// clearPic  - boolean: when true, appends clear_picture="1"
// -----------------------------------------------------------------------------------
const buildUserFormData = (fields, picture, clearPic) => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== "") fd.append(k, v);
    });
    if (clearPic)   fd.append("clear_picture",   "1");
    else if (picture) fd.append("profile_picture", picture);
    return fd;
};

const multipartHeaders = { headers: { "Content-Type": "multipart/form-data" } };


// -----------------------------------------------------------------------------------
// GET
// -----------------------------------------------------------------------------------

export const getAllPassengers       = ()      => usersApi.get(passengerRoute);
export const getPassengerById       = (id)    => usersApi.get(`${passengerRoute}/${id}`);

export const getAllDrivers           = ()      => usersApi.get(driversRoute);
export const getDriverById           = (id)    => usersApi.get(`${driversRoute}/${id}`);
export const getDriverByPassengerId  = (id)    => usersApi.get(`${passengerRoute}/${id}/driver`);

export const getAllRatings           = ()       => usersApi.get(ratingsRoute);
export const getRatingById           = (id)     => usersApi.get(`${ratingsRoute}/${id}`);
export const getRatings              = (params) => usersApi.get(ratingsRoute, { params });

export const getAllRoutes            = (params) => usersApi.get(routesRoute, { params });
export const getPlaceSuggestions    = (q, field) => usersApi.get(`${routesRoute}/suggestions`, { params: { q, field } });
export const getRouteById           = (id)     => usersApi.get(`${routesRoute}/${id}`);
export const getDriverRoutes        = (driverId, params = {}) => usersApi.get(`${driversRoute}/${driverId}/routes`, { params });

export const getAllReservations      = (params) => usersApi.get(reservationsRoute, { params });


// -----------------------------------------------------------------------------------
// POST
// -----------------------------------------------------------------------------------

export const postPassenger = ({ email, password, first_name, last_name, birth_date, phone_number, profile_picture }) => {
    const fd = new FormData();
    fd.append("email",        email);
    fd.append("password",     password);
    fd.append("first_name",   first_name);
    fd.append("last_name",    last_name);
    fd.append("birth_date",   birth_date);
    fd.append("phone_number", phone_number);
    if (profile_picture) fd.append("profile_picture", profile_picture);
    return usersApi.post(passengerRoute, fd, multipartHeaders);
};

export const postDriver = ({ email, password, first_name, last_name, birth_date, phone_number, profile_picture, car_model, car_color }) => {
    const fd = new FormData();
    fd.append("email",        email);
    fd.append("password",     password);
    fd.append("first_name",   first_name);
    fd.append("last_name",    last_name);
    fd.append("birth_date",   birth_date);
    fd.append("phone_number", phone_number);
    if (profile_picture) fd.append("profile_picture", profile_picture);
    fd.append("car_model", car_model);
    if (car_color) fd.append("car_color", car_color);
    return usersApi.post(`${driversRoute}/create-new`, fd, multipartHeaders);
};

export const postDriverFromPassenger = ({ passenger_id, car_model, car_color }) =>
    usersApi.post(
        `${driversRoute}/create-from-passenger/${passenger_id}`,
        null,
        { params: { passenger_id, car_model, car_color } }
    );

export const postRating = ({ driver_id, passenger_id, rating, description }) =>
    usersApi.post(ratingsRoute, { driver_id, passenger_id, rating, description });

export const postRoute = ({
    driver_id, departure_place, destination_place,
    departure_lat, departure_lng, destination_lat, destination_lng,
    departure_time, destination_time, seats, route_path,
}) =>
    usersApi.post(routesRoute, {
        driver_id, departure_place, destination_place,
        departure_lat, departure_lng, destination_lat, destination_lng,
        departure_time, destination_time, seats, route_path,
    });

export const postReservation = ({ route_id, passenger_id }) =>
    usersApi.post(reservationsRoute, { route_id, passenger_id });


// -----------------------------------------------------------------------------------
// PATCH
// -----------------------------------------------------------------------------------

export const patchPassenger = ({ id, profile_picture, clear_picture, ...fields }) =>
    usersApi.patch(
        `${passengerRoute}/${id}`,
        buildUserFormData(fields, profile_picture, clear_picture),
        multipartHeaders,
    );

export const patchDriver = ({ id, profile_picture, clear_picture, ...fields }) =>
    usersApi.patch(
        `${driversRoute}/${id}`,
        buildUserFormData(fields, profile_picture, clear_picture),
        multipartHeaders,
    );

export const patchRating = ({ id, rating, description }) =>
    usersApi.patch(`${ratingsRoute}/${id}`, { rating, description });

export const patchRoute = ({ id, ...fields }) =>
    usersApi.patch(`${routesRoute}/${id}`, fields);


// -----------------------------------------------------------------------------------
// DELETE
// -----------------------------------------------------------------------------------

export const deletePassenger = (id) => usersApi.delete(`${passengerRoute}/${id}`);

export const deleteDriver    = (id) => usersApi.delete(`${driversRoute}/${id}`);

export const deleteRating    = (id) => usersApi.delete(`${ratingsRoute}/${id}`);

export const deleteRoute     = (id) => usersApi.delete(`${routesRoute}/${id}`);

// Passenger cancels their own single reservation
export const deleteReservation = ({ route_id, passenger_id }) =>
    usersApi.delete(reservationsRoute, { params: { route_id, passenger_id } });

// Driver bulk-cancels all reservations on a route
export const deleteRouteReservations = ({ route_id }) =>
    usersApi.delete(reservationsRoute, { params: { route_id } });
