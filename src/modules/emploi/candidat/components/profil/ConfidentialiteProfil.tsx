import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BarChart3, BriefcaseBusiness, CalendarDays, GraduationCap, IdCard, Image, Info, Lock, Phone, Shield, Sparkles, UserCheck, type LucideIcon } from 'lucide-react'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { ChoixVisibilite } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Checkbox } from '@/shared/shadcn/checkbox'
import type { Compte, ProfilPro, VisibiliteProfilPro } from '@/shared/types'
import { montreAuxEntreprises } from '@/shared/utils/emploi'

/** Les informations que la personne choisit de montrer, dans l'ordre de l'écran du client. */
const VISIBLES: { cle: 'photo' | 'poste' | 'competences' | 'formation' | 'experience'; icone: LucideIcon }[] = [
  { cle: 'photo', icone: Image },
  { cle: 'poste', icone: BriefcaseBusiness },
  { cle: 'competences', icone: Sparkles },
  { cle: 'formation', icone: GraduationCap },
  { cle: 'experience', icone: UserCheck },
]
/** Celles qui restent privées, toujours (cadenas). */
const PRIVEES: { cle: 'coordonnees' | 'naissance' | 'identite'; icone: LucideIcon }[] = [
  { cle: 'coordonnees', icone: Phone },
  { cle: 'naissance', icone: CalendarDays },
  { cle: 'identite', icone: IdCard },
]
const DEFAUT: VisibiliteProfilPro = { profil: true, salaire: false, ageNationalite: false, whatsapp: true }

/**
 * « Confidentialité et visibilité » (document du client, écran 2.4,
 * 2026-12-28) : la visibilité du profil (visible aux entreprises après
 * validation, ou masqué), les informations qu'elles voient (photo, poste
 * ciblé, compétences, formation, expérience ; les coordonnées, la date de
 * naissance et les pièces d'identité restent privées), le partage du dossier
 * réservé à l'entreprise d'une candidature. Remplace Paramètres › Emploi.
 * Chaque choix s'enregistre tout de suite (demande du 2026-12-28 : ni
 * « Annuler » ni « Enregistrer mes préférences », ni « Contrôle rapide »).
 */
export function ConfidentialiteProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.confidentialite' })
  const { t: tm } = useTranslation('candidat', { keyPrefix: 'profilPro' })
  const { t: tc } = useTranslation()
  const enregistree = profil?.visibilite ?? DEFAUT
  const montre = (cle: (typeof VISIBLES)[number]['cle']) => montreAuxEntreprises({ visibilite: enregistree }, cle)

  /** Enregistre un choix tout de suite, avec un court message. */
  const sauver = async (visibilite: Partial<VisibiliteProfilPro>, message: string) => {
    try {
      await enregistrerProfil(compte.id, profil, { visibilite: { ...enregistree, ...visibilite } })
      toast.success(message, { id: 'confidentialite' })
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <CarteCompte>
        <EnTeteCompte titre={t('titre')} texte={t('texte')} />
      </CarteCompte>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-3.5">
            <TitreCarte icone={BarChart3}>{tm('visibilite.titre')}</TitreCarte>
            <ChoixVisibilite visible={enregistree.profil} onChange={(v) => void sauver({ profil: v }, v ? tm('visibiliteCarte.affiche') : tm('visibiliteCarte.masque'))} />
          </Carte>
          <Carte className="gap-3.5">
            <TitreCarte icone={GraduationCap}>{t('candidatures')}</TitreCarte>
            <div className="flex items-start gap-3 rounded-lg border border-success bg-success-soft p-3.5">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-primary bg-card" aria-hidden>
                <span className="size-2.5 rounded-full bg-primary" />
              </span>
              <span className="flex flex-col gap-0.5">
                <b className="text-sm text-foreground">{t('partage')}</b>
                <span className="text-sm text-foreground-soft">{t('partageTexte')}</span>
              </span>
            </div>
          </Carte>
        </div>
        <Carte className="gap-3">
          <TitreCarte icone={Shield}>{t('informations')}</TitreCarte>
          <p className="-mt-1 text-sm text-foreground-soft">{t('informationsTexte')}</p>
          <ul className="flex flex-col rounded-lg border border-border">
            {VISIBLES.map(({ cle, icone: Icone }) => (
              <li key={cle} className="border-b border-border last:border-b-0">
                <label className="flex cursor-pointer items-center gap-3 px-3.5 py-3">
                  <Checkbox checked={montre(cle)} onCheckedChange={(v) => void sauver({ [cle]: v === true }, t('enregistre'))} />
                  <Icone className="size-5 shrink-0 text-primary" aria-hidden />
                  <span className="text-sm font-bold text-foreground">{t(`visibles.${cle}`)}</span>
                </label>
              </li>
            ))}
          </ul>
          <ul className="flex flex-col rounded-lg bg-muted">
            {PRIVEES.map(({ cle, icone: Icone }) => (
              <li key={cle} className="flex items-center gap-3 border-b border-border px-3.5 py-3 last:border-b-0">
                <Checkbox checked={false} disabled aria-label={t(`privees.${cle}`)} />
                <Icone className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1 text-sm text-foreground">{t(`privees.${cle}`)}</span>
                <Lock className="size-4 shrink-0 text-muted-foreground" aria-label={t('prive')} />
              </li>
            ))}
          </ul>
        </Carte>
      </div>
      <Encadre ton="info" icone={Info} className="mx-4 lg:mx-0">
        {t('pieces')}
      </Encadre>
    </div>
  )
}
