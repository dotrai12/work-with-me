/** Avatar icons offered in "About you": Lucide names, drawn as Y2K tiles by Y2KIcon. */
export const AVATAR_ICONS: { name: string; label: string }[] = [
  { name: 'Disc3', label: 'CD' },
  { name: 'CassetteTape', label: 'Cassette tape' },
  { name: 'Gamepad2', label: 'Game pad' },
  { name: 'Star', label: 'Star' },
  { name: 'Heart', label: 'Heart' },
  { name: 'Sparkles', label: 'Sparkles' },
  { name: 'Ghost', label: 'Ghost' },
  { name: 'Rocket', label: 'Rocket' },
  { name: 'Orbit', label: 'Orbit' },
  { name: 'Cat', label: 'Cat' },
  { name: 'Gem', label: 'Gem' },
  { name: 'Headphones', label: 'Headphones' },
]

/** Older saved profiles and share links stored an emoji avatar; show the nearest icon instead. */
export const LEGACY_EMOJI_AVATARS: Record<string, string> = {
  '🦊': 'Rabbit',
  '🐼': 'Cat',
  '🦉': 'MoonStar',
  '🐢': 'Turtle',
  '🐙': 'Fish',
  '🦄': 'Sparkles',
  '🌻': 'Flower',
  '🌵': 'Sprout',
  '🚀': 'Rocket',
  '🎧': 'Headphones',
  '☕': 'Coffee',
  '🧩': 'Puzzle',
}

/** Every icon name an avatar may hold. */
export const ALLOWED_AVATAR_ICONS = new Set([...AVATAR_ICONS.map((a) => a.name), ...Object.values(LEGACY_EMOJI_AVATARS)])
