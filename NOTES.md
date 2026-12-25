# Project notes

Setup, results and limitations are in the [README](README.md).

## Tools used

| Tool | Used for |
|---|---|
| Python 3.13 | Main program |
| OpenCV | Reading the webcam and drawing the hand skeleton |
| MediaPipe 1.5.0 | Finding 21 landmarks on each hand (pre-trained model) |
| websockets 17.4 | Sending gestures from Python to the browser |
| Three.js 0.188.0 | 3D engine and page |
| pytest 9.2.0 | Automated tests |

## Main decisions

- **3D instead of desktop control.** A wrong gesture can only move a model, not click something on the laptop.
- **An engine instead of a cube.** I started with a cube to get the controls working, then replaced it with a piston assembly that suits my Mechanical Engineering background.
- **Rules instead of a trained model.** The brief asks for landmark geometry, and rules are easy to explain and correct. A trained model is possible future work.

## Challenges

### Resting hands looked like a pinch
In a relaxed hand, the thumb and index finger are already close together. My first pinch rule named up to 31% of the frames in one resting-hand clip as a pinch.

A strict limit stopped this but lost some real pinches. So I used two limits: the fingers must be close to **start** a pinch (0.25 of hand size), but can open wider while **holding** it (0.45).

### The lighting test found the same problem again
In the first lighting test, a hand resting on my face was read as a pinch in both bright and dim light. My rule was ignoring the other three fingers. Now they must be curled to start a pinch.

| Resting hand | First test, correct frames | New recordings after the fix |
|---|---|---|
| Bright, right | 45% | 100% |
| Bright, left | 54% | 100% |
| Dim, right | 29% | 100% |
| Dim, left | 0% | 100% |

My hand may not have rested in exactly the same way both times, so the fix may not explain all of the improvement. The cost is that an "OK" sign no longer starts a pinch.

### Resting hands could reset the engine
A half-curled resting hand looked like a fist for up to 1.2 seconds, long enough to trigger the reset. I compared six limits on recorded clips, and only the strictest (0.80) stopped it. One clip decided this, so there is little safety margin.

It is still a weak spot. On the second person's clips of other hand shapes, 33.7% of frames were read as a fist. I did not change the limit after seeing this, because those clips are for testing, not tuning.

### The object dropped during fast pinches
The page let go as soon as the hand was missing from one message. It now waits 0.25 seconds for the hand to come back. This helped, but fast pinches still drop sometimes.

### Low light reduced the frame rate
The camera ran at 17 FPS at night in dim light and 30 FPS with both room lights on, even without hand tracking. The likely cause is the webcam using a longer exposure in low light, but I did not confirm this.

## What I learned

- **Record data before choosing limits.** Measured clips showed where straight and curled fingers separate, so I did not have to guess.
- **Test what should not work too.** My deliberate gestures mostly worked early on. The harder problems came from resting hands.
- **Keep tuning and testing separate.** Once I used the first lighting runs to fix a rule, they were no longer a fair test, so I recorded new ones.
- **Two limits are steadier than one.** A strict start and a relaxed hold stop a gesture from flickering near the limit.
- **Every fix has a cost.** A stricter pinch removed false grabs but also removed the "OK" sign.
- **Small steps make bugs easier to find.** I built tracking, gestures, the 3D page and tuning on separate branches with small commits.

## What I would do next

- Test on more people, with new clips
- Reduce false fists, such as a thumbs-up, using new recordings
- Measure the delay from hand to screen
- Train a small gesture model and compare it fairly with the rules
