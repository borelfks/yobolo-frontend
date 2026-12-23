import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ImagePlus, Play } from 'lucide-react'
import { data } from '@/data'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { useMedias, useRubriquesGalerie } from '@/data/hooks'
import { actifsDansLOrdre } from '@/shared/utils/referentiels'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { lireFichier, TAILLE_MAX_DOCUMENT, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { changerMediaPresentation, changerVisuel } from '@/modules/ecole/espace-pro/proFichiers'
import { cn } from '@/shared/utils/cn'
import type { Etablissement, MediaEtablissement } from '@/shared/types'
import { BoutonFichier, CartePro, MenuPlus } from '@/shared/blocs/BlocsPro'
import { Button } from '@/shared/shadcn/button'
import { Champ, ListeDeroulante } from '@/shared/blocs/Formulaire'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'

type Filtre = 'toutes' | 'photos' | 'videos'

/** Profil › Médias : bannière et logo, photo ou vidéo de présentation (onglet Aperçu de la fiche), puis la galerie (photos et vidéos). */
export function Medias({ ecole }: { ecole: Etablissement }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.medias' })
  const medias = useMedias(ecole.id)
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [vue, setVue] = useState<MediaEtablissement | null>(null)
  const videos = medias.filter((m) => m.video).length
  const montres = medias.filter((m) => filtre === 'toutes' || (filtre === 'videos') === m.video)
  const tropLourd = t('tropLourd')
  const messages = { ok: t('presentation.ajoute'), retire: t('presentation.retire'), tropLourd: t('presentation.tropLourd') }
  const media = ecole.mediaPresentation
  // Un fichier choisi s'ouvre d'abord dans une fenêtre, pour choisir son titre (obligatoire).
  const [nouveau, setNouveau] = useState<{ nom: string; src: string; video: boolean } | null>(null)
  const choisirFichier = async (fichier: File) => {
    const video = fichier.type.startsWith('video/')
    if (fichier.size > (video ? TAILLE_MAX_DOCUMENT : TAILLE_MAX_PHOTO)) return void toast.error(tropLourd)
    setNouveau({ nom: fichier.name, src: await lireFichier(fichier), video })
  }
  const filtres: { id: Filtre; n: number }[] = [
    { id: 'toutes', n: medias.length },
    { id: 'photos', n: medias.length - videos },
    { id: 'videos', n: videos },
  ]
  return (
    <>
      <CartePro titre={t('visuels')}>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-2">
            <b className="text-sm text-foreground">{t('banniere')}</b>
            <img src={ecole.couverture ?? ecole.bandeau ?? ecole.image} alt={t('banniereAlt')} className="h-[150px] w-full rounded-md object-cover" />
            <span className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{t('banniereFormat')}</span>
              <BoutonFichier label={t('modifierBanniere')} accept="image/png,image/jpeg" onFichier={(f) => void changerVisuel(ecole.id, 'banniere', f, { ok: t('banniereChangee'), tropLourd })} />
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <b className="text-sm text-foreground">{t('logo')}</b>
            <div className="flex items-center gap-3.5">
              <img src={ecole.logo ?? ecole.vignette ?? ecole.image} alt={t('logoAlt')} className="size-24 shrink-0 rounded-xl border border-border object-cover" />
              <span className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted-foreground">{t('logoFormat')}</span>
                <span className="text-xs font-medium text-muted-foreground">{t('logoTaille')}</span>
                <BoutonFichier label={t('changerLogo')} accept="image/png,image/jpeg" className="mt-1 self-start" onFichier={(f) => void changerVisuel(ecole.id, 'logo', f, { ok: t('logoChange'), tropLourd })} />
              </span>
            </div>
          </div>
        </div>
      </CartePro>
      <CartePro titre={t('presentation.titre')} description={t('presentation.aide')}>
        <div className="flex flex-wrap items-center gap-3.5">
          {media ? (
            media.video ? (
              <video src={media.src} muted controls className="h-[150px] w-[220px] max-w-full shrink-0 rounded-md bg-foreground object-cover" />
            ) : (
              <img src={media.src} alt={t('presentation.alt')} className="h-[150px] w-[220px] max-w-full shrink-0 rounded-md object-cover" />
            )
          ) : (
            <span className="grid h-[150px] w-[220px] max-w-full shrink-0 place-items-center rounded-md border-2 border-dashed border-border-strong text-xs font-medium text-muted-foreground">{t('presentation.aucun')}</span>
          )}
          <span className="flex flex-wrap gap-2">
            <BoutonFichier label={media ? t('presentation.remplacer') : t('presentation.choisir')} accept="image/png,image/jpeg,video/mp4" onFichier={(f) => void changerMediaPresentation(ecole.id, f, messages)} />
            {media && (
              <Button variant="ghost" size="sm" className="h-[34px] text-destructive hover:text-destructive" onClick={() => void changerMediaPresentation(ecole.id, null, messages)}>
                {t('presentation.retirer')}
              </Button>
            )}
          </span>
        </div>
      </CartePro>
      <CartePro titre={t('galerie')}>
        <ToggleGroup type="single" variant="outline" size="lg" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('filtrer')} className="flex-wrap">
          {filtres.map((f) => (
            <ToggleGroupItem key={f.id} value={f.id}>
              {t(`filtres.${f.id}`, { n: f.n })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {montres.length === 0 ? (
          <p className="rounded-md bg-muted px-3.5 py-3 text-sm text-muted-foreground">{t('aucun')}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {montres.map((m) => (
              <li key={m.id} className="flex min-w-0 flex-col gap-1.5">
                <div className="relative overflow-hidden rounded-md bg-foreground">
                  <button type="button" onClick={() => setVue(m)} aria-label={t(m.video ? 'voirVideo' : 'voirPhoto')} className="block w-full cursor-pointer">
                    {m.video ? <video src={m.src} muted className="h-[130px] w-full object-cover opacity-85 lg:h-[140px]" /> : <img src={m.src} alt="" className={cn('h-[130px] w-full object-cover lg:h-[140px]', m.video && 'opacity-85')} />}
                    {m.video && (
                      <span className="absolute inset-0 grid place-items-center" aria-hidden>
                        <span className="grid size-10 place-items-center rounded-full bg-card text-primary">
                          <Play className="size-[18px] fill-current" />
                        </span>
                      </span>
                    )}
                  </button>
                  <span className="absolute top-2 left-2 rounded-full bg-foreground/80 px-2 py-0.5 text-legende font-bold text-white">{t(m.video ? 'video' : 'photo')}</span>
                  <MenuPlus
                    label={t('options')}
                    className="absolute top-1.5 right-1.5 size-8 bg-card text-foreground hover:bg-card"
                    actions={[
                      { label: t('voir'), onSelect: () => setVue(m) },
                      { label: t('supprimer'), danger: true, onSelect: async () => { await data.remove('medias', m.id); toast.success(t('supprime')) } },
                    ]}
                  />
                </div>
                <TitreMedia media={m} />
              </li>
            ))}
          </ul>
        )}
        <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border-2 border-dashed border-border-strong bg-surface-faint px-4 py-[22px] text-center focus-within:outline-2 focus-within:outline-ring hover:bg-row-hover">
          <ImagePlus className="size-7 text-primary" aria-hidden />
          <b className="text-ui text-foreground">{t('ajouter')}</b>
          <span className="text-xs font-medium text-muted-foreground">{t('deposer')}</span>
          <span className="text-xs font-medium text-muted-foreground">{t('formats')}</span>
          <EntreeFichier accept="image/png,image/jpeg,video/mp4" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void choisirFichier(f) }} />
        </label>
      </CartePro>
      <Dialog open={vue !== null} onOpenChange={(o) => !o && setVue(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogTitle>{t(vue?.video ? 'video' : 'photo')}</DialogTitle>
          {vue && (vue.video ? <video src={vue.src} controls className="max-h-[70vh] w-full rounded-md" /> : <img src={vue.src} alt="" className="max-h-[70vh] w-full rounded-md object-contain" />)}
        </DialogContent>
      </Dialog>
      <ModaleNouveauMedia ecoleId={ecole.id} media={nouveau} onClose={() => setNouveau(null)} />
    </>
  )
}

/** La liste des titres proposés (table `rubriquesGalerie`). */
function ListeTitres({ id, valeur, onChange, invalide }: { id?: string; valeur: string; onChange: (v: string) => void; invalide?: boolean }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.medias' })
  // Les titres des albums : ceux des établissements ou ceux des auto-écoles.
  const { ecole } = useMonEcole()
  // Les titres que l'équipe YIBOLO garde actifs (Référentiels › Galerie), dans son ordre.
  const rubriques = actifsDansLOrdre(useRubriquesGalerie(ecole.type === 'Auto-école' ? 'auto-ecole' : 'etablissement'))
  return <ListeDeroulante id={id} valeur={valeur} onChange={onChange} invalide={invalide} placeholder={t('choisirTitre')} ariaLabel={t('titreMedia')} options={rubriques.map((r) => ({ value: r.id, label: r.nom }))} />
}

/** Le titre d'une photo ou d'une vidéo de la galerie (obligatoire), affiché sur la fiche ; enregistré dès qu'il est choisi. */
function TitreMedia({ media }: { media: MediaEtablissement }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.medias' })
  const choisir = async (rubrique: string) => {
    if (rubrique === media.rubrique) return
    await data.update('medias', media.id, { rubrique })
    toast.success(t('titreEnregistre'))
  }
  return <ListeTitres valeur={media.rubrique} onChange={(v) => void choisir(v)} />
}

/** Ajouter une photo ou une vidéo : aperçu du fichier choisi et son titre, obligatoire. */
function ModaleNouveauMedia({ ecoleId, media, onClose }: { ecoleId: string; media: { nom: string; src: string; video: boolean } | null; onClose: () => void }) {
  const { t } = useTranslation('pro', { keyPrefix: 'profil.medias' })
  const { t: tp } = useTranslation('pro')
  const [rubrique, setRubrique] = useState('')
  const [erreur, setErreur] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const fermer = () => {
    setRubrique('')
    setErreur(false)
    onClose()
  }
  const enregistrer = async () => {
    if (!media) return
    if (!rubrique) return void setErreur(true)
    setEnvoi(true)
    try {
      await data.create('medias', { etablissementId: ecoleId, src: media.src, video: media.video, rubrique }, 'media')
      toast.success(t('ajoute', { name: media.nom }))
      fermer()
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Dialog open={media !== null} onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="gap-5 sm:max-w-[480px]">
        <DialogHeader className="text-left">
          <DialogTitle>{t(media?.video ? 'nouvelleVideo' : 'nouvellePhoto')}</DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">{media?.nom}</DialogDescription>
        </DialogHeader>
        {media && (media.video ? <video src={media.src} muted controls className="h-[220px] w-full rounded-md bg-foreground object-contain" /> : <img src={media.src} alt="" className="h-[220px] w-full rounded-md bg-muted object-contain" />)}
        <Champ id="media-titre" label={t('titre')} requis erreur={erreur ? t('titreObligatoire') : undefined}>
          <ListeTitres
            id="media-titre"
            valeur={rubrique}
            invalide={erreur}
            onChange={(v) => {
              setRubrique(v)
              setErreur(false)
            }}
          />
        </Champ>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={fermer}>
            {tp('commun.annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void enregistrer()}>
            {t('ajouterMedia')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
