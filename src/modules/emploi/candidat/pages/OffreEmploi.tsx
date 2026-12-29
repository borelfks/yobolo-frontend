import { useState } from 'react'
import { Navigate, useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BriefcaseBusiness, CircleCheck } from 'lucide-react'
import { useCandidaturesCompte, useOffresResumees, useProfilPro, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane, BoutonFavori, CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { AsideOffre } from '@/modules/emploi/candidat/components/FicheOffre'
import { ModalitesApprentissage } from '@/modules/emploi/candidat/components/candidature/Apprentissage'
import { FenetrePostuler } from '@/modules/emploi/candidat/components/FenetrePostuler'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Encadre, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { CorpsOffre, EnTeteOffre } from '@/shared/blocs/Offre'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { EMPLOI_ACTIONS_ACTIVES, profilVerifie } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'


/**
 * La page d'une offre d'emploi, comme l'image du client (2026-12-24) : le
 * poste et l'entreprise ; La mission, Responsabilités, Profil recherché ;
 * Conditions de l'offre ; les boutons « Postuler à cette offre »,
 * « Enregistrer l’offre », « Partager », visibles pendant le défilement puis à
 * leur place en bas (`PiedFormulaire`) ; à droite, « Profil et compétences vérifiés », la même
 * « Aide YIBOLO » que la liste et l'entreprise. Une offre fermée reste
 * lisible, sans « Postuler ». Une école la lit aussi, la partage et la garde
 * en favori, sans postuler (décision du 2026-12-04).
 */
export function OffreEmploi() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <OffreOuIntrouvable id={id} tab={tab} />
      </ChargementDonnees>
    </div>
  )
}

/** Un identifiant inconnu : la page « introuvable », pas une autre offre. */
function OffreOuIntrouvable({ id, tab }: { id: string; tab: string }) {
  const offres = useOffresResumees({ fermees: true })
  const o = offres.find((x) => x.id === id)
  if (!o) return <MessagePage type="404" />
  // « Modalités de paiement » d'un contrat d'apprentissage payant (2026-12-29).
  if (tab === 'modalites' && o.contrat === 'Apprentissage' && o.financement === 'payant') return <Modalites offre={o} />
  // Plus d'onglets : une ancienne adresse (« …/profil ») ramène à l'offre.
  if (tab) return <Navigate to={ROUTES.offre(id)} replace />
  return <FicheOffre offre={o} />
}

/** Les modalités de paiement d'un apprentissage ; « Retour à ma candidature » si la personne y a postulé. */
function Modalites({ offre: o }: { offre: OffreResumee }) {
  const { account } = useSession()
  const envoi = useCandidaturesCompte(account?.id).find((c) => c.offreId === o.id && c.statut !== 'retiree')
  return <ModalitesApprentissage offre={o} candidature={envoi} />
}

function FicheOffre({ offre: o }: { offre: OffreResumee }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  const envoi = useCandidaturesCompte(account?.id).find((c) => c.offreId === o.id && c.statut !== 'retiree')
  const [postuler, setPostuler] = useState(false)
  // Une personne ou un consultant postule ; une école lit l'offre, la partage et la garde en favori (décision du 2026-12-04).
  const personne = account?.role === 'utilisateur'
  const candidat = personne
  // Une vue de l'offre, pour les statistiques de l'entreprise (celle d'une école ne compte pas).
  useMesureALaVue(candidat ? { type: 'vueOffre', etablissementId: o.entrepriseId, offreId: o.id } : null, `offre-${o.id}`)
  const ouverte = o.etat !== 'fermee'
  // Sur téléphone, une ligne : l'action principale en grand, le cœur et « Partager » en boutons ronds de 44 px (`w-11!` : le pied donne sa largeur à chaque bouton), au contour clair ; sur ordinateur, les trois boutons.
  // Avec un profil vérifié, « Postuler » ouvre la page en trois étapes ; sinon, la fenêtre « profil requis » (2026-12-28).
  const navigate = useNavigate()
  const lancer = () => (personne && profilVerifie(profil) ? void navigate({ href: ROUTES.postuler(o.id) }) : setPostuler(true))
  const principal = envoi ? (
    <Button asChild variant="outline" size="lg" className="max-lg:min-w-0 max-lg:flex-1">
      <Lien to={ROUTES.candidature(envoi.id)}>{t('offre.envoyee.voir')}</Lien>
    </Button>
  ) : personne && ouverte ? (
    <Button size="lg" className="max-lg:min-w-0 max-lg:flex-1" disabled={!EMPLOI_ACTIONS_ACTIVES} onClick={lancer}>
      <BriefcaseBusiness aria-hidden />
      {t(`offre.parType.${o.contrat}.postuler`)}
    </Button>
  ) : null
  const boutons = (
    <>
      {principal}
      <BoutonFavori id={o.id} kind="offre" className={principal ? 'h-11 max-lg:hidden' : 'h-11 max-lg:min-w-0 max-lg:flex-1'} libelles={{ ajouter: t('offre.enregistrer'), dans: t('offre.enregistree') }} />
      {principal && <CoeurFavori id={o.id} kind="offre" className="size-11 w-11! shrink-0 border border-border shadow-none lg:hidden" />}
      <BoutonPartager titre={o.titre} className="h-11 max-lg:hidden" />
      <BoutonPartager titre={o.titre} icone className="size-11 w-11! shrink-0 border-border lg:hidden" />
    </>
  )
  return (
    <>
      {/* Le fil suit le type de l'offre (images du client) : Offres d’emploi, Stages ou Contrats d’apprentissage, qui mènent à la liste de ce type. */}
      <Ariane
        items={[
          { label: t('liste.ariane'), to: ROUTES.emploi },
          { label: o.contrat === 'Emploi' ? t('liste.arianeOffres') : tc(`emploi.contratsPluriel.${o.contrat}`), to: o.contrat === 'Emploi' ? ROUTES.emploi : `${ROUTES.emploi}?contrat=${o.contrat}` },
          { label: o.titre },
        ]}
      />
      <GrilleFiche aside={<AsideOffre offre={o} correspondance={personne} />}>
        <EnTeteOffre offre={o} lienEntreprise={ROUTES.entrepriseEmploi(o.entrepriseId)}>
          {envoi && (
            <Encadre ton="succes" icone={CircleCheck}>
              <b className="block">{t('offre.envoyee.titre', { date: formaterDate(envoi.le, 'moyenne') })}</b>
              {t('offre.envoyee.texte', { entreprise: o.entreprise.nom })}
            </Encadre>
          )}
          {!envoi && !ouverte && <Encadre ton="info">{t('offre.fermee')}</Encadre>}
          {!candidat && ouverte && <Encadre ton="info">{t('offre.reserveePersonnes')}</Encadre>}
        </EnTeteOffre>
        <CorpsOffre offre={o} />
      </GrilleFiche>
      {/* Les boutons restent visibles pendant le défilement, puis reprennent leur place en bas de l'offre (comme le pied des formulaires, demande du 2026-12-24). */}
      <PiedFormulaire className="flex-row items-center *:w-auto lg:justify-start">{boutons}</PiedFormulaire>
      {personne && ouverte && !envoi && <FenetrePostuler offre={o} profil={profil} ouverte={postuler} onFermer={() => setPostuler(false)} />}
    </>
  )
}
