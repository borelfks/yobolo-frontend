import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, CircleCheck, FileText } from 'lucide-react'
import { useCollection } from '@/data'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { BarreEtapes } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import type { EtapeMission, LivrableMission, Mission, StatutMission } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { telecharger } from '@/shared/utils/fichiers'
import { fcfa } from '@/shared/utils/format'
import { etatEtape, totalMission } from '@/shared/utils/missions'

/*
 * Les blocs d'une mission, communs au client (« Mes consultations ») et au
 * consultant (son espace) : le suivi en 5 étapes, la proposition (contexte,
 * objectifs, livrables prévus), les étapes et leurs paiements, les livrables
 * déposés, les paiements reçus.
 */

const TON_MISSION = { proposee: 'amber', modification: 'amber', refusee: 'gray', enCours: 'blue', aConfirmer: 'violet', terminee: 'green' } as const satisfies Record<StatutMission, string>
const TON_ETAPE = { payee: 'green', aPayer: 'amber', aVenir: 'gray' } as const
const TON_LIVRABLE = { aValider: 'amber', valide: 'green', ajustement: 'red' } as const

/** Le statut d'une mission : « Proposition à valider », « En cours », « Fin à confirmer »… */
export function BadgeMission({ statut }: { statut: StatutMission }) {
  const { t } = useTranslation()
  return <Badge variant={TON_MISSION[statut]}>{t(`consultation.statutsMission.${statut}`)}</Badge>
}

/** Une section d'une mission : un titre, puis son contenu (dans une carte de compte ou de l'espace). */
export function SectionMission({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-foreground">{titre}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/** Le suivi de la demande en 5 étapes (Étude, Proposition, Validation, Paiement, Réalisation et suivi). */
export function SuiviMission({ m }: { m: Pick<Mission, 'statut'> }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.suivi' })
  const rang = m.statut === 'modification' ? 1 : m.statut === 'proposee' || m.statut === 'refusee' ? 2 : 4
  return (
    <div className="flex flex-col gap-2">
      <b className="text-sm text-foreground">{t('titre')}</b>
      <BarreEtapes nombre={5} courante={rang} noms={(['etude', 'proposition', 'validation', 'paiement', 'realisation'] as const).map((e) => t(e))} />
    </div>
  )
}

/** La proposition : le contexte, les objectifs, les livrables prévus. */
export function PropositionMission({ m }: { m: Pick<Mission, 'contexte' | 'objectifs' | 'livrables'> }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const liste = (titre: string, items: string[]) =>
    items.length > 0 && (
      <div className="flex flex-col gap-1.5">
        <b className="text-sm text-foreground">{titre}</b>
        <ul className="flex flex-col gap-1">
          {items.map((x) => (
            <li key={x} className="flex items-start gap-1.5 text-sm break-words text-foreground-soft">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              {x}
            </li>
          ))}
        </ul>
      </div>
    )
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{m.contexte}</p>
      {liste(t('objectifs'), m.objectifs)}
      {liste(t('livrablesPrevus'), m.livrables)}
    </div>
  )
}

/** Les étapes et leurs paiements : payée, à payer (la suivante), à venir ; `action` : le bouton d'une étape (« Payer cette étape »). */
export function EtapesMission({ m, action }: { m: Pick<Mission, 'etapes' | 'statut'>; action?: (e: EtapeMission) => ReactNode }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const { t: tc } = useTranslation()
  return (
    <ol className="flex flex-col">
      {m.etapes.map((e, i) => {
        const etat = etatEtape(m, e)
        return (
          <li key={e.id} className="flex flex-wrap items-center gap-3 border-t border-border py-3 first:border-t-0">
            <span aria-hidden className={cn('grid size-8 flex-none place-items-center rounded-full text-sm font-bold', etat === 'payee' ? 'bg-success text-primary-foreground' : 'bg-muted text-foreground-soft')}>
              {etat === 'payee' ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="flex min-w-0 flex-[1_1_200px] flex-col gap-0.5">
              <b className="text-sm break-words text-foreground">{e.titre}</b>
              <span className="text-xs text-muted-foreground">{t('echeance', { date: formaterDate(e.echeance, 'abregee') })}</span>
            </span>
            <b className="text-sm text-foreground">{fcfa(e.montant)}</b>
            <Badge variant={TON_ETAPE[etat]}>{tc(`consultation.statutsEtape.${etat}`)}</Badge>
            {action?.(e)}
          </li>
        )
      })}
      <li className="flex justify-between border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">{t('total')}</span>
        <b className="text-foreground">{fcfa(totalMission(m))}</b>
      </li>
    </ol>
  )
}

/** Les livrables déposés : à valider, validés, ajustements demandés (motif) ; `action` : « Examiner » (le client). */
export function LivrablesMission({ m, action, vide }: { m: Pick<Mission, 'livres'>; action?: (l: LivrableMission) => ReactNode; vide: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const { t: tc } = useTranslation()
  const fichiers = useCollection('fichiers')
  if (m.livres.length === 0) return <p className="text-sm text-muted-foreground">{vide}</p>
  return (
    <div>
      {m.livres.map((l) => {
        const f = fichiers.find((x) => x.id === l.fichier.fichierId)
        return (
          <Rangee
            key={l.id}
            debut={<Pastille icone={FileText} ton="bleu" carree />}
            titre={l.titre}
            detail={
              <>
                {t('depose', { fichier: l.fichier.nom, date: formaterDate(l.le, 'abregee') })}
                {l.statut === 'ajustement' && l.motif && <span className="mt-0.5 block text-destructive">{t('motifAjustement', { motif: l.motif })}</span>}
              </>
            }
            fin={
              <span className="flex flex-wrap items-center gap-2">
                <Badge variant={TON_LIVRABLE[l.statut]}>{tc(`consultation.statutsLivrable.${l.statut}`)}</Badge>
                {f && (
                  <Button variant="outline" size="sm" onClick={() => telecharger(f.dataUrl, f.nom)}>
                    {t('ouvrir')}
                  </Button>
                )}
                {action?.(l)}
              </span>
            }
          />
        )
      })}
    </div>
  )
}

/** Les paiements de la mission (le consultant voit la part de YIBOLO). */
export function PaiementsMission({ m, consultant = false }: { m: Pick<Mission, 'id'>; consultant?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const { t: tc } = useTranslation()
  const paiements = useCollection('paiementsConsultation')
    .filter((p) => p.missionId === m.id)
    .sort((a, b) => b.le.localeCompare(a.le))
  if (paiements.length === 0) return <p className="text-sm text-muted-foreground">{t('aucunPaiement')}</p>
  return (
    <div>
      {paiements.map((p) => (
        <Rangee
          key={p.id}
          titre={p.libelle}
          detail={[formaterDate(p.le, 'abregee'), `${tc(`consultation.moyens.${p.moyen}`)} ${p.compte}`, p.reference].join(' · ')}
          fin={
            <span className="flex flex-col items-end text-right">
              <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
              {consultant && <span className="text-xs text-muted-foreground">{t('dontYibolo', { montant: fcfa(p.commission) })}</span>}
              {p.statut === 'rembourse' && <span className="text-xs text-muted-foreground">{tc('consultation.statutsPaiement.rembourse')}</span>}
            </span>
          }
        />
      ))}
    </div>
  )
}
