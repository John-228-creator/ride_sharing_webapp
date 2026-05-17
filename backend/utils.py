"""
Shared helpers for route handlers.
"""
from typing import Any


def ok(data: Any, message: str = "OK") -> dict:
    """Build a standard success response."""
    return {"success": True, "message": message, "data": data}


def fail(message: str, data: Any = None) -> dict:
    """Build a standard failure response (non-exception path)."""
    return {"success": False, "message": message, "data": data}
