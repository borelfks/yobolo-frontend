import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { CalendarDays, CarFront, Image as ImageIcon, LayoutList, MapPin, Star } from 'lucide-react'
import { useAutoEcoles } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { ROUTES } from '@/shared/utils/routes'
import { num } from '@/shared/utils/format'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu, EnteteBandeau, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { useVisibilite } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { ContactAutoEcole, PourquoiNousChoisir } from '@/modules/ecole/auto-ecoles/components/fiche/AsideAutoEcole'
import { AvisAutoEcole } from '@/modules/ecole/auto-ecoles/components/fiche/AvisAutoEcole'
import { GalerieOnglet } from '@/modules/ecole/etablissements/components/fiche/GalerieOnglet'
import { ApercuAutoEcole, FormationsAutoEcole, PlanningAutoEcole } from '@/modules/ecole/auto-ecoles/components/fiche/OngletsAutoEcole'
import { ONGLETS_AUTO_ECOLE, type OngletAutoEcole } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'

/**
 * Fiche d'une auto-école (maquette, pages 35 et suivantes) : l'en-tête des
 * fiches d'école en bande bleu nuit (sa couverture et son logo, le nom, la
 * note et le lieu, la même couverture à droite ; sans boutons :
 * favori et partage sont dans « Contact & accès »), 6 onglets avec leur icône
 * dans l'adresse (Aperçu, Formations & Permis, Planning, Galerie, Avis ;
 * plus de « Tarifs », retiré le 2026-12-22), « Contact & accès » et « Pourquoi nous choisir ? » à droite.
 */
export function AutoEcoleProfil() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <FicheAutoEcole id={id} tab={tab} />
      </ChargementDonnees>
    </div>
  )
}

function FicheAutoEcole({ id, tab }: { id: string; tab: string }) {
  const { t } = useTranslation('driving-schools')
  const a = useAutoEcoles().find((x) => x.id === id)
  const { account } = useSession()
  // Ce que l'auto-école montre (Paramètres › Préférences) : contacts, adresse, avis.
  const visible = useVisibilite(id)
  // Une vue de la fiche, pour ses statistiques (pas celle de l'auto-école elle-même).
  useMesureALaVue(a && account?.ecoleId !== a.id ? { type: 'vue', etablissementId: a.id } : null, `vue-${id}`)
  if (!a) return <MessagePage type="404" />
  // Sa propre page, ouverte par « Voir ma page publique » : un aperçu sans actions.
  // Lecture seule : l'école sur sa propre page, ou l'équipe YIBOLO depuis l'administration.
  const apercu = account?.ecoleId === a.id || account?.role === 'administrateur'
  const base = ROUTES.drivingSchool(a.id)
  if (!(ONGLETS_AUTO_ECOLE as readonly string[]).includes(tab) || (tab === 'avis' && !visible.avis)) return <Navigate to={base} replace />
  const onglet = tab as OngletAutoEcole
  const lien = (o: OngletAutoEcole) => (o ? ROUTES.drivingSchool(a.id, o) : base)
  // La colonne de droite (dans la galerie : sous la liste des albums, rien ne disparaît).
  const cotes = (
    <>
      <ContactAutoEcole a={a} visible={visible} apercu={apercu} />
      {/* Dans l'Aperçu, « Pourquoi nous choisir ? » est au milieu de la page (maquette, page 35). */}
      {onglet !== '' && <PourquoiNousChoisir atouts={a.atouts} />}
    </>
  )
  return (
    <>
      {apercu && <BandeauApercu />}
      <Ariane items={[{ label: t('common.crumbs.school'), to: apercu ? undefined : ROUTES.schools }, { label: t('common.crumbs.drivingSchools'), to: apercu ? undefined : ROUTES.drivingSchools }, { label: a.nom }]} />
      <EnteteBandeau
        // La couverture (bannière de Profil › Médias), à gauche et à droite, comme les autres écoles (décision du 2026-12-21).
        photo={a.image}
        couverture={a.image}
        logo={a.logo}
        logoAlt={t('profile.fiche.logoAlt', { nom: a.sigle || a.nom })}
        nom={a.nom}
        infos={[
          ...(visible.avis ? [{ cle: 'note', icone: Star, iconeClasse: 'fill-warning-bright text-warning-bright', fort: a.avis > 0, texte: a.avis ? t('profile.fiche.note', { note: num(a.note), count: a.avis }) : t('profile.fiche.sansAvis') }] : []),
          { cle: 'lieu', icone: MapPin, texte: `${a.ville} – ${a.quartier}` },
        ]}
        onglets={[
          { to: base, label: t('profile.tabs.overview'), fin: true, icone: LayoutList },
          { to: lien('formations'), label: t('profile.tabs.trainings'), icone: CarFront },
          { to: lien('planning'), label: t('profile.tabs.schedule'), icone: CalendarDays },
          { to: lien('galerie'), label: t('profile.tabs.gallery'), icone: ImageIcon },
          ...(visible.avis ? [{ to: lien('avis'), label: t('profile.tabs.reviews', { count: a.avis }), icone: Star }] : []),
        ]}
      />
      {onglet === 'galerie' ? (
        <GalerieOnglet
          id={a.id}
          nom={a.nom}
          pour="auto-ecole"
          titre={t('profile.headers.gallery.title', { name: a.nom })}
          intro={t('profile.headers.gallery.subtitle')}
          vide={t('profile.gallery.vide')}
          // Les cartes de contact sont masquées dans la Galerie pour le moment (demande du 2026-12-21) :
          // cotes={cotes}
        />
      ) : onglet === 'formations' ? (
        // Sur toute la largeur, comme la maquette (page 36) : filtres, formations, « Pourquoi nous choisir ? ».
        <FormationsAutoEcole a={a} />
      ) : onglet === 'planning' ? (
        // Le planning sur toute la largeur, comme la maquette (page 38) : filtres, sessions, prochaine rentrée.
        <PlanningAutoEcole a={a} />
      ) : onglet === 'avis' ? (
        // Les avis sur toute la largeur, comme la fiche d'un établissement (sans la colonne de contact, 2026-12-21).
        <AvisAutoEcole a={a} />
      ) : (
        <GrilleFiche aside={cotes}>
          {onglet === '' && <ApercuAutoEcole a={a} />}
        </GrilleFiche>
      )}
    </>
  )
}
