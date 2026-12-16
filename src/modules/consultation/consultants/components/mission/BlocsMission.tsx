import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Check, CircleCheck, Download, FileText, Hourglass } from 'lucide-react'
import { useCollection } from '@/data'
import { Badge } from '@/shared/shadcn/badge'
import { Progress } from '@/shared/shadcn/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/shadcn/tabs'
import { Button } from '@/shared/shadcn/button'
import { BarreEtapes } from '@/shared/blocs/Formulaire'
import { MarqueYibolo } from '@/shared/blocs/Marque'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import type { EtapeMission, LivrableMission, Mission } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { telecharger } from '@/shared/utils/fichiers'
import { fcfa } from '@/shared/utils/format'
import { etatEtape, historiqueDe, totalMission, versionDe } from '@/shared/utils/missions'

/*
 * Les blocs d'une mission, communs au client (« Mes consultations ») et au
 * consultant (son espace) : le suivi en 5 étapes, la proposition (contexte,
 * objectifs, livrables prévus), les étapes et leurs paiements, les livrables
 * déposés, les paiements reçus.
 */

const TON_ETAPE = { payee: 'green', aPayer: 'amber', aVenir: 'gray' } as const
const TON_LIVRABLE = { aValider: 'amber', valide: 'green', ajustement: 'red' } as const

/** Une section d'une mission : un titre, puis son contenu (dans une carte de compte ou de l'espace). */
export function SectionMission({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4 first:border-t-0 first:pt-0">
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

/** Une chose à faire (ou qu'on attend) sur une mission : son titre, un détail, son bouton ; `attente` : c'est à l'autre d'agir. */
export type TacheMission = { id: string; titre: string; texte?: string; action?: ReactNode; attente?: boolean }

/**
 * « À faire maintenant » (demande du 2026-12-16 : la page « trop touffue, ça
 * embrouille ») : en tête de la mission, ce qu'il faut faire tout de suite
 * (payer une étape, examiner un livrable, déposer, terminer…) avec son bouton,
 * ou ce qu'on attend de l'autre. Le reste est rangé dans les onglets.
 */
export function AFaireMission({ taches }: { taches: TacheMission[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.afaire' })
  if (taches.length === 0) return null
  const attente = taches.every((x) => x.attente)
  return (
    <section data-imprimer="non" aria-label={attente ? t('titreAttente') : t('titre')} className={cn('flex flex-col gap-1 rounded-lg border p-4', attente ? 'border-border bg-background' : 'border-primary/30 bg-primary-wash')}>
      <b className="text-xs font-extrabold tracking-wide text-muted-foreground uppercase">{attente ? t('titreAttente') : t('titre')}</b>
      <ul className="flex flex-col">
        {taches.map((x) => (
          <li key={x.id} className="flex flex-wrap items-center gap-3 border-t border-border/60 py-2.5 first:border-t-0">
            <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full', x.attente ? 'bg-muted text-muted-foreground' : 'bg-primary text-primary-foreground')}>
              {x.attente ? <Hourglass className="size-4" /> : <ArrowRight className="size-4" />}
            </span>
            <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
              <b className="text-sm break-words text-foreground">{x.titre}</b>
              {x.texte && <span className="text-meta break-words text-muted-foreground">{x.texte}</span>}
            </span>
            {x.action && <span className="flex flex-wrap gap-2">{x.action}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Où en est la mission, en une ligne : étapes payées, livrables validés, et une barre. */
export function AvancementMission({ m }: { m: Pick<Mission, 'etapes' | 'livres' | 'livrables'> }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission' })
  const payees = m.etapes.filter((e) => e.paiementId).length
  const valides = m.livres.filter((l) => l.statut === 'valide').length
  const prevus = Math.max(m.livrables.length, m.livres.length)
  const total = m.etapes.length + prevus
  return (
    <div className="flex flex-col gap-2">
      <span className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-foreground">
        <span>{t('avancement.etapes', { n: payees, total: m.etapes.length })}</span>
        <span>{t('avancement.livrables', { n: valides, total: prevus })}</span>
      </span>
      <Progress value={total ? ((payees + valides) / total) * 100 : 0} aria-hidden className="h-2" />
    </div>
  )
}

/**
 * Les onglets d'une mission (client et consultant, un seul code) : Suivi
 * (étapes et livrables), Messages (avec leur nombre), La proposition,
 * Paiements. `depart` : l'onglet ouvert d'abord.
 */
export function OngletsMission({ depart, suivi, messages, nbMessages, proposition, paiements, convention = false }: { depart: 'suivi' | 'proposition'; suivi: ReactNode; messages: ReactNode; nbMessages: number; proposition: ReactNode; paiements?: ReactNode; /** Acceptée, la proposition est la convention signée. */ convention?: boolean }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.onglets' })
  return (
    <Tabs defaultValue={depart} className="gap-4">
      <TabsList data-imprimer="non" className="flex-wrap overflow-x-visible">
        <TabsTrigger value="suivi">{t('suivi')}</TabsTrigger>
        <TabsTrigger value="messages">{t('messages', { count: nbMessages })}</TabsTrigger>
        <TabsTrigger value="proposition">{convention ? t('convention') : t('conventionASigner')}</TabsTrigger>
        {paiements && <TabsTrigger value="paiements">{t('paiements')}</TabsTrigger>}
      </TabsList>
      <TabsContent value="suivi" className="flex flex-col gap-4">
        {suivi}
      </TabsContent>
      <TabsContent value="messages">{messages}</TabsContent>
      <TabsContent value="proposition" className="flex flex-col gap-4">
        {proposition}
      </TabsContent>
      {paiements && <TabsContent value="paiements">{paiements}</TabsContent>}
    </Tabs>
  )
}

/**
 * La convention de consultation (demande du 2026-12-16 : « convention, je ne la vois pas ») :
 * un document tiré de la mission (les parties, l'objet, les objectifs, les livrables, les
 * étapes et leurs paiements, les conditions) et ses deux signatures électroniques : le
 * consultant signe en envoyant sa proposition, le client en l'acceptant. « Télécharger (PDF) »
 * l'imprime.
 */
export function ConventionMission({ m, actions }: { m: Mission; /** Ce que le lecteur peut faire tant qu'elle n'est pas signée (client : signer, modification, refuser ; consultant : la modifier). */ actions?: ReactNode }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mission.convention' })
  const { t: tc } = useTranslation()
  const x = useCollection('experts').find((e) => e.id === m.expertId)
  const signature = (qui: string, le?: string) => (
    <div className={cn('flex flex-col gap-1 rounded-md border p-3', le ? 'border-success/40 bg-success-soft' : 'border-dashed border-border')}>
      <b className="text-sm text-foreground">{qui}</b>
      <span className={cn('flex items-center gap-1.5 text-meta', le ? 'font-semibold text-success' : 'text-muted-foreground')}>
        {le ? <CircleCheck className="size-4" aria-hidden /> : <Hourglass className="size-4" aria-hidden />}
        {le ? t('signee', { date: formaterDate(le, 'dateHeure') }) : t('attente')}
      </span>
    </div>
  )
  const article = (titre: string, contenu: ReactNode) => (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-extrabold text-foreground">{titre}</h3>
      {contenu}
    </section>
  )
  const liste = (items: string[]) => (
    <ul className="flex list-disc flex-col gap-0.5 pl-5 text-sm text-foreground-soft">
      {items.map((i) => (
        <li key={i} className="break-words">
          {i}
        </li>
      ))}
    </ul>
  )
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <MarqueYibolo />
        <span className="flex flex-col sm:items-end sm:text-right">
          <h2 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h2>
          <span className="text-sm font-semibold text-muted-foreground">{t('refVersion', { ref: m.reference, version: versionDe(m), date: formaterDate(m.le, 'abregee') })}</span>
        </span>
      </div>
      <div data-imprimer="non" className="flex flex-wrap items-center gap-2">
        {actions}
        <Button variant="secondary" size="md" onClick={() => window.print()}>
          <Download aria-hidden /> {t('telecharger')}
        </Button>
      </div>
      {m.message && (
        <blockquote data-imprimer="non" className="rounded-md bg-muted p-3 text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">
          <span className="mb-1 block text-xs font-bold text-muted-foreground">{t('message', { nom: x?.nom ?? '' })}</span>
          {m.message}
        </blockquote>
      )}
      {article(
        t('parties'),
        <div className="grid gap-2 sm:grid-cols-2">
          <p className="text-sm text-foreground">
            <span className="block text-xs text-muted-foreground">{t('consultant')}</span>
            <b>{x?.nom}</b>
            {x?.titre && <span className="block text-foreground-soft">{x.titre}</span>}
          </p>
          <p className="text-sm text-foreground">
            <span className="block text-xs text-muted-foreground">{t('client')}</span>
            <b>{m.clientNom}</b>
            <span className="block text-foreground-soft">{tc(`consultation.typesClient.${m.clientType}`)}</span>
          </p>
        </div>,
      )}
      {article(t('objet'), <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]"><b>{m.titre}</b>. {m.contexte}</p>)}
      {m.objectifs.length > 0 && article(t('objectifs'), liste(m.objectifs))}
      {m.livrables.length > 0 && article(t('livrables'), liste(m.livrables))}
      {article(
        t('etapes'),
        <ol className="flex flex-col text-sm">
          {m.etapes.map((e, i) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-2 border-t border-border py-2 first:border-t-0">
              <span className="text-foreground">
                {i + 1}. {e.titre} <span className="text-muted-foreground">· {t('echeance', { date: formaterDate(e.echeance, 'abregee') })}</span>
              </span>
              <b className="text-foreground">{fcfa(e.montant)}</b>
            </li>
          ))}
          <li className="flex justify-between border-t-2 border-foreground pt-2">
            <b>{t('total')}</b>
            <b>{fcfa(totalMission(m))}</b>
          </li>
        </ol>,
      )}
      {article(
        t('conditions'),
        <>
          {liste([t('condition1'), t('condition2'), t('condition3'), t('condition4')])}
          {m.clauses && (
            <div className="flex flex-col gap-0.5">
              <b className="text-sm text-foreground">{t('clauses')}</b>
              <p className="text-sm whitespace-pre-line text-foreground-soft [overflow-wrap:anywhere]">{m.clauses}</p>
            </div>
          )}
        </>,
      )}
      {article(
        t('signatures'),
        <div className="grid gap-2 sm:grid-cols-2">
          {signature(t('signatureConsultant', { nom: x?.nom ?? '' }), m.le)}
          {signature(t('signatureClient', { nom: m.clientNom }), m.accepteeLe)}
        </div>,
      )}
      <section data-imprimer="non" className="flex flex-col gap-1.5 border-t border-border pt-4">
        <h3 className="text-sm font-extrabold text-foreground">{t('historique')}</h3>
        <ol className="flex flex-col gap-2">
          {historiqueDe(m).map((e, i) => (
            <li key={`${e.quoi}-${e.le}-${i}`} className="flex gap-2.5 text-sm">
              <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', e.quoi === 'signee' ? 'bg-success' : e.quoi === 'refusee' ? 'bg-destructive' : e.quoi === 'modificationDemandee' ? 'bg-warning' : 'bg-primary')} />
              <span className="flex min-w-0 flex-col">
                <span className="text-foreground">
                  <b>{t(`evenements.${e.quoi}`, { version: e.version, client: m.clientNom, consultant: x?.nom ?? '' })}</b> <span className="text-muted-foreground">· {formaterDate(e.le, 'dateHeure')}</span>
                </span>
                {e.texte && <span className="text-meta break-words text-muted-foreground">{e.texte}</span>}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </article>
  )
}
