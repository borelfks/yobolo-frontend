import { useTranslation } from 'react-i18next'
import type { Talent } from '@/data/hooks'
import { NoteCourte } from '@/modules/ecole/etablissements/components/Bases'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { dispoDe } from '@/modules/emploi/espace-entreprise/entrepriseTalents'
import { Badge } from '@/shared/shadcn/badge'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import { postesRecherches } from '@/shared/utils/emploi'

/** Trois compétences au plus, puis « +2 ». */
const MAX_COMPETENCES = 3

/**
 * La vignette d'un talent (canevas « Talents ») : la carte d'une école sans
 * photo : disponibilité, initiales, nom, métier et lieu, note, niveau et
 * expérience, compétences, puis les contrats recherchés. Toute la carte mène
 * à sa fiche.
 */
export function VignetteTalent({ talent }: { talent: Talent }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'talents' })
  const { t: tc } = useTranslation()
  const { profil: p, compte: c } = talent
  const dispo = dispoDe(talent)
  const competences = p.competences.slice(0, MAX_COMPETENCES)
  const reste = p.competences.length - competences.length
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-card-hover motion-reduce:transition-none">
      <div className="flex items-start justify-between gap-2 px-3.5 pt-3.5">
        <LogoEcole src={p.photo || c.avatar || undefined} nom={c.name} genre="personne" civilite={c.civilite} className="size-14 rounded-full border-2 border-card text-base shadow-raised" />
        <Badge variant={dispo === 'disponibles' ? 'green' : 'gray'}>{dispo === 'disponibles' ? t('disponible') : t('aLEcoute')}</Badge>
      </div>
      <div className="flex flex-1 flex-col gap-1 px-3.5 pt-2 pb-3.5">
        <h3 className="text-ui leading-[1.3] font-bold">
          <Lien to={ROUTES.entreprise.talent(c.id)} className="text-foreground no-underline group-hover:text-primary group-hover:underline after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring">
            {c.name}
          </Lien>
        </h3>
        <span className="text-meta text-muted-foreground">{[postesRecherches(p), [c.ville, c.region].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}</span>
        <NoteCourte note={talent.note} nbAvis={talent.avis} className="text-meta" />
        {p.niveau && p.experience && <span className="text-meta text-foreground-soft">{t('resume', { niveau: tc(`emploi.niveaux.${p.niveau}`), experience: tc(`emploi.experiences.${p.experience}`) })}</span>}
        {competences.length > 0 && <span className="text-meta text-muted-foreground">{[...competences, ...(reste > 0 ? [t('plus', { n: reste })] : [])].join(' · ')}</span>}
        <span className="mt-auto border-t border-secondary pt-2 text-meta text-muted-foreground">{t('recherche_', { contrats: p.contrats.map((x) => tc(`emploi.contrats.${x}`)).join(', ') })}</span>
      </div>
    </article>
  )
}
