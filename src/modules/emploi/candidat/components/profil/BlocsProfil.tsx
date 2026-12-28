import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Camera, CircleAlert, CircleCheck, Clock, ShieldCheck, ShieldX, type LucideIcon } from 'lucide-react'
import { data } from '@/data'
import type { EtatPieces } from '@/modules/emploi/candidat/candidatProfil'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { RadioGroup, RadioGroupCard } from '@/shared/shadcn/radio-group'
import type { Compte, ProfilPro } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { lireImage, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'

/** L'état du profil en une pastille : vérifié et validé, vérification en cours, non validé, à compléter (pas encore envoyé). */
export function StatutProfil({ statut, grand = false }: { statut?: ProfilPro['statut']; grand?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.statut' })
  const [ton, Icone, cle]: [string, LucideIcon, 'valide' | 'attente' | 'refuse' | 'aCompleter'] =
    statut === 'Validé'
      ? ['bg-success-soft text-success', ShieldCheck, 'valide']
      : statut === 'En attente'
        ? ['bg-warning-soft text-warning-strong', Clock, 'attente']
        : statut === 'Refusé'
          ? ['bg-destructive-soft text-destructive-hover', ShieldX, 'refuse']
          : ['bg-secondary text-foreground-soft', CircleAlert, 'aCompleter']
  return (
    <span className={cn('inline-flex w-fit items-center gap-2 rounded-md font-bold', ton, grand ? 'px-3.5 py-2 text-base' : 'px-2.5 py-1 text-sm')}>
      <Icone className={grand ? 'size-5' : 'size-4'} aria-hidden />
      {t(cle)}
    </span>
  )
}

/** L'état d'une catégorie de pièces, en badge : à fournir, optionnel, à envoyer, en cours de vérification, vérifiée, action requise. */
export function BadgePieces({ etat, pluriel = false }: { etat: EtatPieces; pluriel?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.pieces' })
  const variante = ({ aFournir: 'amber', optionnel: 'gray', aEnvoyer: 'blue', enVerification: 'green', verifiee: 'green', actionRequise: 'amber' } as const)[etat]
  const Icone = etat === 'verifiee' || etat === 'enVerification' ? CircleCheck : etat === 'aFournir' || etat === 'actionRequise' ? CircleAlert : undefined
  return (
    <Badge variant={variante} className="h-auto min-h-6 py-0.5 whitespace-normal">
      {Icone && <Icone aria-hidden />}
      {etat === 'verifiee' && pluriel ? t('verifiees') : t(etat)}
    </Badge>
  )
}

/**
 * Le choix de la visibilité du profil (images du client) : « Visible aux
 * entreprises après validation » ou « Masquer mon profil », chacun en carte
 * avec son rond et sa phrase ; `court` : les titres seuls (téléphone, colonne étroite).
 */
export function ChoixVisibilite({ visible, onChange, court = false, disabled }: { visible: boolean; onChange: (visible: boolean) => void; court?: boolean; disabled?: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.visibilite' })
  return (
    <RadioGroup value={visible ? 'visible' : 'masque'} onValueChange={(v) => onChange(v === 'visible')} aria-label={t('titre')} className="gap-2.5" disabled={disabled}>
      {(['visible', 'masque'] as const).map((v) => (
        <RadioGroupCard key={v} value={v} className="items-start gap-3 p-3.5 data-[state=checked]:border-success data-[state=checked]:bg-success-soft">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-input bg-card group-data-[state=checked]:border-primary">
            <span className="size-2.5 rounded-full bg-primary opacity-0 group-data-[state=checked]:opacity-100" />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <b className="text-sm text-foreground">{t(`${v}.titre`)}</b>
            {!court && <span className="text-sm text-foreground-soft">{t(`${v}.texte`)}</span>}
          </span>
        </RadioGroupCard>
      ))}
    </RadioGroup>
  )
}

/**
 * La photo du profil (« Modifier mon profil ») : ronde, l'appareil photo posé
 * dessus, puis le nom, « Photo de profil », ses formats et « Changer la
 * photo ». Une seule photo depuis que Mon profil et le profil professionnel
 * sont réunis : enregistrée tout de suite, sur le compte et sur le profil professionnel.
 */
export function PhotoProfil({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.photo' })
  const champ = useRef<HTMLInputElement>(null)
  const [enCours, setEnCours] = useState(false)
  const photo = profil?.photo || compte.avatar
  const changer = async (fichier?: File) => {
    if (!fichier) return
    if (!fichier.type.startsWith('image/')) return void toast.error(t('erreurs.type'))
    if (fichier.size > TAILLE_MAX_PHOTO) return void toast.error(t('erreurs.taille'))
    setEnCours(true)
    try {
      const image = await lireImage(fichier)
      await data.update('comptes', compte.id, { avatar: image })
      if (profil) await data.update('profilsPro', profil.id, { photo: image })
      toast.success(t('changee'))
    } catch (err) {
      console.error(err)
      toast.error(t('erreurs.lecture'))
    } finally {
      setEnCours(false)
    }
  }
  return (
    <div className="flex items-center gap-4 rounded-lg bg-primary-wash p-4 sm:gap-6 sm:p-5">
      <div className="relative shrink-0">
        <span className={cn('block size-24 overflow-hidden rounded-full border-4 border-card sm:size-32', enCours && 'opacity-60')}>
          {photo ? <img src={photo} alt={t('alt', { nom: compte.name })} className="size-full object-cover" /> : <ImageParDefaut civilite={compte.civilite} />}
        </span>
        <Button type="button" variant="outline" size="icon" className="absolute right-0 bottom-0 size-10 rounded-full bg-card shadow-thumb" onClick={() => champ.current?.click()} aria-label={t('changer')}>
          <Camera aria-hidden />
        </Button>
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1 sm:border-l sm:border-border sm:pl-6">
        <b className="text-lg font-extrabold [overflow-wrap:anywhere] text-foreground">{compte.name}</b>
        <span className="text-sm font-semibold text-foreground">{t('titre')}</span>
        <span className="text-xs text-muted-foreground">{t('formats')}</span>
        <Button type="button" variant="outline" size="md" className="mt-2" loading={enCours} onClick={() => champ.current?.click()}>
          <Camera aria-hidden />
          {t('changer')}
        </Button>
      </div>
      <EntreeFichier
        ref={champ}
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(ev) => {
          void changer(ev.target.files?.[0])
          ev.target.value = ''
        }}
      />
    </div>
  )
}

/** Une information de la fiche : l'icône, le libellé en gras, puis la valeur (« Non précisé » sans valeur). */
export function InfoProfil({ icone: Icone, libelle, children }: { icone: LucideIcon; libelle: string; children?: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <Icone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <div className="flex min-w-0 flex-col">
        <b className="text-sm text-foreground">{libelle}</b>
        <span className="text-sm [overflow-wrap:anywhere] text-foreground-soft">{children || t('nonPrecise')}</span>
      </div>
    </div>
  )
}
