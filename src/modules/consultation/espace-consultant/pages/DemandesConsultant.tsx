import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { ArrowLeft, Inbox } from 'lucide-react'
import { data, useCollection } from '@/data'
import { FaitsDemande } from '@/modules/consultation/consultants/components/FaitsDemande'
import { FenetreRefuser } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { PaginationListe } from '@/modules/ecole/etablissements/components/liste/Resultats'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fait, LogoEcole } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { LigneBoite, ListeBoite } from '@/shared/blocs/ListeBoite'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DemandeConsultation, DemandeDevis, DevisConsultant, Mission, RendezVous, StatutDemande } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { fcfa, num, pct } from '@/shared/utils/format'
import { dateEtHeure } from '@/shared/utils/reservations'
import { pageDe } from '@/shared/utils/pages'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Où en est une demande, vu par le consultant (demande du 2026-12-16 : « les filtres sont trop
 * mélangés ») : un seul mot clair par ligne, et quatre groupes : à traiter (c'est à lui de
 * répondre), en attente du client, confirmées, closes.
 */
const SITUATIONS = {
  nouvelle: { groupe: 'aTraiter', ton: 'blue' },
  aRepondre: { groupe: 'aTraiter', ton: 'amber' },
  devisAEnvoyer: { groupe: 'aTraiter', ton: 'amber' },
  modification: { groupe: 'aTraiter', ton: 'amber' },
  rdvPropose: { groupe: 'attente', ton: 'violet' },
  missionProposee: { groupe: 'attente', ton: 'violet' },
  devisEnvoye: { groupe: 'attente', ton: 'violet' },
  rdvConfirme: { groupe: 'confirmees', ton: 'green' },
  consultationTerminee: { groupe: 'confirmees', ton: 'gray' },
  missionEnCours: { groupe: 'confirmees', ton: 'green' },
  missionTerminee: { groupe: 'confirmees', ton: 'gray' },
  devisRetenu: { groupe: 'confirmees', ton: 'green' },
  refusee: { groupe: 'closes', ton: 'red' },
  propositionRefusee: { groupe: 'closes', ton: 'red' },
  devisNonRetenu: { groupe: 'closes', ton: 'gray' },
  annulee: { groupe: 'closes', ton: 'gray' },
} as const
type Situation = keyof typeof SITUATIONS
/** Les filtres : à traiter d'abord. */
const FILTRES = ['aTraiter', 'attente', 'confirmees', 'closes', 'toutes'] as const
type Filtre = (typeof FILTRES)[number]
/** Le type de demande : une demande de consultation (rendez-vous ou mission), ou un devis comparatif. */
const TYPES = ['tous', 'consultations', 'devis'] as const
type TypeDemande = (typeof TYPES)[number]
const PAR_PAGE = 10

/** Une ligne de la liste : une demande de consultation, ou une demande de devis comparatif (le devis du consultant). */
type Ligne = { id: string; situation: Situation; le: string; demande?: DemandeConsultation; devis?: { v: DevisConsultant; dd: DemandeDevis } }

function situationDe(d: DemandeConsultation, r?: RendezVous, m?: Mission): Situation {
  if (d.statut === 'envoyee') return d.vueLe ? 'aRepondre' : 'nouvelle'
  if (d.statut === 'refusee') return 'refusee'
  if (d.statut === 'acceptee') return r?.statut === 'aPayer' ? 'rdvPropose' : r?.statut === 'termine' ? 'consultationTerminee' : r?.statut === 'annule' ? 'annulee' : 'rdvConfirme'
  if (!m) return 'missionProposee'
  return { proposee: 'missionProposee', modification: 'modification', refusee: 'propositionRefusee', enCours: 'missionEnCours', aConfirmer: 'missionEnCours', terminee: 'missionTerminee' }[m.statut] as Situation
}
const situationDevis = (v: DevisConsultant): Situation => ({ aEnvoyer: 'devisAEnvoyer', envoye: 'devisEnvoye', retenu: 'devisRetenu', refuse: 'refusee', nonRetenu: 'devisNonRetenu' }[v.statut] as Situation)

/** L'état d'une demande, en un mot (le même dans la liste et dans la demande ouverte). */
function BadgeSituation({ s }: { s: Situation }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes.situations' })
  return <Badge variant={SITUATIONS[s].ton}>{t(s)}</Badge>
}

/**
 * « Demandes de prestations » (images du client ; rangée le 2026-12-16 : « pas de deux colonnes,
 * il clique, ça ouvre le détail et il fait ce qu'il veut ») : les chiffres, les filtres (à traiter,
 * en attente du client, confirmées, closes ; le type), puis la liste en lignes ; un clic ouvre la
 * demande en pleine page : « Envoyer ma proposition » (une mission), « Proposer un rendez-vous »,
 * « Refuser », ou le devis à envoyer.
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
    ...demandes.map((d) => ({ id: d.id, le: d.le, demande: d, situation: situationDe(d, rendezVous.find((r) => r.id === d.rendezVousId), missions.find((m) => m.id === d.missionId)) })),
    ...devis.flatMap((v) => {
      const dd = demandesDevis.find((x) => x.id === v.demandeDevisId)
      return dd ? [{ id: v.id, le: dd.le, devis: { v, dd }, situation: situationDevis(v) }] : []
    }),
  ].sort((a, b) => b.le.localeCompare(a.le))

  // La demande ouverte : en pleine page, avec le retour à la liste (filtres gardés).
  const recherche = params.toString()
  const retour = `${ROUTES.espaceConsultant.demandes}${recherche ? `?${recherche}` : ''}`
  if (id) {
    const ouverte = lignes.find((l) => l.id === id)
    if (!ouverte) return <MessagePage type="404" />
    return (
      <div className="flex flex-col gap-2">
        <BandeauVerification moi={moi} />
        <Button asChild variant="link-muted" className="self-start px-0">
          <Lien to={retour}>
            <ArrowLeft aria-hidden />
            {t('titre')}
          </Lien>
        </Button>
        {ouverte.demande ? <DetailDemande d={ouverte.demande} situation={ouverte.situation} /> : <DetailDevis {...ouverte.devis!} situation={ouverte.situation} />}
      </div>
    )
  }

  const type: TypeDemande = TYPES.find((x) => x === params.get('type')) ?? 'tous'
  const duType = lignes.filter((l) => type === 'tous' || (type === 'devis' ? !!l.devis : !!l.demande))
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'aTraiter'
  const nombre = (f: Filtre) => (f === 'toutes' ? duType.length : duType.filter((l) => SITUATIONS[l.situation].groupe === f).length)
  const liste = duType.filter((l) => filtre === 'toutes' || SITUATIONS[l.situation].groupe === filtre)
  const paginee = pageDe(liste, Number(params.get('page') ?? 1), PAR_PAGE)
  const groupe = (g: Filtre) => lignes.filter((l) => SITUATIONS[l.situation].groupe === g).length
  const decidees = groupe('confirmees') + groupe('closes')
  const chiffres: Chiffre[] = [
    { nom: t('chiffres.nouvelles'), valeur: num(lignes.filter((l) => l.situation === 'nouvelle').length) },
    { nom: t('chiffres.aTraiter'), valeur: num(groupe('aTraiter')) },
    { nom: t('chiffres.attente'), valeur: num(groupe('attente')) },
    { nom: t('chiffres.confirmees'), valeur: num(groupe('confirmees')) },
    { nom: t('chiffres.conversion'), valeur: decidees ? pct(groupe('confirmees') / decidees) : '—' },
  ]
  const suffixe = recherche ? `?${recherche}` : ''
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro titre={t('chiffres.titre')} titreMasque>
        <BandeauChiffres colonnes={5} colonnesMobile={2} chiffres={chiffres} bordure="bas" />
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'aTraiter' ? p.delete('statut') : p.set('statut', f), p.delete('page'), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: nombre(f) }) }))} />
          <FiltreDeroulant label={t('types.aria')} valeur={type} options={TYPES.map((x) => ({ valeur: x, libelle: t(`types.${x}`) }))} surChoix={(x) => setParams((p) => (x === 'tous' ? p.delete('type') : p.set('type', x), p.delete('page'), p))} />
        </div>
      </CartePro>
      {liste.length === 0 ? (
        <CartePro>
          <EmptyState icone={Inbox} titre={t(`vides.${filtre}`)} texte={t('videTexte')} className="border-0 bg-transparent" />
        </CartePro>
      ) : (
        <>
          <ListeBoite label={t('titre')} cartes>
            {paginee.elements.map((l) => (
              <LigneDemande key={l.id} l={l} vers={`${ROUTES.espaceConsultant.demande(l.id)}${suffixe}`} />
            ))}
          </ListeBoite>
          <PaginationListe page={paginee.page} pages={paginee.pages} total={liste.length} parPage={PAR_PAGE} unite={t('unite', { count: liste.length })} onPage={(n) => setParams((p) => (n > 1 ? p.set('page', String(n)) : p.delete('page'), p))} />
        </>
      )}
    </div>
  )
}

/**
 * Une demande dans la liste (rangée le 2026-12-16, « plus simple et propre ») : la photo ou le
 * logo du client, son nom ; l'objet ; le mode et le budget ; l'état en un mot ; quand elle est
 * arrivée. Nouvelle : en gras, avec un point bleu.
 */
function LigneDemande({ l, vers }: { l: Ligne; vers: string }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  const compte = useCollection('comptes').find((c) => c.id === (l.demande?.clientCompteId ?? l.devis?.dd.clientCompteId))
  const type = l.demande?.clientType ?? l.devis!.dd.clientType
  const client = l.demande?.clientNom ?? l.devis!.dd.clientNom
  const mode = l.demande?.mode ?? l.devis!.dd.mode
  const budget = l.demande?.budget ? tc(`consultation.budgets.${l.demande.budget as 'moins50'}`) : l.devis?.dd.budget ? tc(`consultation.budgetsDevis.${l.devis.dd.budget as 'moins200'}`) : undefined
  return (
    <LigneBoite
      large
      vers={vers}
      active={false}
      nonLue={l.situation === 'nouvelle'}
      nonLueLabel={t('nouvelle')}
      image={<LogoEcole src={compte?.avatar || undefined} nom={client} genre={type === 'ecole' ? 'ecole' : type === 'entreprise' ? 'entreprise' : 'personne'} civilite={compte?.civilite} className="size-10 rounded-full text-xs" />}
      nom={client}
      droite={dateRelative(l.le)}
      sujet={l.demande?.objet ?? l.devis!.dd.titre}
      details={[l.devis ? t('devisComparatif', { count: l.devis.dd.expertIds.length }) : tc(`consultation.typesClient.${type}`), tc(`consultation.modesCourts.${mode}`), budget].filter(Boolean).join(' · ')}
      etat={<BadgeSituation s={l.situation} />}
    />
  )
}

/** Le détail d'une demande, à droite : le besoin, ce que le client a choisi, puis la réponse. */
function DetailDemande({ d, situation }: { d: DemandeConsultation; situation: Situation }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const r = useCollection('rendezVous').find((x) => x.id === d.rendezVousId)
  const m = useCollection('missions').find((x) => x.id === d.missionId)
  const [fenetre, setFenetre] = useState<'refuser' | null>(null)
  // Ouverte par le consultant : elle n'est plus « Nouvelle » (« En traitement »).
  useEffect(() => {
    if (d.statut === 'envoyee' && !d.vueLe) void data.update('demandesConsultation', d.id, { vueLe: new Date().toISOString() })
  }, [d.id, d.statut, d.vueLe])
  if (!moi) return null
  // Une mission de plusieurs jours : une période, pas de créneau.
  const mission = d.creneaux.length === 0 && !!d.periode
  const etat: Record<StatutDemande, { ton: 'info' | 'succes' | 'attention'; texte: string }> = {
    envoyee: { ton: 'info', texte: mission && d.periode ? t('detail.aTraiterMission', { client: d.clientNom, du: formaterDate(d.periode.du, 'abregee'), au: formaterDate(d.periode.au, 'abregee') }) : t('detail.aTraiter', { client: d.clientNom }) },
    acceptee: { ton: 'succes', texte: r ? r.montant > 0 ? t('detail.acceptee', { quand: dateEtHeure(r.quand), montant: fcfa(r.montant), statut: tc(`consultation.statutsRdv.${r.statut}`) }) : t('detail.accepteeGratuite', { type: tc(`consultation.typesRdv.${r.type ?? 'echange'}`), quand: dateEtHeure(r.quand), statut: tc(`consultation.statutsRdv.${r.statut}`) }) : t('detail.accepteeSeule') },
    mission: { ton: 'succes', texte: t('detail.mission') },
    refusee: { ton: 'attention', texte: t('detail.refusee', { motif: d.motif ?? '—' }) },
  }
  return (
    <>
      <CartePro titre={d.objet} description={t('detail.sousTitre', { client: d.clientNom, reference: d.reference })} action={<BadgeSituation s={situation} />}>
        <Encadre ton={etat[d.statut].ton}>{etat[d.statut].texte}</Encadre>
        {d.statut === 'envoyee' && (
          <span className="flex flex-wrap gap-2">
            <Button asChild>
              <Lien to={ROUTES.espaceConsultant.proposition(d.id)}>{t('envoyerProposition')}</Lien>
            </Button>
            <Button asChild variant="secondary">
              <Lien to={ROUTES.espaceConsultant.proposerRdv(d.id)}>{t('accepter.bouton')}</Lien>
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
      {fenetre === 'refuser' && <FenetreRefuser d={d} moi={moi} ouverte onFermer={() => setFenetre(null)} />}
    </>
  )
}

/** Une demande de devis comparatif, à droite : ce que le client demande ; le devis s'envoie sur sa page. */
function DetailDevis({ v, dd, situation }: { v: DevisConsultant; dd: DemandeDevis; situation: Situation }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  return (
    <CartePro titre={dd.titre} description={t('detail.sousTitre', { client: dd.clientNom, reference: dd.reference })} action={<BadgeSituation s={situation} />}>
      <p className="text-sm text-muted-foreground">{t('devisComparatifTexte', { count: dd.expertIds.length })}</p>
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
