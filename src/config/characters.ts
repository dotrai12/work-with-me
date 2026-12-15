import { LEVELS } from './levels'
import type { LevelId } from './types'

/** Who a chat is with: Pip (welcome, "About you" and the wrap-up) or the character who runs one level. */
export type CharacterId = 'pip' | LevelId

export interface Character {
  id: CharacterId
  name: string
  /** The level this character asks about. Pip has none. */
  level?: LevelId
  /** Icon name from Y2KIcon. */
  icon: string
  /** Their colour, for the avatar tile, name and message bubbles. Pip uses the theme's colours instead. */
  color?: string
  /** The status line under their name, like a messenger buddy's away message. */
  status: string
  /** Their first message, also the new-message alert's preview. Gets the person's first name, if known. */
  hello: (first: string) => string
  /** Their last message, handing over to whoever is next. */
  bye: (next: string) => string
}

const hey = (first: string) => (first ? `Hey ${first}!` : 'Hey!')

export const CHARACTERS: Character[] = [
  {
    id: 'pip',
    name: 'Pip',
    icon: 'Smile',
    status: 'Your host. Here to help!',
    hello: (first) => `Heyyy${first ? `, ${first}` : ''}, I'm Pip!`,
    bye: (next) => `That's you sorted! Now I'm handing you over to ${next}. Check your messages 👋`,
  },
  {
    id: 'focus',
    name: 'Mira',
    level: 'focus',
    icon: 'Headphones',
    color: '#6d5dfc',
    status: 'headphones on, do not disturb',
    hello: (first) => `${hey(first)} I'm Mira. Headphones on, one tab open. I want to know how you focus.`,
    bye: (next) => `Love that. ${next} wants to talk about interruptions next. Back to my deep work 🎧`,
  },
  {
    id: 'switching',
    name: 'Dash',
    level: 'switching',
    icon: 'Bell',
    color: '#ea580c',
    status: '27 tabs open, all of them important',
    hello: (first) => `${hey(first)} Dash here. Sorry, I'm in three chats at once. Quick one: how do interruptions land for you?`,
    bye: (next) => `Got it, noted, done! ${next} is up next. Gotta run, another ping just came in.`,
  },
  {
    id: 'energy',
    name: 'Sol',
    level: 'energy',
    icon: 'Sunrise',
    color: '#d97706',
    status: 'up since 6, already had two coffees',
    hello: (first) => `Good morning${first ? `, ${first}` : ''}! Well, it's morning somewhere. I'm Sol, and I'm curious when you're at your best.`,
    bye: (next) => `That helps people plan around your best hours. ${next} is next, say hi!`,
  },
  {
    id: 'communication',
    name: 'Echo',
    level: 'communication',
    icon: 'Mic',
    color: '#0d9488',
    status: 'sending you a voice note…',
    hello: (first) => `${hey(first)} Echo here. I'd usually send a voice note, but I'll type for you. Let's talk about talking.`,
    bye: (next) => `Message received, loud and clear. ${next} is up next!`,
  },
  {
    id: 'feedback',
    name: 'Kai',
    level: 'feedback',
    icon: 'ThumbsUp',
    color: '#16a34a',
    status: 'coaching mode: on',
    hello: (first) => `${hey(first)} I'm Kai. Here's some feedback: you're doing great. Now, how do you like to hear it?`,
    bye: (next) => `Great answers, and I mean that. ${next} is waiting for you.`,
  },
  {
    id: 'collaboration',
    name: 'Juno',
    level: 'collaboration',
    icon: 'Handshake',
    color: '#db2777',
    status: 'in a group chat, as always',
    hello: (first) => `${hey(first)} Juno here, the team's group-chat person. Let's talk about how you work with others.`,
    bye: (next) => `Teamwork makes the dream work 🙌 ${next} is next.`,
  },
  {
    id: 'decisions',
    name: 'Skipper',
    level: 'decisions',
    icon: 'Compass',
    color: '#2563eb',
    status: 'steering the ship',
    hello: (first) => `Ahoy${first ? `, ${first}` : ''}! Skipper here. Let's chart how you like to make calls.`,
    bye: (next) => `Course set. Over to ${next}!`,
  },
  {
    id: 'planning',
    name: 'Theo',
    level: 'planning',
    icon: 'ClipboardList',
    color: '#7c3aed',
    status: 'colour-coding my calendar',
    hello: (first) => `${hey(first)} I'm Theo. I have a spreadsheet for my spreadsheets. Let's talk plans and deadlines.`,
    bye: (next) => `Filed under "great answers". ${next} is up next.`,
  },
  {
    id: 'stress',
    name: 'Haven',
    level: 'stress',
    icon: 'HandHeart',
    color: '#0891b2',
    status: 'tea in hand, no rush',
    hello: (first) => `Hi${first ? ` ${first}` : ''}, I'm Haven. No rush here. Let's talk about what helps when things get busy.`,
    bye: (next) => `Thank you for sharing that. Remember, this one stays private unless you switch it on. ${next} is next.`,
  },
  {
    id: 'environment',
    name: 'Nook',
    level: 'environment',
    icon: 'Sofa',
    color: '#b45309',
    status: 'working from the comfy chair',
    hello: (first) => `${hey(first)} Nook here, typing from the comfiest chair. Where do you work best?`,
    bye: (next) => `Cosy. ${next} has the last few, and they're the fun ones!`,
  },
  {
    id: 'fun',
    name: 'Ziggy',
    level: 'fun',
    icon: 'PartyPopper',
    color: '#c026d3',
    status: '🎉🎉🎉',
    hello: (first) => `HIII${first ? ` ${first.toUpperCase()}` : ''}!! I'm Ziggy. Bonus round! Nothing here is scored, it's just for fun.`,
    bye: (next) => `You're officially done with the levels!! ${next} has something for you 🎉`,
  },
]

export const PIP = CHARACTERS[0]

export const CHARACTER_BY_ID = Object.fromEntries(CHARACTERS.map((c) => [c.id, c])) as Record<CharacterId, Character>

/** The character who runs a level. */
export const characterForLevel = (level: LevelId): Character => CHARACTER_BY_ID[level]

/** Every level has exactly one character, in level order. */
export const LEVEL_CHARACTERS = LEVELS.map((l) => characterForLevel(l.id))
