import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { estCentreLinguistique } from '@/modules/ecole/etablissements/schoolTypes'
import { useEtablissement, useEtablissements } from '@/data/hooks'
import { MessagePage } from '@/shared/blocs/Etats'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { ROUTES } from '@/shared/utils/routes'
import { num } from '@/shared/utils/format'
import { Building2, FileText, GraduationCap, Image as ImageIcon, LayoutList, MapPin, Star } from 'lucide-react'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { ContactEtablissement } from '@/modules/ecole/etablissements/components/fiche/AsideEtablissement'
import { AvisEtablissement } from '@/modules/ecole/etablissements/components/fiche/AvisEtablissement'
import { useVisibilite } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { BandeauApercu, EnteteBandeau, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { GalerieOnglet } from '@/modules/ecole/etablissements/components/fiche/GalerieOnglet'
import { ApercuEtablissement, FormationsEtablissement, InformationsEtablissement } from '@/modules/ecole/etablissements/components/fiche/OngletsEtablissement'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import { slugOfType } from '@/modules/ecole/etablissements/schoolTypes'

const ONGLETS = ['', 'formations', 'informations', 'avis', 'galerie'] as const
type Onglet = (typeof ONGLETS)[number]

/**
 * Fiche d'un établissement (planches « Fiche IPC / CFP de Nkoabang / Centre
 * de Langues Global ») : un seul gabarit. En-tête en bande bleu nuit comme la
 * maquette (photo et logo, nom, badge, note, lieu, type, formations ; sans
 * boutons : contact, favori et partage sont dans la carte de contact, sur tous
 * les onglets), 5 onglets avec leur icône dans
 * l'adresse (Aperçu, Formations, Informations, Avis, Galerie). L'Aperçu prend
 * toute la largeur (maquette « Fiche IPC ») ; les autres onglets, la colonne
 * de contact à droite. Plus d'« Autres IPES » (demande du 2026-12-21).
 */
export function EcoleProfil() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <FicheOuIntrouvable id={id} tab={tab} />
      </ChargementDonnees>
    </div>
  )
}

/** Un identifiant inconnu : la page « introuvable », pas un autre établissement. */
function FicheOuIntrouvable({ id, tab }: { id: string; tab: string }) {
  const existe = useEtablissements().some((e) => e.id === id)
  return existe ? <FicheEtablissement id={id} tab={tab} /> : <MessagePage type="404" />
}

function FicheEtablissement({ id, tab }: { id: string; tab: string }) {
  const { t } = useTranslation('schools')
  const e = useEtablissement(id)
  const ecoles = useEcolesResumees()
  const { account } = useSession()
  // Une vue de la fiche, pour les statistiques de l'établissement (pas celle de l'établissement lui-même).
  useMesureALaVue(account?.ecoleId === e.id ? null : { type: 'vue', etablissementId: e.id }, `vue-${e.id}`)
  // Sa propre page, ouverte par « Voir ma page publique » : un aperçu sans actions.
  // Lecture seule : l'école sur sa propre page, ou l'équipe YIBOLO depuis l'administration.
  const apercu = account?.ecoleId === e.id || account?.role === 'administrateur'
  // Ce que l'établissement montre (Paramètres › Préférences › Visibilité).
  const visible = useVisibilite(e.id)
  const slug = slugOfType(e.type)
  if (slug === 'auto-ecoles') return <Navigate to={ROUTES.drivingSchool(e.id)} replace />
  const base = ROUTES.school(slug, e.id)
  // Un onglet inconnu, ou l'onglet Avis quand l'établissement ne montre pas ses avis : le premier onglet.
  if (!(ONGLETS as readonly string[]).includes(tab) || (tab === 'avis' && !visible.avis)) return <Navigate to={base} replace />
  const onglet = tab as Onglet
  const resume = ecoles.find((x) => x.id === e.id)
  const formations = resume?.formations ?? []
  const typeNom = t(`ui.genresCourts.${slug}`)
  const lien = (o: Onglet) => ROUTES.school(slug, e.id, o || undefined)
  // La couverture à droite, la photo de l'école à gauche : jamais deux fois la même image.
  const couverture = e.couverture ?? e.photoFiche ?? e.image
  // Une seule carte de contact (coordonnées, Appeler, WhatsApp, favori, Partager), sur tous les onglets.
  const contact = visible.contacts || !apercu ? <ContactEtablissement e={e} apercu={apercu} favori contacts={visible.contacts} /> : null
  const photoGauche = [e.image, e.photoFiche, e.vignette].find((x) => x && x !== couverture) ?? e.image
  return (
    <>
      {apercu && <BandeauApercu />}
      {/* Aperçu : le fil d'Ariane reste, sans liens vers les annuaires (l'école ne voit que ce qui est à elle). */}
      <Ariane items={[{ label: t('ui.ariane.ecole'), to: apercu ? undefined : ROUTES.schools }, { label: typeNom, to: apercu ? undefined : ROUTES.schoolType(slug) }, { label: e.sigle || e.nom }]} />
      <EnteteBandeau
        photo={photoGauche}
        couverture={couverture}
        logo={e.logo ?? e.vignette}
        logoAlt={t('fiche.logoAlt', { nom: e.sigle || e.nom })}
        nom={e.nom}
        infos={[
          ...(visible.avis ? [{ cle: 'note', icone: Star, iconeClasse: 'fill-warning-bright text-warning-bright', fort: e.avis > 0, texte: e.avis ? t('fiche.entete.note', { note: num(e.note), count: e.avis }) : t('fiche.entete.sansAvis') }] : []),
          { cle: 'lieu', icone: MapPin, texte: `${e.ville} – ${e.quartier}` },
          { cle: 'type', icone: Building2, texte: typeNom },
          { cle: 'formations', icone: GraduationCap, texte: estCentreLinguistique(e.type) ? t('vignette.cours', { count: formations.length }) : t('vignette.formations', { count: formations.length }) },
        ]}
        onglets={[
          { to: base, label: t('fiche.onglets.apercu'), fin: true, icone: LayoutList },
          // Un centre linguistique : ses formations sont des « Cours ».
          { to: lien('formations'), label: estCentreLinguistique(e.type) ? t('fiche.onglets.cours', { n: formations.length }) : t('fiche.onglets.formations', { n: formations.length }), icone: GraduationCap },
          { to: lien('informations'), label: t('fiche.onglets.informations'), icone: FileText },
          ...(visible.avis ? [{ to: lien('avis'), label: t('fiche.onglets.avis', { n: e.avis }), icone: Star }] : []),
          { to: lien('galerie'), label: t('fiche.onglets.galerie'), icone: ImageIcon },
        ]}
      />
      {onglet === '' ? (
        <ApercuEtablissement e={e} formations={formations} ongletFormations={lien('formations')} contact={contact} />
      ) : onglet === 'galerie' ? (
        <GalerieOnglet
          id={e.id}
          nom={e.nom}
          pour="etablissement"
          titre={t('fiche.galerie.titre')}
          intro={t('fiche.galerie.intro')}
          vide={t('fiche.galerie.vide')}
          // La carte de contact est masquée dans la Galerie pour le moment (demande du 2026-12-21) :
          // cotes={contact}
        />
      ) : onglet === 'avis' ? (
        // Les avis sur toute la largeur, comme la maquette ; la carte de contact y est masquée pour le moment (2026-12-21) :
        // <GrilleFiche aside={contact}>
        <AvisEtablissement e={e} />
      ) : onglet === 'informations' ? (
        // Trois colonnes, comme la maquette : sommaire et contact, rubriques, informations générales et localisation.
        <InformationsEtablissement e={e} formations={formations} apercu={apercu} visible={visible} contact={contact} />
      ) : (
        // Comme la maquette : « À propos » et la carte de contact à gauche, les formations à droite.
        <FormationsEtablissement e={e} formations={formations} centre={estCentreLinguistique(e.type)} contact={contact} />
      )}
    </>
  )
}
