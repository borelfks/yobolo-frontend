import { useTranslation } from 'react-i18next'
import { X } from 'lucide-react'
import { useCollection } from '@/data'
import { Button } from '@/shared/shadcn/button'
import type { Candidature, DecisionCandidature } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { actionsCandidature, entretienDe, STATUT_DE_L_ACTION, type ActionCandidature } from '@/shared/utils/entretiens'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Les actions de l'entreprise sur une candidature, celles que permet son état
 * (`actionsCandidature`) : Accepter, Programmer un entretien, Voir l'entretien,
 * Recruter, Mettre en attente, Refuser, Annuler la décision. Les mêmes dans la
 * liste (`compact` : l'action principale et la croix « Refuser »), le dossier et
 * la page de l'entretien. `sauf` : celles à ne pas montrer ici.
 */
export function ActionsCandidature({ c, compact = false, sauf = [], onDecider, onRefuser }: { c: Candidature; compact?: boolean; sauf?: ActionCandidature[]; onDecider: (c: Candidature, statut: DecisionCandidature) => void; onRefuser: (c: Candidature) => void }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const entretiens = useCollection('entretiens')
  const toutes = actionsCandidature(c, entretiens).filter((a) => !sauf.includes(a))
  const actions = compact ? toutes.filter((a, i) => i === 0 || a === 'refuser') : toutes
  const entretien = entretienDe(entretiens, c.id)
  const taille = compact ? 'sm' : 'md'
  return (
    <>
      {actions.map((a, i) => {
        if (a === 'refuser')
          return compact ? (
            <Button key={a} variant="outline" size="icon-sm" className="border-destructive text-destructive-hover" aria-label={t('refuserAria', { nom: c.nom })} onClick={() => onRefuser(c)}>
              <X aria-hidden />
            </Button>
          ) : (
            <Button key={a} variant="outline" size={taille} className="border-destructive text-destructive-hover" onClick={() => onRefuser(c)}>
              {t('actions.refuser')}
            </Button>
          )
        if (a === 'programmer')
          return (
            <Button key={a} asChild size={taille}>
              <Lien to={ROUTES.entreprise.nouvelEntretien(c.id)}>{t('actions.programmer')}</Lien>
            </Button>
          )
        if (a === 'voirEntretien')
          return (
            entretien && (
              <Button key={a} asChild variant={i === 0 ? 'default' : 'outline'} size={taille}>
                <Lien to={ROUTES.entreprise.entretien(entretien.id)}>{t('actions.voirEntretien')}</Lien>
              </Button>
            )
          )
        // L'action principale (la première) est pleine ; les autres en contour.
        return (
          <Button key={a} variant={i === 0 && a !== 'annuler' ? 'default' : 'outline'} size={taille} onClick={() => onDecider(c, STATUT_DE_L_ACTION[a])}>
            {t(`actions.${a}`)}
          </Button>
        )
      })}
    </>
  )
}
