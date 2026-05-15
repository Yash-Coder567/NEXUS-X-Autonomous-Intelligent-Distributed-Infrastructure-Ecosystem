"""
NEXUS-X WebSocket Connection Manager — Handles real-time bidirectional communication.
"""
import asyncio
import json
from typing import Dict, Set, Any
from fastapi import WebSocket


class ConnectionManager:
    """Manages active WebSocket connections with channel-based broadcasting."""

    def __init__(self):
        # channel -> set of websockets
        self.channels: Dict[str, Set[WebSocket]] = {}
        # all active connections
        self.active_connections: Set[WebSocket] = set()

    async def connect(self, websocket: WebSocket, channel: str = "general"):
        """Accept and register a new WebSocket connection."""
        await websocket.accept()
        self.active_connections.add(websocket)
        if channel not in self.channels:
            self.channels[channel] = set()
        self.channels[channel].add(websocket)

    def disconnect(self, websocket: WebSocket):
        """Remove a WebSocket connection from all channels."""
        self.active_connections.discard(websocket)
        for channel_sockets in self.channels.values():
            channel_sockets.discard(websocket)

    async def send_personal(self, websocket: WebSocket, data: dict):
        """Send a message to a specific client."""
        try:
            await websocket.send_json(data)
        except Exception:
            self.disconnect(websocket)

    async def broadcast(self, data: dict, channel: str = "general"):
        """Broadcast a message to all clients in a channel."""
        if channel not in self.channels:
            return
        dead = set()
        for ws in self.channels[channel]:
            try:
                await ws.send_json(data)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.disconnect(ws)

    async def broadcast_all(self, data: dict):
        """Broadcast to ALL connected clients across all channels."""
        dead = set()
        for ws in self.active_connections:
            try:
                await ws.send_json(data)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.disconnect(ws)

    @property
    def connection_count(self) -> int:
        return len(self.active_connections)


# Global singleton instance
manager = ConnectionManager()
