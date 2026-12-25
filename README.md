# Webcam Gesture-Based 3D Controller

Pick up, move, turn and resize a 3D piston engine in the browser with your bare hands, using only a laptop webcam.

*My solo project for Tinkering Lab, IIT Roorkee, Winter Projects 2026*

**Demo video:** coming soon

## Hand signs

| Sign | Action |
|---|---|
| Point (index finger up) | Hold for 0.5 s on a part to select it, or on empty space to select the whole engine |
| Pinch (thumb and index tips touching, other fingers curled) | Grab the selection and move it |
| Peace sign | Move your hand to turn the selection |
| Pinch with both hands | Move your hands apart or together to resize the selection |
| Open palm | Let go |
| Tight fist | Hold for 1 s to reset the engine |

The engine has four parts: piston, piston pin, connecting rod and crankshaft. A part released near its original place slides back into it.

The page shows the current gesture, the selected part and the tracking status. The **Hand signs** button shows a picture of every sign.

## How it works

```
Webcam -> 21 hand landmarks -> Finger and pinch measurements -> Gesture rules -> Smoothing -> WebSocket -> 3D page
```

1. **Tracking:** OpenCV reads the webcam, and MediaPipe's pre-trained Hand Landmarker finds 21 points on each hand, for up to two hands.
2. **Measuring:** a finger is straight when its tip is clearly farther from the wrist than its middle joint. A pinch is the gap between thumb and index tips, divided by the hand's size.
3. **Rules:** simple limits on these measurements name the gesture. I chose the limits from recorded hand data. I did not train a gesture model.
4. **Smoothing:** a new gesture counts only when 5 of the last 7 frames agree.
5. **3D page:** Python sends each hand's gesture and position to a Three.js page on the same laptop. It does not send the video.

## Setup (Windows)

You need a webcam, Git and Python 3.13. The page loads Three.js from the internet, so stay online.

Run these in PowerShell:

```powershell
git clone -b week4-tuning https://github.com/Ronak-F7/Webcam-Gesture-Based-3D-Desktop-Controller.git gesture-controller
cd gesture-controller
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Download the hand model (about 8 MB) into `models/`:

```powershell
New-Item -ItemType Directory -Force models
Invoke-WebRequest -Uri "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task" -OutFile "models\hand_landmarker.task"
```

`requirements.txt` does not list OpenCV because MediaPipe installs it.

## Run

Use two PowerShell windows, both in the project folder.

**Window 1:** the camera and gesture program

```powershell
.\.venv\Scripts\python.exe -m src.live_gestures
```

**Window 2:** the 3D page

```powershell
.\.venv\Scripts\python.exe -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open <http://localhost:8000> and show your hand to the camera. Press `q` in the camera window to stop the first program, and `Ctrl + C` to stop the second.

If the page says **Not connected**, check that window 1 is still running.

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest
```

There are 35 tests for the rules, smoothing, lighting reports and WebSocket server. They need no camera.

## Results

### Bright and dim light

I held five gestures, a resting hand and a moving pinch for 5 seconds each, with each hand, in both kinds of light. A frame where the hand was lost counts as wrong.

| Light | Correct frames | Hand found | FPS | Average image brightness (0-255) |
|---|---|---|---|---|
| Bright | 100% | 100% | 30.0 | 150 |
| Dim | 100% | 100% | 16.6 | 128 |

- Bright: both room lights on. Dim: room lights off, with only sunlight in the room.
- This is one person (me), with one 5-second hold per pose, hand and light. It does not show how well it works for everyone.
- The dim test was in daylight, so I have not tested a dark room. The main effect of dim light was the lower frame rate.
- These recordings were made on 25 December 2026, after the last rule change, and were not used to choose any limits.

### A second person

The rules named the four control gestures correctly in **98.3%** of frames for a person whose data was not used to choose the limits (2 clips per gesture, scored again after I improved the rules).
The weak spot was other hand shapes: 33.7% of those frames were wrongly read as a fist.

Recordings are not in the repository. To measure your own hands, run `src.light_test` and then `src.light_report`, or `src.record_data` and then `src.evaluate`.

## Limitations

- Only two people have been tested, so other hands may work less well.
- Some other hand shapes, such as a thumbs-up, are read as a fist. Holding one for 1 second resets the engine.
- An "OK" sign does not start a pinch, because the other three fingers must be curled.
- A fast-moving pinch sometimes drops the object. In an early live check it dropped 1 or 2 times in 10.
- Dim light lowers the frame rate, so control feels less smooth.
- One webcam judges depth poorly, so objects move only left/right and up/down as seen on screen.
- I did not measure the delay between a hand movement and the screen.

## Project structure

| Path | Purpose |
|---|---|
| `src/live_gestures.py` | Main program: camera, gestures and connection to the page |
| `src/webcam.py`, `src/hand_tracker.py` | Camera and hand landmarks |
| `src/features.py`, `src/gestures.py`, `src/smoothing.py` | Measurements, rules and smoothing |
| `src/gesture_server.py` | WebSocket server |
| `src/record_data.py`, `src/check_data.py`, `src/check_rules.py`, `src/evaluate.py` | Record hand clips and score the rules |
| `src/light_test.py`, `src/light_report.py`, `src/light_names.py` | Lighting tests |
| `src/tune_pinch.py`, `src/tune_pinch_fingers.py`, `src/tune_fist.py` | Compare limits on recorded clips |
| `web/` | 3D page: engine model, hand control and hand sign pictures |
| `tests/` | Automated tests |

## Notes and credits

[NOTES.md](NOTES.md) covers the tools, challenges and what I learned.

- **Hand tracking:** [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) by Google
- **3D graphics:** [Three.js](https://threejs.org/)
- **Hand sign pictures:** [Fluent UI Emoji](https://github.com/microsoft/fluentui-emoji) by Microsoft, MIT licence, with my changes. The licence is in `web/signs/LICENSE.txt`.
