import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { accueilEspace, estEspace, genreEspace, type GenreEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { SqueletteContenu } from '@/shared/blocs/Squelettes'
import { chargementSansClic, derniereAction } from './historique'
import { useBasculeEspace } from './useEspaces'

/**
 * Une page de l'espace personnel (le fil, École, Consultation, Emploi, les
 * favoris…) : un espace de travail n'y entre pas (décision du 2026-12-14),
 * sauf ceux qu'elle accepte (`espaces` : l'aperçu de sa fiche pour une école,
 * la Consultation pour un client…). Un compte école, entreprise ou consultant
 * va à son tableau de bord. Une personne entrée dans un espace où elle est
 * invitée : après un clic ou une adresse tapée, « Passer à <la personne> ? » ;
 * après un retour arrière, un rechargement ou une redirection, le tableau de bord de l'espace.
 */
export function GardePersonnel({ espaces, children }: { espaces: readonly GenreEspace[]; children: ReactNode }) {
  const { account, personne, pret, compteId } = useSession()
  const { pathname, searchStr } = useLocation()
  const navigate = useNavigate()
  const router = useRouter()
  const { demanderBascule, enCours } = useBasculeEspace()
  const demandee = useRef<string | null>(null)
  // La page où la garde est née : pendant un départ, l'adresse change avant qu'elle disparaisse, elle n'agit plus.
  const [premiere] = useState(pathname)
  const ici = premiere === pathname
  const attente = Boolean(compteId) && !pret
  const permis = !account || !estEspace(account) || espaces.includes(genreEspace(account))
  const adresse = pathname + searchStr

  useEffect(() => {
    if (permis) {
      demandee.current = null
      return
    }
    if (!account || attente || !ici || enCours || demandee.current === adresse) return
    const versActif = () => void navigate({ href: accueilEspace(account), replace: true })
    const initial = derniereAction() === null
    const sansClic = initial ? chargementSansClic() : derniereAction() !== 'PUSH'
    // Un compte école, entreprise ou consultant n'a pas d'espace personnel où passer.
    if (sansClic || !personne || estEspace(personne)) return versActif()
    demandee.current = adresse
    demanderBascule({ cible: null, vers: adresse, onAnnuler: initial ? versActif : () => router.history.back() })
  }, [permis, account, personne, attente, ici, enCours, adresse, navigate, router, demanderBascule])

  return permis ? children : <SqueletteContenu />
}
