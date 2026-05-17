"""
WebSocket connection managers for the chat and notification systems.

ConnectionManager: tracks active chat sockets, keyed by passenger_id.
NotifyManager: tracks lightweight notification sockets (one per logged-in user).
"""
import json
from typing import Dict, List

from fastapi import WebSocket


class ConnectionManager:
    """Tracks active chat WebSocket connections keyed by passenger_id."""

    def __init__(self):
        self._connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, passenger_id: int, ws: WebSocket):
        await ws.accept()
        self._connections.setdefault(passenger_id, []).append(ws)

    def disconnect(self, passenger_id: int, ws: WebSocket):
        conns = self._connections.get(passenger_id, [])
        if ws in conns:
            conns.remove(ws)
        if not conns:
            self._connections.pop(passenger_id, None)

    async def send_to(self, passenger_id: int, payload: dict):
        for ws in list(self._connections.get(passenger_id, [])):
            try:
                await ws.send_text(json.dumps(payload, default=str))
            except Exception:
                pass

    def is_online(self, passenger_id: int) -> bool:
        return bool(self._connections.get(passenger_id))


class NotifyManager:
    """
    Tracks lightweight notification WebSocket connections (one per logged-in user).
    Used to push unread-count updates to the navbar in real time.
    """

    def __init__(self):
        self._connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, passenger_id: int, ws: WebSocket):
        await ws.accept()
        self._connections.setdefault(passenger_id, []).append(ws)

    def disconnect(self, passenger_id: int, ws: WebSocket):
        conns = self._connections.get(passenger_id, [])
        if ws in conns:
            conns.remove(ws)
        if not conns:
            self._connections.pop(passenger_id, None)

    async def push_unread(self, passenger_id: int, count: int):
        for ws in list(self._connections.get(passenger_id, [])):
            try:
                await ws.send_text(json.dumps({"type": "unread", "count": count}))
            except Exception:
                pass


# Module-level singletons: imported everywhere that needs to push/check.
manager = ConnectionManager()
notify_manager = NotifyManager()
