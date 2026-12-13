import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Building2, Inbox, MapPin, MonitorSmartphone } from 'lucide-react'
import { data, useCollection } from '@/data'
import { FaitsDemande } from '@/modules/consultation/consultants/components/FaitsDemande'
import { FenetreAccepter, FenetreRefuser } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { BadgeDemande, BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fait } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ListeDetail } from '@/shared/blocs/ListeDetail'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DemandeConsultation, DemandeDevis, DevisConsultant, Mission, RendezVous, StatutDemande } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { fcfa, num, pct } from '@/shared/utils/format'
import { dateEtHeure } from '@/shared/utils/reservations'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'

/** Les filtres de l'image du client : Toutes · Nouvelles · En traitement · Propositions · Confirmées. */
const FILTRES = ['toutes', 'nouvelles', 'traitement', 'propositions', 'confirmees'] as const
type Filtre = (typeof FILTRES)[number]
type Etat = Exclude<Filtre, 'toutes'> | 'autres'
/** Demandes par page (l'image : « 1 – 4 sur 28 demandes »). */
const PAR_PAGE = 8

/** Une ligne de la liste : une demande de consultation, ou une demande de devis comparatif (le devis du consultant). */
type Ligne = { id: string; etat: Etat; le: string; demande?: DemandeConsultation; devis?: { v: DevisConsultant; dd: DemandeDevis } }

/**
 * Où en est une demande : jamais ouverte (« Nouvelle »), ouverte sans réponse (« En traitement »),
 * une proposition qui attend le client (rendez-vous à payer, mission proposée), ou confirmée
 * (rendez-vous payé, mission acceptée) ; une demande refusée ou annulée n'est que dans « Toutes ».
 */
function etatDe(d: DemandeConsultation, r?: RendezVous, m?: Mission): Etat {
  if (d.statut === 'envoyee') return d.vueLe ? 'traitement' : 'nouvelles'
  if (d.statut === 'acceptee') return r?.statut === 'aPayer' ? 'propositions' : r?.statut === 'confirme' || r?.statut === 'termine' ? 'confirmees' : 'autres'
  if (d.statut === 'mission') return m?.statut === 'proposee' || m?.statut === 'modification' ? 'propositions' : m && m.statut !== 'refusee' ? 'confirmees' : 'autres'
  return 'autres'
}
const etatDevis = (v: DevisConsultant): Etat => (v.statut === 'aEnvoyer' ? 'nouvelles' : v.statut === 'envoye' ? 'propositions' : v.statut === 'retenu' ? 'confirmees' : 'autres')

/**
 * « Demandes de prestations » (images du client) : tout ce que les clients demandent, et ce
 * qui en sort. Les chiffres, les filtres, puis la liste à gauche et la demande ouverte à droite
 * (sur téléphone, l'une puis l'autre) : « Envoyer ma proposition » (une mission),
 * « Proposer un rendez-vous », « Refuser ». Les missions se suivent depuis leur demande.
 */
export function DemandesConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={2} />}>
      <Demandes />
    </ChargementDonnees>
  )
}

function Demandes() {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi?.id)
  const rendezVous = useCollection('rendezVous')
  const missions = useCollection('missions')
  const devis = useCollection('devisConsultant').filter((d) => d.expertId === moi?.id)
  const demandesDevis = useCollection('demandesDevis')
  const [params, setParams] = useParametresRecherche()
  if (!moi) return <MessagePage type="404" />
  const lignes: Ligne[] = [
    ...demandes.map((d) => ({ id: d.id, le: d.le, demande: d, etat: etatDe(d, rendezVous.find((r) => r.id === d.rendezVousId), missions.find((m) => m.id === d.missionId)) })),
    ...devis.flatMap((v) => {
      const dd = demandesDevis.find((x) => x.id === v.demandeDevisId)
      return dd ? [{ id: v.id, le: dd.le, devis: { v, dd }, etat: etatDevis(v) }] : []
    }),
  ].sort((a, b) => b.le.localeCompare(a.le))
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'toutes'
  const nombre = (f: Filtre) => (f === 'toutes' ? lignes.length : lignes.filter((l) => l.etat === f).length)
  const liste = lignes.filter((l) => filtre === 'toutes' || l.etat === filtre)
  const paginee = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE)
  const ouverte = id ? lignes.find((l) => l.id === id) : undefined
  if (id && !ouverte) return <MessagePage type="404" />
  // Sur ordinateur, la première demande de la page est ouverte à droite, comme sur l'image.
  const choisie = ouverte ?? paginee.elements[0]
  const repondues = lignes.length - nombre('nouvelles') - nombre('traitement')
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.nouvelles'), valeur: num(nombre('nouvelles')) },
    { nom: t('chiffres.traitement'), valeur: num(nombre('traitement')) },
    { nom: t('chiffres.propositions'), valeur: num(nombre('propositions')) },
    { nom: t('chiffres.confirmees'), valeur: num(nombre('confirmees')) },
    { nom: t('chiffres.conversion'), valeur: repondues ? pct(nombre('confirmees') / repondues) : '—' },
  ]
  // Le filtre et la page restent dans l'adresse quand on ouvre une demande.
  const recherche = [filtre !== 'toutes' && `statut=${filtre}`, paginee.page > 1 && `page=${paginee.page}`].filter(Boolean).join('&')
  const suffixe = recherche ? `?${recherche}` : ''
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro titre={t('chiffres.titre')} titreMasque className={ouverte ? 'max-lg:hidden' : undefined}>
        <BandeauChiffres colonnes={5} colonnesMobile={2} chiffres={chiffres} bordure="bas" />
        <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'toutes' ? p.delete('statut') : p.set('statut', f), p.delete('page'), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: nombre(f) }) }))} />
      </CartePro>
      {liste.length === 0 && !ouverte ? (
        <CartePro>
          <EmptyState icone={Inbox} titre={filtre === 'nouvelles' ? t('videNouvelles') : t('vide')} texte={t('videTexte')} className="border-0 bg-transparent" />
        </CartePro>
      ) : (
        <ListeDetail
          ouvert={!!ouverte}
          retour={{ label: t('titre'), to: `${ROUTES.espaceConsultant.demandes}${suffixe}` }}
          liste={
            <>
              <ul className="flex flex-col gap-2">
                {paginee.elements.map((l) => (
                  <li key={l.id}>
                    <CarteLigne l={l} active={l.id === choisie?.id} vers={`${ROUTES.espaceConsultant.demande(l.id)}${suffixe}`} />
                  </li>
                ))}
              </ul>
              <PaginationListe page={paginee.page} pages={paginee.pages} total={liste.length} parPage={PAR_PAGE} unite={t('unite', { count: liste.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
            </>
          }
          detail={choisie?.demande ? <DetailDemande key={choisie.id} d={choisie.demande} marquer={!!ouverte} /> : choisie?.devis ? <DetailDevis key={choisie.id} {...choisie.devis} /> : null}
        />
      )}
    </div>
  )
}

/** Une demande dans la liste (image du client) : titre, client, lieu ou mode, budget, reçue il y a…, pastille rouge si nouvelle. */
function CarteLigne({ l, active, vers }: { l: Ligne; active: boolean; vers: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  const titre = l.demande?.objet ?? l.devis!.dd.titre
  const client = l.demande?.clientNom ?? l.devis!.dd.clientNom
  const mode = l.demande?.mode ?? l.devis!.dd.mode
  const budget = l.demande?.budget ? tc(`consultation.budgets.${l.demande.budget as 'moins50'}`) : l.devis?.dd.budget ? tc(`consultation.budgetsDevis.${l.devis.dd.budget as 'moins200'}`) : undefined
  return (
    <Lien
      to={vers}
      aria-current={active ? 'true' : undefined}
      className={cn('relative flex flex-col gap-1.5 rounded-lg border bg-card p-3.5 no-underline transition-colors hover:border-primary', active ? 'border-primary ring-1 ring-primary' : 'border-border')}
    >
      {l.etat === 'nouvelles' && <span role="img" aria-label={t('nouvelle')} className="absolute top-3 right-3 size-2.5 rounded-full bg-destructive" />}
      <span className="flex flex-wrap items-center gap-1.5 pr-5">
        {l.demande ? <BadgeDemande statut={l.demande.statut} /> : <Badge variant="violet">{t('devisComparatif', { count: l.devis!.dd.expertIds.length })}</Badge>}
        {l.devis && <Badge variant={l.devis.v.statut === 'aEnvoyer' ? 'amber' : l.devis.v.statut === 'retenu' ? 'green' : l.devis.v.statut === 'envoye' ? 'blue' : 'gray'}>{tc(`consultation.statutsDevis.${l.devis.v.statut}`)}</Badge>}
      </span>
      <b className="text-base break-words text-foreground">{titre}</b>
      <span className="flex items-center gap-1.5 text-meta text-muted-foreground">
        <Building2 className="size-3.5 shrink-0" aria-hidden />
        {client}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-meta text-muted-foreground">
        <span className="flex items-center gap-1.5">
          {mode === 'enLigne' ? <MonitorSmartphone className="size-3.5 shrink-0" aria-hidden /> : <MapPin className="size-3.5 shrink-0" aria-hidden />}
          {tc(`consultation.modesCourts.${mode}`)}
          {budget && <> · <b className="font-bold text-foreground">{budget}</b></>}
        </span>
        <span>{t('recue', { quand: dateRelative(l.le) })}</span>
      </span>
    </Lien>
  )
}

/** Le détail d'une demande, à droite : le besoin, ce que le client a choisi, puis la réponse. */
function DetailDemande({ d, marquer }: { d: DemandeConsultation; marquer: boolean }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const r = useCollection('rendezVous').find((x) => x.id === d.rendezVousId)
  const m = useCollection('missions').find((x) => x.id === d.missionId)
  const [fenetre, setFenetre] = useState<'accepter' | 'refuser' | null>(null)
  // Ouverte par le consultant : elle n'est plus « Nouvelle » (« En traitement »).
  useEffect(() => {
    if (marquer && d.statut === 'envoyee' && !d.vueLe) void data.update('demandesConsultation', d.id, { vueLe: new Date().toISOString() })
  }, [marquer, d.id, d.statut, d.vueLe])
  if (!moi) return null
  // Une mission de plusieurs jours : une période, pas de créneau.
  const mission = d.creneaux.length === 0 && !!d.periode
  const etat: Record<StatutDemande, { ton: 'info' | 'succes' | 'attention'; texte: string }> = {
    envoyee: { ton: 'info', texte: mission && d.periode ? t('detail.aTraiterMission', { client: d.clientNom, du: formaterDate(d.periode.du, 'abregee'), au: formaterDate(d.periode.au, 'abregee') }) : t('detail.aTraiter', { client: d.clientNom }) },
    acceptee: { ton: 'succes', texte: r ? t('detail.acceptee', { quand: dateEtHeure(r.quand), montant: fcfa(r.montant), statut: tc(`consultation.statutsRdv.${r.statut}`) }) : t('detail.accepteeSeule') },
    mission: { ton: 'succes', texte: t('detail.mission') },
    refusee: { ton: 'attention', texte: t('detail.refusee', { motif: d.motif ?? '—' }) },
  }
  return (
    <>
      <CartePro titre={d.objet} description={t('detail.sousTitre', { client: d.clientNom, reference: d.reference })} action={<BadgeDemande statut={d.statut} />}>
        <Encadre ton={etat[d.statut].ton}>{etat[d.statut].texte}</Encadre>
        {d.statut === 'envoyee' && (
          <span className="flex flex-wrap gap-2">
            <Button asChild>
              <Lien to={ROUTES.espaceConsultant.proposition(d.id)}>{t('envoyerProposition')}</Lien>
            </Button>
            <Button variant="secondary" onClick={() => setFenetre('accepter')}>
              {t('accepter.bouton')}
            </Button>
            <Button variant="destructive" onClick={() => setFenetre('refuser')}>
              {t('refuser.bouton')}
            </Button>
          </span>
        )}
        {m && (
          <span className="flex flex-wrap items-center gap-2">
            <BadgeMission statut={m.statut} />
            <Button asChild variant="secondary" size="md">
              <Lien to={ROUTES.espaceConsultant.mission(m.id)}>{t('detail.voirMission')}</Lien>
            </Button>
          </span>
        )}
        {r && (
          <Button asChild variant="secondary" size="md" className="self-start">
            <Lien to={ROUTES.espaceConsultant.rendezVous(r.id)}>{t('detail.voirRdv')}</Lien>
          </Button>
        )}
        <Section titre={t('detail.besoin')}>
          <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{d.besoin}</p>
        </Section>
        <FaitsDemande d={d}>
          <Fait libelle={t('detail.client')} valeur={`${d.clientNom} · ${tc(`consultation.typesClient.${d.clientType}`)}`} />
          <Fait libelle={t('detail.recue')} valeur={formaterDate(d.le, 'dateHeure')} />
        </FaitsDemande>
        {!mission && (
          <Section titre={t('detail.creneaux')}>
            {d.creneaux.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('detail.aucunCreneau')}</p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {d.creneaux.map((c) => (
                  <li key={c}>
                    <Badge variant={r?.quand === c ? 'green' : 'outline'}>{dateEtHeure(c)}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        )}
        {d.pieces.length > 0 && (
          <Section titre={t('detail.documents', { count: d.pieces.length })}>
            <div>
              {d.pieces.map((p) => (
                <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
              ))}
            </div>
          </Section>
        )}
      </CartePro>
      {fenetre === 'accepter' && <FenetreAccepter d={d} moi={moi} ouverte onFermer={() => setFenetre(null)} />}
      {fenetre === 'refuser' && <FenetreRefuser d={d} moi={moi} ouverte onFermer={() => setFenetre(null)} />}
    </>
  )
}

/** Une demande de devis comparatif, à droite : ce que le client demande ; le devis s'envoie sur sa page. */
function DetailDevis({ v, dd }: { v: DevisConsultant; dd: DemandeDevis }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  return (
    <CartePro titre={dd.titre} description={t('detail.sousTitre', { client: dd.clientNom, reference: dd.reference })} action={<Badge variant="violet">{t('devisComparatif', { count: dd.expertIds.length })}</Badge>}>
      <Button asChild className="self-start">
        <Lien to={ROUTES.espaceConsultant.devis(dd.id)}>{v.statut === 'aEnvoyer' ? t('envoyerDevis') : t('voirDevis')}</Lien>
      </Button>
      <Section titre={t('detail.besoin')}>
        <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{dd.besoin}</p>
      </Section>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Fait libelle={t('detail.client')} valeur={`${dd.clientNom} · ${tc(`consultation.typesClient.${dd.clientType}`)}`} />
        <Fait libelle={t('detail.recue')} valeur={formaterDate(dd.le, 'dateHeure')} />
        <Fait libelle={t('detail.mode')} valeur={tc(`consultation.modes.${dd.mode}`)} />
        <Fait libelle={t('detail.delai')} valeur={tc(`consultation.delaisDevis.${dd.delai as 'semaines4'}`)} />
        {dd.budget && <Fait libelle={t('detail.budget')} valeur={tc(`consultation.budgetsDevis.${dd.budget as 'moins200'}`)} />}
        <Fait libelle={t('detail.statutDevis')} valeur={tc(`consultation.statutsDevis.${v.statut}`)} />
      </div>
    </CartePro>
  )
}

/** Un intertitre du détail d'une demande. */
function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-extrabold text-foreground">{titre}</h3>
      {children}
    </section>
  )
}
