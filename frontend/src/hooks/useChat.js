import { useState, useEffect, useRef, useCallback } from "react";
import { openChatSocket } from "../api/chat.js";

/**
 * Manages the WebSocket lifecycle for a single chat conversation.
 *
 * Returns:
 *   messages - ordered MessageOut[]
 *   connected - boolean (current user's socket is open)
 *   isOtherOnline - boolean (the other person has an active chat socket)
 *   send(text) - sends a chat message; returns false if not connected
 *   error - string | null
 */

const useChat = (otherUserId) => {
    const [messages, setMessages] = useState([]);
    const [connected, setConnected] = useState(false);
    const [isOtherOnline, setIsOtherOnline] = useState(false);
    const [error, setError]  = useState(null);
    const wsRef = useRef(null);

    const handlePacket = useCallback((packet) => {
        if (packet.type === "history") {
            setMessages(packet.messages ?? []);
            // Server tells us upfront whether the other user is connected
            setIsOtherOnline(packet.other_online ?? false);

        } else if (packet.type === "message") {
            setMessages(prev => {
                const msg = packet.message;
                if (prev.some(m => m.id === msg.id)) return prev;
                return [...prev, msg];
            });

        } else if (packet.type === "read") {
            // Other person read our messages: mark all as read in local state
            setMessages(prev =>
                prev.map(m =>
                    m.receiver_id === packet.by_user_id ? { ...m, is_read: true } : m
                )
            );

        } else if (packet.type === "presence") {
            if (packet.user_id === otherUserId) {
                setIsOtherOnline(packet.online);
            }
        }
    }, [otherUserId]);

    useEffect(() => {
        if (!otherUserId) return;

        setMessages([]);
        setError(null);
        setConnected(false);
        setIsOtherOnline(false);

        const ws = openChatSocket(otherUserId);
        wsRef.current = ws;

        ws.onopen = () => { setConnected(true); setError(null); };
        ws.onclose = () => { setConnected(false); };
        ws.onerror = () => {
            setError("Conexiune pierduta. Reincarca pagina.");
            setConnected(false);
        };
        ws.onmessage = (e) => {
            try { handlePacket(JSON.parse(e.data)); }
            catch { /* ignore malformed frames */ }
        };

        return () => {
            ws.onopen = ws.onclose = ws.onerror = ws.onmessage = null;
            if (ws.readyState <= WebSocket.OPEN) {
                ws.close();
            }
            wsRef.current = null;
        };
    }, [otherUserId, handlePacket]);

    const send = useCallback((text) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) {
            setError("Nu esti conectat. Incearca din nou.");
            return false;
        }
        ws.send(JSON.stringify({ content: text }));
        return true;
    }, []);

    return { messages, connected, isOtherOnline, send, error };
};

export default useChat;
