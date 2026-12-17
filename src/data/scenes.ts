export interface Scene {
  id: string
  number: string
  title: string
  setting: string
  excerpt: string
  duration: string
  palette: string
  hue: string  // CSS color for the scene's accent tint
  gel: string      // the scene's gel colour (= hue)
  start: number    // seconds of film before this scene
  seconds: number  // scene length in seconds
}

export const scenes: Scene[] = [
  {
    id: 'ferry',
    number: '01',
    title: 'First ferry, morning',
    setting: 'A stone pier bathed in the first warm light of sunrise.',
    excerpt: 'The mist has just lifted, revealing clear turquoise water and the green hills of the island ahead. A wooden bench holds two canvas bags and a small paper parcel from the bakery. The only movement is the bright yellow hull of the morning ferry rounding the headland, sending gentle, sunlit ripples toward the shore.',
    duration: '00:48',
    palette: 'Gold, turquoise, seafoam',
    hue: '#E9C46A',
    gel: '#E9C46A',
    start: 0,
    seconds: 48,
  },
  {
    id: 'room404',
    number: '02',
    title: 'Room 404, afternoon',
    setting: 'A sunlit apartment with its tall wooden shutters thrown wide open to a summer breeze.',
    excerpt: 'Warm apricot light pours across white linen sheets, a bowl of fresh peaches on the sill, and a newly unpacked suitcase resting beside open terrace doors. Sheer curtains lift and settle in the warm air. Three floors below, someone begins playing an upbeat melody on an acoustic guitar, drifting up into the quiet room.',
    duration: '01:12',
    palette: 'Apricot, linen, terracotta',
    hue: '#F2A477',
    gel: '#F2A477',
    start: 48,
    seconds: 72,
  },
  {
    id: 'diner',
    number: '03',
    title: 'Last call at the diner',
    setting: 'A booth by the window at 3:00 AM.',
    excerpt: 'Outside, the neon sign across the street buzzes in a steady downpour, painting the wet asphalt blue. Two ceramic mugs sit untouched on the formica table—one still faintly steaming, the other cold. The waitress has gone into the kitchen and left the swinging door propped open.',
    duration: '01:54',
    palette: 'Cobalt, chrome, rain',
    hue: '#5B8CFF',
    gel: '#5B8CFF',
    start: 120,
    seconds: 114,
  },
  {
    id: 'crossing',
    number: '04',
    title: 'The level crossing',
    setting: 'A rural road at dusk.',
    excerpt: 'The red warning lights at the rail crossing have been flashing for three full minutes, casting long shadows across the snow. No train arrives. A solitary car idles with its headlights dimmed, exhaust curling quietly into the freezing air.',
    duration: '00:39',
    palette: 'Silver, pine, frost',
    hue: '#C3D4E0',
    gel: '#C3D4E0',
    start: 234,
    seconds: 39,
  },
  {
    id: 'booth',
    number: '05',
    title: 'Projection booth',
    setting: 'The final reel has just run out.',
    excerpt: 'The white beam of the projector illuminates an empty theater, catching the faint haze of the room. In the back row, a single velvet seat is still folding itself upright in slow motion. The exit sign hums.',
    duration: '01:38',
    palette: 'Ivory, charcoal, static',
    hue: '#EAE6DC',
    gel: '#EAE6DC',
    start: 273,
    seconds: 98,
  },
]

export const totalSeconds = scenes.reduce((n, s) => n + s.seconds, 0) // 371 = 06:11

/** mm:ss */
export const clock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.round(sec % 60)).padStart(2, '0')}`
