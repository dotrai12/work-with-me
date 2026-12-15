import { ArrowLeft, ExternalLink } from 'lucide-react'
import { DIMENSIONS } from '../config/dimensions'
import { ETHICS_NOTE, LEVELS, STRESS_NOTE } from '../config/levels'
import { EXTRA_LINKS, REFERENCES } from '../config/references'
import { Button, LevelIcon, ScreenHeading } from '../components/ui'

export function ResearchScreen({ onBack }: { onBack: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-6">
      <Button variant="ghost" className="-ml-3 px-3" onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" /> Back
      </Button>
      <ScreenHeading className="mt-2 text-3xl font-extrabold">About the research</ScreenHeading>
      <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-slate-700">
        <p>
          Work With Me helps you write a one-page "how to work with me" guide. The questions draw on public-domain and openly published research: the
          International Personality Item Pool (IPIP), chronotype research (MEQ, rMEQ, MCTQ), academic team-role research, Project Aristotle and psychological
          safety, and work design and decision-style research.
        </p>
        <p>
          It does not use or imitate trademarked instruments such as MBTI, DiSC, CliftonStrengths or the Belbin Team Roles names. Where questions are adapted
          from a published measure, they are reworded in plain language and are not the scored versions of those measures.
        </p>
        <p className="rounded-xl bg-white p-4 ring-1 ring-slate-200">{ETHICS_NOTE}</p>
        <p className="rounded-xl bg-accent-100 p-4">{STRESS_NOTE}</p>
      </div>

      <h2 className="mt-10 text-xl font-bold">How the profile is worked out</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-slate-700">
        <p>
          The profile covers {DIMENSIONS.length} spectrums. Each answer that feeds a spectrum gets a score from −2 to +2. Those are averaged and placed on a
          0 to 100 line: 0 to 34 leans one way, 35 to 65 is the middle, and 66 to 100 leans the other way. Both ends of every spectrum are written as
          strengths. Skipped questions and answers written only in your own words are left out of the average, and your own words appear on the profile
          exactly as you wrote them.
        </p>
        <p>
          The XP and badges in the game reward taking part only. They never depend on which answer you pick and never appear on the profile.
        </p>
      </div>

      <h2 className="mt-10 text-xl font-bold">Why each level matters</h2>
      <div className="mt-3 space-y-4">
        {LEVELS.map((l) => (
          <section key={l.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <h3 className="flex items-center gap-2 font-bold text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100 text-brand-800">
                <LevelIcon name={l.icon} size={18} />
              </span>
              Level {l.number}: {l.title} <span className="font-normal text-slate-500">("{l.funName}")</span>
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-slate-700">{l.research}</p>
          </section>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-bold">References</h2>
      <ol className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
        {[...REFERENCES, ...EXTRA_LINKS].map((r) => (
          <li key={r.citation} className="border-l-2 border-slate-200 pl-3">
            {r.citation}{' '}
            {r.url && (
              <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 break-all font-medium text-brand-800 underline underline-offset-2">
                {r.url.replace(/^https?:\/\//, '')}
                <ExternalLink size={12} aria-label="(opens in a new tab)" />
              </a>
            )}
          </li>
        ))}
      </ol>
    </main>
  )
}
