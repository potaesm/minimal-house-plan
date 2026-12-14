// All dimensions in metres. Plan axes: x = east (0 at west wall), z = south (0 at north wall), y = up.
// Single source of truth: the 3D model, the redrawn plans/elevations and the collision logic all read this.

export const HOUSE = {
  name: 'Musitmani House',
  width: 6,
  depth: 5,
  wallHeight: 3.0,
  // Roof layers from the side view. x/z are the extents; bottom = underside height at x[0] and x[1].
  // `panelStart` sets back the front closing panel so the layer overhangs it.
  roofLayers: [
    { id: 'deck', label: 'Flat cap on the walls', x: [-0.05, 6.05], z: [-0.05, 5.05], bottom: [3.0, 3.0], thickness: 0.15 },
    { id: 'hat', label: 'Hat over the entry', x: [-0.45, 0.75], z: [-0.2, 5.2], bottom: [3.2, 3.38], thickness: 0.15, seams: true },
    { id: 'main', label: 'Main roof, floating on posts', x: [0.5, 6.25], z: [-0.1, 5.1], bottom: [3.763, 3.4], panelStart: 0.75, thickness: 0.15, seams: true },
  ],
  // Horizontal timber boards on the panels that close the roof gaps.
  skirtBoards: { spacing: 0.1, width: 0.07, relief: 0.022 },
  // Brown paint band around the outside, up to the top of the air-conditioner condenser.
  // Each run is one outer wall face: `face` is the way it looks, `at` its plane, `from`/`to` its extent; doors in `wall` interrupt it.
  dado: {
    bottom: -0.09,
    top: 0.51,
    runs: [
      { wall: 'north', face: 'north', at: 0, from: 1.45, to: 6 },
      { wall: 'east', face: 'east', at: 6, from: 0, to: 5 },
      { wall: 'south', face: 'south', at: 5, from: 0, to: 6 },
      { wall: 'west', face: 'west', at: 0, from: 1.95, to: 5 },
      { wall: 'bedroom-north', face: 'north', at: 1.95, from: 0, to: 1.45 },
      { wall: 'front-glass', face: 'west', at: 1.45, from: 0, to: 1.95 },
    ],
  },
  // Raised seams on the sheet roof, running down the slope. Layers marked `seams` get them.
  roofSeams: { spacing: 0.25, width: 0.045, height: 0.03 },
  // Roof layers above the flat cap are closed on every side by solid panels (see roofSkirts).
  // Free-standing round columns (full height, `size` is the diameter), e.g. the single pole at the open corner of the entry.
  columns: [{ id: 'entry-pole', position: [0.15, 0.15], size: 0.24 }],
  doorOpenDeg: 80,

  // Light fittings as [x, z]; `height` is the ceiling. Downlights are recessed, a 'surface' light is a round fitting on the ceiling.
  lights: [
    { id: 'front-door', position: [0.75, 1.05], height: 3.0 },
    { id: 'bedroom-door', position: [2.5, 1.08], height: 3.0 },
    { id: 'sofa-tv', position: [4.75, 1.08], height: 3.0 },
    { id: 'restroom', position: [5.175, 3.925], height: 3.0 },
    { id: 'dish-washing', position: [3.75, 3.875], height: 3.0 },
    { id: 'bedroom', type: 'surface', position: [1.575, 3.425], height: 3.0 },
  ],

  // Grid lines used for the dimension strings on the floor plan.
  planDimensions: { x: [0, 1.5, 3, 4.5, 6], z: [0, 2.0, 3.0, 5] },

  // A room's `level` is its floor height relative to the house floor (0 when omitted).
  rooms: [
    { id: 'front', label: 'Front', floor: 'wood', rects: [[0, 0.2, 1.45, 1.75]], labelAt: [0.75, 1.35], note: 'open porch' },
    {
      id: 'living',
      label: 'Living Room',
      floor: 'wood',
      rects: [
        [1.55, 0.2, 4.25, 1.75],
        [3.05, 1.95, 2.75, 1.0],
        [3.05, 2.95, 1.4, 1.45],
      ],
      labelAt: [4.0, 1.3],
    },
    { id: 'bedroom', label: 'Bed Room', floor: 'wood', rects: [[0.2, 2.05, 2.75, 2.75]], labelAt: [1.575, 2.7] },
    { id: 'sink', label: 'Dish washing', floor: 'tile', rects: [[3.05, 4.4, 1.4, 0.4]], labelAt: [3.75, 4.6], hideArea: true },
    { id: 'toilet', label: 'Toilet', floor: 'tile', rects: [[4.55, 3.05, 1.25, 1.05]], labelAt: [5.175, 3.45] },
    { id: 'shower', label: 'Shower', floor: 'wet', rects: [[4.55, 4.1, 1.25, 0.7]], labelAt: [5.18, 4.45], note: 'wet zone', hideArea: true, level: -0.1 },
  ],

  // Opening types: window, vent (small louvred air vent), glass-door, door.
  // Opening `center` is the absolute plan coordinate along the wall axis.
  // `swing` is the side of the wall the leaf opens to: 'positive' = +z (horizontal walls) or +x (vertical walls).
  walls: [
    {
      id: 'north',
      side: 'north',
      from: [1.45, 0.1], // flush with the outer face of the sliding-door wall
      to: [6, 0.1],
      thickness: 0.2,
      openings: [{ type: 'window', center: 3.7, width: 0.9, sill: 1.0, height: 1.0 }],
    },
    {
      id: 'south',
      side: 'south',
      from: [0, 4.9],
      to: [6, 4.9],
      thickness: 0.2,
      openings: [
        { type: 'window', center: 1.5, width: 1.0, sill: 1.05, height: 0.8 },
        { type: 'vent', center: 3.75, width: 0.6, sill: 2.2, height: 0.3 },
      ],
    },
    {
      id: 'west',
      side: 'west',
      from: [0.1, 1.95],
      to: [0.1, 4.8],
      thickness: 0.2,
      openings: [{ type: 'window', center: 3.5, width: 1.0, sill: 0.9, height: 1.0 }],
    },
    {
      id: 'front-glass',
      side: 'west',
      recessed: true,
      from: [1.5, 0.2], // fits between the north wall and the bedroom wall
      to: [1.5, 1.95],
      thickness: 0.1,
      openings: [{ type: 'glass-door', center: 1.075, width: 1.6, height: 2.0 }],
    },
    {
      id: 'east',
      side: 'east',
      from: [5.9, 0.2],
      to: [5.9, 4.8],
      thickness: 0.2,
      openings: [
        { type: 'door', center: 2.35, width: 0.8, height: 2.0, swing: 'positive', hinge: 'start' },
        { type: 'vent', center: 3.75, width: 0.6, sill: 2.2, height: 0.3 }, // above the toilet
      ],
    },
    {
      id: 'bedroom-north',
      from: [0, 2.0],
      to: [3.05, 2.0],
      thickness: 0.1,
      openings: [{ type: 'door', center: 2.5, width: 0.8, height: 2.0, swing: 'positive', hinge: 'end' }],
    },
    {
      id: 'bedroom-east',
      from: [3.0, 1.95],
      to: [3.0, 4.8],
      thickness: 0.1,
      openings: [],
    },
    { id: 'toilet-west', from: [4.5, 2.95], to: [4.5, 4.8], thickness: 0.1, openings: [] },
    {
      id: 'toilet-north',
      from: [4.45, 3.0],
      to: [5.9, 3.0],
      thickness: 0.1,
      openings: [{ type: 'door', center: 5.0, width: 0.8, height: 2.0, swing: 'negative', hinge: 'start' }],
    },
  ],

  // Furniture is illustrative (not in the sketch). Size is [width x, height y, depth z]; `facing` is north, south, east or west (the side the front looks to). Optional `collider` overrides the walk-blocking box; `builtIn` items stay when furniture is hidden.
  furniture: [
    { id: 'bed', kind: 'bed', position: [0.97, 3.1], size: [1.52, 0.55, 2.0], facing: 'south' }, // 5 ft wide
    { id: 'closet', kind: 'closet', position: [2.65, 4.15], size: [0.55, 2.1, 1.2], facing: 'west' },
    { id: 'fridge', kind: 'fridge', position: [3.38, 2.5], size: [0.65, 1.5, 0.6], facing: 'east' },
    { id: 'sofa', kind: 'sofaBed', position: [4.3, 0.8], size: [1.2, 0.8, 1.2], facing: 'east' },
    { id: 'dining-table', kind: 'table', position: [3.2, 0.5], size: [0.8, 0.75, 0.6] },
    { id: 'chair-1', kind: 'chair', position: [3.2, 0.92], size: [0.36, 0.8, 0.36], facing: 'north', solid: false },
    { id: 'aircon', kind: 'aircon', position: [1.5, 4.7], size: [0.9, 0.3, 0.2], elevation: 2.3, facing: 'north', solid: false },
    { id: 'tv', kind: 'tv', position: [5.62, 0.9], size: [0.35, 1.0, 1.3], facing: 'west' },
    { id: 'kitchen-counter', kind: 'counter', position: [3.75, 4.6], size: [1.4, 0.9, 0.4], facing: 'north', builtIn: true },
    // Along the east wall from the door: basin, toilet, then the shower.
    {
      id: 'basin',
      kind: 'basin',
      position: [5.625, 3.25],
      size: [0.35, 0.85, 0.35],
      facing: 'west',
      // Shallower walk-blocking footprint so the narrow room stays passable.
      collider: { position: [5.69, 3.25], size: [0.22, 0.85, 0.35] },
    },
    { id: 'mirror', kind: 'mirror', position: [5.785, 3.27], size: [0.03, 0.8, 0.4], elevation: 1.1, facing: 'west', solid: false },
    { id: 'toilet-bowl', kind: 'toilet', position: [5.55, 3.75], size: [0.5, 0.4, 0.36], facing: 'west' },
    { id: 'bidet-spray', kind: 'bidet', position: [5.75, 4.02], size: [0.1, 0.4, 0.1], elevation: 0.55, facing: 'west', solid: false },
    // Dam holding the shower water: its top is at toilet floor level, its face drops to the shower floor.
    { id: 'shower-curb', kind: 'curb', position: [5.175, 4.1], size: [1.25, 0.11, 0.06], elevation: -0.1, solid: false, builtIn: true },
    { id: 'shower', kind: 'shower', position: [5.675, 4.45], size: [0.25, 2.1, 0.3], elevation: -0.1, facing: 'west', solid: false },
    { id: 'drain', kind: 'drain', position: [5.45, 4.45], size: [0.1, 0.01, 0.1], elevation: -0.096, solid: false, builtIn: true },
  ],

  outdoor: [
    { id: 'condenser', kind: 'condenser', position: [1.5, 5.25], size: [0.8, 0.6, 0.3], elevation: -0.09, facing: 'south' },
  ],

  viewpoints: [
    { id: 'entrance', label: 'Entrance', position: [-2.6, 1.2], look: [3, 1.2] },
    { id: 'front', label: 'Front', position: [0.9, 1.2], look: [4, 1.5] },
    { id: 'living', label: 'Living', position: [5.4, 1.5], look: [1.8, 1.4] },
    { id: 'bedroom', label: 'Bedroom', position: [2.3, 2.6], look: [0.97, 3.6], pitch: -0.35 },
    { id: 'kitchen', label: 'Kitchen', position: [3.75, 3.3], look: [3.75, 4.8], pitch: -0.3 },
    { id: 'toilet', label: 'Toilet', position: [5.0, 2.6], look: [5.0, 4.6], pitch: -0.25 },
    { id: 'shower', label: 'Shower', position: [5.0, 3.4], look: [5.4, 4.5], pitch: -0.65 },
  ],
};
