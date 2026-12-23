"""Check that a page receives the hand data that Python sends."""

import json
import threading

from websockets.sync.client import connect

from src.gesture_server import PAGE_ADDRESSES, GestureServer


def test_page_receives_hands():
    hands = [{"side": "Right", "gesture": "pinch", "x": 0.5, "y": 0.4}]
    server = GestureServer(port=0)    # 0 means any free port
    stop = threading.Event()

    def keep_sending():
        while not stop.wait(0.01):
            server.send(hands)

    sender = threading.Thread(target=keep_sending)
    sender.start()
    try:
        address = f"ws://127.0.0.1:{server.port}"
        with connect(address, origin=PAGE_ADDRESSES[0]) as page:
            message = json.loads(page.recv(timeout=5))
    finally:
        stop.set()
        sender.join()
        server.close()

    assert message == {"hands": hands}