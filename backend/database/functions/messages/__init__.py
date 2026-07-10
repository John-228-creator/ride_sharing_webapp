import base64
from datetime import datetime
from typing import List, Optional

from fastapi import HTTPException

from database.structure import Message, Passenger
from database.pydantic_models import MessageOut, ConversationOut


# -----------------------------------------------------------------------
# --------------------------- Helpers -----------------------------------
# -----------------------------------------------------------------------

def _msg_out(m: Message) -> MessageOut:
    return MessageOut(
        id=m.id,
        sender_id=m.sender_id,
        receiver_id=m.receiver_id,
        content=m.content,
        is_read=m.is_read,
        timestamp=m.timestamp,
    )


def _encode_pic(raw) -> Optional[str]:
    if raw is None:
        return None
    if isinstance(raw, (bytes, memoryview)):
        return base64.b64encode(bytes(raw)).decode()
    return raw


# -----------------------------------------------------------------------
# ------------------------------ GET history ----------------------------
# -----------------------------------------------------------------------

def get_history(me: int, other: int, mark_read: bool = True) -> List[MessageOut]:
    """Return all messages between two users, oldest first."""
    msgs = (
        Message.select()
        .where(
            ((Message.sender == me)    & (Message.receiver == other)) |
            ((Message.sender == other) & (Message.receiver == me))
        )
        .order_by(Message.timestamp.asc())
    )

    if mark_read:
        # Mark messages sent TO me as read
        Message.update(is_read=True).where(
            (Message.sender == other) &
            (Message.receiver == me)  &
            (Message.is_read == False)
        ).execute()

    return [_msg_out(m) for m in msgs]


# -----------------------------------------------------------------------
# ---------------------- GET conversations list -------------------------
# -----------------------------------------------------------------------

def get_conversations(me: int) -> List[ConversationOut]:
    """
    Return one entry per distinct conversation partner, sorted by the
    most recent message descending.
    """
    # All messages involving me
    involved = (
        Message.select()
        .where((Message.sender == me) | (Message.receiver == me))
        .order_by(Message.timestamp.desc())
    )

    # Collapse to unique partners
    seen = {}
    for m in involved:
        other_id = m.receiver_id if m.sender_id == me else m.sender_id
        if other_id not in seen:
            seen[other_id] = m

    if not seen:
        return []

    # Fetch partner Passenger rows in one query
    partners = {p.id: p for p in Passenger.select().where(Passenger.id << list(seen.keys()))}

    result = []
    for other_id, last_msg in seen.items():
        p = partners.get(other_id)
        if p is None:
            continue

        unread = (
            Message.select()
            .where(
                (Message.sender == other_id) &
                (Message.receiver == me)      &
                (Message.is_read == False)
            )
            .count()
        )

        result.append(ConversationOut(
            other_user_id=other_id,
            first_name=p.first_name,
            last_name=p.last_name,
            email=p.email,
            profile_picture=_encode_pic(p.profile_picture),
            last_message=last_msg.content,
            last_timestamp=last_msg.timestamp,
            unread_count=unread,
        ))

    # Already ordered descending from the query, keep that order
    return result


# -----------------------------------------------------------------------
# ------------ POST (REST fallback: WS is the primary path) -------------
# -----------------------------------------------------------------------

def create_message(sender_id: int, receiver_id: int, content: str) -> MessageOut:
    if not Passenger.select().where(Passenger.id == receiver_id).exists():
        raise HTTPException(status_code=404, detail="Receiver not found")

    if sender_id == receiver_id:
        raise HTTPException(status_code=400, detail="Cannot message yourself")

    m = Message.create(
        sender_id=sender_id,
        receiver_id=receiver_id,
        content=content,
        timestamp=datetime.now(),
        is_read=False,
    )
    return _msg_out(m)


# -----------------------------------------------------------------------
# ------------ GET total unread count (for navbar badge) ----------------
# -----------------------------------------------------------------------

def get_unread_count(me: int) -> int:
    return (
        Message.select().where(
            (Message.receiver == me) &
            (Message.is_read  == False)
        ).count()
    )
