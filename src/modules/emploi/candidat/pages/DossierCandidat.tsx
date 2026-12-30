import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from '@tanstack/react-router'
import { useProfilPro } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { enVerification, piecesObligatoiresJointes, profilDossierComplet } from '@/modules/emploi/candidat/candidatProfil'
import { DossierSoumis } from '@/modules/emploi/candidat/components/dossier/DossierSoumis'
import { VerificationDossier } from '@/modules/emploi/candidat/components/dossier/VerificationDossier'
import { ApercuProfil } from '@/modules/emploi/candidat/components/profil/ApercuProfil'
import { ConfidentialiteProfil } from '@/modules/emploi/candidat/components/profil/ConfidentialiteProfil'
import { JustificatifsProfil } from '@/modules/emploi/candidat/components/profil/JustificatifsProfil'
import { ModifierProfil } from '@/modules/emploi/candidat/components/profil/ModifierProfil'
import { ProfilPublic } from '@/modules/emploi/candidat/components/profil/ProfilPublic'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonList, SkeletonPageHeader, SkeletonZone } from '@/shared/blocs/Squelettes'
import { ROUTES } from '@/shared/utils/routes'

const ETAPES = ['', 'justificatifs', 'verification', 'soumis', 'modifier', 'pieces', 'public', 'confidentialite'] as const
type Etape = (typeof ETAPES)[number]
/** Les vues de l'espace du profil, ouvertes une fois le dossier envoyé à YIBOLO. */
const APRES_ENVOI: readonly Etape[] = ['soumis', 'modifier', 'pieces', 'public', 'confidentialite']

/**
 * Le profil professionnel d'une personne (rubrique « Profil professionnel » de
 * « Mon compte ») ; « Mon profil » reste la page des informations personnelles.
 * Les étapes sont respectées : tant que le dossier n'est pas envoyé à YIBOLO,
 * le dossier du candidat (1. Créer mon profil candidat, 2. Ajouter mes
 * justificatifs, 3. Vérifier et soumettre), une étape dont la précédente n'est
 * pas remplie ramenant à celle-ci ; une fois envoyé, « Dossier soumis à
 * vérification » et l'espace du profil (document du client, écrans 2 à 2.4 :
 * l'aperçu, Modifier, Justificatifs et vérification, Profil public,
 * Confidentialité), les étapes de création ne s'ouvrant plus.
 */
export function DossierCandidat() {
  const { tab = '' } = useParams({ strict: false })
  if (!(ETAPES as readonly string[]).includes(tab)) return <Navigate to={ROUTES.profilPro()} replace />
  return (
    <CadreMonCompte page="profilPro">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonPageHeader />
            <SkeletonList rows={4} />
          </SkeletonZone>
        }
      >
        <EtapeDuDossier etape={tab as Etape} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function EtapeDuDossier({ etape }: { etape: Etape }) {
  const { t: tp } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  const { t: td } = useTranslation('candidat', { keyPrefix: 'dossier' })
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  if (!account) return null
  if (profil?.statut) {
    // Après l'envoi : les justificatifs se gèrent dans « Justificatifs et vérification », le reste dans l'aperçu.
    if (etape === 'justificatifs') return <Navigate to={ROUTES.profilPro('pieces')} replace />
    if (etape === 'verification') return <Navigate to={ROUTES.profilPro()} replace />
    if (etape === '') return <ApercuProfil compte={account} profil={profil} />
    // En vérification : rien ne se modifie avant la décision de YIBOLO.
    if (etape === 'modifier' && enVerification(profil)) return <Navigate to={ROUTES.profilPro()} replace />
    // La visibilité est un onglet de « Modifier mon profil candidat » (2026-12-29) ; en vérification, l'ancienne page reste.
    if (etape === 'confidentialite' && !enVerification(profil)) return <Navigate to={`${ROUTES.profilPro('modifier')}?onglet=visibilite`} replace />
    // Chaque page de l'espace du profil a son fil d'Ariane : « Profil professionnel › la page ».
    const vues = {
      soumis: { titre: td('soumis.titre'), vue: <DossierSoumis compte={account} profil={profil} /> },
      // La clé : le formulaire repart de ce qui est enregistré quand le dossier est envoyé de nouveau.
      modifier: { titre: tp('modifier.titre'), vue: <ModifierProfil key={profil.le ?? ''} compte={account} profil={profil} /> },
      pieces: { titre: tp('justificatifs.titre'), vue: <JustificatifsProfil key={profil.le ?? ''} compte={account} profil={profil} /> },
      public: { titre: tp('public.titre'), vue: <ProfilPublic compte={account} profil={profil} /> },
      confidentialite: { titre: tp('confidentialite.titre'), vue: <ConfidentialiteProfil compte={account} profil={profil} /> },
    }
    const { titre, vue } = vues[etape as keyof typeof vues]
    return (
      <>
        <Ariane className="px-4 pt-3 lg:px-0 lg:pt-0" items={[{ label: tp('titre'), to: ROUTES.profilPro() }, { label: titre }]} />
        {vue}
      </>
    )
  }
  // Avant l'envoi : les étapes du dossier, dans l'ordre.
  if (APRES_ENVOI.includes(etape)) return <Navigate to={etape === 'soumis' ? ROUTES.profilPro('verification') : ROUTES.profilPro()} replace />
  // Les étapes 1 et 2 : les mêmes formulaires que « Modifier mon profil » et « Justificatifs et vérification ».
  if (etape === '') return <ModifierProfil creation compte={account} profil={profil} />
  if (!profil || !profilDossierComplet(profil)) return <Navigate to={ROUTES.profilPro()} replace />
  if (etape === 'justificatifs') return <JustificatifsProfil creation compte={account} profil={profil} />
  return piecesObligatoiresJointes(profil) ? <VerificationDossier compte={account} profil={profil} /> : <Navigate to={ROUTES.profilPro('justificatifs')} replace />
}
