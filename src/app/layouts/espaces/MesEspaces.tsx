import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Ban, Check, ChevronsUpDown, Plus } from 'lucide-react'
import { FenetreCreerEspace } from '@/modules/compte/auth/components/FenetreCreerEspace'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { cn } from '@/shared/utils/cn'
import { TuileEspace } from './BasculeEspace'
import { useBasculeEspace, useMesEspaces, useNonLuesDe, useResumeEspace } from './useEspaces'

const ENTREE = 'min-h-11 gap-3 rounded-md px-3 text-sm font-semibold text-foreground focus:bg-background sm:min-h-9 sm:py-1.5 [&_svg]:size-5'

/**
 * Les lignes de « Mes espaces », dans un menu déroulant : la personne et ses
 * espaces (coche sur l'actif, non lues des autres, suspendu grisé), puis
 * « Créer un espace » s'il reste un type à créer. Un clic demande
 * confirmation (« Passer à … ? »), comme yibolo-client.
 */
export function ListeMesEspaces({ onCreer, sansActif = false }: { onCreer: () => void; /** Le menu du compte montre déjà l'espace actif en tête : ici, seulement les autres. */ sansActif?: boolean }) {
  const { t } = useTranslation('layout')
  const { personne, suspendus, account } = useSession()
  const { demanderBascule } = useBasculeEspace()
  const resumer = useResumeEspace()
  const nonLues = useNonLuesDe()
  const { mesEspaces, libres } = useMesEspaces()
  return (
    <>
      {mesEspaces.length > 0 && (
        <DropdownMenuGroup aria-label={t('espaces.titre')}>
          <DropdownMenuLabel className="px-3 pt-1 pb-1 text-legende font-bold tracking-wide text-muted-foreground uppercase">{t('espaces.titre')}</DropdownMenuLabel>
          {mesEspaces.filter((c) => !sansActif || c.id !== account?.id).map((c) => {
            const actif = c.id === account?.id
            const suspendu = suspendus.includes(c)
            const resume = resumer(c)
            const n = actif || suspendu ? 0 : nonLues(c)
            return (
              <DropdownMenuItem
                key={c.id}
                aria-current={actif || undefined}
                aria-label={actif ? `${resume.nom} · ${t('espaces.actif')}` : suspendu ? `${resume.nom} · ${t('espaces.suspendu.type')}` : t('espaces.changer', { nom: resume.nom })}
                className={cn(ENTREE, 'py-1 sm:min-h-10', actif && 'bg-background')}
                onSelect={() => {
                  if (suspendu) toast.warning(t('espaces.suspendu.message', { nom: resume.nom }))
                  else if (!actif) demanderBascule({ cible: c === personne ? null : c })
                }}
              >
                <TuileEspace resume={resume} className={cn('size-8 text-xs', suspendu && 'opacity-50 grayscale')} />
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className={cn('truncate', suspendu && 'text-muted-foreground')}>{resume.nom}</span>
                  {suspendu ? (
                    <span className="flex items-center gap-1 truncate text-xs font-semibold text-destructive-hover">
                      <Ban className="size-3!" aria-hidden />
                      {t('espaces.suspendu.type')}
                    </span>
                  ) : (
                    <span className="truncate text-xs font-medium text-muted-foreground">{resume.type}</span>
                  )}
                </span>
                {n > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1.5 text-legende font-extrabold text-white" title={t('espaces.nonLues', { count: n })}>
                    {n}
                    <span className="sr-only">{t('espaces.nonLues', { count: n })}</span>
                  </span>
                )}
                {actif && <Check className="text-primary" aria-hidden />}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      )}
      {libres.length > 0 && (
        <DropdownMenuItem className={ENTREE} onSelect={onCreer}>
          <Plus className="text-muted-foreground" aria-hidden />
          <span className="flex flex-1 flex-col leading-tight">
            {t('espaces.creer')}
            <span className="text-xs font-medium text-muted-foreground">{libres.map((g) => t(`espaces.genres.${g}`)).join(' · ')}</span>
          </span>
        </DropdownMenuItem>
      )}
    </>
  )
}

/** La fenêtre « Créer un espace », avec les types que la personne peut encore créer. */
export function CreationEspace({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const { libres } = useMesEspaces()
  return libres.length > 0 ? <FenetreCreerEspace ouverte={ouverte} onFermer={onFermer} genres={libres} /> : null
}

/**
 * Le nom de l'espace actif, en tête de la barre d'un espace de travail (comme
 * le sélecteur de yibolo-client) : il ouvre « Mes espaces ». Une pastille
 * rouge dit qu'un autre espace a des notifications non lues.
 */
export function SelecteurEspace() {
  const { t } = useTranslation('layout')
  const { account } = useSession()
  const resumer = useResumeEspace()
  const { ailleurs } = useMesEspaces()
  const [creation, setCreation] = useState(false)
  if (!account) return null
  const courant = resumer(account)
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          aria-label={t('espaces.selecteur', { nom: courant.nom })}
          className="group flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:bg-primary-wash"
        >
          <span className="relative flex shrink-0">
            <TuileEspace resume={courant} className="size-9 text-xs" />
            {ailleurs && (
              <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-destructive" title={t('espaces.ailleurs')}>
                <span className="sr-only">{t('espaces.ailleurs')}</span>
              </span>
            )}
          </span>
          <span className="flex min-w-0 flex-col leading-tight max-sm:hidden">
            <b className="truncate text-sm text-foreground">{courant.nom}</b>
            <span className="truncate text-xs font-medium text-muted-foreground">{courant.type}</span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" sideOffset={8} className="flex w-[300px] flex-col rounded-xl p-2.5 shadow-account">
          <ListeMesEspaces onCreer={() => setCreation(true)} />
        </DropdownMenuContent>
      </DropdownMenu>
      <CreationEspace ouverte={creation} onFermer={() => setCreation(false)} />
    </>
  )
}
