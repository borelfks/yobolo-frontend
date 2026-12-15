import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isSameMonth, parseISO } from 'date-fns'
import { BadgeCheck, Briefcase, CalendarClock, CircleCheckBig, Eye, FileCheck2, FilePen, FileWarning, Inbox, MessagesSquare, Package, Plus, Presentation, Video, Wallet } from 'lucide-react'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { sessionsDansAgenda, type ElementAgenda } from '@/modules/consultation/espace-consultant/espaceAgenda'
import { formaterDate } from '@/shared/utils/dates'
import { peutRejoindreSession } from '@/shared/utils/formations'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { BadgeMission } from '@/shared/blocs/BadgesConsultation'
import { Rangee } from '@/shared/blocs/Rangees'
import { ActionsRapides, CarteAFaire, CarteCompletude, type Tache } from '@/shared/blocs/BlocsTableau'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { fcfa, num } from '@/shared/utils/format'
import { gainsDe, peutTerminer } from '@/shared/utils/missions'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Le tableau de bord du consultant (canevas, page 5) : sa vérification, ses
 * chiffres (rendez-vous à venir, demandes à traiter, encaissé net, note de ses
 * clients), « À faire » (demandes, devis, missions, une session en ligne à
 * rejoindre aujourd'hui, vérifications), les prochains rendez-vous et sessions de formation, ses missions en cours, la complétude de son profil et
 * les actions rapides. Les vues de sa page sont dans Statistiques.
 */
export function TableauConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={3} colonne />}>
      <Tableau />
    </ChargementDonnees>
  )
}

function Tableau() {
  const { t } = useTranslation('consultant', { keyPrefix: 'tableau' })
  const moi = useMoiConsultant()
  const services = useVisibles('servicesConsultant').filter((s) => s.expertId === moi?.id)
  const expertises = useCollection('expertisesConsultant').filter((e) => e.expertId === moi?.id)
  const experiences = useCollection('experiencesConsultant').filter((e) => e.expertId === moi?.id)
  const documents = useCollection('documentsConsultant').filter((d) => d.expertId === moi?.id)
  const dispo = useCollection('disponibilitesConsultant').find((d) => d.id === moi?.id)
  const avis = useVisibles('avisConsultants').filter((a) => a.expertId === moi?.id)
  const demandes = useCollection('demandesConsultation').filter((d) => d.expertId === moi?.id && d.statut === 'envoyee')
  const aVenir = useCollection('rendezVous')
    .filter((r) => r.expertId === moi?.id && occupe(r))
    .toSorted((a, b) => a.quand.localeCompare(b.quand))
  const devis = useCollection('devisConsultant').filter((d) => d.expertId === moi?.id && d.statut === 'aEnvoyer')
  const missions = useCollection('missions')
    .filter((m) => m.expertId === moi?.id)
    .toSorted((a, b) => b.le.localeCompare(a.le))
  const paiements = useCollection('paiementsConsultation').filter((p) => p.expertId === moi?.id)
  const retraits = useCollection('retraits').filter((r) => r.expertId === moi?.id)
  const sessions = useCollection('sessionsFormation').filter((s) => s.expertId === moi?.id)
  const inscriptions = useCollection('inscriptionsFormation')
  const tousServices = useCollection('servicesConsultant').filter((s) => s.expertId === moi?.id)
  // Le mois en cours, fixé à l'ouverture de la page.
  const [maintenant] = useState(() => new Date())
  if (!moi) return <MessagePage type="404" />

  const enLigne = services.filter((s) => s.actif)
  const verifiees = expertises.filter((e) => e.statut === 'Validée')
  const enAttente = expertises.filter((e) => e.statut === 'En attente')
  const refusees = expertises.filter((e) => e.statut === 'Refusée')
  const docsEnAttente = documents.filter((d) => d.statut === 'En attente')
  const note = avis.length ? avis.reduce((s, a) => s + a.note, 0) / avis.length : 0
  const prenom = moi.nom.split(/\s+/)[0] ?? moi.nom
  const gains = gainsDe(paiements, retraits)
  const ceMois = gainsDe(paiements.filter((p) => isSameMonth(parseISO(p.le), maintenant)), []).net
  const enCours = missions.filter((m) => m.statut === 'enCours' || m.statut === 'aConfirmer')
  const aRevoir = missions.filter((m) => m.statut === 'modification')
  const aTerminer = missions.filter((m) => m.statut === 'enCours' && peutTerminer(m))
  const ajustements = missions.filter((m) => m.statut === 'enCours' && m.livres.some((l) => l.statut === 'ajustement'))
  const attenteClient = missions.filter((m) => m.statut === 'proposee')
  // Ses prochains rendez-vous et ses sessions de formation à venir, dans l'ordre.
  const prochains: ElementAgenda[] = [...aVenir, ...sessionsDansAgenda(sessions, tousServices, inscriptions, maintenant).filter((x) => x.statut === 'confirme')].toSorted((a, b) => a.quand.localeCompare(b.quand))
  const aRejoindre = sessions.filter((s) => peutRejoindreSession(s, maintenant))

  const chiffres: Chiffre[] = [
    { nom: t('chiffres.aVenir'), valeur: num(aVenir.length), to: ROUTES.espaceConsultant.agenda() },
    { nom: t('chiffres.demandes'), valeur: num(demandes.length + devis.length), to: ROUTES.espaceConsultant.demandes },
    { nom: t('chiffres.encaisse'), valeur: fcfa(gains.net), detail: ceMois ? t('chiffres.ceMois', { montant: fcfa(ceMois) }) : undefined, to: ROUTES.espaceConsultant.revenus },
    { nom: t('chiffres.note'), valeur: avis.length ? `★ ${num(Math.round(note * 10) / 10)}` : '—', detail: avis.length ? t('chiffres.avis', { count: avis.length }) : t('chiffres.sansAvis') },
  ]

  const taches: Tache[] = []
  if (demandes.length) taches.push({ id: 'demandes', icone: Inbox, ton: 'bleu', titre: t('aFaire.demandes', { count: demandes.length }), texte: t('aFaire.demandesTexte'), action: t('aFaire.repondre'), to: ROUTES.espaceConsultant.demandes, principale: true })
  if (devis.length) taches.push({ id: 'devis', icone: Inbox, ton: 'bleu', titre: t('aFaire.devis', { count: devis.length }), texte: t('aFaire.devisTexte'), action: t('aFaire.repondre'), to: devis.length === 1 ? ROUTES.espaceConsultant.devis(devis[0].demandeDevisId) : ROUTES.espaceConsultant.demandes, principale: true })
  if (aRevoir.length) taches.push({ id: 'revoir', icone: FilePen, ton: 'orange', titre: t('aFaire.modification', { count: aRevoir.length }), texte: t('aFaire.modificationTexte'), action: t('aFaire.voir'), to: aRevoir.length === 1 ? ROUTES.espaceConsultant.mission(aRevoir[0].id) : ROUTES.espaceConsultant.demandesEn('propositions'), principale: true })
  if (ajustements.length) taches.push({ id: 'ajustements', icone: FileWarning, ton: 'orange', titre: t('aFaire.ajustement', { count: ajustements.length }), texte: t('aFaire.ajustementTexte'), action: t('aFaire.voir'), to: ajustements.length === 1 ? ROUTES.espaceConsultant.mission(ajustements[0].id) : ROUTES.espaceConsultant.demandesEn('confirmees'), principale: true })
  if (aTerminer.length) taches.push({ id: 'terminer', icone: CircleCheckBig, ton: 'vert', titre: t('aFaire.terminer', { count: aTerminer.length }), texte: t('aFaire.terminerTexte'), action: t('aFaire.voir'), to: aTerminer.length === 1 ? ROUTES.espaceConsultant.mission(aTerminer[0].id) : ROUTES.espaceConsultant.demandesEn('confirmees') })
  if (attenteClient.length) taches.push({ id: 'attente', icone: Briefcase, ton: 'gris', titre: t('aFaire.attente', { count: attenteClient.length }), texte: attenteClient.map((m) => m.clientNom).join(', '), action: t('aFaire.voir'), to: attenteClient.length === 1 ? ROUTES.espaceConsultant.mission(attenteClient[0].id) : ROUTES.espaceConsultant.demandesEn('propositions') })
  for (const s of aRejoindre) taches.push({ id: `session-${s.id}`, icone: Video, ton: 'vert', titre: t('aFaire.session'), texte: t('aFaire.sessionTexte', { titre: tousServices.find((x) => x.id === s.serviceId)?.titre ?? '', heure: formaterDate(s.quand, 'heure') }), action: t('aFaire.rejoindre'), to: ROUTES.espaceConsultant.sessions(s.serviceId, s.id), principale: true })
  if (refusees.length) taches.push({ id: 'refusees', icone: FileWarning, ton: 'rouge', titre: t('aFaire.refusee', { count: refusees.length }), texte: t('aFaire.refuseeTexte'), action: t('aFaire.voir'), to: ROUTES.espaceConsultant.profil('expertises'), principale: true })
  if (services.length === 0) taches.push({ id: 'service', icone: MessagesSquare, ton: 'bleu', titre: t('aFaire.service'), texte: t('aFaire.serviceTexte'), action: t('aFaire.creer'), to: ROUTES.espaceConsultant.nouveauService(), principale: true })
  if (!dispo) taches.push({ id: 'dispo', icone: CalendarClock, ton: 'bleu', titre: t('aFaire.disponibilites'), texte: t('aFaire.disponibilitesTexte'), action: t('aFaire.indiquer'), to: ROUTES.espaceConsultant.disponibilites })
  if (enAttente.length) taches.push({ id: 'expertises', icone: BadgeCheck, ton: 'violet', titre: t('aFaire.expertise', { count: enAttente.length }), texte: t('aFaire.expertiseTexte'), action: t('aFaire.voir'), to: ROUTES.espaceConsultant.profil('expertises') })
  if (docsEnAttente.length) taches.push({ id: 'documents', icone: FileCheck2, ton: 'violet', titre: t('aFaire.document', { count: docsEnAttente.length }), texte: t('aFaire.documentTexte'), action: t('aFaire.voir'), to: ROUTES.espaceConsultant.profil('documents') })

  const etapes = [
    { id: 'photo', faite: !!moi.photo, vers: ROUTES.espaceConsultant.profil() },
    { id: 'apropos', faite: !!moi.apropos, vers: ROUTES.espaceConsultant.profil() },
    { id: 'expertise', faite: verifiees.length > 0, vers: ROUTES.espaceConsultant.nouvelleExpertise },
    { id: 'experience', faite: experiences.length > 0, vers: ROUTES.espaceConsultant.profil('experiences') },
    { id: 'service', faite: enLigne.length > 0, vers: ROUTES.espaceConsultant.nouveauService() },
    { id: 'disponibilites', faite: !!dispo, vers: ROUTES.espaceConsultant.disponibilites },
  ] as const
  const restantes = etapes.filter((e) => !e.faite)
  const prochaine = restantes[0]

  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-6">
      <div className="flex min-w-0 flex-col gap-2">
        <BandeauVerification moi={moi} />
        <CartePro>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
              <h1 className="text-titre-sm font-extrabold tracking-[-0.01em] text-foreground lg:text-2xl">{t('titre', { prenom })}</h1>
              <p className="text-sm text-muted-foreground">{t('sousTitre')}</p>
            </div>
            <Button asChild variant="secondary" className="max-lg:w-full">
              <Lien to={ROUTES.consultant(moi.id)}>
                <Eye aria-hidden /> {t('voirPage')}
              </Lien>
            </Button>
          </div>
          <BandeauChiffres colonnes={4} colonnesMobile={2} chiffres={chiffres} />
        </CartePro>
        <CarteAFaire taches={taches} />
        <CartePro
          titre={t('rdv.titre')}
          action={
            <Button asChild variant="link" size="sm" className="px-0">
              <Lien to={ROUTES.espaceConsultant.agenda()}>{t('rdv.voir')}</Lien>
            </Button>
          }
        >
          {prochains.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('rdv.vide')}</p>
          ) : (
            <ul>
              {prochains.slice(0, 4).map((r) => (
                <LigneRdv key={r.id} r={r} avecJour />
              ))}
            </ul>
          )}
        </CartePro>
        <CartePro
          titre={t('missions.titre')}
          action={
            <Button asChild variant="link" size="sm" className="px-0">
              <Lien to={ROUTES.espaceConsultant.demandesEn('confirmees')}>{t('missions.voir')}</Lien>
            </Button>
          }
        >
          {enCours.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('missions.vide')}</p>
          ) : (
            <div>
              {enCours.slice(0, 3).map((m) => (
                <Lien key={m.id} to={ROUTES.espaceConsultant.mission(m.id)} className="block border-t border-border first:border-t-0 hover:bg-row-hover">
                  <Rangee
                    className="border-t-0"
                    titre={m.titre}
                    detail={t('missions.detail', { client: m.clientNom, n: m.etapes.filter((e) => e.paiementId).length, total: m.etapes.length })}
                    fin={<BadgeMission statut={m.statut} />}
                  />
                </Lien>
              ))}
            </div>
          )}
        </CartePro>
        <CarteCompletude
          texte={t('completude.texte')}
          completude={Math.round(((etapes.length - restantes.length) / etapes.length) * 100)}
          etapes={etapes.map((e) => ({ id: e.id, nom: t(`completude.${e.id}`), faite: e.faite }))}
          prochaine={prochaine ? t(`completude.${prochaine.id}`) : undefined}
          restantes={restantes.length}
          versProchaine={prochaine?.vers}
        />
      </div>
      <aside className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]">
        <ActionsRapides
          items={[
            { id: 'service', icone: Plus, libelle: t('actions.creerService'), to: ROUTES.espaceConsultant.nouveauService() },
            { id: 'formation', icone: Presentation, libelle: t('actions.creerFormation'), to: ROUTES.espaceConsultant.nouveauService('formation') },
            { id: 'pack', icone: Package, libelle: t('actions.creerPack'), to: ROUTES.espaceConsultant.nouveauService('pack') },
            { id: 'dispo', icone: CalendarClock, libelle: t('actions.disponibilites'), to: ROUTES.espaceConsultant.disponibilites },
            { id: 'gains', icone: Wallet, libelle: t('actions.retirer'), to: ROUTES.espaceConsultant.revenus },
            { id: 'page', icone: Eye, libelle: t('actions.voirPage'), to: ROUTES.consultant(moi.id) },
          ]}
        />
      </aside>
    </div>
  )
}
