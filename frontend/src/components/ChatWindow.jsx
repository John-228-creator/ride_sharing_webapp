import { useEffect, useRef, useState } from "react";
import { Send, WifiOff, CheckCheck } from "lucide-react";
import { getStoredAuth } from "../utils/auth.js";

const formatTime = (ts) =>
    new Date(ts).toLocaleString("ro-RO", {
        hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short",
    });

/**
 * Scrollable bubble list + input row.
 * Props:
 *   messages  - MessageOut[]
 *   send      - (text: string) => boolean
 *   connected - boolean (current user's socket)
 *   error     - string | null
 */
const ChatWindow = ({ messages, send, connected, error }) => {
    const { passengerId } = getStoredAuth();
    const myId            = parseInt(passengerId, 10);
    const [text, setText] = useState("");
    const bottomRef       = useRef(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const handleSend = () => {
        if (!text.trim()) return;
        if (send(text.trim())) setText("");
    };

    const handleKey = (e) => {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
    };

    // Find the id of the last message I sent that has been read
    const lastReadSentId = messages.reduce((found, m) => {
        if (m.sender_id === myId && m.is_read) return m.id;
        return found;
    }, null);

    return (
        <>
            <div className="chat-messages">
                {!connected && messages.length === 0 && (
                    <p className="page-status" style={{ margin: "auto" }}>Se conecteaza...</p>
                )}
                {connected && messages.length === 0 && (
                    <p className="page-status" style={{ margin: "auto" }}>
                        Niciun mesaj inca. Incepe conversatia!
                    </p>
                )}

                {messages.map((msg) => {
                    const mine = msg.sender_id === myId;
                    const isLastRead = mine && msg.id === lastReadSentId;
                    return (
                        <div key={msg.id} className={`chat-bubble-row ${mine ? "mine" : "theirs"}`}>
                            <div className={`chat-bubble ${mine ? "mine" : "theirs"}`}>
                                {msg.content}
                                <div className="chat-bubble-meta">
                                    <span className="chat-bubble-time">{formatTime(msg.timestamp)}</span>
                                    {/* Seen tick — only on the last message I sent that was read */}
                                    {isLastRead && (
                                        <span className="chat-seen-tick" title="Vazut">
                                            <CheckCheck size={11} />
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
                <div ref={bottomRef} />
            </div>

            {error && (
                <div className="chat-error-banner">
                    <WifiOff size={14} /> {error}
                </div>
            )}

            <div className="chat-input-row">
                <input
                    className="chat-input"
                    placeholder={connected ? "Scrie un mesaj..." : "Reconectare..."}
                    value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={handleKey}
                    disabled={!connected}
                    maxLength={2000}
                />
                <button
                    className="chat-send-btn"
                    onClick={handleSend}
                    disabled={!connected || !text.trim()}
                    title="Trimite"
                >
                    <Send size={22} />
                </button>
            </div>
        </>
    );
};

export default ChatWindow;
