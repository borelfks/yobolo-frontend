import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { ArrowLeft, CalendarDays, CreditCard, Download, Send } from 'lucide-react'
import { useCollection } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { FaitsRendezVous, FenetreAnnuler, FenetrePayer, FenetreReporter } from '@/modules/consultation/consultants/components/mes/BlocsRendezVous'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { ComparaisonDevis } from '@/modules/consultation/consultants/components/devis/ComparaisonDevis'
import { DetailMission, ListeMissions } from '@/modules/consultation/consultants/components/mes/MissionsClient'
import { ModaleAvis } from '@/modules/ecole/avis/components/ModaleAvis'
import { BadgeDemande, BadgePaiement, BadgeRendezVous } from '@/shared/blocs/BadgesConsultation'
import { AstuceCompte, CarteCompte, EnTeteCompte, LigneCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Fait, LogoEcole } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { MarqueYibolo } from '@/shared/blocs/Marque'
import { RangeePiece } from '@/shared/blocs/RangeePiece'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Compte, DemandeConsultation, DemandeDevis, Expert, Mission, PaiementConsultation, RendezVous } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa } from '@/shared/utils/format'
import { mesConsultationsDe } from '@/shared/utils/rendezVous'
import { dateEtHeure, occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

type Onglet = 'rendez-vous' | 'demandes' | 'missions' | 'paiements'
const ONGLETS: Onglet[] = ['rendez-vous', 'demandes', 'missions', 'paiements']
type FenetreOuverte = { genre: 'payer' | 'reporter' | 'annuler' | 'avis'; r: RendezVous } | null

/**
 * « Mes consultations » d'un client (personne, consultant, école, entreprise) :
 * ses rendez-vous, ses demandes et ses paiements, puis le détail d'un
 * rendez-vous (payer, rejoindre la salle, reporter, annuler, donner son avis)
 * ou d'une demande, et le reçu d'un paiement (à télécharger en PDF). Onglet et
 * élément dans l'adresse (`/mes-consultations/demandes/dem-…`, `/mes-consultations/recu/pay-…`).
 */
export function ConsultationsClient() {
  const { account } = useSession()
  const { tab, id } = useParams({ strict: false }) as { tab?: string; id?: string }
  const rendezVous = useCollection('rendezVous').filter((r) => r.clientCompteId === account?.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.clientCompteId === account?.id)
  const paiements = useCollection('paiementsConsultation').filter((p) => p.clientCompteId === account?.id)
  const missions = useCollection('missions').filter((m) => m.clientCompteId === account?.id)
  const devis = useCollection('demandesDevis').filter((d) => d.clientCompteId === account?.id)
  if (!account) return null
  if (id && tab === 'recu') {
    const p = paiements.find((x) => x.id === id)
    return p ? <RecuPaiement p={p} compte={account} /> : <MessagePage type="404" />
  }
  // Une demande de devis comparatif (pas un onglet : elle est rangée dans « Demandes »).
  if (id && tab === 'devis') {
    const dd = devis.find((x) => x.id === id)
    return dd ? <DetailDevis dd={dd} compte={account} /> : <MessagePage type="404" />
  }
  const onglet: Onglet = ONGLETS.find((o) => o === tab) ?? 'rendez-vous'
  if (id && onglet === 'rendez-vous') {
    const r = rendezVous.find((x) => x.id === id)
    return r ? <DetailRendezVous r={r} compte={account} /> : <MessagePage type="404" />
  }
  if (id && tab === 'missions') {
    const m = missions.find((x) => x.id === id)
    return m ? <DetailMission m={m} compte={account} /> : <MessagePage type="404" />
  }
  if (id && onglet === 'demandes') {
    const d = demandes.find((x) => x.id === id)
    return d ? <DetailDemande d={d} compte={account} /> : <MessagePage type="404" />
  }
  return <Listes onglet={onglet} compte={account} rendezVous={rendezVous} demandes={demandes} missions={missions} devis={devis} />
}

/** Le consultant d'un rendez-vous ou d'une demande (même suspendu ensuite : son nom reste). */
function useExpertDe() {
  const experts = useCollection('experts')
  return (id: string) => experts.find((e) => e.id === id)
}

function Listes({ onglet, compte, rendezVous, demandes, missions, devis }: { onglet: Onglet; compte: Compte; rendezVous: RendezVous[]; demandes: DemandeConsultation[]; missions: Mission[]; devis: DemandeDevis[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const paiements = useCollection('paiementsConsultation').filter((p) => p.clientCompteId === compte.id)
  const nombres = { 'rendez-vous': rendezVous.length, demandes: demandes.length + devis.length, missions: missions.length, paiements: paiements.length }
  const base = mesConsultationsDe(compte)
  return (
    <CarteCompte>
      <EnTeteCompte
        titre={t('titre')}
        texte={t('texte')}
        action={
          <Button asChild size="md">
            <Lien to={ROUTES.consultation}>{t('trouver')}</Lien>
          </Button>
        }
      />
      <PucesCompte titre={t('onglets')} puces={ONGLETS.map((o) => ({ cle: o, vers: o === 'rendez-vous' ? base : mesConsultationsDe(compte, o), libelle: t(`puces.${o}`, { count: nombres[o] }), actif: o === onglet }))} />
      {onglet === 'rendez-vous' && <ListeRendezVous compte={compte} rendezVous={rendezVous} />}
      {onglet === 'demandes' && <ListeDemandes compte={compte} demandes={demandes} devis={devis} />}
      {onglet === 'missions' && <ListeMissions compte={compte} missions={missions} />}
      {onglet === 'paiements' && <ListePaiements paiements={paiements} compte={compte} />}
      <AstuceCompte titre={t('astuce.titre')} texte={t('astuce.texte')} />
    </CarteCompte>
  )
}

function Vide({ icone, titre, texte }: { icone: typeof CalendarDays; titre: string; texte: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  return (
    <EmptyState
      icone={icone}
      titre={titre}
      texte={texte}
      action={
        <Button asChild>
          <Lien to={ROUTES.consultation}>{t('trouver')}</Lien>
        </Button>
      }
      className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
    />
  )
}

function ListeRendezVous({ compte, rendezVous }: { compte: Compte; rendezVous: RendezVous[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const expertDe = useExpertDe()
  const [fenetre, setFenetre] = useState<FenetreOuverte>(null)
  if (rendezVous.length === 0) return <Vide icone={CalendarDays} titre={t('vide.rdv')} texte={t('vide.rdvTexte')} />
  const aVenir = rendezVous.filter(occupe).sort((a, b) => a.quand.localeCompare(b.quand))
  const passes = rendezVous.filter((r) => !occupe(r)).sort((a, b) => b.quand.localeCompare(a.quand))
  return (
    <>
      {[
        { cle: 'aVenir', liste: aVenir },
        { cle: 'passes', liste: passes },
      ].map(
        ({ cle, liste }) =>
          liste.length > 0 && (
            <section key={cle} aria-labelledby={`mes-${cle}`} className="flex flex-col">
              <h2 id={`mes-${cle}`} className="pt-1 pb-2 text-base font-extrabold text-foreground">
                {t(cle as 'aVenir' | 'passes', { count: liste.length })}
              </h2>
              {liste.map((r) => (
                <LigneRendezVous key={r.id} r={r} x={expertDe(r.expertId)} compte={compte} onAction={(genre) => setFenetre({ genre, r })} />
              ))}
            </section>
          ),
      )}
      <Fenetres fenetre={fenetre} onFermer={() => setFenetre(null)} expertDe={expertDe} />
    </>
  )
}

/** Une ligne de rendez-vous : le consultant, le statut, la date ; les actions qui se font d'ici. */
function LigneRendezVous({ r, x, compte, onAction }: { r: RendezVous; x?: Expert; compte: Compte; onAction: (genre: 'payer' | 'avis') => void }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  const { duree } = useTextesService()
  return (
    <LigneCompte
      image={<LogoEcole src={x?.photo || undefined} nom={x?.nom ?? r.titre} className="size-full text-2xl" />}
      badges={
        <>
          <BadgeRendezVous statut={r.statut} />
          <Badge variant="gray">{tc(`consultation.modesCourts.${r.mode}`)}</Badge>
        </>
      }
      titre={r.titre}
      sous={x ? [x.nom, x.titre].filter(Boolean).join(' · ') : undefined}
      details={`${dateEtHeure(r.quand)} · ${duree(r.duree)} · ${fcfa(r.montant)}`}
      actions={
        <>
          <Button asChild variant="secondary" size="md">
            <Lien to={mesConsultationsDe(compte, 'rendez-vous', r.id)}>{t('voir')}</Lien>
          </Button>
          {r.statut === 'aPayer' && (
            <Button size="md" onClick={() => onAction('payer')}>
              {t('payer')}
            </Button>
          )}
          {r.statut === 'confirme' && r.mode === 'enLigne' && (
            <Button asChild size="md">
              <Lien to={ROUTES.salle(r.id)}>{t('salle')}</Lien>
            </Button>
          )}
          {r.statut === 'termine' && !r.avisId && (
            <Button variant="outline" size="md" onClick={() => onAction('avis')}>
              {t('avis')}
            </Button>
          )}
        </>
      }
    />
  )
}

/** Les fenêtres d'un rendez-vous (payer, reporter, annuler, donner son avis). */
function Fenetres({ fenetre, onFermer, expertDe }: { fenetre: FenetreOuverte; onFermer: () => void; expertDe: (id: string) => Expert | undefined }) {
  if (!fenetre) return null
  const { genre, r } = fenetre
  if (genre === 'payer') return <FenetrePayer r={r} ouverte onFermer={onFermer} />
  if (genre === 'reporter') return <FenetreReporter r={r} ouverte onFermer={onFermer} />
  if (genre === 'annuler') return <FenetreAnnuler r={r} par="client" ouverte onFermer={onFermer} />
  return <ModaleAvis genre="consultant" id={r.expertId} nom={expertDe(r.expertId)?.nom ?? r.titre} rendezVous={r} open onClose={onFermer} />
}

function ListeDemandes({ compte, demandes, devis }: { compte: Compte; demandes: DemandeConsultation[]; devis: DemandeDevis[] }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  const expertDe = useExpertDe()
  if (demandes.length + devis.length === 0) return <Vide icone={Send} titre={t('vide.demandes')} texte={t('vide.demandesTexte')} />
  return (
    <div>
      {[...devis]
        .sort((a, b) => b.le.localeCompare(a.le))
        .map((dd) => (
          <LigneCompte
            key={dd.id}
            image={<LogoEcole nom={dd.titre} className="size-full text-2xl" />}
            badges={
              <>
                <Badge variant="violet">{t('devisComparatif')}</Badge>
                <Badge variant={dd.statut === 'choisie' ? 'green' : 'blue'}>{dd.statut === 'choisie' ? t('devisChoisi') : t('devisOuvert')}</Badge>
              </>
            }
            titre={dd.titre}
            sous={t('devisConsultants', { count: dd.expertIds.length })}
            details={`${t('envoyeeLe', { quand: formaterDate(dd.le, 'abregee') })} · ${dd.reference}`}
            actions={
              <Button asChild variant="secondary" size="md">
                <Lien to={mesConsultationsDe(compte, 'devis', dd.id)}>{t('comparerDevis')}</Lien>
              </Button>
            }
          />
        ))}
      {[...demandes]
        .sort((a, b) => b.le.localeCompare(a.le))
        .map((d) => {
          const x = expertDe(d.expertId)
          return (
            <LigneCompte
              key={d.id}
              image={<LogoEcole src={x?.photo || undefined} nom={x?.nom ?? d.objet} className="size-full text-2xl" />}
              badges={
                <>
                  <BadgeDemande statut={d.statut} />
                  <Badge variant="gray">{tc(`consultation.modesCourts.${d.mode}`)}</Badge>
                </>
              }
              titre={d.objet}
              sous={x ? [x.nom, x.titre].filter(Boolean).join(' · ') : undefined}
              details={`${t('envoyeeLe', { quand: formaterDate(d.le, 'abregee') })} · ${d.reference}`}
              actions={
                <>
                  <Button asChild variant="secondary" size="md">
                    <Lien to={mesConsultationsDe(compte, 'demandes', d.id)}>{t('voir')}</Lien>
                  </Button>
                  {d.rendezVousId && (
                    <Button asChild size="md">
                      <Lien to={mesConsultationsDe(compte, 'rendez-vous', d.rendezVousId)}>{t('voirRdv')}</Lien>
                    </Button>
                  )}
                  {d.missionId && (
                    <Button asChild size="md">
                      <Lien to={mesConsultationsDe(compte, 'missions', d.missionId)}>{t('voirMission')}</Lien>
                    </Button>
                  )}
                </>
              }
            />
          )
        })}
    </div>
  )
}

function ListePaiements({ paiements, compte }: { paiements: PaiementConsultation[]; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  const expertDe = useExpertDe()
  if (paiements.length === 0) return <Vide icone={CreditCard} titre={t('vide.paiements')} texte={t('vide.paiementsTexte')} />
  const total = paiements.filter((p) => p.statut === 'paye').reduce((s, p) => s + p.montant, 0)
  return (
    <div className="flex flex-col">
      <p className="pb-2 text-sm text-muted-foreground">{t('total', { montant: fcfa(total) })}</p>
      {[...paiements]
        .sort((a, b) => b.le.localeCompare(a.le))
        .map((p) => (
          <Rangee
            key={p.id}
            debut={<Pastille icone={CreditCard} ton={p.statut === 'paye' ? 'vert' : 'gris'} carree />}
            titre={p.libelle}
            detail={[expertDe(p.expertId)?.nom, formaterDate(p.le, 'abregee'), `${tc(`consultation.moyens.${p.moyen}`)} ${p.compte}`, p.reference].filter(Boolean).join(' · ')}
            fin={
              <span className="flex flex-wrap items-center gap-2">
                <b className="text-sm text-foreground">{fcfa(p.montant)}</b>
                <BadgePaiement statut={p.statut} />
                <Button asChild variant="outline" size="sm">
                  <Lien to={mesConsultationsDe(compte, 'recu', p.id)}>{t('recuCourt')}</Lien>
                </Button>
              </span>
            }
          />
        ))}
    </div>
  )
}

/** Le retour à la liste, en haut d'un détail. */
function Retour({ vers }: { vers: string }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  return (
    <Button asChild variant="link-muted" className="self-start px-0">
      <Lien to={vers}>
        <ArrowLeft aria-hidden />
        {t('retour')}
      </Lien>
    </Button>
  )
}

function DetailRendezVous({ r, compte }: { r: RendezVous; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const x = useExpertDe()(r.expertId)
  const paiement = useCollection('paiementsConsultation').find((p) => p.id === r.paiementId)
  const avis = useCollection('avisConsultants').find((a) => a.id === r.avisId)
  const [maintenant] = useState(() => new Date())
  const [fenetre, setFenetre] = useState<FenetreOuverte>(null)
  const aVenir = occupe(r) && new Date(r.quand) > maintenant
  const nom = x?.nom ?? ''
  const encadre =
    r.statut === 'aPayer'
      ? { ton: 'attention' as const, texte: t('detail.aPayer', { consultant: nom }) }
      : r.statut === 'confirme'
        ? { ton: 'info' as const, texte: r.mode === 'enLigne' ? t('detail.confirmeEnLigne') : t('detail.confirme') }
        : r.statut === 'annule'
          ? { ton: 'attention' as const, texte: r.annulePar === 'consultant' ? t('detail.annuleConsultant', { motif: r.motifAnnulation ?? '—' }) : r.annulePar === 'yibolo' ? t('detail.annuleYibolo', { motif: r.motifAnnulation ?? '—' }) : t('detail.annuleClient') }
          : { ton: 'succes' as const, texte: avis ? t('detail.avisDonne', { note: avis.note }) : t('detail.termine') }
  return (
    <CarteCompte>
      <Retour vers={mesConsultationsDe(compte, 'rendez-vous')} />
      <EnTeteCompte titre={r.titre} texte={x ? t('detail.avec', { consultant: [x.nom, x.titre].filter(Boolean).join(' · ') }) : undefined} action={<BadgeRendezVous statut={r.statut} />} />
      <Encadre ton={encadre.ton}>{encadre.texte}</Encadre>
      <FaitsRendezVous r={r} paiement={paiement} />
      {r.message && <Fait libelle={t('detail.message')} valeur={<span className="font-normal whitespace-pre-line">{r.message}</span>} />}
      <div className="flex flex-wrap gap-2">
        {r.statut === 'aPayer' && <Button onClick={() => setFenetre({ genre: 'payer', r })}>{t('payerMontant', { montant: fcfa(r.montant) })}</Button>}
        {r.statut === 'confirme' && r.mode === 'enLigne' && (
          <Button asChild>
            <Lien to={ROUTES.salle(r.id)}>{t('salle')}</Lien>
          </Button>
        )}
        {r.statut === 'confirme' && aVenir && (
          <Button variant="secondary" onClick={() => setFenetre({ genre: 'reporter', r })}>
            {t('reporter')}
          </Button>
        )}
        {aVenir && (
          <Button variant="destructive" onClick={() => setFenetre({ genre: 'annuler', r })}>
            {t('annuler')}
          </Button>
        )}
        {r.statut === 'termine' && !r.avisId && <Button onClick={() => setFenetre({ genre: 'avis', r })}>{t('avis')}</Button>}
        {r.demandeId && (
          <Button asChild variant="outline">
            <Lien to={mesConsultationsDe(compte, 'demandes', r.demandeId)}>{t('voirDemande')}</Lien>
          </Button>
        )}
        {paiement && (
          <Button asChild variant="outline">
            <Lien to={mesConsultationsDe(compte, 'recu', paiement.id)}>{t('recuCourt')}</Lien>
          </Button>
        )}
        {x && (
          <Button asChild variant="outline">
            <Lien to={ROUTES.consultant(x.id)}>{t('voirConsultant')}</Lien>
          </Button>
        )}
      </div>
      <Fenetres fenetre={fenetre} onFermer={() => setFenetre(null)} expertDe={() => x} />
    </CarteCompte>
  )
}

function DetailDemande({ d, compte }: { d: DemandeConsultation; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  const x = useExpertDe()(d.expertId)
  const service = useCollection('servicesConsultant').find((s) => s.id === d.serviceId)
  const r = useCollection('rendezVous').find((y) => y.id === d.rendezVousId)
  const nom = x?.nom ?? ''
  return (
    <CarteCompte>
      <Retour vers={mesConsultationsDe(compte, 'demandes')} />
      <EnTeteCompte titre={d.objet} texte={x ? t('detail.a', { consultant: [x.nom, x.titre].filter(Boolean).join(' · ') }) : undefined} action={<BadgeDemande statut={d.statut} />} />
      <Encadre ton={d.statut === 'refusee' ? 'attention' : d.statut === 'acceptee' ? 'succes' : 'info'}>
        {d.statut === 'envoyee' ? t('detail.envoyee', { consultant: nom }) : d.statut === 'acceptee' ? t('detail.acceptee', { consultant: nom, quand: r ? dateEtHeure(r.quand) : '—' }) : t('detail.refusee', { consultant: nom, motif: d.motif ?? '—' })}
      </Encadre>
      {r && (
        <Button asChild className="self-start">
          <Lien to={mesConsultationsDe(compte, 'rendez-vous', r.id)}>{r.statut === 'aPayer' ? t('payerMontant', { montant: fcfa(r.montant) }) : t('voirRdv')}</Lien>
        </Button>
      )}
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Fait libelle={t('detail.reference')} valeur={d.reference} />
        <Fait libelle={t('detail.envoyee_le')} valeur={formaterDate(d.le, 'abregee')} />
        <Fait libelle={t('detail.mode')} valeur={tc(`consultation.modes.${d.mode}`)} />
        {d.budget && <Fait libelle={t('detail.budget')} valeur={tc(`consultation.budgets.${d.budget as 'moins50'}`)} />}
        {service && <Fait libelle={t('detail.service')} valeur={service.titre} />}
      </div>
      <Fait libelle={t('detail.besoin')} valeur={<span className="font-normal whitespace-pre-line">{d.besoin}</span>} />
      {d.creneaux.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-extrabold text-foreground">{t('detail.creneaux')}</h2>
          <ul className="flex flex-wrap gap-2">
            {d.creneaux.map((c) => (
              <li key={c}>
                <Badge variant={r?.quand === c ? 'green' : 'outline'}>{dateEtHeure(c)}</Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {d.pieces.length > 0 && (
        <div className="flex flex-col">
          <h2 className="text-base font-extrabold text-foreground">{t('detail.documents')}</h2>
          {d.pieces.map((p) => (
            <RangeePiece key={p.fichierId ?? p.nom} titre={p.nom} fichierId={p.fichierId} />
          ))}
        </div>
      )}
    </CarteCompte>
  )
}

/**
 * Le reçu d'un paiement (paiement simulé) : YIBOLO, la référence, le client,
 * le consultant, la prestation, le rendez-vous, le moyen de paiement, le
 * montant. « Télécharger le reçu (PDF) » l'imprime seul (sans menu ni barre).
 */
function RecuPaiement({ p, compte }: { p: PaiementConsultation; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes.recu' })
  const { t: tc } = useTranslation()
  const x = useExpertDe()(p.expertId)
  const r = useCollection('rendezVous').find((y) => y.id === p.rendezVousId)
  const lignes: [string, string][] = [
    [t('date'), formaterDate(p.le, 'dateHeure')],
    [t('client'), p.clientNom],
    [t('consultant'), x ? [x.nom, x.titre].filter(Boolean).join(' · ') : '—'],
    [t('prestation'), p.libelle],
    ...(r ? ([[t('rendezVous'), `${dateEtHeure(r.quand)} · ${tc(`consultation.modes.${r.mode}`)}`]] as [string, string][]) : []),
    [t('moyen'), `${tc(`consultation.moyens.${p.moyen}`)} · ${p.compte}`],
    [t('statut'), p.statut === 'rembourse' ? t('rembourse', { quand: formaterDate(p.rembourseLe ?? p.le, 'abregee') }) : tc('consultation.statutsPaiement.paye')],
  ]
  return (
    <CarteCompte>
      <div data-imprimer="non" className="flex flex-wrap items-center justify-between gap-2">
        <Retour vers={mesConsultationsDe(compte, 'paiements')} />
        <Button onClick={() => window.print()}>
          <Download aria-hidden />
          {t('telecharger')}
        </Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
        <MarqueYibolo />
        <span className="flex flex-col sm:items-end sm:text-right">
          <h1 className="text-titre-sm font-extrabold text-foreground">{t('titre')}</h1>
          <span className="text-sm font-semibold text-muted-foreground">{p.reference}</span>
        </span>
      </div>
      <dl className="flex flex-col">
        {lignes.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5 border-t border-border py-2.5 text-sm first:border-t-0 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="shrink-0 text-muted-foreground">{k}</dt>
            <dd className="font-semibold break-words text-foreground sm:text-right">{v}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t-2 border-foreground pt-3">
          <dt className="text-base font-extrabold text-foreground">{t('total')}</dt>
          <dd className="text-titre-sm font-extrabold text-foreground">{fcfa(p.montant)}</dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">{t('mention')}</p>
    </CarteCompte>
  )
}

/** Une demande de devis comparatif : ce qui a été demandé, puis les devis à comparer. */
function DetailDevis({ dd, compte }: { dd: DemandeDevis; compte: Compte }) {
  const { t } = useTranslation('consultation', { keyPrefix: 'mes' })
  const { t: tc } = useTranslation()
  return (
    <CarteCompte>
      <Retour vers={mesConsultationsDe(compte, 'demandes')} />
      <EnTeteCompte titre={dd.titre} texte={t('devisDemande', { reference: dd.reference })} action={<Badge variant="violet">{t('devisComparatif')}</Badge>} />
      <p className="text-sm whitespace-pre-line text-foreground [overflow-wrap:anywhere]">{dd.besoin}</p>
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Fait libelle={t('detail.mode')} valeur={tc(`consultation.modes.${dd.mode}`)} />
        <Fait libelle={t('devisDelai')} valeur={tc(`consultation.delaisDevis.${dd.delai as 'semaines4'}`)} />
        {dd.budget && <Fait libelle={t('detail.budget')} valeur={tc(`consultation.budgetsDevis.${dd.budget as 'moins200'}`)} />}
      </div>
      <ComparaisonDevis dd={dd} />
    </CarteCompte>
  )
}
