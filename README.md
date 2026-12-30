# Undelivered

An old seaplane, a bag of letters, and twenty-two years to make up for.

Undelivered is a single-player adventure that runs in the browser. You fly a mail seaplane around a chain of islands, find each address from a clue, and hand over twelve letters that should have arrived twenty-two years ago. Every one of them tells you a little more about the night they stopped.

Created by **Daksh**.

![Flying over the islands](media/flying.jpg)
![The harbour town of Graywater](media/graywater.jpg)

## What is in it

- A story told over three days, with fog, a storm, a rescue at sea and a landing inside a volcano
- About 20 x 20 km of islands, towns, cliffs and open sea
- Side parcels, four air races, twelve old photographs to match and eighteen places to find
- Four aircraft, eight paint schemes and three upgrades
- Progress saves in your browser

## Controls

| Key | What it does |
| --- | --- |
| W / S | Climb and dive |
| A / D | Turn (tap twice to roll) |
| Shift or F | Full power |
| Space | Slow down |
| E | Tie up, deliver, drop |
| M, J, L | Map, journal, clue |
| C, P, H | Camera, photo mode, hide the interface |
| Esc | Pause and settings |

It is made for a laptop or desktop with a keyboard. Chrome gives the smoothest results.

## How it is made

There are no 3D models, photos or sound files in this project. The planes, towns, animals, sea, clouds, music and sound effects are all generated in code with [three.js](https://threejs.org), WebGL 2 and the Web Audio API.

- `src/` holds the game, one file per part
- `terrain/` holds the island generator and its packed output
- `build.py` joins everything into the single `index.html` that gets served

To change something, edit a file in `src/`, run `python3 build.py`, and open `index.html` through a local server, for example `python3 -m http.server`.
