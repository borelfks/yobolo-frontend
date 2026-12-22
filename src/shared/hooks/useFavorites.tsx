import { createContext, use, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, useCollectionWhenReady } from '@/data'
import type { Favorite, FavoriteKind } from '@/shared/types'
import { CLES_DOSSIERS, DOSSIERS_FAVORIS } from '@/shared/utils/favoris'

/** La ligne d'un favori d'un compte : `<compte>:<élément>`. */
const cleFavori = (compteId: string, id: string) => `${compteId}:${id}`

type FavoritesValue = {
  favorites: Favorite[]
  folders: string[]
  isFavorite: (id: string) => boolean
  /** Ce compte peut-il garder ce genre d'élément ? (une école : les offres d'emploi seulement) */
  peutGarder: (kind: FavoriteKind) => boolean
  toggle: (id: string, kind: FavoriteKind, folder?: string) => void
  add: (id: string, kind: FavoriteKind, folder?: string) => void
  remove: (id: string) => void
  clear: () => void
}


const FavoritesContext = createContext<FavoritesValue | null>(null)

/**
 * Les favoris du compte connecté (`compteId`, donné par la session) : chaque
 * compte a les siens, même quand plusieurs comptes se servent du même navigateur.
 * `genres` : ce qu'il peut garder (tout, par défaut ; une école : les offres).
 */
export function FavoritesProvider({ compteId, genres, children }: { compteId?: string; genres?: FavoriteKind[]; children: ReactNode }) {
  const { t } = useTranslation()
  const folderLabel = (folder: string) => (folder in CLES_DOSSIERS ? t(CLES_DOSSIERS[folder as keyof typeof CLES_DOSSIERS]) : folder)
  // Les favoris sont dans la base de test (collection « favoris ») ; vide le temps qu'elle s'ouvre.
  const lignes = useCollectionWhenReady('favoris').filter((f) => !!compteId && f.compteId === compteId)
  const favorites: Favorite[] = lignes.map(({ element, kind, folder, vignette }) => ({ id: element, kind, folder, vignette }))
  const isFavorite = (id: string) => favorites.some((f) => f.id === id)
  const peutGarder = (kind: FavoriteKind) => !!compteId && (!genres || genres.includes(kind))
  const add = (id: string, kind: FavoriteKind, folder = 'Mes formations') => {
    if (!compteId || !peutGarder(kind) || isFavorite(id)) return
    void data.put('favoris', { id: cleFavori(compteId, id), compteId, element: id, kind, folder })
    toast.success(t('favorites.added'), { description: t('favorites.folder', { folder: folderLabel(folder) }) })
  }
  const remove = (id: string) => {
    if (!compteId) return
    void data.remove('favoris', cleFavori(compteId, id))
    toast(t('favorites.removed'))
  }
  const value: FavoritesValue = {
    favorites,
    folders: [...DOSSIERS_FAVORIS],
    isFavorite,
    peutGarder,
    add,
    remove,
    toggle: (id, kind, folder) => (isFavorite(id) ? remove(id) : add(id, kind, folder)),
    clear: () => {
      lignes.forEach((f) => void data.remove('favoris', f.id))
      toast(t('favorites.cleared'))
    },
  }
  return <FavoritesContext value={value}>{children}</FavoritesContext>
}

export function useFavorites() {
  const ctx = use(FavoritesContext)
  if (!ctx) throw new Error('useFavorites hors de FavoritesProvider')
  return ctx
}
