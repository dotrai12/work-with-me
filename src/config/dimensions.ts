import type { DimensionCode, LevelId } from './types'

export interface Pole {
  /** Band label, e.g. "Deep Diver". */
  label: string
  /** "Working with me" tip, first person. */
  tip: string
  /** Noun form for the one-line work style, e.g. "Deep Diver". */
  noun: string
  /** Second-person line used on the level-complete screen. */
  reveal: string
}

export interface Dimension {
  code: DimensionCode
  /** Short name of the spectrum, shown above the bar. */
  name: string
  section: Exclude<LevelId, 'fun'>
  poleA: Pole
  middle: Pole
  poleB: Pole
}

export const MIDDLE_TIP = "I can go either way; just ask what works this time."

const mid = (label: string, reveal: string): Pole => ({ label, tip: MIDDLE_TIP, noun: label, reveal })

export const DIMENSIONS: Dimension[] = [
  {
    code: 'FOCUS',
    name: 'Focus style',
    section: 'focus',
    poleA: {
      label: 'Deep Diver',
      tip: 'Give me long uninterrupted blocks on one thing.',
      noun: 'Deep Diver',
      reveal: "You're a Deep Diver: you do your best work in long, uninterrupted blocks.",
    },
    middle: mid('Flexible focus', 'Flexible focus: you can go deep or keep a few things moving, depending on the day.'),
    poleB: {
      label: 'Juggler',
      tip: "I'm happy to keep several things moving at once.",
      noun: 'Juggler',
      reveal: "You're a Juggler: you enjoy keeping several things moving at once.",
    },
  },
  {
    code: 'INTERRUPT',
    name: 'Interruptions',
    section: 'switching',
    poleA: {
      label: 'Flow Protector',
      tip: 'Batch your questions; non-urgent things can wait for my next break.',
      noun: 'Flow Protector',
      reveal: "You're a Flow Protector: batched questions and protected stretches keep you at your best.",
    },
    middle: mid('Interrupt with care', 'Interrupt with care: a quick question is fine, as long as it is worth the switch.'),
    poleB: {
      label: 'Open Door',
      tip: "Interrupt me any time, it doesn't throw me.",
      noun: 'Open-Door Colleague',
      reveal: "You're an Open Door: interruptions don't throw you, so people can ask whenever.",
    },
  },
  {
    code: 'CHRONO',
    name: 'Peak time',
    section: 'energy',
    poleA: {
      label: 'Early Bird',
      tip: 'Bring me hard problems in the morning.',
      noun: 'Early Bird',
      reveal: "You're an Early Bird: your sharpest thinking happens in the morning.",
    },
    middle: mid('Daytime peak', 'Daytime peak: you hit your stride in the middle of the day.'),
    poleB: {
      label: 'Night Owl',
      tip: 'My sharpest thinking comes later in the day.',
      noun: 'Night Owl',
      reveal: "You're a Night Owl: your best thinking comes later in the day.",
    },
  },
  {
    code: 'SYNC',
    name: 'Channel',
    section: 'communication',
    poleA: {
      label: 'Writer',
      tip: 'Send it in writing so I can reply properly.',
      noun: 'Writer',
      reveal: "You're a Writer: you like things in writing so you can reply properly.",
    },
    middle: mid('Mixed channels', 'Mixed channels: writing or a call, whatever suits the topic.'),
    poleB: {
      label: 'Talker',
      tip: 'A quick call usually beats a long thread with me.',
      noun: 'Talker',
      reveal: "You're a Talker: a quick call beats a long thread for you.",
    },
  },
  {
    code: 'BREVITY',
    name: 'Updates',
    section: 'communication',
    poleA: {
      label: 'Context First',
      tip: 'Tell me the why and the background.',
      noun: 'Context-First Reader',
      reveal: "You're Context First: you like to hear the why and the background.",
    },
    middle: mid('Summary plus detail', 'Summary plus detail: a short summary with the detail underneath suits you.'),
    poleB: {
      label: 'Headline First',
      tip: "Lead with the bottom line; I'll ask for detail.",
      noun: 'Headline-First Reader',
      reveal: "You're Headline First: lead with the bottom line and you'll ask for more.",
    },
  },
  {
    code: 'DIRECT',
    name: 'Directness',
    section: 'communication',
    poleA: {
      label: 'Considered',
      tip: 'Give me context with the message; framing matters to me.',
      noun: 'Considered Communicator',
      reveal: "You're Considered: context and framing help a message land well with you.",
    },
    middle: mid('Balanced', 'Balanced: plain is fine, with a little context.'),
    poleB: {
      label: 'Straight Talker',
      tip: "Say it plainly; I won't take it personally.",
      noun: 'Straight Talker',
      reveal: "You're a Straight Talker: say it plainly and you won't take it personally.",
    },
  },
  {
    code: 'PROCESS',
    name: 'Thinking style',
    section: 'communication',
    poleA: {
      label: 'Reflector',
      tip: 'Send the agenda ahead and give me time to think.',
      noun: 'Reflector',
      reveal: "You're a Reflector: you form your view first, then share it.",
    },
    middle: mid('Both ways', 'Both ways: sometimes you think first, sometimes out loud.'),
    poleB: {
      label: 'Out-loud Thinker',
      tip: 'I work ideas out by talking them through.',
      noun: 'Out-loud Thinker',
      reveal: "You're an Out-loud Thinker: you build ideas by talking them through.",
    },
  },
  {
    code: 'FB_TIMING',
    name: 'Feedback timing',
    section: 'feedback',
    poleA: {
      label: 'Planned Feedback',
      tip: 'Save it for our 1:1 or write it down.',
      noun: 'Planned-Feedback Fan',
      reveal: 'You like Planned Feedback: saved for a 1:1 or written down so you can take it in.',
    },
    middle: mid('Soon, and privately', 'Soon, and privately: feedback within a day or two, one to one, works for you.'),
    poleB: {
      label: 'In-the-moment Feedback',
      tip: 'Tell me as soon as you notice.',
      noun: 'In-the-moment Feedback Fan',
      reveal: 'You like In-the-moment Feedback: tell you as soon as someone notices.',
    },
  },
  {
    code: 'FB_FRAME',
    name: 'Feedback framing',
    section: 'feedback',
    poleA: {
      label: 'Strengths First',
      tip: "Start with what's working, then what to change.",
      noun: 'Strengths-First Learner',
      reveal: "You're Strengths First: start with what's working, then what to change.",
    },
    middle: mid('Balanced feedback', 'Balanced feedback: a mix of what works and what to change.'),
    poleB: {
      label: 'Straight to the Fix',
      tip: 'Skip the warm-up, tell me what to improve.',
      noun: 'Fix-First Learner',
      reveal: "You're Straight to the Fix: skip the warm-up and say what to improve.",
    },
  },
  {
    code: 'COLLAB',
    name: 'Collaboration',
    section: 'collaboration',
    poleA: {
      label: 'Solo then Share',
      tip: 'Let me draft alone, then we refine together.',
      noun: 'Solo-then-Share Maker',
      reveal: "You're Solo then Share: you draft alone first, then refine together.",
    },
    middle: mid('Mix of both', 'Mix of both: some solo time, some building together.'),
    poleB: {
      label: 'Build Together',
      tip: 'I do my best work side by side, live.',
      noun: 'Build-Together Teammate',
      reveal: "You're Build Together: you do your best work side by side, live.",
    },
  },
  {
    code: 'AGENCY',
    name: 'Getting started',
    section: 'decisions',
    poleA: {
      label: 'Clear Direction',
      tip: 'A clear brief and what good looks like helps me deliver fast.',
      noun: 'Clear direction',
      reveal: 'You like Clear Direction: a clear brief and what good looks like help you deliver fast.',
    },
    middle: {
      label: 'Talk It Through',
      tip: "A quick conversation to align, then I'm off.",
      noun: 'Talk it through',
      reveal: "You like to Talk It Through: a quick conversation to align, then you're off.",
    },
    poleB: {
      label: 'Run With It',
      tip: "Give me the goal and the trust; I'll find the how and keep you posted.",
      noun: 'Run with it',
      reveal: "You like to Run With It: give you the goal and the trust and you'll find the how.",
    },
  },
  {
    code: 'PACE',
    name: 'Decision pace',
    section: 'decisions',
    poleA: {
      label: 'Thorough',
      tip: "I'd rather take the time to get it right.",
      noun: 'Thorough Worker',
      reveal: "You're Thorough: you'd rather take the time to get it right.",
    },
    middle: mid('Right-sized pace', 'Right-sized pace: as quick or as careful as the decision needs.'),
    poleB: {
      label: 'Fast Mover',
      tip: 'I decide quickly and adjust as I learn.',
      noun: 'Fast Mover',
      reveal: "You're a Fast Mover: you decide quickly and adjust as you learn.",
    },
  },
  {
    code: 'BASIS',
    name: 'Decision basis',
    section: 'decisions',
    poleA: {
      label: 'Data-led',
      tip: 'Show me the numbers and the evidence.',
      noun: 'Data-led Decider',
      reveal: "You're Data-led: numbers and evidence help you decide.",
    },
    middle: mid('Data and instinct', 'Data and instinct: you weigh the evidence and your experience.'),
    poleB: {
      label: 'Gut-led',
      tip: 'I trust experience and instinct, then check.',
      noun: 'Gut-led Decider',
      reveal: "You're Gut-led: you trust experience and instinct, then check.",
    },
  },
  {
    code: 'PLAN',
    name: 'Planning',
    section: 'planning',
    poleA: {
      label: 'Planner',
      tip: 'I like a detailed plan up front and notice of changes.',
      noun: 'Planner',
      reveal: "You're a Planner: a detailed plan up front helps you do your best work.",
    },
    middle: mid('Light plan', 'Light plan: enough structure to start, room to adjust.'),
    poleB: {
      label: 'Adapter',
      tip: "Give me a direction; I'll plan as I go and I'm fine with change.",
      noun: 'Adapter',
      reveal: "You're an Adapter: give you a direction and you'll plan as you go.",
    },
  },
  {
    code: 'DEADLINE',
    name: 'Deadline style',
    section: 'planning',
    poleA: {
      label: 'Steady Pacer',
      tip: 'I start early and work steadily.',
      noun: 'Steady Pacer',
      reveal: "You're a Steady Pacer: you start early and work steadily.",
    },
    middle: mid('Milestone worker', 'Milestone worker: steady progress with a push at key points.'),
    poleB: {
      label: 'Deadline Sprinter',
      tip: 'I do my best work close to the deadline; trust the process.',
      noun: 'Deadline Sprinter',
      reveal: "You're a Deadline Sprinter: you do your best work close to the deadline.",
    },
  },
  {
    code: 'SUPPORT',
    name: 'When stretched',
    section: 'stress',
    poleA: {
      label: 'Space Needed',
      tip: "When I'm stretched, give me room and I'll come to you.",
      noun: 'Space Seeker',
      reveal: "You like Space: when you're stretched, room to work it through helps most.",
    },
    middle: mid('Ask what I need', 'Ask what I need: sometimes space, sometimes a check-in.'),
    poleB: {
      label: 'Check In',
      tip: "When I'm stretched, ask me how I'm doing.",
      noun: 'Check-In Appreciator',
      reveal: "You like a Check In: when you're stretched, being asked how you're doing helps.",
    },
  },
  {
    code: 'NOISE',
    name: 'Sound',
    section: 'environment',
    poleA: {
      label: 'Library',
      tip: 'I focus best in quiet.',
      noun: 'Library Lover',
      reveal: "You're Library: you focus best in quiet.",
    },
    middle: mid('Background hum', 'Background hum: a little sound, not too much.'),
    poleB: {
      label: 'Café',
      tip: 'A bit of buzz helps me think.',
      noun: 'Café Thinker',
      reveal: "You're Café: a bit of buzz helps you think.",
    },
  },
  {
    code: 'BOUNDARY',
    name: 'Work-life boundary',
    section: 'environment',
    poleA: {
      label: 'Separator',
      tip: "Work stays in work hours; I'll reply when I'm back.",
      noun: 'Separator',
      reveal: "You're a Separator: work stays in work hours.",
    },
    middle: mid('Flexible boundaries', 'Flexible boundaries: mostly separate, with some give.'),
    poleB: {
      label: 'Blender',
      tip: "I mix work and life and don't mind the odd evening message.",
      noun: 'Blender',
      reveal: "You're a Blender: you mix work and life and don't mind the odd evening message.",
    },
  },
]

export const DIMENSION_BY_CODE = Object.fromEntries(DIMENSIONS.map((d) => [d.code, d])) as Record<
  DimensionCode,
  Dimension
>
