"""Run a one-minute guided gesture test in one kind of light. Press q to stop."""

import argparse
import csv
import time
from pathlib import Path

import cv2

from src.features import hand_features, to_pixels
from src.gestures import NO_GESTURE, classify, pinch_limit
from src.hand_tracker import HandTracker, draw_hand
from src.smoothing import GestureSmoother
from src.webcam import open_camera

DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "light"
WINDOW_NAME = "Light test"
GET_READY_SECONDS = 4
HOLD_SECONDS = 5
STEPS = ["pointing", "pinch", "peace", "open_palm", "fist",
         "resting hand", "moving pinch"]
MEASUREMENTS = ["index", "middle", "ring", "little", "pinch"]
HEADER = ["step", "seconds", "brightness", "hand_found", "name"] + MEASUREMENTS


def find_step(seconds):
    """Return (step number, recording or not) for a time since the start."""
    step, inside = divmod(seconds, GET_READY_SECONDS + HOLD_SECONDS)
    if step >= len(STEPS):
        return None, False
    return int(step), inside >= GET_READY_SECONDS


def read_hand(hands, frame, smoother):
    """Update the smoother with this frame and return the measurements."""
    if not hands:
        smoother.update(NO_GESTURE)
        return None
    height, width = frame.shape[:2]
    points = [(p.x, p.y, p.z) for p in hands[0]]
    features = hand_features(to_pixels(points, width, height))
    smoother.update(classify(features, pinch_limit(smoother.current)))
    return features


def save_run(light, hand, rows):
    """Write one finished run to its own CSV file."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    path = DATA_DIR / f"{light}_{hand}_{time.strftime('%Y%m%d-%H%M%S')}.csv"
    with open(path, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(HEADER)
        writer.writerows(rows)
    print(f"Saved {len(rows)} frames: {path.name}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--light", required=True, choices=["bright", "dim"])
    parser.add_argument("--hand", required=True, choices=["left", "right"])
    args = parser.parse_args()

    tracker = HandTracker()
    smoother = GestureSmoother()
    camera = None
    start_time = None    # None means space has not been pressed yet
    rows = []

    try:
        camera = open_camera()
        while True:
            success, frame = camera.read()
            if not success:
                print("Could not read a frame from the camera.")
                break

            now = time.perf_counter()
            frame = cv2.flip(frame, 1)
            # Measure the light before drawing anything on the frame.
            brightness = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY).mean()
            hands = tracker.find_hands(frame)
            features = read_hand(hands, frame, smoother)

            text = f"{args.light} light, {args.hand} hand: press space to start"
            if start_time is not None:
                step, recording = find_step(now - start_time)
                if step is None:
                    save_run(args.light, args.hand, rows)
                    break
                text = f"{step + 1}/{len(STEPS)} {STEPS[step]}: "
                text += "HOLD" if recording else "get ready"
                if recording:
                    # Keep frames without a hand too: a lost hand is a failure.
                    values = [round(features[name], 4) if features else ""
                              for name in MEASUREMENTS]
                    rows.append([STEPS[step], round(now - start_time, 4),
                                 round(brightness, 1), int(bool(hands)),
                                 smoother.current] + values)

            for landmarks in hands:
                draw_hand(frame, landmarks)
            cv2.putText(frame, text, (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            cv2.imshow(WINDOW_NAME, frame)

            key = cv2.waitKey(1) & 0xFF
            if key == ord("q"):
                print("Stopped early, nothing saved.")
                break
            if key == ord(" ") and start_time is None:
                start_time = time.perf_counter()
    finally:
        if camera is not None:
            camera.release()
        tracker.close()
        cv2.destroyAllWindows()


if __name__ == "__main__":
    main()
