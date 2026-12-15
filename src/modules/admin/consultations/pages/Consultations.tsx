import { useState } from 'react'
import i18n from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { CelluleContenu, CelluleTexte } from '@/modules/admin/moderation/components/CelluleContenu'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { BadgeDemande, BadgeMission, BadgePaiement, BadgeRendezVous, BadgeSession } from '@/shared/blocs/BadgesConsultation'
import { etatSession, inscritsDe } from '@/shared/utils/formations'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ, Encadre } from '@/shared/blocs/Formulaire'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { PaiementConsultation } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { fcfa, num, pct } from '@/shared/utils/format'
import { rembourserParYibolo } from '@/shared/utils/rendezVous'
import { totalMission } from '@/shared/utils/missions'
import { ecrireStatut } from '@/modules/admin/moderation/moderationEcritures'

export type OngletConsultations = 'rendez-vous' | 'demandes' | 'missions' | 'formations' | 'paiements' | 'avis'

/**
 * Consultations (canevas, page 9) : tout ce qui se passe entre les clients et
 * les consultants : rendez-vous, demandes, missions, sessions de formation, paiements (YIBOLO prélève
 * 10 %), avis (à masquer).
 * L'équipe peut rembourser un paiement (le rendez-vous à venir est annulé ;
 * le client et le consultant sont prévenus ; l'action est notée au journal).
 */
export function Consultations({ onglet }: { onglet: OngletConsultations }) {
  const { t } = useTranslation('admin-consultations')
  const rendezVous = useCollection('rendezVous')
  const demandes = useCollection('demandesConsultation')
  const paiements = useCollection('paiementsConsultation')
  const missions = useCollection('missions')
  const avis = useCollection('avisConsultants')
  const sessions = useCollection('sessionsFormation')
  const segment = (o: OngletConsultations) => (o === 'rendez-vous' ? undefined : o)
  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('fil')}
            </ElementFil>
            <ElementFil to="/admin/consultations/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={
          <OngletsPage>
            {(['rendez-vous', 'demandes', 'missions', 'formations', 'paiements', 'avis'] as const).map((o) => (
              <OngletLien key={o} to="/admin/consultations/{-$onglet}" params={{ onglet: segment(o) }} activeOptions={{ exact: true }}>
                {t(`onglets.${o}`, { count: { 'rendez-vous': rendezVous.length, demandes: demandes.length, missions: missions.length, formations: sessions.length, paiements: paiements.length, avis: avis.length }[o] })}
              </OngletLien>
            ))}
          </OngletsPage>
        }
      />
      {onglet === 'rendez-vous' && <ListeRendezVous />}
      {onglet === 'demandes' && <ListeDemandes />}
      {onglet === 'missions' && <ListeMissions />}
      {onglet === 'formations' && <ListeSessions />}
      {onglet === 'paiements' && <ListePaiements />}
      {onglet === 'avis' && <ListeAvisConsultants />}
    </>
  )
}

/** Le nom d'un consultant, même suspendu ensuite. */
function useNomConsultant() {
  const experts = useCollection('experts')
  return (id: string) => experts.find((e) => e.id === id)?.nom ?? '—'
}

function ListeRendezVous() {
  const { t } = useTranslation('admin-consultations')
  const { t: tc } = useTranslation()
  const nom = useNomConsultant()
  const lignes = useCollection('rendezVous').toSorted((a, b) => b.quand.localeCompare(a.quand))
  return (
    <TableauDonnees
      label={t('rdv.titre')}
      donnees={lignes}
      getId={(r) => r.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('rdv.tuiles.aVenir')} valeur={num(lignes.filter((r) => r.statut === 'confirme').length)} />
          <TuileChiffre nom={t('rdv.tuiles.aPayer')} valeur={num(lignes.filter((r) => r.statut === 'aPayer').length)} />
          <TuileChiffre nom={t('rdv.tuiles.termines')} valeur={num(lignes.filter((r) => r.statut === 'termine').length)} />
          <TuileChiffre nom={t('rdv.tuiles.annules')} valeur={num(lignes.filter((r) => r.statut === 'annule').length)} />
        </Grille>
      }
      recherche={{ placeholder: t('recherche'), texte: (r) => `${r.reference} ${r.titre} ${r.clientNom} ${nom(r.expertId)}` }}
      colonnes={[
        { id: 'rdv', entete: t('colonnes.rdv'), largeur: 'minmax(0, 1.8fr)', cellule: (r) => <CelluleContenu titre={r.titre} sous={`${r.reference} · ${tc(`consultation.modesCourts.${r.mode}`)}`} /> },
        { id: 'client', entete: t('colonnes.client'), largeur: 'minmax(0, 1.3fr)', cellule: (r) => <CelluleContenu titre={r.clientNom} sous={tc(`consultation.typesClient.${r.clientType}`)} /> },
        { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1.1fr)', cellule: (r) => <CelluleTexte>{nom(r.expertId)}</CelluleTexte> },
        { id: 'quand', entete: t('colonnes.quand'), largeur: 'minmax(0, 1fr)', cellule: (r) => <CelluleTexte>{formaterDate(r.quand, 'dateHeure')}</CelluleTexte> },
        { id: 'montant', entete: t('colonnes.montant'), largeur: 'minmax(0, 0.9fr)', cellule: (r) => <CelluleTexte fort>{fcfa(r.montant)}</CelluleTexte> },
        { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (r) => <BadgeRendezVous statut={r.statut} /> },
      ]}
      vide={{ titre: t('rdv.vide') }}
      unite={t('rdv.unite')}
    />
  )
}

/** Les sessions des formations des consultants (demande du 2026-12-15) : la formation, le consultant, la date, les inscrits sur les places, l'état. */
function ListeSessions() {
  const { t } = useTranslation('admin-consultations')
  const { t: tc } = useTranslation()
  const nom = useNomConsultant()
  const services = useCollection('servicesConsultant')
  const inscriptions = useCollection('inscriptionsFormation')
  const [maintenant] = useState(() => new Date())
  const lignes = useCollection('sessionsFormation').toSorted((a, b) => b.quand.localeCompare(a.quand))
  const titre = (serviceId: string) => services.find((s) => s.id === serviceId)?.titre ?? '—'
  const aVenir = lignes.filter((s) => etatSession(s, maintenant) === 'aVenir')
  const inscritsAVenir = aVenir.reduce((n, s) => n + inscritsDe(s, inscriptions).length, 0)
  const placesAVenir = aVenir.reduce((n, s) => n + s.places, 0)
  return (
    <TableauDonnees
      label={t('sessions.titre')}
      donnees={lignes}
      getId={(s) => s.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('sessions.tuiles.aVenir')} valeur={num(aVenir.length)} />
          <TuileChiffre nom={t('sessions.tuiles.inscrits')} valeur={num(inscriptions.filter((i) => i.statut === 'inscrite').length)} />
          <TuileChiffre nom={t('sessions.tuiles.remplissage')} valeur={placesAVenir ? pct(inscritsAVenir / placesAVenir) : '—'} />
          <TuileChiffre nom={t('sessions.tuiles.annulees')} valeur={num(lignes.filter((s) => s.statut === 'annulee').length)} />
        </Grille>
      }
      recherche={{ placeholder: t('recherche'), texte: (s) => `${titre(s.serviceId)} ${nom(s.expertId)} ${s.adresse ?? ''}` }}
      colonnes={[
        { id: 'formation', entete: t('colonnes.formation'), largeur: 'minmax(0, 2fr)', cellule: (s) => <CelluleContenu titre={titre(s.serviceId)} sous={s.mode === 'enLigne' ? tc('consultation.modes.enLigne') : (s.adresse ?? tc('consultation.modes.presentiel'))} /> },
        { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1.1fr)', cellule: (s) => <CelluleTexte>{nom(s.expertId)}</CelluleTexte> },
        { id: 'quand', entete: t('colonnes.quand'), largeur: 'minmax(0, 1fr)', cellule: (s) => <CelluleTexte>{formaterDate(s.quand, 'dateHeure')}</CelluleTexte> },
        { id: 'inscrits', entete: t('colonnes.inscrits'), largeur: 'minmax(0, 0.8fr)', cellule: (s) => <CelluleTexte fort>{`${num(inscritsDe(s, inscriptions).length)} / ${num(s.places)}`}</CelluleTexte> },
        { id: 'prix', entete: t('colonnes.prixPlace'), largeur: 'minmax(0, 0.9fr)', cellule: (s) => <CelluleTexte>{s.prix > 0 ? fcfa(s.prix) : t('sessions.gratuite')}</CelluleTexte> },
        { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (s) => <BadgeSession etat={etatSession(s, maintenant)} /> },
      ]}
      vide={{ titre: t('sessions.vide') }}
      unite={t('sessions.unite')}
    />
  )
}

function ListeDemandes() {
  const { t } = useTranslation('admin-consultations')
  const { t: tc } = useTranslation()
  const nom = useNomConsultant()
  const lignes = useCollection('demandesConsultation').toSorted((a, b) => b.le.localeCompare(a.le))
  const acceptees = lignes.filter((d) => d.statut === 'acceptee').length
  const repondues = acceptees + lignes.filter((d) => d.statut === 'refusee').length
  return (
    <TableauDonnees
      label={t('demandes.titre')}
      donnees={lignes}
      getId={(d) => d.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('demandes.tuiles.envoyees')} valeur={num(lignes.filter((d) => d.statut === 'envoyee').length)} />
          <TuileChiffre nom={t('demandes.tuiles.acceptees')} valeur={num(lignes.filter((d) => d.statut === 'acceptee').length)} />
          <TuileChiffre nom={t('demandes.tuiles.refusees')} valeur={num(lignes.filter((d) => d.statut === 'refusee').length)} />
          <TuileChiffre nom={t('demandes.tuiles.taux')} valeur={repondues ? pct(acceptees / repondues) : '—'} />
        </Grille>
      }
      recherche={{ placeholder: t('recherche'), texte: (d) => `${d.reference} ${d.objet} ${d.clientNom} ${nom(d.expertId)}` }}
      colonnes={[
        { id: 'objet', entete: t('colonnes.objet'), largeur: 'minmax(0, 2fr)', cellule: (d) => <CelluleContenu titre={d.objet} sous={`${d.reference} · ${tc(`consultation.modesCourts.${d.mode}`)}`} /> },
        { id: 'client', entete: t('colonnes.client'), largeur: 'minmax(0, 1.3fr)', cellule: (d) => <CelluleContenu titre={d.clientNom} sous={tc(`consultation.typesClient.${d.clientType}`)} /> },
        { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1.1fr)', cellule: (d) => <CelluleTexte>{nom(d.expertId)}</CelluleTexte> },
        { id: 'le', entete: t('colonnes.envoyeeLe'), largeur: 'minmax(0, 0.9fr)', cellule: (d) => <CelluleTexte>{formaterDate(d.le, 'moyenne')}</CelluleTexte> },
        { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (d) => <span className="flex min-w-0 flex-col items-start gap-1"><BadgeDemande statut={d.statut} />{d.motif && <span className="max-w-full truncate text-xs text-muted-foreground" title={d.motif}>{d.motif}</span>}</span> },
      ]}
      vide={{ titre: t('demandes.vide') }}
      unite={t('demandes.unite')}
    />
  )
}

function ListePaiements() {
  const { t } = useTranslation('admin-consultations')
  const { t: tc } = useTranslation()
  const nom = useNomConsultant()
  const lignes = useCollection('paiementsConsultation').toSorted((a, b) => b.le.localeCompare(a.le))
  const [aRembourser, setARembourser] = useState<PaiementConsultation | null>(null)
  const payes = lignes.filter((p) => p.statut === 'paye')
  return (
    <>
      <TableauDonnees
        label={t('paiements.titre')}
        donnees={lignes}
        getId={(p) => p.id}
        tuiles={
          <Grille colonnes="quatre">
            <TuileChiffre nom={t('paiements.tuiles.encaisse')} valeur={fcfa(payes.reduce((s, p) => s + p.montant, 0))} />
            <TuileChiffre nom={t('paiements.tuiles.commission')} valeur={fcfa(payes.reduce((s, p) => s + p.commission, 0))} />
            <TuileChiffre nom={t('paiements.tuiles.consultants')} valeur={fcfa(payes.reduce((s, p) => s + p.montant - p.commission, 0))} />
            <TuileChiffre nom={t('paiements.tuiles.rembourses')} valeur={num(lignes.length - payes.length)} />
          </Grille>
        }
        recherche={{ placeholder: t('recherche'), texte: (p) => `${p.reference} ${p.libelle} ${p.clientNom} ${nom(p.expertId)}` }}
        colonnes={[
          { id: 'paiement', entete: t('colonnes.paiement'), largeur: 'minmax(0, 1.8fr)', cellule: (p) => <CelluleContenu titre={p.libelle} sous={`${p.reference} · ${formaterDate(p.le, 'moyenne')}`} /> },
          { id: 'client', entete: t('colonnes.client'), largeur: 'minmax(0, 1.2fr)', cellule: (p) => <CelluleContenu titre={p.clientNom} sous={`${tc(`consultation.moyens.${p.moyen}`)} ${p.compte}`} /> },
          { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1fr)', cellule: (p) => <CelluleTexte>{nom(p.expertId)}</CelluleTexte> },
          { id: 'montant', entete: t('colonnes.montant'), largeur: 'minmax(0, 1fr)', cellule: (p) => <CelluleContenu titre={fcfa(p.montant)} sous={t('paiements.commission', { montant: fcfa(p.commission) })} /> },
          { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (p) => <BadgePaiement statut={p.statut} /> },
        ]}
        actions={(p) =>
          p.statut === 'paye' ? (
            <Button variant="outline" size="sm" className="text-meta" onClick={() => setARembourser(p)}>
              {t('paiements.rembourser')}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">{p.rembourseLe ? formaterDate(p.rembourseLe, 'moyenne') : ''}</span>
          )
        }
        largeurActions="130px"
        vide={{ titre: t('paiements.vide') }}
        unite={t('paiements.unite')}
      />
      {aRembourser && <FenetreRembourser p={aRembourser} onFermer={() => setARembourser(null)} />}
    </>
  )
}

/** Rembourser un paiement, avec un motif transmis au client et au consultant. */
function FenetreRembourser({ p, onFermer }: { p: PaiementConsultation; onFermer: () => void }) {
  const { t } = useTranslation('admin-consultations', { keyPrefix: 'paiements.fenetre' })
  const { t: tc } = useTranslation()
  const moi = useAdministrateur()
  const [motif, setMotif] = useState('')
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const erreur = essai && motif.trim().length < 5 ? t('erreur') : undefined
  const envoyer = async () => {
    setEssai(true)
    if (motif.trim().length < 5) return
    setEnvoi(true)
    try {
      await rembourserParYibolo(p, motif)
      const fr = i18n.getFixedT('fr', 'admin-consultations', 'paiements.journal')
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: fr('action'), objet: fr('objet', { reference: p.reference, client: p.clientNom, montant: fcfa(p.montant) }), ton: 'amber' })
      toast.success(t('fait'))
      onFermer()
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={`${p.reference} · ${p.libelle}`}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button variant="destructive-solid" loading={envoi} onClick={() => void envoyer()}>
            {t('valider', { montant: fcfa(p.montant) })}
          </Button>
        </>
      }
    >
      <Encadre ton="attention">{t('texte', { client: p.clientNom, montant: fcfa(p.montant) })}</Encadre>
      <Champ id="remb-motif" label={t('motif')} requis aide={t('aide')} erreur={erreur}>
        <Textarea id="remb-motif" rows={3} maxLength={300} value={motif} onChange={(e) => setMotif(e.target.value)} aria-invalid={!!erreur || undefined} />
      </Champ>
    </Fenetre>
  )
}

function ListeMissions() {
  const { t } = useTranslation('admin-consultations')
  const nom = useNomConsultant()
  const lignes = useCollection('missions').toSorted((a, b) => b.le.localeCompare(a.le))
  return (
    <TableauDonnees
      label={t('missions.titre')}
      donnees={lignes}
      getId={(m) => m.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('missions.tuiles.propositions')} valeur={num(lignes.filter((m) => m.statut === 'proposee' || m.statut === 'modification').length)} />
          <TuileChiffre nom={t('missions.tuiles.enCours')} valeur={num(lignes.filter((m) => m.statut === 'enCours' || m.statut === 'aConfirmer').length)} />
          <TuileChiffre nom={t('missions.tuiles.terminees')} valeur={num(lignes.filter((m) => m.statut === 'terminee').length)} />
          <TuileChiffre nom={t('missions.tuiles.montant')} valeur={fcfa(lignes.filter((m) => m.statut !== 'refusee').reduce((n, m) => n + totalMission(m), 0))} />
        </Grille>
      }
      recherche={{ placeholder: t('recherche'), texte: (m) => `${m.reference} ${m.titre} ${m.clientNom} ${nom(m.expertId)}` }}
      colonnes={[
        { id: 'mission', entete: t('colonnes.mission'), largeur: 'minmax(0, 2fr)', cellule: (m) => <CelluleContenu titre={m.titre} sous={`${m.reference} · ${formaterDate(m.le, 'moyenne')}`} /> },
        { id: 'client', entete: t('colonnes.client'), largeur: 'minmax(0, 1.3fr)', cellule: (m) => <CelluleTexte>{m.clientNom}</CelluleTexte> },
        { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1fr)', cellule: (m) => <CelluleTexte>{nom(m.expertId)}</CelluleTexte> },
        { id: 'montant', entete: t('colonnes.montant'), largeur: 'minmax(0, 0.9fr)', cellule: (m) => <CelluleContenu titre={fcfa(totalMission(m))} sous={t('missions.etapes', { n: m.etapes.filter((e) => e.paiementId).length, total: m.etapes.length })} /> },
        { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.9fr)', cellule: (m) => <BadgeMission statut={m.statut} /> },
      ]}
      vide={{ titre: t('missions.vide') }}
      unite={t('missions.unite')}
    />
  )
}

/** Les avis des clients sur les consultants : l'équipe peut en masquer un (il disparaît de la page du consultant). */
function ListeAvisConsultants() {
  const { t } = useTranslation('admin-consultations')
  const { t: tc } = useTranslation()
  const nom = useNomConsultant()
  const moi = useAdministrateur()
  const lignes = useCollection('avisConsultants').toSorted((a, b) => b.le.localeCompare(a.le))
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  const masque = (id: string) => masques.has(`avisConsultants:${id}`)
  const basculer = async (id: string, auteur: string, masquer: boolean) => {
    try {
      await ecrireStatut({ table: 'avisConsultants', id }, masquer, masquer ? t('avis.motif') : '', moi?.nom ?? '')
      const fr = i18n.getFixedT('fr', 'admin-consultations', 'avis.journal')
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: masquer ? fr('masque') : fr('retabli'), objet: fr('objet', { auteur }), ton: masquer ? 'gray' : 'green' })
      toast.success(masquer ? t('avis.masque') : t('avis.retabli'))
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    }
  }
  const etoiles = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
  return (
    <TableauDonnees
      label={t('avis.titre')}
      donnees={lignes}
      getId={(a) => a.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('avis.tuiles.total')} valeur={num(lignes.length)} />
          <TuileChiffre nom={t('avis.tuiles.moyenne')} valeur={lignes.length ? `${num(Math.round((lignes.reduce((n, a) => n + a.note, 0) / lignes.length) * 10) / 10)} / 5` : '—'} />
          <TuileChiffre nom={t('avis.tuiles.visibles')} valeur={num(lignes.filter((a) => !masque(a.id)).length)} />
          <TuileChiffre nom={t('avis.tuiles.masques')} valeur={num(lignes.filter((a) => masque(a.id)).length)} />
        </Grille>
      }
      recherche={{ placeholder: t('recherche'), texte: (a) => `${a.nom} ${a.texte} ${nom(a.expertId)}` }}
      colonnes={[
        { id: 'avis', entete: t('colonnes.avis'), largeur: 'minmax(0, 2.2fr)', cellule: (a) => <CelluleContenu titre={`${etoiles(a.note)} · ${a.nom}`} sous={<span className="block whitespace-normal [overflow-wrap:anywhere]">{a.texte}</span>} /> },
        { id: 'consultant', entete: t('colonnes.consultant'), largeur: 'minmax(0, 1fr)', cellule: (a) => <CelluleTexte>{nom(a.expertId)}</CelluleTexte> },
        { id: 'le', entete: t('colonnes.quand'), largeur: 'minmax(0, 0.8fr)', cellule: (a) => <CelluleTexte>{formaterDate(a.le, 'moyenne')}</CelluleTexte> },
        { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.7fr)', cellule: (a) => (masque(a.id) ? <Badge variant="red">{t('avis.etats.masque')}</Badge> : <Badge variant="green">{t('avis.etats.visible')}</Badge>) },
      ]}
      actions={(a) => (
        <Button size="sm" variant={masque(a.id) ? 'secondary' : 'outline'} className="text-meta" onClick={() => void basculer(a.id, a.nom, !masque(a.id))}>
          {masque(a.id) ? t('avis.retablir') : t('avis.masquer')}
        </Button>
      )}
      largeurActions="110px"
      vide={{ titre: t('avis.vide') }}
      unite={t('avis.unite')}
    />
  )
}
