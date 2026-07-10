import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {getMe, login} from "../api/authApi.js";
import StatusMessage from "../components/ui/StatusMessage.jsx";

const LoginPage = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [ok, setOk] = useState(null);
    const [message, setMessage] = useState(null);

    const submitForm = async (e) => {
        e.preventDefault();
        try {
            const res = await login({ email, password });
            const data = res.data;

            setOk(data.success);
            setMessage(data.message);

            if (data.success) {
                const me = await getMe();
                window.dispatchEvent(new Event("authChanged"));
                navigate(me.data.role === "driver" ? "/my-routes" : "/");
            }
        } catch (err) {
            setOk(false);
            setMessage(err.response?.data?.detail ?? err.message);
        }
    };

    return (
        <>
            <form className="login-form" onSubmit={submitForm}>
                <input
                    id="login-email"
                    required type="email"
                    placeholder="Email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                />
                <input
                    id="login-password"
                    required
                    type="password" placeholder="Password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                />

                <button className="login-btn" type="submit">Login</button>
            </form>
            <StatusMessage ok={ok} msg={message} />
        </>
    );
};

export default LoginPage;
