"""Send the latest hand data to the web page over a WebSocket."""

import json
import threading

from websockets.exceptions import ConnectionClosed
from websockets.sync.server import serve

HOST = "127.0.0.1"    # only this laptop can connect
PORT = 8765
PAGE_ADDRESSES = ["http://localhost:8000", "http://127.0.0.1:8000"]


class GestureServer:
    """Run a WebSocket server in the background, next to the camera loop."""

    def __init__(self, port=PORT):
        self._message = None
        self._closing = False
        self._new_message = threading.Condition()
        self._server = serve(self._talk_to_page, HOST, port, origins=PAGE_ADDRESSES)
        self.port = self._server.socket.getsockname()[1]
        threading.Thread(target=self._server.serve_forever, daemon=True).start()

    def send(self, hands):
        """Make this frame's hands the latest message."""
        with self._new_message:
            self._message = json.dumps({"hands": hands})
            self._new_message.notify_all()

    def _talk_to_page(self, connection):
        """Keep sending new messages to one page until it closes."""
        try:
            while not self._closing:
                with self._new_message:
                    self._new_message.wait(timeout=1)
                    if self._closing:
                        return
                    message = self._message
                if message is not None:
                    connection.send(message)
        except ConnectionClosed:
            pass

    def close(self):
        """Wake up every waiting page connection, then stop the server."""
        with self._new_message:
            self._closing = True
            self._new_message.notify_all()
        self._server.shutdown()