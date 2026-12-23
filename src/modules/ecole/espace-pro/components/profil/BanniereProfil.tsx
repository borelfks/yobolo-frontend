import { useTranslation } from 'react-i18next'
import { Building2, GraduationCap, MapPin, Star } from 'lucide-react'
import { EnteteBandeau } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { useEcolesResumees } from '@/modules/ecole/etablissements/hooks/useEcolesResumees'
import { estCentreLinguistique, slugOfType } from '@/modules/ecole/etablissements/schoolTypes'
import { changerVisuel } from '@/modules/ecole/espace-pro/proFichiers'
import { BoutonCamera } from '@/shared/blocs/BlocsPro'
import { num } from '@/shared/utils/format'
import type { Etablissement } from '@/shared/types'

/**
 * Le haut du profil de l'école dans son espace : l'en-tête de sa page publique
 * (`EnteteBandeau`, demande du 2026-12-23 : « il doit ressembler à celui du
 * détail ») : la bande bleu nuit, sa couverture et son logo, son nom, sa note,
 * son lieu, son type et son nombre de formations (une auto-école : sa note et
 * son lieu, comme sa fiche), sa couverture à droite. Un appareil photo sur la
 * bande et un sur le logo changent la bannière et le logo sur place, enregistrés
 * tout de suite (comme dans Profil › Médias).
 */
export function BanniereProfil({ ecole }: { ecole: Etablissement }) {
  const { t } = useTranslation('pro')
  const { t: tm } = useTranslation('pro', { keyPrefix: 'profil.medias' })
  const { t: ts } = useTranslation('schools')
  const resume = useEcolesResumees().find((x) => x.id === ecole.id)
  const slug = slugOfType(ecole.type)
  const autoEcole = slug === 'auto-ecoles'
  const nombre = resume?.formations.length ?? 0
  // La couverture (bannière de Profil › Médias), à gauche et à droite, comme sur sa page publique.
  const couverture = ecole.couverture ?? ecole.photoFiche ?? ecole.image
  return (
    <EnteteBandeau
      sansCadre
      photo={couverture}
      couverture={couverture}
      logo={ecole.logo ?? ecole.vignette}
      logoAlt={t('profil.banniere.logoAlt')}
      nom={ecole.nom}
      infos={[
        { cle: 'note', icone: Star, iconeClasse: 'fill-warning-bright text-warning-bright', fort: ecole.avis > 0, texte: ecole.avis ? ts('fiche.entete.note', { note: num(ecole.note), count: ecole.avis }) : ts('fiche.entete.sansAvis') },
        { cle: 'lieu', icone: MapPin, texte: `${ecole.ville} – ${ecole.quartier}` },
        ...(autoEcole
          ? []
          : [
              { cle: 'type', icone: Building2, texte: ts(`ui.genresCourts.${slug}`) },
              { cle: 'formations', icone: GraduationCap, texte: estCentreLinguistique(ecole.type) ? ts('vignette.cours', { count: nombre }) : ts('vignette.formations', { count: nombre }) },
            ]),
      ]}
      action={<BoutonCamera label={tm('modifierBanniere')} accept="image/png,image/jpeg" onFichier={(f) => void changerVisuel(ecole.id, 'banniere', f, { ok: tm('banniereChangee'), tropLourd: tm('tropLourd') })} />}
      actionLogo={<BoutonCamera label={tm('changerLogo')} accept="image/png,image/jpeg" className="size-9" onFichier={(f) => void changerVisuel(ecole.id, 'logo', f, { ok: tm('logoChange'), tropLourd: tm('tropLourd') })} />}
    />
  )
}
