import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Briefcase, Camera, ChevronDown, Eye, FileCheck2, FileText, Info, Lightbulb, MapPin, Search, ShieldCheck, Sparkles, Video, type LucideIcon } from 'lucide-react'
import { StatutProfil } from '@/modules/emploi/candidat/components/profil/BlocsProfil'
import { BoutonCvYibolo } from '@/shared/blocs/CvYibolo'
import { EntreeFichier } from '@/shared/blocs/EntreeFichier'
import { Carte, LogoEcole } from '@/shared/blocs/Fiche'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Compte, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { lireImage, TAILLE_MAX_PHOTO } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'

/** Les quatre onglets de « Modifier mon profil candidat » (images du client, 2026-12-29). */
export type OngletProfil = 'infos' | 'projet' | 'parcours' | 'visibilite'

/**
 * Le haut de « Modifier mon profil candidat » : la photo du profil
 * professionnel, le nom, le métier visé et le lieu ; l'état du profil ;
 * « Changer la photo » (JPG, PNG ; enregistrée avec le formulaire).
 */
export function EnTeteProfilCandidat({ compte, profil, photo, metier, lieu, onPhoto }: { compte: Compte; profil?: ProfilPro; photo?: string; metier?: string; lieu: string; onPhoto: (photo: string) => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.edition' })
  const { t: tc } = useTranslation()
  const choisir = async (f?: File) => {
    if (!f) return
    if (!f.type.startsWith('image/')) return void toast.error(tc('cadrePhoto.erreurs.type'))
    if (f.size > TAILLE_MAX_PHOTO) return void toast.error(tc('cadrePhoto.erreurs.taille'))
    try {
      onPhoto(await lireImage(f))
    } catch {
      toast.error(tc('cadrePhoto.erreurs.lecture'))
    }
  }
  return (
    <Carte className="gap-4 max-sm:p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        {photo ? <img src={photo} alt="" className="size-14 shrink-0 rounded-lg object-cover sm:size-24" /> : <LogoEcole nom={compte.name} genre="personne" civilite={compte.civilite} className="size-14 shrink-0 rounded-lg sm:size-24" />}
        <span className="flex min-w-0 flex-col gap-1">
          {/* L'état du profil collé au nom (demande du 2026-12-30). */}
          {/* Sur téléphone aussi, à côté du nom : le nom et le badge un peu resserrés. */}
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5 sm:gap-x-3">
            <b className="text-base leading-tight font-extrabold [overflow-wrap:anywhere] text-foreground sm:text-titre-sm">{compte.name}</b>
            <StatutProfil statut={profil?.statut} className="max-sm:h-6 max-sm:gap-1 max-sm:px-2 max-sm:text-xs max-sm:[&>svg]:size-3.5" />
          </span>
          {metier && (
            <span className="inline-flex items-center gap-1.5 text-sm text-foreground-soft">
              <Briefcase className="size-4 shrink-0" aria-hidden />
              {metier}
            </span>
          )}
          {lieu && (
            <span className="inline-flex items-center gap-1.5 text-sm text-foreground-soft">
              <MapPin className="size-4 shrink-0" aria-hidden />
              {lieu}
            </span>
          )}
        </span>
      </div>
      <div className="flex flex-col items-stretch gap-1 sm:items-center">
        <Button asChild variant="outline" className="cursor-pointer bg-card focus-within:outline-2 focus-within:outline-ring">
          <label>
            <Camera aria-hidden />
            {t('changerPhoto')}
            <EntreeFichier
              accept="image/png,image/jpeg"
              className="sr-only"
              onChange={(ev) => {
                void choisir(ev.target.files?.[0])
                ev.target.value = ''
              }}
            />
          </label>
        </Button>
        <span className="text-center text-xs text-muted-foreground">{t('formatsPhoto')}</span>
      </div>
    </Carte>
  )
}

/**
 * Les onglets d'un formulaire et son contenu (images du client) : sur
 * ordinateur, quatre grands onglets sur une ligne, le contenu dessous ; sur
 * téléphone, une rubrique par ligne, le contenu ouvert sous la rubrique
 * choisie. Le contenu n'est rendu qu'une fois (l'ordre seul change).
 */
export function OngletsFormulaire<T extends string>({ onglets, actif, onChange, children }: { onglets: { cle: T; libelle: string; icone: LucideIcon }[]; actif: T; onChange: (cle: T) => void; children: ReactNode }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.edition' })
  const ORDRES = ['order-1', 'order-3', 'order-5', 'order-7'] as const
  const ORDRES_CONTENU = ['order-2', 'order-4', 'order-6', 'order-8'] as const
  const rang = Math.max(0, onglets.findIndex((o) => o.cle === actif))
  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-4 lg:gap-3">
      <span className="sr-only">{t('ongletsAria')}</span>
      {onglets.map((o, i) => {
        const Icone = o.icone
        const choisi = o.cle === actif
        return (
          <Button
            key={o.cle}
            type="button"
            variant="outline"
            aria-pressed={choisi}
            onClick={() => onChange(o.cle)}
            className={cn(
              'h-12 justify-start rounded-md border-border bg-card px-4 text-ui lg:justify-center',
              choisi && 'border-primary bg-primary text-white hover:bg-primary-hover hover:text-white',
              ORDRES[i],
              'lg:order-none',
            )}
          >
            <Icone aria-hidden />
            <span className="flex-1 text-left lg:flex-none">{o.libelle}</span>
            <ChevronDown className={cn('lg:hidden', choisi && 'rotate-180')} aria-hidden />
          </Button>
        )
      })}
      <div className={cn('min-w-0 lg:order-last lg:col-span-4', ORDRES_CONTENU[rang])}>{children}</div>
    </div>
  )
}

/**
 * Une petite carte de la colonne de droite : l'icône, le titre, le texte, puis
 * ce qui suit. Sur téléphone, pliable et fermée au départ (demande du 2026-12-30).
 */
function CarteAside({ icone: Icone, titre, ton = 'bleu', children }: { icone: LucideIcon; titre: string; ton?: 'bleu' | 'vert'; children: ReactNode }) {
  const [ouverte, setOuverte] = useState(false)
  return (
    <section className={cn('flex flex-col gap-2 border-y p-4 sm:rounded-lg sm:border', !ouverte && 'max-sm:gap-0 max-sm:py-2', ton === 'vert' ? 'border-success-line bg-success-wash' : 'border-primary-line bg-primary-wash')}>
      <h2 className="flex items-center gap-2 text-base font-bold text-foreground max-sm:hidden">
        <Icone className={cn('size-5 shrink-0', ton === 'vert' ? 'text-success' : 'text-primary')} aria-hidden />
        {titre}
      </h2>
      <h2 className="sm:hidden">
        <button type="button" aria-expanded={ouverte} onClick={() => setOuverte(!ouverte)} className="flex min-h-10 w-full items-center gap-2 text-left text-base font-bold text-foreground">
          <Icone className={cn('size-5 shrink-0', ton === 'vert' ? 'text-success' : 'text-primary')} aria-hidden />
          <span className="min-w-0 flex-1">{titre}</span>
          <ChevronDown className={cn('size-5 shrink-0 text-foreground-soft transition-transform motion-reduce:transition-none', ouverte && 'rotate-180')} aria-hidden />
        </button>
      </h2>
      <div className={cn('flex flex-col gap-2', !ouverte && 'max-sm:hidden')}>{children}</div>
    </section>
  )
}

/** Un lien d'une carte de la colonne (souligné, en bleu). */
function LienAside({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Lien to={to} className="self-start text-sm font-bold text-primary underline">
      {children}
    </Lien>
  )
}

/** « Mon bureau privé » : ses entretiens et formations en ligne (le menu « Mon compte »). */
function CarteBureau() {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.edition.aside' })
  return (
    <CarteAside icone={Video} titre={t('bureau.titre')}>
      <p className="text-sm text-foreground-soft">{t('bureau.texte')}</p>
      <Button asChild size="md" className="self-start">
        <Lien to={ROUTES.bureauPrive}>
          <Video aria-hidden />
          {t('bureau.ouvrir')}
        </Lien>
      </Button>
    </CarteAside>
  )
}

/**
 * La colonne de droite de chaque onglet (images du client) : le CV YIBOLO et
 * les liens utiles (informations), à quoi servent les choix (projet), le CV
 * tiré du parcours et les justificatifs (parcours), ce que voient les
 * entreprises (visibilité) ; « Mon bureau privé » partout.
 */
export function AsideProfil({ onglet, compte, profil, apercu }: { onglet: OngletProfil; compte: Compte; profil?: ProfilPro; apercu: { photo?: string; metier?: string; lieu: string; competences: string[] } }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profilPro.edition.aside' })
  return (
    <aside aria-label={t('aria')} className="flex flex-col gap-2 lg:gap-3">
      {onglet === 'infos' && (
        <>
          <CarteAside icone={FileText} titre={t('cv.titre')}>
            <p className="text-sm text-foreground-soft">{t('cv.texte')}</p>
            {profil && <BoutonCvYibolo compte={compte} profil={profil} libelle={t('cv.bouton')} />}
          </CarteAside>
          <CarteAside icone={Search} titre={t('offres.titre')} ton="vert">
            <p className="text-sm text-foreground-soft">{t('offres.texte')}</p>
            <LienAside to={ROUTES.emploi}>{t('offres.lien')}</LienAside>
          </CarteAside>
          <CarteAside icone={Sparkles} titre={t('formations.titre')}>
            <p className="text-sm text-foreground-soft">{t('formations.texte')}</p>
            <LienAside to={`${ROUTES.consultation}?vue=formations`}>{t('formations.lien')}</LienAside>
          </CarteAside>
        </>
      )}
      {onglet === 'projet' && (
        <CarteAside icone={Lightbulb} titre={t('choix.titre')}>
          <p className="text-sm text-foreground-soft">{t('choix.texte')}</p>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-foreground-soft marker:text-primary">
            <li>{t('choix.offres')}</li>
            <li>{t('choix.accompagnement')}</li>
          </ul>
          {/* La mention de l'image du client, demandée le 2026-12-30. */}
          <p className="flex items-start gap-2 border-t border-primary-line pt-2 text-sm text-foreground-soft">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {t('choix.recommandations')}
          </p>
        </CarteAside>
      )}
      {onglet === 'parcours' && (
        <>
          <CarteAside icone={Sparkles} titre={t('parcours.titre')}>
            <p className="text-sm text-foreground-soft">{t('parcours.texte')}</p>
          </CarteAside>
          <CarteAside icone={FileCheck2} titre={t('justificatifs.titre')}>
            <p className="text-sm text-foreground-soft">{t('justificatifs.texte')}</p>
            <LienAside to={ROUTES.profilPro('pieces')}>{t('justificatifs.lien')}</LienAside>
          </CarteAside>
        </>
      )}
      {onglet === 'visibilite' && (
        <>
          <CarteAside icone={Eye} titre={t('entreprise.titre')}>
            <p className="text-sm text-foreground-soft">{t('entreprise.texte')}</p>
            <div className="flex flex-col gap-2 rounded-md border border-border bg-card p-3">
              <span className="flex items-center gap-3">
                {apercu.photo ? <img src={apercu.photo} alt="" className="size-12 shrink-0 rounded-md object-cover" /> : <LogoEcole nom={compte.name} genre="personne" civilite={compte.civilite} className="size-12 shrink-0 rounded-md" />}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-1.5">
                    <b className="text-sm [overflow-wrap:anywhere] text-foreground">{compte.name}</b>
                    {profil?.statut === 'Validé' && (
                      <Badge variant="green" className="gap-1">
                        <ShieldCheck className="size-3.5" aria-hidden />
                        {t('entreprise.verifie')}
                      </Badge>
                    )}
                  </span>
                  {apercu.metier && <span className="text-meta text-foreground-soft">{apercu.metier}</span>}
                  {apercu.lieu && <span className="text-meta text-muted-foreground">{apercu.lieu}</span>}
                </span>
              </span>
              {apercu.competences.length > 0 && (
                <>
                  <b className="text-meta text-foreground">{t('entreprise.competences')}</b>
                  <span className="flex flex-wrap gap-1">
                    {apercu.competences.slice(0, 4).map((c) => (
                      <Badge key={c} variant="blue" className="h-auto min-h-6 whitespace-normal">
                        {c}
                      </Badge>
                    ))}
                  </span>
                </>
              )}
            </div>
          </CarteAside>
          <CarteAside icone={Info} titre={t('confidentialite.titre')}>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-foreground-soft marker:text-primary">
              <li>{t('confidentialite.verifiees')}</li>
              <li>{t('confidentialite.coordonnees')}</li>
              <li>{t('confidentialite.cv')}</li>
              <li>{t('confidentialite.modifier')}</li>
            </ul>
          </CarteAside>
        </>
      )}
      <CarteBureau />
    </aside>
  )
}

/** Une ligne d'un réglage de visibilité : l'icône, le titre et son explication, l'interrupteur à droite. */
export function LigneReglage({ icone: Icone, titre, texte, children }: { icone: LucideIcon; titre: string; texte: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-t border-border py-3.5 first:border-t-0">
      <Icone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-sm text-foreground">{titre}</b>
        <span className="text-meta text-foreground-soft">{texte}</span>
      </span>
      {children}
    </div>
  )
}

/** Un groupe de champs d'un onglet : l'icône bleue, le titre, puis les champs. */
export function GroupeChamps({ icone: Icone, titre, children, className }: { icone: LucideIcon; titre: string; children: ReactNode; className?: string }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-3.5 border-t border-border pt-4 first:border-t-0 first:pt-0', className)}>
      <h2 id={id} className="flex items-center gap-2 text-base font-bold text-foreground">
        <Icone className="size-5 shrink-0 text-primary" aria-hidden />
        {titre}
      </h2>
      {children}
    </section>
  )
}
