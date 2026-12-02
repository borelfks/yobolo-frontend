import type { ReactNode } from 'react'
import { Check, FileText, Flag, KeyRound, TriangleAlert, User, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Etape, Initiales, Pastille, type TonPastille } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import type { StatutCompte } from '@/modules/admin/types'
import { cn } from '@/shared/utils/cn'
import { initials } from '@/shared/utils/format'

/** Le statut d'un compte : « Actif » en vert, « Suspendu » en rouge. */
export function BadgeStatut({ statut }: { statut: StatutCompte }) {
  const { t } = useTranslation('admin-utilisateurs')
  return <Badge variant={statut === 'Suspendu' ? 'red' : 'green'}>{t(`statut.${statut}`)}</Badge>
}

/** La première cellule d'une ligne de compte : photo, logo ou initiales, nom en gras et sa ligne d'appoint. */
export function CelluleIdentite({ nom, sous, image, rond = false }: { nom: string; sous?: string; image?: string; rond?: boolean }) {
  return (
    <>
      {image ? (
        <img src={image} alt="" className={cn('size-10 flex-none border border-border bg-card object-cover', rond ? 'rounded-full' : 'rounded-md')} />
      ) : (
        <Initiales texte={initials(nom)} taille="moyenne" />
      )}
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="text-ui [overflow-wrap:anywhere]">{nom}</b>
        {sous && <span className="text-xs font-medium text-muted-foreground">{sous}</span>}
      </span>
    </>
  )
}

export type LigneInfo = { cle: string; libelle: string; valeur: string }

/** Une carte de la fiche « Informations » : titre, phrase d'appoint, puis les champs (libellé à gauche, valeur à droite). */
export function SectionInfos({ titre, sous, lignes }: { titre: string; sous: string; lignes: LigneInfo[] }) {
  return (
    <CarteSection>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-lg font-extrabold">{titre}</h2>
        <span className="text-meta font-medium text-muted-foreground">{sous}</span>
      </div>
      <dl className="grid grid-cols-[minmax(120px,auto)_1fr] gap-x-4 gap-y-2.5 text-sm">
        {lignes.map((l) => (
          <div key={l.cle} className="contents">
            <dt className="text-muted-foreground">{l.libelle}</dt>
            <dd className="min-w-0 font-semibold whitespace-pre-line [overflow-wrap:anywhere]">{l.valeur}</dd>
          </div>
        ))}
      </dl>
    </CarteSection>
  )
}

/** Les icônes de l'historique d'un compte (champ `icone` de la table `historiques`). */
const ICONES: Record<string, { icone: LucideIcon; ton: TonPastille }> = {
  ok: { icone: Check, ton: 'vert' },
  doc: { icone: FileText, ton: 'bleu' },
  flag: { icone: Flag, ton: 'rouge' },
  cle: { icone: KeyRound, ton: 'gris' },
  alerte: { icone: TriangleAlert, ton: 'rouge' },
  user: { icone: User, ton: 'bleu' },
}

export type EvenementHistorique = { id: string; icone: string; titre: string; detail: string }

/** La carte « Historique du compte » : une étape par événement, du plus récent au plus ancien. */
export function CarteHistorique({ evenements }: { evenements: EvenementHistorique[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <CarteSection id="historique" titre={t('historique.titre')}>
      {evenements.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('historique.vide')}</p>
      ) : (
        <ol className="m-0 list-none p-0">
          {evenements.map((e) => {
            const { icone, ton } = ICONES[e.icone] ?? { icone: FileText, ton: 'gris' }
            return (
              <li key={e.id}>
                <Etape debut={<Pastille icone={icone} ton={ton} />} quand={e.detail}>
                  <b className="text-ui">{e.titre}</b>
                </Etape>
              </li>
            )
          })}
        </ol>
      )}
    </CarteSection>
  )
}

/** Le haut de l'en-tête d'une fiche de compte (personne, consultant) : photo ou initiales, badges, ligne d'appoint. */
export function HautCompte({ nom, photo, badges, ligne }: { nom: string; photo?: string; badges: ReactNode; ligne: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3.5 px-5 pt-5">
      {photo ? <img src={photo} alt="" className="size-[72px] flex-none rounded-full object-cover" /> : <Initiales texte={initials(nom)} taille="grande" />}
      <span className="flex min-w-0 flex-col gap-1.5">
        <span className="flex flex-wrap gap-1.5">{badges}</span>
        <span className="text-meta font-medium text-muted-foreground">{ligne}</span>
      </span>
    </div>
  )
}

/** Le haut de l'en-tête d'une fiche d'établissement : bannière, logo, nom, badges, ligne d'appoint. */
export function HautEtablissement({ nom, couverture, logo, badges, ligne }: { nom: string; couverture?: string; logo?: string; badges: ReactNode; ligne: string }) {
  const { t } = useTranslation('admin-utilisateurs')
  return (
    <>
      {couverture ? <img src={couverture} alt="" className="block h-[110px] w-full object-cover md:h-[150px]" /> : <span aria-hidden className="block h-[110px] w-full bg-primary-tint md:h-[150px]" />}
      <div className="flex flex-wrap items-start gap-x-3.5 gap-y-1 px-5">
        {logo ? (
          <img src={logo} alt={t('fiche.logo', { nom })} className="-mt-9 size-[88px] flex-none rounded-xl border-[3px] border-card bg-card object-cover shadow-thumb" />
        ) : (
          <span aria-hidden className="-mt-9 grid size-[88px] flex-none place-items-center rounded-xl border-[3px] border-card bg-primary-tint text-2xl font-extrabold text-primary-strong shadow-thumb">
            {initials(nom)}
          </span>
        )}
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1 pt-2.5">
          <b className="text-xl leading-[1.3]">{nom}</b>
          <span className="flex flex-wrap gap-1.5">{badges}</span>
          <span className="text-meta font-medium text-muted-foreground">{ligne}</span>
        </div>
      </div>
    </>
  )
}
