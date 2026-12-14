import { useExperts, usePagesDuFil, usePublications, useVisibles } from '@/data/hooks'
import type { FiltresDuFil } from '@/modules/communaute/accueil/hooks/useFiltresDuFil'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import type { Publication } from '@/shared/types'

/**
 * Les publications du fil : celles des experts montrés, publiées (pas les brouillons),
 * et leur nombre de commentaires (celui de départ plus ceux de la table, sans
 * les supprimés). Lues une fois pour le fil, ses listes de choix et ses colonnes.
 */
export function usePublicationsDuFil() {
  // Celles des experts montrés sur le site (un consultant suspendu disparaît avec ses publications).
  const experts = new Set(useExperts().map((e) => e.id))
  const publications = usePublications().filter((p) => p.auteurType === 'expert' && experts.has(p.auteurId))
  const commentaires = useVisibles('commentaires')
  const nombreDeCommentaires = (p: Publication) => p.commentaires + commentaires.filter((c) => c.publicationId === p.id && !c.supprime).length
  return { publications, nombreDeCommentaires }
}

/**
 * Le fil de l'accueil (planche « Accueil ») : les publications qui répondent
 * aux filtres, des plus récentes aux plus anciennes (ou les plus commentées
 * d'abord), lues PAR PAGES (décision du 2026-12-14) : la base n'envoie que la
 * page demandée, la suivante vient au défilement (`usePagesDuFil`).
 */
export function useFilDAccueil({ tri, enregistrees, domaines, sujets, experts, recherche }: FiltresDuFil) {
  const { account } = useSession()
  const q = usePagesDuFil({ tri, domaines, sujets, experts, recherche: recherche.trim(), enregistreesPar: enregistrees ? (account?.id ?? '') : undefined })
  // Un nouveau filtre : l'ancienne liste reste le temps que la première page arrive ; l'écran montre alors des squelettes.
  const nouvelle = q.isPending || q.isPlaceholderData
  const pages = nouvelle ? [] : (q.data?.pages ?? [])
  const entrees = pages.flatMap((p) => p.publications)
  return {
    entrees,
    /** Le nombre de publications qui répondent aux filtres (donné par la première page). */
    total: q.data?.pages[0]?.total ?? 0,
    affichees: entrees.length,
    /** La première page arrive (premier affichage ou nouveau filtre). */
    chargement: nouvelle && !q.isError,
    /** La première page n'a pas pu être lue. */
    echec: q.isError && !q.isFetchNextPageError && entrees.length === 0,
    resteAVoir: !nouvelle && q.hasNextPage,
    suiteEnCours: q.isFetchingNextPage,
    suiteEchec: q.isFetchNextPageError,
    voirPlus: () => {
      if (!q.isFetching) void q.fetchNextPage()
    },
    reessayer: () => void (q.isFetchNextPageError ? q.fetchNextPage() : q.refetch()),
  }
}
