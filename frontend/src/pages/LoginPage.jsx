import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../api/authApi.js";
import { getDriverById } from "../api/users.js";
import { decodeToken } from "../utils/auth.js";
import StatusMessage from "../components/ui/StatusMessage.jsx";

const LoginPage = () => {
    const navigate = useNavigate();
    const [email,    setEmail]    = useState("");
    const [password, setPassword] = useState("");
    const [ok,       setOk]       = useState(null);
    const [message,  setMessage]  = useState(null);

    const submitForm = async (e) => {
        e.preventDefault();
        try {
            const res  = await login({ email, password });
            const data = res.data;

            setOk(data.success);
            setMessage(data.message);

            if (data.success) {
                const token   = data.token;
                const payload = decodeToken(token);

                localStorage.setItem("token", token);
                localStorage.setItem("role",  payload.role);

                if (payload.role === "driver") {
                    const driverRes = await getDriverById(payload.id);
                    const driver    = driverRes.data.data;
                    localStorage.setItem("passenger_id", driver.id);
                    localStorage.setItem("driver_id",    driver.driver_id);
                } else {
                    localStorage.setItem("passenger_id", payload.id);
                }

                window.dispatchEvent(new Event("authChanged"));
                navigate(payload.role === "driver" ? "/my-routes" : "/");
            }
        } catch (err) {
            setOk(false);
            setMessage(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <>
            <form className="login-form" onSubmit={submitForm}>
                <input id="login-email"    required type="email"    placeholder="Email"    value={email}    onChange={e => setEmail(e.target.value)} />
                <input id="login-password" required type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
                <button className="login-btn" type="submit">Login</button>
            </form>
            <StatusMessage ok={ok} msg={message} />
        </>
    );
};

export default LoginPage;
