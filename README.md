# Musitmani House – 3D walkthrough

A single-page app that turns a hand-drawn plan of a small 6 × 5 m home into an interactive
3D model you can walk around, outside and inside, with the redrawn plans next to it.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/ (relative paths, host anywhere)
npm test           # geometry and collision tests
npm run lint
```

## Using the app

| Control | What it does |
| --- | --- |
| **Outside** | Orbit camera: drag to rotate, scroll to zoom, right-drag to pan |
| **Walk inside** | First-person view from the entrance (eye height 1.6 m): `W A S D` / arrows to move, drag to look, `Shift` to run, **double-click or double-tap the floor** to walk a short hop there (about 2 m, around furniture and through doorways). Walls and furniture block you; doors and the glass door are open |
| **Third person** | Same walking and collisions, but the camera follows a figure from behind and above; drag to swing the camera round. It moves closer when a wall is in the way, and the figure hides when the camera is right up against it. The Rooms buttons and the "you are here" marker work in both views |
| Entrance · Front · Living · Bedroom · Toilet | Jump to a spot in the house |
| **EN / ไทย** | Switch the language (Thai is the default; the choice is remembered). The drawings and PDF follow it |
| **Roof** | Hide the roof to look down into the rooms from outside |
| **Furniture** | Show or hide the illustrative furniture, in the 3D view and for collisions (the drawings never show furniture) |
| **Drawings** | Floor plan and four elevations on A3 sheets at 1:50, with title block, dimensions, door and window marks, opening and room schedules, level marks and a live "you are here" marker. Scroll or pinch to zoom, drag to pan, double-click to reset, **Full screen**, and **Export PDF** (all sheets, one A3 landscape page each: choose "Save as PDF" in the print dialog) |

On touch screens: one finger drags to rotate or look, pinch zooms, double-tap the floor to walk, and the on-screen arrows move you. The layout adapts to phones and tablets.

The house stands on a slab with an 0.8 m paved apron around it; walls are sandy clay and the roof is a stone grey over a brown flat cap.

The toilet room has the basin, the toilet and the shower in a row along the east wall. The shower floor is sunk 10 cm below the toilet floor, with a dam at the edge.

Recessed downlights sit in the ceiling at the front door and in front of the bedroom door above the sofa and TV, and above the dish-washing alcove, in the restroom, and the bedroom has a surface-mounted ceiling light. All are marked on the floor plan.

## Credits

Tab icon: [Home button icon from Flaticon](https://www.flaticon.com/free-icon/home-button_9073032).

The two visible roof planes are sheet roofing with raised seams every 25 cm or so, running down the slope.

A brown paint band runs round the outside walls and the porch pole, up to the top of the condenser (0.6 m above the paving).

## Deploy

`.github/workflows/pages.yml` runs lint, tests and the build on every push to `main` and publishes `dist/` to GitHub Pages. Set Settings → Pages → Source to **GitHub Actions** once.

## How the sketch was read

Dimensions come from the sketch (6 m × 5 m, scaled from the drawn lines) and from your later
corrections. Anything I had to guess is marked *assumed*. Adjust it all in `src/data/house.js`.

- **Rooms** (sizes on the plan grid lines): Front (open entry porch), Living Room (open to the
  hallway), Bed Room 3 × 3 m, Sink niche, Toilet 1.5 × 2 m.
- **Entry**: the porch is open to the west. The sliding glass doors form a wall set 1.5 m inside,
  with a single pole at the open corner of the porch.
- **Roof** (from the side view): a flat cap on the walls, a small sloped "hat" over the entry, and
  a main roof floating above, sloping down to the east. The gaps under the raised layers are closed
  with timber side panels faced with horizontal boards.
- **Walls**: 3.0 m high. *Assumed from the side view.*
- **Windows** (red in the sketch): north (living), south (bedroom window, and a small louvred air vent set high
  above the dish-washing counter), west (bedroom); a matching vent in the east wall above the toilet. Sizes are read from the side and front views. The toilet has no window in the sketch; its vent was added on request.
- **Doors** (all 2.0 m high; 0.8 m wide, except the 1.6 m wide sliding glass door): back door in the east wall (swings out), bedroom door in the bedroom's north wall near
  the front side (hinged at the east end, swings in), toilet door (swings into the living room).
- **Dish-washing counter** (the "Sink" in the sketch): sunk steel basin with gooseneck faucet, drainboard,
  dish rack and cabinet doors. *Added on request.*
- **Toilet room** fittings: toilet with a handheld bidet sprayer, hand basin and mirror by the door (basin, toilet, shower in a row on the east wall); the living room has an L-shaped sofa bed, a dining table against the north wall and TV along the north and east walls a wall-mounted air conditioner in the bedroom (its condenser stands outside the south wall), and the fridge stands beside the dish-washing counter, and a wall-mounted shower in the wet zone at the back, split from the toilet by a dam, with the shower floor 10 cm lower
  (bar and curtain to be added later). *Added on request.*
- **Furniture** (5 ft bed, closet, counter, toilet) is **not** in the sketch; it is illustrative.

## Structure

```text
src/data/house.js        the house as data (single source of truth)
src/model/geometry.js    pure geometry/collision helpers (unit-tested)
src/scene/               Three.js scene: stage, walls, openings, furniture
src/controls/            orbit and first-person navigation
src/drawings/            SVG plan and elevations generated from the data
src/ui/                  toolbar and drawings drawer
```

Built with [Three.js](https://threejs.org) and [Vite](https://vite.dev).
