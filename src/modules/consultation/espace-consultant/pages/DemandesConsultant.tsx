import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { Inbox } from 'lucide-react'
import { useCollection } from '@/data'
import { FaitsDemande } from '@/modules/consultation/consultants/components/FaitsDemande'
import { FenetreAccepter, FenetreRefuser } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { RangeePuces } from '@/modules/ecole/etablissements/components/Bases'
import { BadgeDemande } from '@/shared/blocs/BadgesConsultation'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fait } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DemandeConsultation, StatutDemande } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { dateEtHeure } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const FILTRES = ['envoyee', 'acceptee', 'refusee', 'toutes'] as const
type Filtre = (typeof FILTRES)[number]
/** Une ligne de la liste : une demande de consultation ou une demande de devis comparatif. */
type Ligne = { id: string; vers: string; filtre: Filtre; badges: ReactNode; titre: string; sous: string; le: string }

/**
 * « Demandes de prestations » (canevas, page 6) : les demandes de
 * consultation et de devis comparatif reçues (à traiter d'abord), puis le
 * détail d'une demande : accepter un créneau (le client paie pour confirmer),
 * proposer une mission, ou refuser avec un motif.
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
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const { id } = useParams({ strict: false }) as { id?: string }
  const demandes = useCollection('demandesConsultation')
    .filter((d) => d.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const devis = useCollection('devisConsultant').filter((d) => d.expertId === moi?.id)
  const demandesDevis = useCollection('demandesDevis')
  const [params, setParams] = useParametresRecherche()
  if (!moi) return <MessagePage type="404" />
  if (id) {
    const d = demandes.find((x) => x.id === id)
    return d ? <DetailDemande d={d} /> : <MessagePage type="404" />
  }
  const filtre: Filtre = FILTRES.find((f) => f === params.get('statut')) ?? 'envoyee'
  // Les demandes de consultation et les demandes de devis comparatif, dans une seule liste.
  const lignes: Ligne[] = [
    ...demandes.map((d) => ({
      id: d.id,
      vers: ROUTES.espaceConsultant.demande(d.id),
      filtre: (d.statut === 'mission' ? 'acceptee' : d.statut) as Filtre,
      badges: (
        <>
          <BadgeDemande statut={d.statut} />
          {d.genre === 'devis' && <Badge variant="violet">{tc('consultation.genresDemande.devis')}</Badge>}
          {d.paiementId && <Badge variant="green">{t('payee')}</Badge>}
          <Badge variant="gray">{tc(`consultation.typesClient.${d.clientType}`)}</Badge>
          <Badge variant="gray">{tc(`consultation.modesCourts.${d.mode}`)}</Badge>
        </>
      ),
      titre: d.objet,
      sous: [d.clientNom, t('recue', { quand: dateRelative(d.le) }), d.budget && tc(`consultation.budgets.${d.budget as 'moins50'}`)].filter(Boolean).join(' · '),
      le: d.le,
    })),
    ...devis.flatMap((v) => {
      const dd = demandesDevis.find((x) => x.id === v.demandeDevisId)
      if (!dd) return []
      return [
        {
          id: v.id,
          vers: ROUTES.espaceConsultant.devis(dd.id),
          filtre: (v.statut === 'aEnvoyer' ? 'envoyee' : v.statut === 'envoye' || v.statut === 'retenu' ? 'acceptee' : 'refusee') as Filtre,
          badges: (
            <>
              <Badge variant="violet">{t('devisComparatif', { count: dd.expertIds.length })}</Badge>
              <Badge variant={v.statut === 'aEnvoyer' ? 'amber' : v.statut === 'retenu' ? 'green' : v.statut === 'envoye' ? 'blue' : 'gray'}>{tc(`consultation.statutsDevis.${v.statut}`)}</Badge>
            </>
          ),
          titre: dd.titre,
          sous: [dd.clientNom, t('recue', { quand: dateRelative(dd.le) }), dd.budget && tc(`consultation.budgetsDevis.${dd.budget as 'moins200'}`)].filter(Boolean).join(' · '),
          le: dd.le,
        },
      ]
    }),
  ].sort((a, b) => b.le.localeCompare(a.le))
  const nombre = (f: Filtre) => (f === 'toutes' ? lignes.length : lignes.filter((l) => l.filtre === f).length)
  const liste = lignes.filter((l) => filtre === 'toutes' || l.filtre === filtre)
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro>
        <RangeePuces ariaLabel={t('filtreAria')} valeur={filtre} onChange={(f) => setParams((p) => (f === 'envoyee' ? p.delete('statut') : p.set('statut', f), p))} options={FILTRES.map((f) => ({ valeur: f, libelle: t(`filtres.${f}`, { n: nombre(f) }) }))} />
        {liste.length === 0 ? (
          <EmptyState icone={Inbox} titre={filtre === 'envoyee' ? t('videATraiter') : t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <ul>
            {liste.map((l) => (
              <li key={l.id} className="border-t border-border">
                <Lien to={l.vers} className="flex flex-wrap items-center gap-3 py-3.5 hover:bg-row-hover sm:flex-nowrap">
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-1.5">{l.badges}</span>
                    <b className="text-base break-words text-foreground">{l.titre}</b>
                    <span className="text-meta text-muted-foreground">{l.sous}</span>
                  </span>
                  <span className="text-sm font-bold text-primary">{t('voir')}</span>
                </Lien>
              </li>
            ))}
          </ul>
        )}
      </CartePro>
    </div>
  )
}

function DetailDemande({ d }: { d: DemandeConsultation }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'demandes' })
  const { t: tc } = useTranslation()
  const moi = useMoiConsultant()
  const r = useCollection('rendezVous').find((x) => x.id === d.rendezVousId)
  const paiement = useCollection('paiementsConsultation').find((p) => p.id === d.paiementId)
  const [fenetre, setFenetre] = useState<'accepter' | 'refuser' | null>(null)
  if (!moi) return null
  const devis = d.genre === 'devis'
  const etat: Record<StatutDemande, { ton: 'info' | 'succes' | 'attention'; texte: string }> = {
    envoyee: { ton: 'info', texte: devis ? t('detail.aTraiterDevis', { client: d.clientNom }) : paiement ? t('detail.aTraiterPayee', { client: d.clientNom, montant: fcfa(paiement.montant) }) : t('detail.aTraiter', { client: d.clientNom }) },
    acceptee: { ton: 'succes', texte: r ? t('detail.acceptee', { quand: dateEtHeure(r.quand), montant: fcfa(r.montant), statut: tc(`consultation.statutsRdv.${r.statut}`) }) : t('detail.accepteeSeule') },
    mission: { ton: 'succes', texte: t('detail.mission') },
    refusee: { ton: 'attention', texte: t('detail.refusee', { motif: d.motif ?? '—' }) + (paiement ? ` ${t('detail.rembourse')}` : '') },
  }
  return (
    <div className="flex flex-col gap-2">
      <EnteteEspace
        titre={d.objet}
        sousTitre={t('detail.sousTitre', { client: d.clientNom, reference: d.reference })}
        miettes={[{ label: t('titre'), to: ROUTES.espaceConsultant.demandes }, { label: d.reference }]}
        actions={
          d.statut === 'envoyee' && (
            <span className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => setFenetre('refuser')}>
                {t('refuser.bouton')}
              </Button>
              {/* Un devis se répond par une proposition (le devis) ; une demande payée, par un créneau. */}
              {devis ? (
                <Button asChild>
                  <Lien to={ROUTES.espaceConsultant.proposition(d.id)}>{t('envoyerDevis')}</Lien>
                </Button>
              ) : (
                <>
                  {!paiement && (
                    <Button asChild variant="secondary">
                      <Lien to={ROUTES.espaceConsultant.proposition(d.id)}>{t('proposerMission')}</Lien>
                    </Button>
                  )}
                  <Button onClick={() => setFenetre('accepter')}>{t('accepter.bouton')}</Button>
                </>
              )}
            </span>
          )
        }
      />
      <CartePro titre={t('detail.besoin')} action={<BadgeDemande statut={d.statut} />}>
        <Encadre ton={etat[d.statut].ton}>{etat[d.statut].texte}</Encadre>
        {d.missionId && (
          <Button asChild variant="secondary" className="self-start">
            <Lien to={ROUTES.espaceConsultant.mission(d.missionId)}>{t('detail.voirMission')}</Lien>
          </Button>
        )}
        {r && (
          <Button asChild variant="secondary" className="self-start">
            <Lien to={ROUTES.espaceConsultant.rendezVous(r.id)}>{t('detail.voirRdv')}</Lien>
          </Button>
        )}
        <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{d.besoin}</p>
        <FaitsDemande d={d} className="lg:grid-cols-3">
          <Fait libelle={t('detail.client')} valeur={`${d.clientNom} · ${tc(`consultation.typesClient.${d.clientType}`)}`} />
          <Fait libelle={t('detail.recue')} valeur={formaterDate(d.le, 'dateHeure')} />
        </FaitsDemande>
      </CartePro>
      {!devis && (
      <CartePro titre={t('detail.creneaux')}>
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
      </CartePro>
      )}
      {d.pieces.length > 0 && (
        <CartePro titre={t('detail.documents', { count: d.pieces.length })}>
          <div>
            {d.pieces.map((p) => (
              <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
            ))}
          </div>
        </CartePro>
      )}
      {fenetre === 'accepter' && <FenetreAccepter d={d} moi={moi} ouverte onFermer={() => setFenetre(null)} />}
      {fenetre === 'refuser' && <FenetreRefuser d={d} moi={moi} ouverte onFermer={() => setFenetre(null)} />}
    </div>
  )
}
