import { useTranslation } from 'react-i18next'
import { ArrowRight, Briefcase, Building2, GraduationCap, type LucideIcon } from 'lucide-react'
import { TYPES_ETABLISSEMENT, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import type { GenreEspace } from '@/modules/compte/auth/espaces'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import { Lien } from '@/shared/ui/Lien'
import { ROUTES } from '@/shared/utils/routes'

const ICONES: Record<GenreEspace, LucideIcon> = { ecole: GraduationCap, consultant: Briefcase, entreprise: Building2 }

/**
 * Étape « Espace » de « Créer un espace » : une carte par espace proposé
 * (Devenir consultant, Créer une école, Créer une entreprise).
 */
export function ChoixGenreEspace({ genres, valeur, onChange }: { genres: readonly GenreEspace[]; valeur: GenreEspace; onChange: (g: GenreEspace) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  return (
    <RadioGroup value={valeur} onValueChange={(v) => onChange(v as GenreEspace)} aria-label={t('steps.genre')} className="grid gap-3">
      {genres.map((p) => {
        const Icone = ICONES[p]
        return (
          <RadioGroupCard key={p} value={p}>
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-foreground">
              <Icone className="size-[22px]" aria-hidden />
            </span>
            <span className="flex flex-1 flex-col gap-[3px]">
              <b className="text-base">{t(`profiles.${p}.title`)}</b>
              <span className="text-meta text-muted-foreground">{t(`profiles.${p}.desc`)}</span>
            </span>
          </RadioGroupCard>
        )
      })}
    </RadioGroup>
  )
}

/**
 * Étape « Infos » : le type d'établissement (IPES, CFP, Centre linguistique,
 * Auto-école, Autre établissement), dans une liste déroulante (demande du
 * 2026-12-05) ; la description du type choisi s'affiche dessous.
 */
export function ChoixTypeEtablissement({ valeur, onChange }: { valeur: TypeEtablissement; onChange: (t: TypeEtablissement) => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription.types' })
  return (
    <Champ id="inscription-type" label={t('legende')} requis aide={t(`${valeur}.desc`)}>
      <ListeDeroulante id="inscription-type" grand valeur={valeur} onChange={(v) => onChange(v as TypeEtablissement)} options={TYPES_ETABLISSEMENT.map((k) => ({ value: k, label: t(`${k}.nom`) }))} />
    </Champ>
  )
}

/**
 * Les boutons du bas d'une étape : « Retour » (à la première étape, vers la
 * connexion) et « Continuer » / « Recevoir le code » (flèche) ou « Créer mon compte ».
 */
export function NavigationEtapes({ onRetour, suivant, fleche = true, envoi = false, onSuivant }: { onRetour?: () => void; suivant: string; fleche?: boolean; envoi?: boolean; onSuivant?: () => void }) {
  const { t } = useTranslation('auth', { keyPrefix: 'inscription' })
  return (
    <div className="flex flex-wrap justify-between gap-2.5 pt-1">
      {onRetour ? (
        <Button type="button" variant="outline" size="lg" className="h-12 px-6 text-base" onClick={onRetour}>
          {t('back')}
        </Button>
      ) : (
        <Button asChild variant="outline" size="lg" className="h-12 px-6 text-base">
          <Lien to={ROUTES.signIn}>{t('back')}</Lien>
        </Button>
      )}
      <Button type={onSuivant ? 'button' : 'submit'} size="lg" loading={envoi} onClick={onSuivant} className="h-12 px-6 text-base">
        {suivant}
        {fleche && <ArrowRight className="size-[18px]" aria-hidden />}
      </Button>
    </div>
  )
}
