import { useTranslation } from 'react-i18next'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import { ActionAvis } from '@/modules/ecole/avis/components/BlocsAvis'
import type { ReponseEnCours } from '@/modules/ecole/avis/hooks/useReponseAvis'

/** Sous un avis de sa page, pour l'école : « Répondre » (ou « Modifier la réponse ») et « Retirer la réponse ». */
export function ActionsReponse({ reponse }: { reponse: ReponseEnCours }) {
  const { t } = useTranslation('reviews', { keyPrefix: 'reponse' })
  if (reponse.ouverte) return null
  return (
    <>
      <ActionAvis onClick={reponse.ouvrir}>{reponse.existe ? t('modifier') : t('repondre')}</ActionAvis>
      {reponse.existe && (
        <ActionAvis actif ton="destructive" onClick={() => void reponse.retirer()}>
          {t('retirer')}
        </ActionAvis>
      )}
    </>
  )
}

/** Le champ de la réponse de l'école, avec « Publier la réponse » et « Annuler ». */
export function FormulaireReponse({ reponse }: { reponse: ReponseEnCours }) {
  const { t } = useTranslation('reviews', { keyPrefix: 'reponse' })
  if (!reponse.ouverte) return null
  return (
    <div className="mt-1 flex flex-col gap-2">
      <Textarea value={reponse.texte} onChange={(ev) => reponse.setTexte(ev.target.value)} rows={3} aria-label={t('libelle')} placeholder={t('exemple')} className="min-h-[88px]" />
      <div className="flex gap-2">
        <Button size="md" onClick={() => void reponse.publier()}>
          {t('publier')}
        </Button>
        <Button size="md" variant="outline" onClick={reponse.annuler}>
          {t('annuler')}
        </Button>
      </div>
    </div>
  )
}
