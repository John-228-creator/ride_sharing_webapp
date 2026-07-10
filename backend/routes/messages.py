"""
Message endpoints.

Business logic  ->  database/functions/messages/__init__.py
WS managers     ->  database/managers/connections.py
"""

import json
from typing import List

from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect, HTTPException

from authorization.auth import require_passenger
from database.managers.ws_auth import ws_passenger_id
from database.functions.messages import get_history, get_conversations, create_message, get_unread_count
from database.managers.connections import manager, notify_manager
from database.pydantic_models import MessageOut, ConversationOut, MessageCreate, Response
from database.structure import Passenger
from utils import ok


router = APIRouter(prefix="/messages")


# -----------------------------------------------------------------------
# --------------------- REST : conversations list -----------------------
# -----------------------------------------------------------------------

@router.get("/conversations", response_model=Response[List[ConversationOut]])
async def list_conversations(me: Passenger = Depends(require_passenger)):
    data = get_conversations(me.id)
    return ok(data, f"{len(data)} conversation(s)")


# -----------------------------------------------------------------------
# - REST : total unread count (fallback for when notify WS is not open) -
# -----------------------------------------------------------------------

@router.get("/unread-count", response_model=Response[int])
async def unread_count(me: Passenger = Depends(require_passenger)):
    return ok(get_unread_count(me.id), "Unread count")


# -----------------------------------------------------------------------
# ------------------- REST : online presence check ----------------------
# -----------------------------------------------------------------------

@router.get("/online/{user_id}", response_model=Response[bool])
async def is_online(user_id: int, _: Passenger = Depends(require_passenger)):
    return ok(manager.is_online(user_id), "Presence")


# -----------------------------------------------------------------------
# -------- WebSocket : notification channel (held open by Navbar) -------
# --------- Pushes: {"type": "unread", "count": N} ----------------------
# -----------------------------------------------------------------------

@router.websocket("/ws/notify")
async def websocket_notify(websocket: WebSocket):
    try:
        my_id = ws_passenger_id(socket=websocket)
    except HTTPException:
        await websocket.close(code=4001)
        return

    await notify_manager.connect(my_id, websocket)

    await websocket.send_text(json.dumps({
        "type":  "unread",
        "count": get_unread_count(my_id),
    }))

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        notify_manager.disconnect(my_id, websocket)
    except Exception:
        notify_manager.disconnect(my_id, websocket)


# -----------------------------------------------------------------------
# -------------- REST : send a message (non-WS fallback) ----------------
# -----------------------------------------------------------------------

@router.post("/{other_id}", response_model=Response[MessageOut])
async def send_message(
    other_id: int,
    body: MessageCreate,
    me: Passenger = Depends(require_passenger),
):
    if not Passenger.select().where(Passenger.id == other_id).exists():
        raise HTTPException(status_code=404, detail="User not found")

    msg = create_message(me.id, other_id, body.content)
    packet = {
        "type": "message",
        "message": msg.model_dump(mode="json")
    }
    await manager.send_to(other_id, packet)
    await notify_manager.push_unread(other_id, get_unread_count(other_id))
    return ok(msg, "Message sent")


# -----------------------------------------------------------------------
# ---------------- REST : message history with one user -----------------
# -----------------------------------------------------------------------

@router.get("/{other_id}", response_model=Response[List[MessageOut]])
async def message_history(other_id: int, me: Passenger = Depends(require_passenger)):
    if not Passenger.select().where(Passenger.id == other_id).exists():
        raise HTTPException(status_code=404, detail="User not found")

    data = get_history(me.id, other_id, mark_read=True)
    await notify_manager.push_unread(me.id, get_unread_count(me.id))
    await manager.send_to(other_id, {"type": "read", "by_user_id": me.id})
    return ok(data, f"{len(data)} message(s)")


# -----------------------------------------------------------------------
# --------------------- WebSocket : real-time chat ----------------------
# -----------------------------------------------------------------------

@router.websocket("/ws/{other_id}")
async def websocket_chat(other_id: int, websocket: WebSocket):
    try:
        my_id = ws_passenger_id(socket=websocket)
    except HTTPException:
        await websocket.close(code=4001)
        return

    if not Passenger.select().where(Passenger.id == other_id).exists():
        await websocket.close(code=4004)
        return

    await manager.connect(my_id, websocket)
    await manager.send_to(other_id, {"type": "presence", "user_id": my_id, "online": True})

    history = get_history(my_id, other_id, mark_read=True)
    await websocket.send_text(json.dumps({
        "type": "history",
        "messages": [m.model_dump(mode="json") for m in history],
        "other_online": manager.is_online(other_id),
    }, default=str))

    await manager.send_to(other_id, {"type": "read", "by_user_id": my_id})
    await notify_manager.push_unread(my_id, get_unread_count(my_id))

    try:
        while True:
            raw = await websocket.receive_text()
            try:
                content = str(json.loads(raw).get("content", "")).strip()
            except Exception:
                content = raw.strip()

            if not content:
                continue

            msg = create_message(my_id, other_id, content)
            packet = {"type": "message", "message": msg.model_dump(mode="json")}

            await manager.send_to(my_id,    packet)
            await manager.send_to(other_id, packet)

            await notify_manager.push_unread(other_id, get_unread_count(other_id))

    except WebSocketDisconnect:
        manager.disconnect(my_id, websocket)
        await manager.send_to(other_id, {"type": "presence", "user_id": my_id, "online": False})
    except Exception:
        manager.disconnect(my_id, websocket)
        await manager.send_to(other_id, {"type": "presence", "user_id": my_id, "online": False})

