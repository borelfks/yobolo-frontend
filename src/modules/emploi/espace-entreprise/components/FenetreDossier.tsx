import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { parseISO } from 'date-fns'
import { useCollection } from '@/data'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import type { Candidature, StatutCandidature } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { BadgeCandidature } from '@/modules/emploi/espace-entreprise/components/BlocsEntreprise'

/** Une ligne du dossier : intitulé à gauche, valeur à droite. */
function Info({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-2.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-meta font-semibold text-muted-foreground">{nom}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  )
}

/**
 * Le dossier d'un candidat : l'offre, la date, son profil, sa ville, son
 * contact (celui de son compte), son message et ses pièces (ouvertes quand
 * elles sont jointes), puis Retenir / Refuser.
 */
export function FenetreDossier({ candidature, offre, onFermer, onDecider }: { candidature: Candidature | null; offre?: string; onFermer: () => void; onDecider: (c: Candidature, statut: StatutCandidature) => void }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const compte = useCollection('comptes').find((c) => c.id === candidature?.compteId)
  const fichiers = useCollection('fichiers')
  const c = candidature
  const contact = compte ? [compte.telephone, compte.identifiant.includes('@') ? compte.identifiant : ''].filter(Boolean).join(' · ') : ''
  return (
    <Dialog open={!!c} onOpenChange={(o) => !o && onFermer()}>
      <DialogContent className="sm:max-w-[560px]">
        {c && (
          <>
            <DialogHeader>
              <DialogTitle>{t('dossier.titre', { nom: c.nom })}</DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <BadgeCandidature statut={c.statut} />
              </DialogDescription>
            </DialogHeader>
            <dl>
              <Info nom={t('dossier.offre')}>{offre ?? '—'}</Info>
              <Info nom={t('dossier.recue')}>{formaterDate(parseISO(c.le), 'dateHeure')}</Info>
              {c.profil && <Info nom={t('dossier.profil')}>{c.profil}</Info>}
              {c.ville && <Info nom={t('dossier.ville')}>{c.ville}</Info>}
              {contact && <Info nom={t('dossier.contact')}>{contact}</Info>}
              {c.message && <Info nom={t('dossier.message')}>{c.message}</Info>}
              <Info nom={t('dossier.pieces')}>
                <ul className="flex flex-col gap-1.5">
                  {c.pieces.map((p) => {
                    const f = fichiers.find((x) => x.id === p.fichierId)
                    return (
                      <li key={p.nom} className="flex items-center gap-2">
                        <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                        {f ? (
                          <a href={f.dataUrl} target="_blank" rel="noreferrer" className="font-semibold">
                            {p.nom} · {t('dossier.ouvrir')}
                          </a>
                        ) : (
                          <span>
                            {p.nom} <span className="text-muted-foreground">({t('dossier.nonJointe')})</span>
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </Info>
            </dl>
            <DialogFooter className="flex-row flex-wrap justify-end gap-2">
              <DialogClose asChild>
                <Button variant="outline">{t('dossier.fermer')}</Button>
              </DialogClose>
              {c.statut === 'nouvelle' && (
                <>
                  <Button variant="outline" className="border-destructive text-destructive-hover" onClick={() => onDecider(c, 'refusee')}>
                    {t('refuser')}
                  </Button>
                  <Button onClick={() => onDecider(c, 'retenue')}>{t('retenir')}</Button>
                </>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
