import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getConversations } from "../api/chat.js";
import { isLoggedAsUser } from "../utils/auth.js";
import UserChatCard from "../components/UserChatCard.jsx";
import "../styles/Chat.css";

const ChatsPage = () => {
    const navigate = useNavigate();
    const [conversations, setConversations] = useState([]);
    const [loading,       setLoading]       = useState(true);
    const [error,         setError]         = useState(null);

    useEffect(() => {
        if (!isLoggedAsUser()) { navigate("/login"); return; }

        getConversations()
            .then(res => setConversations(res.data.data ?? []))
            .catch(err => setError(err.response?.data?.detail ?? err.message))
            .finally(() => setLoading(false));
    }, []);

    return (
        <>
            <h1 style={{ margin: "40px 5% 20px" }}>Conversatii</h1>

            {loading && <p className="page-status">Se incarca...</p>}
            {error   && <p className="error-msg" style={{ margin: "0 5%" }}>{error}</p>}

            {!loading && !error && conversations.length === 0 && (
                <p className="page-status">
                    Nicio conversatie inca. Gaseste o ruta si trimite un mesaj soferului!
                </p>
            )}

            <div className="chat-list">
                {conversations.map(c => (
                    <UserChatCard key={c.other_user_id} {...c} />
                ))}
            </div>
        </>
    );
};

export default ChatsPage;
