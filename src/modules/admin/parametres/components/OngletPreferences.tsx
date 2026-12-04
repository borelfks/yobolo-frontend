import { useState, type FormEvent } from 'react'
import { aChange } from '@/shared/utils/modifications'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LANGUES, langueActive } from '@/i18n'
import { CarteSection } from '@/shared/blocs/Cartes'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Administrateur } from '@/shared/types'
import { PERIODES, type Periode } from '@/shared/utils/periodes'
import { enregistrerReglages, LIGNES_PAR_PAGE, preferencesDe, type PreferencesAffichage } from '@/modules/admin/parametres/reglagesAdmin'
import { GrilleChamps, PiedParametres } from './Formulaire'
import { Champ } from '@/shared/blocs/Formulaire'

/** L'ordre des périodes de la planche : 30 jours d'abord. */
const ORDRE_PERIODES: Periode[] = ['30', ...PERIODES.filter((p) => p !== '30')]

/**
 * Paramètres › Préférences : langue de l'interface (changée tout de suite) et
 * affichage des données (période par défaut des statistiques, lignes par page
 * du journal, format des exports), enregistrés sur la ligne de l'administrateur.
 */
export function OngletPreferences({ moi }: { moi: Administrateur }) {
  const { t, i18n } = useTranslation('admin-parametres')
  const { t: tc } = useTranslation()
  const [prefs, setPrefs] = useState<PreferencesAffichage>(preferencesDe(moi))
  const [enCours, setEnCours] = useState(false)
  const changer = (p: Partial<PreferencesAffichage>) => setPrefs((x) => ({ ...x, ...p }))

  const enregistrer = async (e: FormEvent) => {
    e.preventDefault()
    setEnCours(true)
    try {
      await enregistrerReglages(moi, { preferences: prefs })
      toast.success(t('pied.succes'))
    } catch (err) {
      console.error(err)
      toast.error(t('pied.erreur'))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <form onSubmit={(e) => void enregistrer(e)} className="flex flex-col gap-2 md:gap-4">
      <CarteSection id="langue" titre={t('preferences.langue')}>
        <ToggleGroup type="single" variant="outline" value={langueActive(i18n.language)} onValueChange={(v) => v && void i18n.changeLanguage(v)} aria-label={t('preferences.langue')} className="flex-wrap">
          {LANGUES.map((l) => (
            <ToggleGroupItem key={l.code} value={l.code} lang={l.code}>
              {tc(l.libelleCle)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CarteSection>
      <CarteSection id="affichage" titre={t('preferences.affichage')}>
        <GrilleChamps>
          <Champ id="pref-periode" label={t('preferences.periode')}>
            <Select value={prefs.periode} onValueChange={(v) => changer({ periode: v as Periode })}>
              <SelectTrigger id="pref-periode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ORDRE_PERIODES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`preferences.periodes.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Champ>
          <Champ id="pref-lignes" label={t('preferences.lignes')}>
            <Select value={String(prefs.lignes)} onValueChange={(v) => changer({ lignes: Number(v) })}>
              <SelectTrigger id="pref-lignes">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIGNES_PAR_PAGE.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Champ>
          <Champ id="pref-export" label={t('preferences.export')}>
            <Select value={prefs.export} onValueChange={(v) => changer({ export: v === 'pdf' ? 'pdf' : 'csv' })}>
              <SelectTrigger id="pref-export">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">{t('preferences.formats.csv')}</SelectItem>
                <SelectItem value="pdf">{t('preferences.formats.pdf')}</SelectItem>
              </SelectContent>
            </Select>
          </Champ>
        </GrilleChamps>
      </CarteSection>
      <PiedParametres onAnnuler={() => setPrefs(preferencesDe(moi))} enCours={enCours} modifie={aChange(prefs, preferencesDe(moi))} />
    </form>
  )
}
