# Webcam Gesture-Based 3D Controller

Control a 3D object in the browser with hand gestures, using only a laptop webcam.

*Tinkering Lab, IIT Roorkee, Winter Projects 2026*

## Goal
Build a real-time controller that lets a user select, move, rotate and scale a 3D object with natural hand movements, without a mouse or extra hardware.

## Approach
1. OpenCV reads the webcam feed.
2. MediaPipe Hand Landmarker finds 21 hand landmarks.
3. Python recognises gestures using distances and angles between landmarks.
4. Smoothing and debouncing reduce flicker and accidental triggers.
5. WebSockets send the gesture to a Three.js scene, which moves the object.

```
Webcam -> Hand landmarks -> Gesture rules -> Smoothing -> WebSocket -> 3D scene
```

## Planned gestures
| Gesture | Action |
|---|---|
| Pointing | Select |
| Pinch | Grab and move |
| Peace sign | Rotate |
| Two-hand pinch | Scale |
| Open palm | Release |

## Plan
| Week | Work | Milestone |
|---|---|---|
| 1 | Webcam feed, hand skeleton and FPS display | Smooth tracking at about 30 FPS on CPU |
| 2 | Gesture rules, smoothing, debouncing and tests | Four stable gestures |
| 3 | Three.js scene with grab, move, rotate and scale | 3D object controlled by hand |
| 4 | HUD, lighting tests, notes and demo video | Demo-ready controller |

## How I will test it
- Record labelled hand data before choosing gesture thresholds
- Test with several people, both hands and different lighting
- Measure accuracy, FPS, delay and accidental triggers

## Expected challenges
| Challenge | Planned solution |
|---|---|
| Flickering gestures | Smoothing over several frames |
| Accidental release while changing gestures | Require a short hold before release |
| Pinch confused with a fist | Compare both using recorded data |
| Weak depth from one webcam | Rely mainly on left/right and up/down movement |

## Tech stack
Python, OpenCV, MediaPipe, WebSockets, Three.js

## Status
Planning stage. Setup steps and results will be added as the work is completed.
