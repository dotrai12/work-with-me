import type { DimensionCode, LevelId } from './types'

export interface Level {
  id: LevelId
  number: number
  /** Plain section name, used on the profile card. */
  title: string
  /** Fun level name, used in the chat's level markers and badges. */
  funName: string
  /** Lucide icon name, mapped in components/Icons.tsx. */
  icon: string
  /** One line for the level intro. */
  blurb: string
  /** Short "why we ask" line, summarising the research. */
  why: string
  dimensions: DimensionCode[]
  /** Full "Why it matters" paragraph, shown on the About the research page. */
  research: string
}

export const LEVELS: Level[] = [
  {
    id: 'focus',
    number: 1,
    title: 'Focus',
    funName: 'Deep Dive',
    icon: 'Target',
    blurb: 'How you like to focus: one thing at a time, or several on the go.',
    why: 'People differ in whether they prefer one thing at a time or several at once, and protected focus time helps.',
    dimensions: ['FOCUS'],
    research:
      'People differ in how much they prefer doing one thing at a time or several at once, a trait researchers call polychronicity (Bluedorn et al., 1999). Heavy multitaskers tend to do worse at filtering distractions (Ophir, Nass and Wagner, 2009), and long unbroken focus is linked to absorbed, high-quality "flow" states (Csikszentmihalyi, 1990). Engineers given protected quiet time were more productive (Perlow, 1999). Knowing a colleague\'s preference helps teams schedule work and protect focus time.',
  },
  {
    id: 'switching',
    number: 2,
    title: 'Switching and interruptions',
    funName: 'Switch Lane',
    icon: 'Shuffle',
    blurb: 'How interruptions land for you, and how people should reach you.',
    why: 'Switching tasks has a real cost, and part of our attention stays on the last task for a while.',
    dimensions: ['INTERRUPT'],
    research:
      'Switching between tasks has a measurable cost in time and errors (Monsell, 2003). After a switch, part of our attention stays on the previous task, which lowers performance on the next one (Leroy, 2009). People who are interrupted compensate by working faster, but report more stress and frustration (Mark, Gudith and Klocke, 2008). Batching meetings into blocks, the "maker\'s schedule" idea (Graham, 2009), is one practical response.',
  },
  {
    id: 'energy',
    number: 3,
    title: 'Energy and timing',
    funName: 'Power Hours',
    icon: 'Zap',
    blurb: 'When you are sharpest, and how you recharge.',
    why: 'People have reliable differences in when they are most alert, known as chronotype.',
    dimensions: ['CHRONO'],
    research:
      'People have reliable differences in when they are most alert, known as chronotype. It is measured with the Morningness-Eveningness Questionnaire (Horne and Östberg, 1976), its reduced form (Adan and Almirall, 1991) and the Munich ChronoType Questionnaire (Roenneberg, Wirz-Justice and Merrow, 2003). Analytical performance is better at a person\'s peak time (May, Hasher and Stoltzfus, 1993), while insight problems can go better at off-peak times (Wieth and Zacks, 2011). Well-timed breaks support energy and performance at work (Trougakos et al., 2008; Sonnentag and Fritz, 2007). The questions here are adapted from the rMEQ and MCTQ in plain wording; they are not the scored clinical versions.',
  },
  {
    id: 'communication',
    number: 4,
    title: 'Communication',
    funName: 'Signal Check',
    icon: 'MessageCircle',
    blurb: 'Channels, updates, directness and how you think in meetings.',
    why: 'Channels carry different amounts of nuance, and people differ in how direct and how reflective they are.',
    dimensions: ['SYNC', 'BREVITY', 'DIRECT', 'PROCESS'],
    research:
      'Channels differ in how much nuance they carry and how quickly they get a response (media richness theory, Daft and Lengel, 1986; media synchronicity theory, Dennis, Fuller and Valacich, 2008). People also differ in communication style, such as how expressive, precise or direct they are (de Vries et al., 2013), and cultures differ in how much meaning is stated directly or left to context (Hall, 1976). Whether someone thinks by talking or thinks before talking relates to the extraversion and reflectiveness facets in the IPIP (Goldberg et al., 2006).',
  },
  {
    id: 'feedback',
    number: 5,
    title: 'Feedback',
    funName: 'Level Up',
    icon: 'TrendingUp',
    blurb: 'When and how you like to hear feedback, and how you like to be thanked.',
    why: 'Feedback helps most when it focuses on the task and fits how the person likes to receive it.',
    dimensions: ['FB_TIMING', 'FB_FRAME'],
    research:
      'Feedback improves performance on average, but in about a third of cases it makes things worse, often when it focuses on the person rather than the task (Kluger and DeNisi, 1996). People differ in how much they seek feedback (Ashford and Cummings, 1983) and how they use it, which the Feedback Orientation Scale measures (Linderbaum and Levy, 2010). Newer people in a role tend to want more positive feedback and experts tend to want more critical feedback (Finkelstein and Fishbach, 2012). Feedback works best on a team where people feel safe to make mistakes (Edmondson, 1999).',
  },
  {
    id: 'collaboration',
    number: 6,
    title: 'Collaboration',
    funName: 'Squad Up',
    icon: 'Users',
    blurb: 'How you like to build things with others, and the roles you tend to play.',
    why: 'How a team works together matters more than who is on it.',
    dimensions: ['COLLAB'],
    research:
      'Google\'s Project Aristotle studied 180 teams and found that how a team works together matters more than who is on it. The five dynamics were psychological safety, dependability, structure and clarity, meaning, and impact (Google re:Work, 2015), building on Edmondson\'s (1999) research on psychological safety. Teams with more equal turn-taking and higher social sensitivity show higher collective intelligence (Woolley et al., 2010). The team roles are based on the ten roles in the academic Team Role Test (Mumford et al., 2008), grouped into task, social and boundary-spanning roles, and named in plain language. Brainstorming alone before a group discussion tends to produce more ideas than group brainstorming alone (Diehl and Stroebe, 1987).',
  },
  {
    id: 'decisions',
    number: 7,
    title: 'Decisions',
    funName: "Captain's Call",
    icon: 'Compass',
    blurb: 'How you like to start work and make calls. Three equally good styles.',
    why: 'The right amount of autonomy depends on the person, the task and the moment.',
    dimensions: ['AGENCY', 'PACE', 'BASIS'],
    research:
      'Autonomy over decisions and work methods is one of the strongest predictors of motivation and satisfaction in work design research (Hackman and Oldham, 1976; Morgeson and Humphrey, 2006) and is a core need in self-determination theory (Deci and Ryan, 2000). How much autonomy suits someone depends on the task, their experience and the situation, which is why the right level of involvement in decisions varies (Vroom and Yetton, 1973). People also differ in decision style, for example rational, intuitive or dependent (Scott and Bruce, 1995), and in whether they search for the best option or settle on a good-enough one (Schwartz et al., 2002). This section is framed as three equally positive styles: running with it, talking it through, and preferring clear direction.',
  },
  {
    id: 'planning',
    number: 8,
    title: 'Planning',
    funName: 'Game Plan',
    icon: 'ClipboardList',
    blurb: 'How much plan you like, and how you pace work towards a deadline.',
    why: 'People differ in their need for structure, and knowing how someone paces work helps the team plan.',
    dimensions: ['PLAN', 'DEADLINE'],
    research:
      'People differ in their need for structure and order (Neuberg and Newsom, 1993), which also shows up in the orderliness facet of conscientiousness in the IPIP. Planning with specific "when and where" intentions helps people follow through (Gollwitzer, 1999), clear goals improve performance (Locke and Latham, 2002), and time management behaviours have been widely studied at work (Claessens et al., 2007). Everyone tends to underestimate how long tasks take (Buehler, Griffin and Ross, 1994), and project teams often shift gear around the midpoint of a deadline (Gersick, 1988), so knowing how someone paces work helps the team plan.',
  },
  {
    id: 'stress',
    number: 9,
    title: 'Stress and support',
    funName: 'Shield Up',
    icon: 'Shield',
    blurb: 'What helps when things get busy. This card stays private unless you switch it on.',
    why: 'Support from others protects against strain, and it helps when teammates know what kind of support you like.',
    dimensions: ['SUPPORT'],
    research:
      'Stress depends on how a person appraises a demand and their resources to meet it (Lazarus and Folkman, 1984). Some demands feel like challenges that motivate, others like hindrances that drain (Cavanaugh et al., 2000; LePine, Podsakoff and LePine, 2005). The job demands-resources model shows that support from others protects against strain (Bakker and Demerouti, 2007), and support can be emotional, practical or informational (Cohen and Wills, 1985). People also cope in different ways, such as seeking support or problem solving (Carver, 1997). Knowing someone\'s signals and what helps makes it easier for teammates to support them.',
  },
  {
    id: 'environment',
    number: 10,
    title: 'Work environment',
    funName: 'Home Base',
    icon: 'House',
    blurb: 'Where and how you work best, and where work ends.',
    why: 'Noise, privacy and where we work all affect focus, and people manage work-life boundaries differently.',
    dimensions: ['NOISE', 'BOUNDARY'],
    research:
      'Open-plan offices reduced face-to-face interaction by about 70% in two field studies (Bernstein and Turban, 2018), and noise and lack of privacy are the most common complaints about them (Kim and de Dear, 2013). A moderate level of ambient noise can help creative thinking (Mehta, Zhu and Cheema, 2012). Remote work is linked to higher autonomy and job satisfaction (Gajendran and Harrison, 2007), and a large randomised trial found that hybrid work reduced quitting without harming performance (Bloom, Han and Liang, 2024). People also differ in whether they keep work and home separate or blend them (Ashforth, Kreiner and Fugate, 2000; Kossek et al., 2012). Keeping cameras on in every video meeting adds to fatigue (Shockley et al., 2021).',
  },
  {
    id: 'fun',
    number: 11,
    title: 'Fun corner',
    funName: 'Bonus Round',
    icon: 'PartyPopper',
    blurb: 'A few fun facts so people get to know you. Nothing here is scored.',
    why: 'Sharing a little about yourself builds liking and trust between colleagues.',
    dimensions: [],
    research:
      'Sharing a little about yourself builds liking and trust between colleagues (Collins and Miller, 1994; Aron et al., 1997), and fun at work is linked to better relationships with coworkers and lower turnover intention (Tews, Michel and Allen, 2014). Nothing in this level is scored; it all goes in the Fun corner of the profile.',
  },
]

export const LEVEL_BY_ID = Object.fromEntries(LEVELS.map((l) => [l.id, l])) as Record<LevelId, Level>

export const STRESS_NOTE =
  "This isn't a mental health check. If you're struggling, talk to someone you trust or your employee assistance programme."

export const ETHICS_NOTE =
  'This is a self-description of work preferences, not a validated assessment. Please do not use it for hiring, performance ratings or promotion decisions.'
