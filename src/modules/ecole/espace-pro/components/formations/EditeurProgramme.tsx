import { useTranslation } from 'react-i18next'
import { Plus, X } from 'lucide-react'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { Label } from '@/shared/shadcn/label'
import { Textarea } from '@/shared/shadcn/textarea'
import { nouveauSemestre, type SemestreSaisi } from '@/modules/ecole/espace-pro/proData'

/**
 * Le programme d'une formation dans « Créer une formation » : un bloc par
 * semestre (année, semestre, volume horaire, matières, une par ligne), une
 * croix pour le retirer, puis « Ajouter un semestre ».
 */
export function EditeurProgramme({ id, semestres, onChange }: { id: string; semestres: SemestreSaisi[]; onChange: (s: SemestreSaisi[]) => void }) {
  const { t } = useTranslation('pro', { keyPrefix: 'creer.programme' })
  const changer = (cle: string, champ: keyof Omit<SemestreSaisi, 'cle'>, valeur: string) => onChange(semestres.map((s) => (s.cle === cle ? { ...s, [champ]: valeur } : s)))
  return (
    <div className="flex flex-col gap-3">
      {semestres.length === 0 && <p className="rounded-md bg-muted px-3.5 py-3 text-sm text-muted-foreground">{t('vide')}</p>}
      {semestres.map((s, i) => {
        const base = `${id}-${s.cle}`
        return (
          <fieldset key={s.cle} className="flex min-w-0 flex-col gap-3 rounded-md border border-border p-4">
            <legend className="sr-only">{t('legende', { n: i + 1 })}</legend>
            <div className="flex items-start gap-2">
              <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_120px]">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={`${base}-annee`}>{t('annee')}</Label>
                  <Input id={`${base}-annee`} value={s.annee} maxLength={60} placeholder={t('anneeExemple')} onChange={(e) => changer(s.cle, 'annee', e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={`${base}-semestre`}>{t('semestre')}</Label>
                  <Input id={`${base}-semestre`} value={s.semestre} maxLength={60} placeholder={t('semestreExemple')} onChange={(e) => changer(s.cle, 'semestre', e.target.value)} />
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor={`${base}-heures`}>{t('heures')}</Label>
                  <Input id={`${base}-heures`} type="number" inputMode="numeric" min={0} max={2000} value={s.heures} placeholder="300" onChange={(e) => changer(s.cle, 'heures', e.target.value)} />
                </div>
              </div>
              <Button type="button" variant="ghost" size="icon-sm" className="mt-6" aria-label={t('retirer', { n: i + 1 })} onClick={() => onChange(semestres.filter((x) => x.cle !== s.cle))}>
                <X aria-hidden />
              </Button>
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={`${base}-matieres`}>{t('matieres')}</Label>
              <Textarea id={`${base}-matieres`} rows={4} value={s.matieres} placeholder={t('matieresExemple')} onChange={(e) => changer(s.cle, 'matieres', e.target.value)} />
              <span className="text-xs font-medium text-muted-foreground">{t('matieresAide')}</span>
            </div>
          </fieldset>
        )
      })}
      <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => onChange([...semestres, nouveauSemestre(semestres, t('semestreNumero', { n: semestres.length + 1, lng: 'fr' }))])}>
        <Plus aria-hidden />
        {t('ajouter')}
      </Button>
    </div>
  )
}
