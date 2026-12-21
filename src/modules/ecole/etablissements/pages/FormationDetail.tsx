import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BookOpen, Building2, ClipboardList, Coins, LayoutList, MapPin, Users, type LucideIcon } from 'lucide-react'
import { useEtablissement, useFormation, useFormations, useProgramme } from '@/data/hooks'
import { MessagePage } from '@/shared/blocs/Etats'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'
import { Ariane, Carte } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu, EnteteBandeau, GrilleFiche, SqueletteFiche, type OngletFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { AdmissionFormation, AsideFormation, DebouchesFormation, DetailsFormation, ProgrammeFormation } from '@/modules/ecole/etablissements/components/formation/Formation'
import { modeKey } from '@/modules/ecole/etablissements/schoolLinks'
import { useVisibilite } from '@/modules/ecole/etablissements/hooks/useVisibilite'
import { slugOfType } from '@/modules/ecole/etablissements/schoolTypes'
import { estCoursDeLangue } from '@/shared/utils/coursLangue'

const ONGLETS = ['', 'programme', 'admission', 'debouches'] as const
type Onglet = (typeof ONGLETS)[number]
const NOMS: Record<Onglet, 'details' | 'programme' | 'admission' | 'debouches'> = { '': 'details', programme: 'programme', admission: 'admission', debouches: 'debouches' }
/** L'icône de chaque onglet (maquette). */
const ICONES: Record<Onglet, LucideIcon> = { '': LayoutList, programme: BookOpen, admission: ClipboardList, debouches: Users }

/**
 * Détail d'une formation (maquette « BTS Comptabilité & Gestion », 2026-12-21) :
 * un seul gabarit. En-tête en bande bleu nuit comme la fiche de l'école (photo
 * de la formation, « Formation », nom, établissement et lieu), 4 onglets avec
 * leur icône dans l'adresse (Détails, Programme, Conditions d’admission,
 * Débouchés), colonne de droite (l'établissement, favori, contact, rentrée). Pas de frais ni de préinscription (refusés).
 */
export function FormationDetail() {
  const { id = '', tab = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <FormationOuIntrouvable id={id} tab={tab} />
      </ChargementDonnees>
    </div>
  )
}

/** Un identifiant inconnu : la page « introuvable », pas une autre formation. */
function FormationOuIntrouvable({ id, tab }: { id: string; tab: string }) {
  const existe = useFormations().some((f) => f.id === id)
  return existe ? <DetailFormation id={id} tab={tab} /> : <MessagePage type="404" />
}

function DetailFormation({ id, tab }: { id: string; tab: string }) {
  const { t } = useTranslation('schools')
  const f = useFormation(id)
  const e = useEtablissement(f.etablissementId)
  const semestres = useProgramme(f.id)
  const { account } = useSession()
  // Une vue de la formation, pour les statistiques de l'établissement.
  useMesureALaVue(account?.ecoleId === e.id ? null : { type: 'vueFormation', etablissementId: e.id, formationId: f.id }, `formation-${f.id}`)
  // Une formation de sa propre page (aperçu) : sans Contacter ni favori.
  // Lecture seule : l'école sur sa propre page, ou l'équipe YIBOLO depuis l'administration.
  const apercu = account?.ecoleId === e.id || account?.role === 'administrateur'
  // Ses contacts masqués (Paramètres › Préférences) : pas de « Contacter l'établissement ».
  const { contacts } = useVisibilite(e.id)
  const base = ROUTES.training(f.id)
  // Un cours de langue n'a pas d'onglet « Débouchés ».
  const onglets = estCoursDeLangue(f) ? ONGLETS.filter((o) => o !== 'debouches') : ONGLETS
  if (!(onglets as readonly string[]).includes(tab)) return <Navigate to={base} replace />
  const onglet = tab as Onglet
  const slug = slugOfType(e.type)
  const fiche = slug === 'auto-ecoles' ? ROUTES.drivingSchool(e.id) : ROUTES.school(slug, e.id)
  // Pas de WhatsApp : « Contacter l’établissement » mène à ses coordonnées (onglet Informations).
  const contact = slug === 'auto-ecoles' ? fiche : `${ROUTES.school(slug, e.id, 'informations')}?rubrique=contact`
  const typeNom = slug === 'auto-ecoles' ? '' : t(`ui.genresCourts.${slug}`)
  const cours = t(`modes.${modeKey[f.mode]}`)
  const langue = estCoursDeLangue(f)
  const ongletsFiche: OngletFiche[] = onglets.map((o) => ({ to: o ? ROUTES.training(f.id, o) : base, label: t(`formationDetail.tabs.${NOMS[o]}`), icone: ICONES[o], fin: o === '' }))
  // « Frais & paiement » (maquette) : montré avant « Débouchés » (en dernier pour un cours de langue), sans contenu ni lien, en rouge grisé (demande du 2026-12-21 ; pas de frais dans l'application).
  const placeFrais = (onglets as readonly string[]).indexOf('debouches')
  ongletsFiche.splice(placeFrais < 0 ? onglets.length : placeFrais, 0, { to: `${base}#frais`, label: t('formationDetail.tabs.frais'), icone: Coins, desactive: true })
  return (
    <>
      {apercu && <BandeauApercu />}
      {/* Aperçu : pas de liens vers les annuaires ; le lien vers sa propre fiche reste. */}
      <Ariane
        items={[
          { label: t('ui.ariane.ecole'), to: apercu ? undefined : ROUTES.schools },
          ...(slug === 'auto-ecoles' ? [] : [{ label: typeNom, to: apercu ? undefined : ROUTES.schoolType(slug) }]),
          { label: e.sigle || e.nom, to: fiche },
          ...(slug === 'auto-ecoles' ? [] : [{ label: langue ? t('formationDetail.arianeCours') : t('formationDetail.arianeFormations'), to: ROUTES.school(slug, e.id, 'formations') }]),
          { label: f.nom },
        ]}
      />
      {/* L'en-tête comme celui de la fiche de l'école (maquette) : la photo de la formation, « Formation », son nom, l'établissement et le lieu ; la couverture de l'école à droite. */}
      <EnteteBandeau
        photo={f.photoEntete ?? f.image}
        couverture={e.couverture ?? e.photoFiche ?? e.image}
        logoAlt=""
        sansLogo
        etiquette={langue ? t('formationDetail.etiquetteCours') : t('formationDetail.etiquette')}
        nom={f.nom}
        infos={[
          {
            cle: 'ecole',
            icone: Building2,
            texte: (
              <Lien to={fiche} className="text-footer-foreground no-underline hover:text-white hover:underline">
                {e.nom}
              </Lien>
            ),
          },
          { cle: 'lieu', icone: MapPin, texte: `${e.ville} – ${e.quartier}` },
        ]}
        onglets={ongletsFiche}
      />
      <GrilleFiche aside={<AsideFormation f={f} e={e} contact={contacts ? contact : undefined} fiche={fiche} apercu={apercu} />}>
        {onglet === 'debouches' ? (
          // Les débouchés et le programme ont leurs propres cartes (maquette).
          <DebouchesFormation f={f} />
        ) : onglet === 'programme' ? (
          <ProgrammeFormation f={f} cours={cours} semestres={semestres} />
        ) : (
          <Carte className="gap-3.5">
            {onglet === '' && <DetailsFormation f={f} cours={cours} />}
            {onglet === 'admission' && <AdmissionFormation f={f} />}
          </Carte>
        )}
      </GrilleFiche>
    </>
  )
}
