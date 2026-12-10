import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import type { ReponseAvis } from '@/shared/types'
import { dateDesDonnees } from '@/shared/utils/dates'
import { notifier } from '@/shared/utils/notifications'

/** L'avis auquel l'école répond : son identifiant, sa réponse actuelle, le compte de son auteur. */
type AvisRepondu = { id: string; reponse?: ReponseAvis; compteId?: string }

/**
 * La réponse d'une école (établissement ou auto-école) à un avis de sa page :
 * Répondre / Modifier, Publier, Retirer. Enregistrée sur l'avis ; l'auteur
 * est prévenu de la première réponse s'il a un compte.
 */
export function useReponseAvis(avis: AvisRepondu, table: 'avisEtablissements' | 'avisAutoEcoles' | 'avisConsultants', nomEcole: string) {
  const { t } = useTranslation('reviews', { keyPrefix: 'reponse' })
  const [ouverte, setOuverte] = useState(false)
  const [texte, setTexte] = useState(avis.reponse?.texte ?? '')
  const publier = async () => {
    if (texte.trim().length < 2) return void toast.error(t('tropCourte'))
    await data.update(table, avis.id, { reponse: { texte: texte.trim(), le: dateDesDonnees() } })
    if (avis.compteId && !avis.reponse)
      await notifier(avis.compteId, { type: 'review', titre: t('notification.titre'), texte: t('notification.texte', { school: nomEcole }), quand: t('notification.quand'), vers: window.location.pathname })
    setOuverte(false)
    toast.success(t('publiee'))
  }
  const retirer = async () => {
    await data.update(table, avis.id, { reponse: undefined })
    setTexte('')
    toast.success(t('retiree'))
  }
  const annuler = () => {
    setOuverte(false)
    setTexte(avis.reponse?.texte ?? '')
  }
  return { ouverte, ouvrir: () => setOuverte(true), texte, setTexte, publier, retirer, annuler, existe: !!avis.reponse }
}

export type ReponseEnCours = ReturnType<typeof useReponseAvis>
