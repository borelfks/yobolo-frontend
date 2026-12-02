import { Trans, useTranslation } from 'react-i18next'
import { CartePro } from '@/shared/blocs/BlocsPro'
import { Badge } from '@/shared/shadcn/badge'
import type { Entreprise, StatutCandidature } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { TON_CANDIDATURE, TON_ETAT_OFFRE, type EtatOffre } from '@/shared/utils/emploi'

/** Les initiales d'une entreprise (sigle, sinon les deux premières lettres). */
const initiales = (e: Pick<Entreprise, 'nom' | 'sigle'>) => (e.sigle || e.nom.slice(0, 2)).slice(0, 4).toUpperCase()

/** Le logo d'une entreprise (carré arrondi), ou ses initiales sur fond bleu. */
export function LogoEntreprise({ entreprise, className }: { entreprise: Pick<Entreprise, 'nom' | 'sigle' | 'logo'>; className?: string }) {
  return entreprise.logo ? (
    <img src={entreprise.logo} alt="" className={cn('size-16 shrink-0 rounded-lg border border-border bg-card object-cover', className)} />
  ) : (
    <span aria-hidden className={cn('grid size-16 shrink-0 place-items-center rounded-lg bg-primary text-sm font-extrabold text-primary-foreground', className)}>
      {initiales(entreprise)}
    </span>
  )
}

/** « Votre entreprise » (tableau de bord) : logo, nom, lieu, domaine et taille, offres en ligne. */
export function ApercuEntreprise({ entreprise, domaine, taille, enLigne }: { entreprise: Entreprise; domaine?: string; taille: string; enLigne: number }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'tableau.apercu' })
  return (
    <CartePro titre={t('titre')} serree>
      <div className="overflow-hidden rounded-lg border border-border">
        <div className="relative h-20 bg-primary-tint">
          <LogoEntreprise entreprise={entreprise} className="absolute -bottom-6 left-3.5 size-14 border-[3px] border-card" />
        </div>
        <div className="flex flex-col gap-1 px-3.5 pt-8 pb-3.5">
          <b className="text-ui text-foreground">{entreprise.nom}</b>
          <span className="text-meta text-muted-foreground">{[entreprise.ville, entreprise.quartier].filter(Boolean).join(', ')}</span>
          <span className="text-meta text-muted-foreground">{[domaine, taille].filter(Boolean).join(' · ')}</span>
          <span className="mt-1.5 border-t border-border pt-2 text-meta text-foreground">
            <Trans t={t} i18nKey="offres" count={enLigne} components={{ b: <b /> }} />
          </span>
        </div>
      </div>
    </CartePro>
  )
}

/** L'état d'une offre (« En ligne », « Se termine bientôt », « Fermée »). */
export function BadgeEtatOffre({ etat }: { etat: EtatOffre }) {
  const { t } = useTranslation()
  return <Badge variant={TON_ETAT_OFFRE[etat]}>{t(`emploi.etats.${etat}`)}</Badge>
}

/** Le statut d'une candidature (« Nouvelle », « Retenue », « Refusée »). */
export function BadgeCandidature({ statut }: { statut: StatutCandidature }) {
  const { t } = useTranslation()
  return <Badge variant={TON_CANDIDATURE[statut]}>{t(`emploi.candidatures.${statut}`)}</Badge>
}
