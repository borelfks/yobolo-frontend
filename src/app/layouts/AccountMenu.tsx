import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Bell, Briefcase, Building2, ChartColumn, ChevronDown, CircleHelp, FileText, Handshake, Heart, IdCard, LayoutDashboard, LogOut, Megaphone, SlidersVertical, UserCheck, type LucideIcon } from 'lucide-react'
import { useCollectionWhenReady } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { slugOfType } from '@/modules/ecole/etablissements/schoolTypes'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { Lien } from '@/shared/ui/Lien'
import { LienActif } from '@/shared/ui/LienActif'
import { cn } from '@/shared/utils/cn'
import { ROUTES } from '@/shared/utils/routes'
import { TuileEspace } from './espaces/BasculeEspace'
import { CreationEspace, ListeMesEspaces } from './espaces/MesEspaces'
import { useMesEspaces, useNonLuesDe, useResumeEspace } from './espaces/useEspaces'

/**
 * Ce que le menu montre du compte connecté : nom court du bouton, nom complet,
 * ligne de rôle (« Personne physique · Yaoundé », « École – IPES · Yaoundé »),
 * page « Voir mon profil » / « Voir ma page publique ».
 */
function useResumeCompte() {
  const { t } = useTranslation('layout')
  const { account } = useSession()
  const ecoles = useCollectionWhenReady('etablissements')
  const entreprises = useCollectionWhenReady('entreprises')
  const resumer = useResumeEspace()
  if (!account) return null
  const resume = resumer(account)
  const ecole = account.ecoleId ? ecoles.find((e) => e.id === account.ecoleId) : undefined
  const entreprise = account.entrepriseId ? entreprises.find((e) => e.id === account.entrepriseId) : undefined
  const estEntreprise = account.role === 'entreprise'
  const estConsultant = account.role === 'consultant'
  const estEcole = account.role !== 'utilisateur' && !estEntreprise && !estConsultant
  const ville = ecole?.ville ?? entreprise?.ville ?? account.ville
  const role = estEntreprise ? t('compte.roleEntreprise') : estConsultant ? account.titre || t('compte.roleConsultant') : estEcole ? t('compte.roleEcole', { type: t(`schoolType.${ecole?.type ?? 'IPES'}`) }) : t('compte.rolePersonne')
  // Une auto-école inscrite n'a pas encore de fiche d'auto-école : sa page publique est celle d'un établissement « Autres ».
  const slug = ecole ? slugOfType(ecole.type) : 'ipes'
  return {
    estEcole,
    estEntreprise,
    estConsultant,
    // Un centre linguistique : « Profil du centre ».
    centre: ecole?.type === 'Centre linguistique',
    nom: entreprise?.nom ?? account.name,
    court: account.prenom ?? (ecole?.sigle || entreprise?.sigle || account.name.split(' ')[0] || account.name),
    role: ville ? `${role} · ${ville}` : role,
    resume,
    // Un consultant : sa page publique (son aperçu, même avant sa vérification).
    voir: estConsultant ? (account.consultantId ? ROUTES.consultant(account.consultantId) : undefined) : estEntreprise ? ROUTES.entreprise.profil() : estEcole ? (ecole ? ROUTES.school(slug === 'auto-ecoles' ? 'autres' : slug, ecole.id) : ROUTES.pro.profile()) : ROUTES.profil,
  }
}

/**
 * La cloche du canevas : un lien vers les notifications (personne : la page
 * Notifications ; école : Paramètres › Notifications), avec le nombre de non lues.
 */
export function ClocheNotifications({ className }: { className?: string }) {
  const { t } = useTranslation('layout')
  const { account } = useSession()
  const count = useNonLuesDe()(account)
  if (!account) return null
  // Une personne lit ses notifications sur leur page ; une école et une entreprise, dans leurs paramètres.
  const vers = account.ecoleId ? ROUTES.pro.settings('notifications') : account.role === 'entreprise' ? ROUTES.entreprise.parametres('notifications') : ROUTES.notifications
  return (
    <LienActif
      to={vers}
      end
      aria-label={t('notifications.aria', { count })}
      className={({ isActive }) =>
        cn(
          'relative grid size-[42px] shrink-0 place-items-center rounded-full text-foreground transition-colors hover:bg-accent sm:size-11',
          isActive && 'bg-primary-wash text-primary',
          className,
        )
      }
    >
      <Bell className="size-[22px] sm:size-6" aria-hidden />
      {count > 0 && (
        <span aria-hidden className="absolute top-1 right-[3px] grid h-[18px] min-w-[18px] place-items-center rounded-full border-2 border-card bg-destructive px-[5px] text-legende leading-none font-extrabold text-white">
          {count}
        </span>
      )}
    </LienActif>
  )
}

type Entree = { icone: LucideIcon; cle: 'espaceConsultant' | 'notifications' | 'favoris' | 'parametres' | 'aide' | 'profilEtablissement' | 'profilCentre' | 'statistiques' | 'espaceEntreprise' | 'offres' | 'candidatures' | 'profilPro' | 'mesCandidatures' | 'mesPublications' | 'mesConsultations' | 'consultations'; vers: string }

/**
 * Le menu du compte du canevas (clic sur la photo) : photo, nom, rôle,
 * « Voir mon profil » (ou « Voir ma page publique »), les lieux du compte,
 * « Se déconnecter ». Sur téléphone, il s'ouvre sous la barre, sur toute la largeur.
 */
export function MenuCompte() {
  const { t } = useTranslation('layout')
  const { signOut, personne, espaces } = useSession()
  const navigate = useNavigate()
  const [creation, setCreation] = useState(false)
  const aUnConsultant = espaces.some((e) => e.role === 'consultant' && e.proprietaireId === personne?.id)
  // « Mes espaces » (une personne seulement ; l'équipe YIBOLO n'en a pas) ; pastille : des non lues dans un autre espace.
  const { mesEspaces, libres, ailleurs } = useMesEspaces()
  const r = useResumeCompte()
  if (!r) return null
  // Dans un espace de travail, seulement ses rubriques (décision du 2026-12-14) ; le reste se fait dans l'espace personnel.
  const entrees: Entree[] = r.estConsultant
    ? [
        { icone: LayoutDashboard, cle: 'espaceConsultant', vers: ROUTES.espaceConsultant.root },
        { icone: Megaphone, cle: 'mesPublications', vers: ROUTES.mesPublications },
        { icone: Bell, cle: 'notifications', vers: ROUTES.notifications },
        { icone: CircleHelp, cle: 'aide', vers: ROUTES.help },
      ]
    : r.estEntreprise
    ? [
        { icone: LayoutDashboard, cle: 'espaceEntreprise', vers: ROUTES.entreprise.root },
        { icone: Briefcase, cle: 'offres', vers: ROUTES.entreprise.offres },
        { icone: UserCheck, cle: 'candidatures', vers: ROUTES.entreprise.candidatures() },
        { icone: Handshake, cle: 'consultations', vers: ROUTES.entreprise.consultations },
        { icone: CircleHelp, cle: 'aide', vers: ROUTES.help },
      ]
    : r.estEcole
    ? [
        { icone: Building2, cle: r.centre ? 'profilCentre' : 'profilEtablissement', vers: ROUTES.pro.profile() },
        { icone: ChartColumn, cle: 'statistiques', vers: ROUTES.pro.statistics },
        { icone: Handshake, cle: 'consultations', vers: ROUTES.pro.consultations },
        { icone: SlidersVertical, cle: 'parametres', vers: ROUTES.pro.settings() },
        { icone: CircleHelp, cle: 'aide', vers: ROUTES.help },
      ]
    : [
        { icone: IdCard, cle: 'profilPro', vers: ROUTES.profilPro() },
        // Qui a un espace consultant gère ses publications depuis son compte, comme avant (décision du 2026-12-15).
        ...(aUnConsultant ? [{ icone: Megaphone, cle: 'mesPublications' as const, vers: ROUTES.mesPublications }] : []),
        { icone: Handshake, cle: 'mesConsultations', vers: ROUTES.mesConsultations },
        { icone: FileText, cle: 'mesCandidatures', vers: ROUTES.candidatures },
        { icone: Heart, cle: 'favoris', vers: ROUTES.favorites },
        { icone: SlidersVertical, cle: 'parametres', vers: ROUTES.parametres() },
        { icone: CircleHelp, cle: 'aide', vers: ROUTES.help },
      ]
  const photo = (classe: string) => <TuileEspace resume={r.resume} className={classe} />
  // Des lignes de 36 px sur ordinateur, 44 px sur téléphone (zone de toucher) : le menu reste court.
  const entree = 'min-h-11 gap-3 rounded-md px-3 text-sm font-semibold text-foreground focus:bg-background sm:min-h-9 sm:py-1.5 [&_svg]:size-5'
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={t('compte.aria', { nom: r.nom })}
          className="group flex shrink-0 cursor-pointer items-center rounded-full outline-none focus-visible:outline-2 focus-visible:outline-ring sm:h-11 sm:gap-2 sm:border sm:border-border sm:bg-card sm:pr-2.5 sm:pl-1 sm:text-foreground sm:hover:bg-accent sm:data-[state=open]:border-primary sm:data-[state=open]:bg-primary-wash max-sm:size-[42px] max-sm:justify-center"
        >
          {/* Téléphone : la photo seule, entourée de bleu quand le menu est ouvert. */}
          <span className="relative rounded-full group-data-[state=open]:max-sm:ring-2 group-data-[state=open]:max-sm:ring-primary group-data-[state=open]:max-sm:ring-offset-2">
            {photo('size-8 sm:size-[34px]')}
            {ailleurs && (
              <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-destructive" title={t('espaces.ailleurs')}>
                <span className="sr-only">{t('espaces.ailleurs')}</span>
              </span>
            )}
          </span>
          <span className="hidden text-sm font-bold sm:inline">{r.court}</span>
          <ChevronDown className="hidden size-4 sm:block" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={10}
          collisionPadding={0}
          aria-label={t('compte.menu')}
          className="flex max-h-[calc(100dvh-5rem)] w-[300px] flex-col overflow-y-auto rounded-xl p-2 shadow-account max-sm:w-screen max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-3 max-sm:pb-3"
        >
          {/* L'en-tête est lui-même le lien « Voir mon profil » (ou « Voir ma page publique ») : une ligne de moins. */}
          {r.voir ? (
            <DropdownMenuItem asChild className="gap-3 rounded-lg p-1.5 focus:bg-background">
              <Lien to={r.voir}>
                {photo('size-12')}
                <span className="flex min-w-0 flex-col gap-0.5">
                  <b className="text-ui text-foreground">{r.nom}</b>
                  <span className="text-xs text-muted-foreground">{r.role}</span>
                  <span className="text-xs font-bold text-primary">{r.estEntreprise ? t('compte.profilEntreprise') : r.estEcole || r.estConsultant ? t('compte.voirPagePublique') : t('compte.voirProfil')}</span>
                </span>
              </Lien>
            </DropdownMenuItem>
          ) : (
            <div className="flex items-center gap-3 p-1.5">
              {photo('size-12')}
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="text-ui text-foreground">{r.nom}</b>
                <span className="text-xs text-muted-foreground">{r.role}</span>
              </span>
            </div>
          )}
          <DropdownMenuSeparator className="mx-1 my-1.5" />
          {(mesEspaces.length > 1 || libres.length > 0) && (
            <>
              {/* Mes espaces : les autres espaces (l'actif est en tête) ; on passe de l'un à l'autre (comme yibolo-client, décision du 2026-12-14). */}
              <ListeMesEspaces sansActif onCreer={() => setCreation(true)} />
              <DropdownMenuSeparator className="mx-1 my-1.5" />
            </>
          )}
          {entrees.map(({ icone: Icone, cle, vers }) => (
            <DropdownMenuItem key={cle} asChild className={entree}>
              <Lien to={vers}>
                <Icone className="text-muted-foreground" aria-hidden />
                <span className="flex-1">{t(`compte.${cle}`)}</span>
              </Lien>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator className="mx-1 my-1.5" />
          <DropdownMenuItem
            className={cn(entree, 'text-destructive-hover focus:text-destructive-hover [&_svg]:text-destructive-hover')}
            onSelect={() => {
              signOut()
              navigate({ href: ROUTES.signIn })
            }}
          >
            <LogOut aria-hidden />
            {t('compte.deconnexion')}
          </DropdownMenuItem>
          {/* Ce que disait le pied de page, retiré pour un compte connecté (décision du 2026-12-14), en une ligne discrète. */}
          <div className="flex flex-wrap items-center gap-x-1.5 px-3 pt-1.5 pb-0.5 text-legende text-muted-foreground">
            <DropdownMenuItem asChild className="min-h-0 rounded-sm p-0 text-legende font-semibold text-muted-foreground focus:bg-transparent focus:text-foreground focus:underline">
              <Lien to={ROUTES.terms}>{t('pied.conditions')}</Lien>
            </DropdownMenuItem>
            <span aria-hidden>·</span>
            <span>{t('pied.copyright')}</span>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      <CreationEspace ouverte={creation} onFermer={() => setCreation(false)} />
    </>
  )
}

/** Noms gardés pour l'en-tête de la landing (gelée), qui les importe. */
export { ClocheNotifications as NotificationsBell, MenuCompte as UserMenu }
