import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseISO, subDays } from 'date-fns'
import { BadgeCheck, CalendarClock, Eye, FileCheck2, FileWarning, Inbox, MessagesSquare, Package, Plus, Presentation } from 'lucide-react'
import { useCollection } from '@/data'
import { useVisibles } from '@/data/hooks'
import { LigneRdv } from '@/modules/consultation/espace-consultant/components/BlocsAgenda'
import { BandeauVerification } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { BandeauChiffres, CartePro, SquelettePro, type Chiffre } from '@/shared/blocs/BlocsPro'
import { ActionsRapides, CarteAFaire, CarteCompletude, type Tache } from '@/shared/blocs/BlocsTableau'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { num } from '@/shared/utils/format'
import { occupe } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * Le tableau de bord du consultant (canevas, page 5) : sa vérification, ses
 * chiffres (vues de sa page mesurées, services en ligne, expertises vérifiées,
 * note de ses clients), « À faire », la complétude de son profil et les
 * actions rapides ; les demandes à traiter et les prochains rendez-vous. Les
 * revenus viendront avec les lots suivants.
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
  // Le début de la période de 30 jours, fixé à l'ouverture de la page.
  const [depuis] = useState(() => subDays(new Date(), 30))
  const vues = useCollection('evenements').filter((e) => e.type === 'vueConsultant' && e.etablissementId === moi?.id && parseISO(e.le) >= depuis).length
  if (!moi) return <MessagePage type="404" />

  const enLigne = services.filter((s) => s.actif)
  const verifiees = expertises.filter((e) => e.statut === 'Validée')
  const enAttente = expertises.filter((e) => e.statut === 'En attente')
  const refusees = expertises.filter((e) => e.statut === 'Refusée')
  const docsEnAttente = documents.filter((d) => d.statut === 'En attente')
  const note = avis.length ? avis.reduce((s, a) => s + a.note, 0) / avis.length : 0
  const prenom = moi.nom.split(/\s+/)[0] ?? moi.nom

  const chiffres: Chiffre[] = [
    { nom: t('chiffres.vues'), valeur: num(vues) },
    { nom: t('chiffres.services'), valeur: num(enLigne.length), to: ROUTES.espaceConsultant.services },
    { nom: t('chiffres.expertises'), valeur: num(verifiees.length), to: ROUTES.espaceConsultant.profil('expertises') },
    { nom: t('chiffres.note'), valeur: avis.length ? `★ ${num(Math.round(note * 10) / 10)}` : '—', detail: avis.length ? t('chiffres.avis', { count: avis.length }) : t('chiffres.sansAvis') },
  ]

  const taches: Tache[] = []
  if (demandes.length) taches.push({ id: 'demandes', icone: Inbox, ton: 'bleu', titre: t('aFaire.demandes', { count: demandes.length }), texte: t('aFaire.demandesTexte'), action: t('aFaire.repondre'), to: ROUTES.espaceConsultant.demandes, principale: true })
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
          {aVenir.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('rdv.vide')}</p>
          ) : (
            <ul>
              {aVenir.slice(0, 4).map((r) => (
                <LigneRdv key={r.id} r={r} avecJour />
              ))}
            </ul>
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
            { id: 'page', icone: Eye, libelle: t('actions.voirPage'), to: ROUTES.consultant(moi.id) },
          ]}
        />
      </aside>
    </div>
  )
}
