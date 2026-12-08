import { useState } from 'react'
import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { CircleCheck } from 'lucide-react'
import { useCollection } from '@/data'
import { useCandidaturesCompte, useOffresResumees, useProfilPro, type OffreResumee } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane, BoutonFavori, Carte, CoeurFavori } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { EtablissementDeFormation } from '@/modules/ecole/etablissements/components/formation/Formation'
import { AsideOffre, DetailsOffre, FaitsOffre, ProfilOffre } from '@/modules/emploi/candidat/components/FicheOffre'
import { FenetrePostuler } from '@/modules/emploi/candidat/components/FenetrePostuler'
import { LimiteOffre } from '@/modules/emploi/candidat/components/VignetteOffre'
import { BarreActionMobile } from '@/shared/blocs/BarreActionMobile'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { Encadre } from '@/shared/blocs/Formulaire'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { TON_ETAT_OFFRE } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'


/**
 * La fiche d'une offre d'emploi (canevas « Emploi : l'offre ») : le gabarit de
 * la page d'une formation. En-tête (entreprise, poste, badges, faits,
 * « Postuler maintenant », « Enregistrer l’offre », « Partager »), puis sur une
 * seule page (plus d'onglets, demande du 2026-12-04) les détails et le profil
 * recherché, colonne de droite (dates, correspondance avec
 * le profil professionnel, entreprise, autres offres). Une offre fermée reste
 * lisible, sans « Postuler ». Une école la lit aussi, la partage et la garde
 * en favori, sans postuler ni comparer avec un profil (décision du 2026-12-04).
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
  // Plus d'onglets : une ancienne adresse (« …/profil ») ramène à l'offre.
  if (tab) return <Navigate to={ROUTES.offre(id)} replace />
  return <FicheOffre offre={o} autres={offres.filter((x) => x.entrepriseId === o.entrepriseId && x.id !== o.id && x.etat !== 'fermee')} />
}

function FicheOffre({ offre: o, autres }: { offre: OffreResumee; autres: OffreResumee[] }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  const envoi = useCandidaturesCompte(account?.id).find((c) => c.offreId === o.id)
  const { lieu } = useLibellesEmploi()
  const [postuler, setPostuler] = useState(false)
  // Une personne ou un consultant postule ; une école lit l'offre, la partage et la garde en favori (décision du 2026-12-04).
  const personne = account?.role === 'utilisateur'
  const candidat = personne || account?.role === 'consultant'
  const consultant = useCollection('experts').find((e) => !!account?.consultantId && e.id === account.consultantId)
  // Une vue de l'offre, pour les statistiques de l'entreprise (celle d'une école ne compte pas).
  useMesureALaVue(candidat ? { type: 'vueOffre', etablissementId: o.entrepriseId, offreId: o.id } : null, `offre-${o.id}`)
  const ouverte = o.etat !== 'fermee'
  const infos = [o.domainesNoms.join(', '), lieu(o.entreprise)].filter(Boolean).join(' · ')
  return (
    <>
      <Ariane items={[{ label: t('liste.ariane'), to: ROUTES.emploi }, { label: t('liste.arianeOffres'), to: ROUTES.emploi }, { label: o.titre }]} />
      <GrilleFiche aside={<AsideOffre offre={o} profil={profil} autres={autres} envoyee={!!envoi} ouverte={ouverte} candidat={candidat} correspondance={personne} onPostuler={() => setPostuler(true)} />}>
        <section className="flex flex-col gap-3 overflow-hidden border-y border-border bg-card px-5 pt-[18px] pb-5 sm:rounded-lg sm:border">
          {o.entreprise.banniere && <img src={o.entreprise.banniere} alt="" className="-mx-5 -mt-[18px] mb-1 block h-28 w-[calc(100%+2.5rem)] max-w-none object-cover sm:h-40" />}
          <EtablissementDeFormation e={o.entreprise} infos={infos} />
          <h1 className="text-2xl leading-[1.2] font-extrabold tracking-[-0.01em] text-foreground sm:text-titre">{o.titre}</h1>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="blue">{tc(`emploi.contrats.${o.contrat}`)}</Badge>
            <Badge variant="gray">{tc(`emploi.modes.${o.mode}`)}</Badge>
            <Badge variant={TON_ETAT_OFFRE[o.etat]}>
              <LimiteOffre offre={o} />
            </Badge>
          </div>
          <FaitsOffre offre={o} />
          {envoi && (
            <Encadre ton="succes" icone={CircleCheck}>
              <b className="block">{t('offre.envoyee.titre', { date: formaterDate(envoi.le, 'moyenne') })}</b>
              {t('offre.envoyee.texte', { entreprise: o.entreprise.nom })}
            </Encadre>
          )}
          {!envoi && !ouverte && <Encadre ton="info">{t('offre.fermee')}</Encadre>}
          {!candidat && ouverte && <Encadre ton="info">{t('offre.reserveePersonnes')}</Encadre>}
          <div className="flex flex-wrap gap-2 pt-1">
            {/* Sur téléphone, ces boutons sont dans la barre fixée en bas (BarreActionMobile). */}
            <div className="hidden lg:contents">
              {envoi ? (
                <Button asChild variant="outline">
                  <Lien to={ROUTES.candidatures}>{t('offre.envoyee.voir')}</Lien>
                </Button>
              ) : (
                candidat && ouverte && <Button onClick={() => setPostuler(true)}>{t('offre.postuler')}</Button>
              )}
              <BoutonFavori id={o.id} kind="offre" libelles={{ ajouter: t('offre.enregistrer'), dans: t('offre.enregistree') }} />
              <BoutonPartager titre={o.titre} />
            </div>
          </div>
        </section>
        <Carte className="gap-3.5 p-5">
          <DetailsOffre offre={o} />
          <h2 className="border-t border-border pt-4 text-lg font-extrabold text-foreground">{t('offre.profilRecherche')}</h2>
          <ProfilOffre offre={o} />
        </Carte>
      </GrilleFiche>
      <BarreActionMobile>
        {envoi ? (
          <Button asChild variant="outline" size="lg" className="min-w-0 flex-1">
            <Lien to={ROUTES.candidatures}>{t('offre.envoyee.voir')}</Lien>
          </Button>
        ) : candidat && ouverte ? (
          <Button size="lg" className="min-w-0 flex-1" onClick={() => setPostuler(true)}>
            {t('offre.postuler')}
          </Button>
        ) : (
          <BoutonFavori id={o.id} kind="offre" className="min-w-0 flex-1" libelles={{ ajouter: t('offre.enregistrer'), dans: t('offre.enregistree') }} />
        )}
        {(envoi || (candidat && ouverte)) && <CoeurFavori id={o.id} kind="offre" className="size-11 shrink-0 border border-border shadow-none" />}
        <BoutonPartager titre={o.titre} icone className="size-11 shrink-0" />
      </BarreActionMobile>
      {candidat && ouverte && !envoi && <FenetrePostuler offre={o} profil={personne ? profil : undefined} consultant={consultant} ouverte={postuler} onFermer={() => setPostuler(false)} />}
    </>
  )
}
