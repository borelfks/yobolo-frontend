import { toast } from 'sonner'
import { data } from '@/data'
import { lireFichier, lireImage, TAILLE_MAX_DOCUMENT, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'

/** Remplace la bannière (couverture) ou le logo de l'établissement ; la fiche publique suit. */
export async function changerVisuel(id: string, cible: 'banniere' | 'logo', fichier: File, messages: { ok: string; tropLourd: string }) {
  if (fichier.size > TAILLE_MAX_PHOTO) return void toast.error(messages.tropLourd)
  const image = await lireImage(fichier)
  await data.update('etablissements', id, cible === 'logo' ? { logo: image, vignette: image } : { couverture: image, bandeau: image, photoFiche: image })
  toast.success(messages.ok)
}

/** La photo ou la vidéo de présentation (onglet Aperçu de la fiche) : enregistrée dès qu'elle est choisie ; `null` la retire. */
export async function changerMediaPresentation(id: string, fichier: File | null, messages: { ok: string; retire: string; tropLourd: string }) {
  if (!fichier) {
    await data.update('etablissements', id, { mediaPresentation: undefined })
    return void toast.success(messages.retire)
  }
  const video = fichier.type.startsWith('video/')
  if (fichier.size > (video ? TAILLE_MAX_DOCUMENT : TAILLE_MAX_PHOTO)) return void toast.error(messages.tropLourd)
  await data.update('etablissements', id, { mediaPresentation: { src: video ? await lireFichier(fichier) : await lireImage(fichier), video } })
  toast.success(messages.ok)
}
