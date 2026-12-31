# Undelivered

An old seaplane, a bag of letters, and twenty-two years to make up for.

Undelivered is a single-player adventure that runs in the browser. You fly a mail seaplane around a world of islands, find each address from a clue, and hand over twelve letters that should have arrived twenty-two years ago. Every one of them tells you a little more about the night they stopped.

Created by **Daksh**.

![Flying through the slot canyon](media/canyon.jpg)
![Port Meridian and its bridge](media/city.jpg)
![The stone towers in the south](media/towers.jpg)
![The jungle island and its stepped pyramid](media/jungle.jpg)

## What is in it

- A story told over three days, with fog, a storm, a rescue at sea and a landing inside a volcano
- A 40 x 40 km world: the home islands, a city with a harbour and a bridge, an ice coast with fjords and northern lights, a red desert with a slot canyon, jungle, stone towers, coral atolls, volcanoes and a graveyard of ships
- 25 harbours, 54 places to find and an oddity on every small island
- 32 side missions with their own characters: fires, rescues, races, treasure, photographs, a rocket launch
- Postcards from the far corners of the map, each with a free ride there
- Things that happen while you fly: forest fires, people in the water, runaway boats, geese, rival pilots
- Stunts that fill a boost, 257 balloon letters, daring gaps to fly through, four hoop races
- Four aircraft, eighteen paint schemes and three upgrades
- Several players on one computer, each with their own progress, saved as you fly and picked up from the exact spot you left
- A save code that carries a player to another browser or another address

## Controls

| Key | What it does |
| --- | --- |
| W / S | Climb and dive (tap W twice to loop) |
| A / D | Turn (tap twice to roll) |
| Shift | Full power |
| Space | Brake |
| B | Stop at once. A parachute holds the plane in the air and lets it down gently. Let go to fly on |
| E | Tie up, deliver, drop, take the picture |
| F | Boost |
| Q | Turn right round |
| G | Hold to cover a long distance quickly |
| R | Go to whatever just happened |
| M, J, L | Chart, journal, clue |
| T, X | Switch target, drop the current event |
| C, P, H | Camera, photo mode, hide the interface |
| Esc | Pause and settings |

A line at the bottom of the screen always says what to press next. You can turn it off in the settings.

It is made for a laptop or desktop with a keyboard. Chrome gives the smoothest results.

## Put it online

The game is one file, `index.html`, so any static host works. On Vercel: import this repository, choose the framework preset **Other**, leave the build settings empty and press Deploy.

## How it is made

There are no 3D models, photos or sound files in this project. The planes, towns, animals, sea, clouds, music and sound effects are all generated in code with [three.js](https://threejs.org), WebGL 2 and the Web Audio API.

- `src/` holds the game, one file per part
- `terrain/` holds the island generators and their packed output
- `build.py` joins everything into the single `index.html` that gets served

To change something, edit a file in `src/`, run `python3 build.py`, and open `index.html` through a local server, for example `python3 -m http.server`.
