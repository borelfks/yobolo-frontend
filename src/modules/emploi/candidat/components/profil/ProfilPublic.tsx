import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BarChart3, BriefcaseBusiness, CircleCheck, Eye, EyeOff, Globe, GraduationCap, Info, MapPin, Pencil, Settings2 } from 'lucide-react'
import { useRegions } from '@/data/hooks'
import { nomCourt } from '@/modules/emploi/candidat/candidatCandidature'
import { enregistrerProfil } from '@/modules/emploi/candidat/candidatProfil'
import { ChoixVisibilite, StatutProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { Encadre } from '@/shared/blocs/Formulaire'
import { ImageParDefaut } from '@/shared/blocs/ImageParDefaut'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Switch } from '@/shared/shadcn/switch'
import { Lien } from '@/shared/ui/Lien'
import type { Compte, ProfilPro, VisibiliteProfilPro } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { montreAuxEntreprises } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'

/** « 2023-01 » → la date du premier du mois. */
const mois = (m: string) => new Date(`${m}-01T00:00:00`)

/**
 * « Profil professionnel public » (document du client, écran 2.3,
 * 2026-12-28) : le profil tel que les entreprises le consultent, sans les
 * coordonnées privées. « Aperçu entreprise » allumé : seulement ce que la
 * personne leur montre (Confidentialité et visibilité) ; éteint : tout, les
 * rubriques cachées marquées « Masqué aux entreprises ». À droite, la
 * visibilité du profil (changée tout de suite), « Modifier mon profil » et « Gérer la visibilité ».
 */
export function ProfilPublic({ compte, profil }: { compte: Compte; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil.public' })
  const { t: tm } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  const { t: tc } = useTranslation()
  const regions = useRegions()
  const [apercu, setApercu] = useState(true)
  const visible = profil?.visibilite.profil ?? true
  const montre = (cle: keyof VisibiliteProfilPro) => !profil || montreAuxEntreprises(profil, cle)
  const voit = (cle: keyof VisibiliteProfilPro) => !apercu || montre(cle)
  const photo = profil?.photo || compte.avatar
  const pays = profil?.pays ?? regions.find((r) => r.nom === compte.region || r.id === compte.region)?.pays
  const lieu = [profil?.ville ?? compte.ville, pays].filter(Boolean).join(', ')
  const statut = profil?.statut

  const changerVisibilite = async (v: boolean) => {
    try {
      await enregistrerProfil(compte.id, profil, { visibilite: { ...(profil?.visibilite ?? { profil: true, salaire: false, ageNationalite: false, whatsapp: true }), profil: v } })
      toast.success(v ? tm('visibiliteCarte.affiche') : tm('visibiliteCarte.masque'))
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    }
  }

  /** Le titre d'une rubrique, marqué « Masqué aux entreprises » quand elle leur est cachée (hors aperçu). */
  const titre = (texte: string, cle: keyof VisibiliteProfilPro) => (
    <span className="flex flex-wrap items-center gap-2">
      {texte}
      {!montre(cle) && (
        <Badge variant="gray">
          <EyeOff aria-hidden />
          {t('masque')}
        </Badge>
      )}
    </span>
  )

  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <CarteCompte className="gap-4">
        <EnTeteCompte titre={t('titre')} texte={t('texte')} />
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <label className="flex items-center gap-3 rounded-lg border border-border px-4 py-2.5 text-sm font-bold text-foreground">
            <Eye className="size-5 text-primary" aria-hidden />
            {t('apercu')}
            <Switch checked={apercu} onCheckedChange={setApercu} />
          </label>
          <span className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold ${visible ? 'bg-success-soft text-success' : 'bg-secondary text-foreground-soft'}`}>
            {visible ? <CircleCheck className="size-5 shrink-0" aria-hidden /> : <EyeOff className="size-5 shrink-0" aria-hidden />}
            {visible ? (statut === 'Validé' ? t('visible') : t('visibleApres')) : t('cache')}
          </span>
        </div>
      </CarteCompte>

      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-4">
        <Carte className="gap-4">
          <div className="flex items-start gap-4">
            <span className="block size-24 shrink-0 overflow-hidden rounded-lg sm:size-36">
              {photo && voit('photo') ? <img src={photo} alt={tm('photoAlt', { nom: compte.name })} className="size-full object-cover" /> : <ImageParDefaut civilite={compte.civilite} />}
            </span>
            <div className="flex min-w-0 flex-col items-start gap-2">
              <h2 className="text-titre-sm font-extrabold [overflow-wrap:anywhere] text-foreground">{nomCourt(compte.name)}</h2>
              {voit('poste') && profil?.metiers.length ? (
                <span className="flex items-start gap-2 rounded-md bg-primary-wash px-2.5 py-1 text-sm font-bold text-foreground">
                  <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{profil.metiers.join(' · ')}</span>
                </span>
              ) : null}
              {lieu && (
                <span className="flex items-center gap-2 text-sm text-foreground-soft">
                  <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                  {lieu}
                </span>
              )}
              <StatutProfil statut={statut} />
            </div>
          </div>
          {profil?.apropos && <p className="text-sm [overflow-wrap:anywhere] whitespace-pre-line text-foreground">{profil.apropos}</p>}

          {voit('formation') && (
            <Rubrique icone={GraduationCap} titre={titre(t('formation'), 'formation')}>
              {profil?.diplomes.length ? (
                <Chronologie elements={profil.diplomes.map((d) => ({ id: d.id, titre: d.intitule, lignes: [d.etablissement, d.annee] }))} />
              ) : (
                <Vide />
              )}
            </Rubrique>
          )}
          {voit('experience') && (
            <Rubrique icone={BriefcaseBusiness} titre={titre(t('experience'), 'experience')}>
              {profil?.experiences.length ? (
                <Chronologie
                  elements={profil.experiences.map((x) => ({
                    id: x.id,
                    titre: x.poste,
                    lignes: [[x.entreprise, x.ville].filter(Boolean).join(', '), `${formaterDate(mois(x.debut), 'moisAnnee')} – ${x.fin ? formaterDate(mois(x.fin), 'moisAnnee') : t('aujourdhui')}`],
                  }))}
                />
              ) : (
                <Vide />
              )}
            </Rubrique>
          )}
          {voit('competences') && (
            <Rubrique icone={Settings2} titre={titre(t('competences'), 'competences')}>
              {profil?.competences.length ? (
                <span className="flex flex-wrap gap-1.5">
                  {profil.competences.map((c) => (
                    <Badge key={c} variant="blue" className="h-auto min-h-6 py-0.5 whitespace-normal">
                      {c}
                    </Badge>
                  ))}
                </span>
              ) : (
                <Vide />
              )}
            </Rubrique>
          )}
          <Rubrique icone={Globe} titre={t('langues')}>
            <span className="text-sm text-foreground-soft">
              {[profil?.langues.map((l) => `${l.langue} (${tc(`emploi.niveauxLangue.${l.niveau}`)})`).join(' · '), profil?.mobiliteCemac ? t('mobiliteCemac', { pays: pays ?? '' }) : pays && t('mobilite', { lieu: pays })]
                .filter(Boolean)
                .join(' · ') || tm('nonPrecise')}
            </span>
          </Rubrique>
        </Carte>

        <div className="flex min-w-0 flex-col gap-2 lg:gap-4">
          <Carte className="gap-3.5">
            <TitreCarte icone={BarChart3}>{tm('visibilite.titre')}</TitreCarte>
            <ChoixVisibilite visible={visible} onChange={(v) => void changerVisibilite(v)} />
            <Encadre ton="info" icone={Info}>
              {t('coordonnees')}
            </Encadre>
            <Button asChild>
              <Lien to={ROUTES.monProfil('modifier')}>
                <Pencil aria-hidden />
                {t('modifier')}
              </Lien>
            </Button>
            <Button asChild variant="outline">
              <Lien to={ROUTES.monProfil('confidentialite')}>
                <Eye aria-hidden />
                {t('gerer')}
              </Lien>
            </Button>
          </Carte>
          <Encadre ton="info" icone={Info} className="mx-4 lg:mx-0">
            {t('verifiees')}
          </Encadre>
        </div>
      </div>
    </div>
  )
}

/** Une rubrique du profil : l'icône et le titre à gauche, le contenu à droite (l'un sous l'autre sur téléphone). */
function Rubrique({ icone: Icone, titre, children }: { icone: typeof Globe; titre: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:gap-4">
      <h3 className="flex w-44 shrink-0 items-start gap-2 text-sm font-bold text-foreground">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        {titre}
      </h3>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  )
}

/** Une suite d'éléments reliés par un trait (formations, expériences), le plus récent en haut. */
function Chronologie({ elements }: { elements: { id: string; titre: string; lignes: (string | undefined)[] }[] }) {
  return (
    <ol className="flex flex-col">
      {elements.map((x, i) => (
        <li key={x.id} className="relative flex gap-3 pb-3 last:pb-0">
          <span className="relative flex w-3 shrink-0 justify-center">
            <span className={`mt-1.5 size-3 rounded-full border-2 border-primary ${i === 0 ? 'bg-primary' : 'bg-card'}`} />
            {i < elements.length - 1 && <span className="absolute top-5 bottom-0 w-px bg-border" />}
          </span>
          <div className="flex min-w-0 flex-col">
            <b className="text-sm [overflow-wrap:anywhere] text-foreground">{x.titre}</b>
            {x.lignes.filter(Boolean).map((l) => (
              <span key={l} className="text-sm [overflow-wrap:anywhere] text-foreground-soft">
                {l}
              </span>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

function Vide() {
  const { t } = useTranslation('candidat', { keyPrefix: 'monProfil' })
  return <span className="text-sm text-muted-foreground">{t('nonPrecise')}</span>
}
