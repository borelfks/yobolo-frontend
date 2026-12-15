import { useTranslation } from 'react-i18next'
import { Plus, X } from 'lucide-react'
import { Champ, ChampTelephone } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'

/**
 * Les autres numéros d'une organisation (école, auto-école, entreprise), en
 * plus du principal : un champ par numéro avec sa croix, puis « Ajouter un
 * numéro » (`max` au plus). Un seul bloc partout où l'on saisit plusieurs
 * numéros (demande du 2026-12-15). `valeurs` : les numéros sans indicatif.
 */
export function ListeTelephones({ id, valeurs, onChange, erreurs = [], max = 3 }: { id: string; valeurs: string[]; onChange: (v: string[]) => void; erreurs?: (string | undefined)[]; max?: number }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-3.5">
      {valeurs.length > 0 && (
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          {valeurs.map((v, i) => (
            <Champ key={i} id={`${id}-${i}`} label={t('telephones.autre', { n: i + 2 })} facultatif erreur={erreurs[i]}>
              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <ChampTelephone id={`${id}-${i}`} taille="md" value={v} aria-invalid={!!erreurs[i] || undefined} onChange={(e) => onChange(valeurs.map((x, j) => (j === i ? e.target.value : x)))} />
                </div>
                <Button type="button" variant="ghost" size="icon" aria-label={t('telephones.retirer', { n: i + 2 })} onClick={() => onChange(valeurs.filter((_, j) => j !== i))}>
                  <X aria-hidden />
                </Button>
              </div>
            </Champ>
          ))}
        </div>
      )}
      {valeurs.length < max && (
        <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => onChange([...valeurs, ''])}>
          <Plus aria-hidden />
          {t('telephones.ajouter')}
        </Button>
      )}
    </div>
  )
}
