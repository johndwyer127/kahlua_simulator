// Room dimensions (meters, Y-up)
export const ROOM_W = 8
export const ROOM_D = 6
export const ROOM_H = 3

// Player
export const PLAYER_EYE_HEIGHT = 1.7
export const PLAYER_CROUCH_HEIGHT = 0.9
export const PLAYER_RADIUS = 0.25
export const PLAYER_SPEED = 2.5
export const MOUSE_SENSITIVITY = 0.002

// Cat
export const CAT_WALK_SPEED = 0.6
export const CAT_ZOOM_SPEED = 1.8
export const CAT_COLLISION_RADIUS = 0.14
export const CAT_COLLISION_CENTER_Y = 0.22
export const CAT_COLLISION_HEIGHT = 0.32
export const CAT_STRETCH_DURATION = 1.5
export const CAT_SLOW_BLINK_T = 0.30
export const CAT_FAST_BLINK_T = 0.06
export const CAT_PET_REACH = 1.85
export const CAT_PET_HAPPY_DURATION = 1.6
export const CAT_PET_SWIPE_DURATION = 0.7
export const CAT_PET_COOLDOWN = 0.35

// Colors — room
export const COLOR_FLOOR        = 0xC8A96E
export const COLOR_WALL         = 0xF0EEEA
export const COLOR_CEILING      = 0xF5F4F1
export const COLOR_TRIM         = 0xE8E4DC
export const COLOR_WINDOW_GLASS = 0x8BB8D4
export const COLOR_RUG          = 0x7B6B8D

// Colors — furniture
export const COLOR_COUCH        = 0x4A5568
export const COLOR_COUCH_LEG    = 0x2D2D2D
export const COLOR_COFFEE_TABLE = 0x2D2D2D
export const COLOR_BOOKSHELF    = 0x8B7355
export const COLOR_TV_UNIT      = 0x1A1A1A
export const COLOR_TV_SCREEN    = 0x0a0a14
export const COLOR_CUSHION      = 0x5A6578

// Colors — skyline
export const COLOR_SKY          = 0x7BB8D4
export const SKYLINE_COLORS     = [0x2C3E50, 0x34495E, 0x1A252F, 0x3D5166, 0x263040]
export const COLOR_WINDOW_LIT   = 0xFFEE88

// Colors — Kahlua
export const CAT_BODY           = 0xC4A882
export const CAT_POINT          = 0x2C1810
export const CAT_EYE            = 0x4FC3F7
export const CAT_PUPIL          = 0x050505
export const CAT_NOSE           = 0xE8A0A0
export const CAT_INNER_EAR      = 0xD4887A
export const CAT_WHISKER        = 0xF5F5F0

// Cat waypoints [x, z] — hand-tuned to be clear of furniture
export const CAT_WAYPOINTS: [number, number][] = [
  [-2.5,  1.5],
  [-2.5, -1.0],
  [ 0.0,  0.3],
  [ 1.5,  2.0],
  [ 2.5, -0.5],
  [ 0.5, -1.5],
  [-1.0,  0.0],
  [ 2.0,  1.5],
  [-1.5, -1.8],
  [ 0.0,  2.2],
]
