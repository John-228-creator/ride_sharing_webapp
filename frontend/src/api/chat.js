import axios from "axios";

const chatApi = axios.create({
        baseURL: "http://localhost:8000",
        withCredentials: true
    });


export const getConversations = () => chatApi.get("/messages/conversations");
export const getHistory = (otherUserId) => chatApi.get(`/messages/${otherUserId}`);
export const getUnreadCount = () => chatApi.get("/messages/unread-count");
export const sendMessage = (otherUserId, content) =>
    chatApi.post(`/messages/${otherUserId}`, { content });

/**
 * Opens a WebSocket to /messages/ws/{otherUserId}?token=...
 * Returns the WebSocket instance: caller manages lifecycle.
 */
export const openChatSocket = (otherUserId) => {
    return new WebSocket(`ws://localhost:8000/messages/ws/${otherUserId}`);
};
