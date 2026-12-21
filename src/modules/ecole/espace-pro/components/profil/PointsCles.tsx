import { useTranslation } from 'react-i18next'
import { Plus, X } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { ListeDeroulante } from '@/shared/blocs/Formulaire'
import type { PointCle } from '@/shared/types'
import { CLES_ICONES_POINTS_CLES, ICONES_POINTS_CLES, MAX_POINTS_CLES } from '@/shared/utils/pointsCles'

/**
 * Les « points clés » d'une école (tuiles de la présentation, onglet
 * Informations) : trois au plus, chacun avec son icône (liste) et son texte
 * court ; on les ajoute et on les retire sur la page, comme les points forts.
 */
export function PointsCles({ id, valeurs, onChange }: { id: string; valeurs: PointCle[]; onChange: (v: PointCle[]) => void }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.general.pointsCles' })
  const icones = CLES_ICONES_POINTS_CLES.map((cle) => ({ value: cle, label: t(`icones.${cle}`), icone: ICONES_POINTS_CLES[cle] }))
  const changer = (i: number, point: Partial<PointCle>) => onChange(valeurs.map((p, k) => (k === i ? { ...p, ...point } : p)))
  return (
    <div className="flex flex-col gap-2">
      {valeurs.map((p, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <div className="w-full sm:w-56 sm:shrink-0">
            <ListeDeroulante valeur={p.icone} onChange={(v) => changer(i, { icone: v })} options={icones} ariaLabel={t('icone', { n: i + 1 })} />
          </div>
          <Input id={i === 0 ? id : `${id}-${i + 1}`} value={p.texte} maxLength={40} aria-label={t('texte', { n: i + 1 })} placeholder={t('exemple')} onChange={(e) => changer(i, { texte: e.target.value })} className="min-w-0 flex-1" />
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t('retirer', { n: i + 1 })} onClick={() => onChange(valeurs.filter((_, k) => k !== i))}>
            <X aria-hidden />
          </Button>
        </div>
      ))}
      {valeurs.length < MAX_POINTS_CLES && (
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => onChange([...valeurs, { icone: CLES_ICONES_POINTS_CLES[valeurs.length] ?? 'qualite', texte: '' }])}>
          <Plus aria-hidden />
          {t('ajouter')}
        </Button>
      )}
    </div>
  )
}
