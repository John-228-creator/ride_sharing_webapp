import axios from 'axios';

const authApi = axios.create({
    baseURL: "http://localhost:8000",
    headers: {"Content-Type": "application/json"},
    withCredentials: true
});

export const login = ({email, password}) => {
    return authApi.post("/login", {email, password});
};

export const validate = ({token}) => {
    return authApi.post("/validate", {token});
};

export const logout = () => {
    return authApi.post("/invalidate");
};

export const getMe = () => {
    return authApi.get("/me");
}