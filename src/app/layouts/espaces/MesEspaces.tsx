import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Ban, Plus } from 'lucide-react'
import { FenetreCreerEspace } from '@/modules/compte/auth/components/FenetreCreerEspace'
import { BASCULE_ESPACES_ACTIVE, CREATION_ESPACES_ACTIVE } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel } from '@/shared/shadcn/dropdown-menu'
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
export function ListeMesEspaces({ onCreer }: { onCreer: () => void }) {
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
          {/* L'espace actif est déjà en tête du menu du compte : ici, seulement les autres. */}
          {mesEspaces.filter((c) => c.id !== account?.id).map((c) => {
            const suspendu = suspendus.includes(c)
            const resume = resumer(c)
            const n = suspendu ? 0 : nonLues(c)
            return (
              <DropdownMenuItem
                key={c.id}
                aria-label={suspendu ? `${resume.nom} · ${t('espaces.suspendu.type')}` : t('espaces.changer', { nom: resume.nom })}
                className={cn(ENTREE, 'py-1 sm:min-h-10')}
                // Grisé et non cliquable pour le moment (`BASCULE_ESPACES_ACTIVE`).
                disabled={!BASCULE_ESPACES_ACTIVE}
                onSelect={() => {
                  if (suspendu) toast.warning(t('espaces.suspendu.message', { nom: resume.nom }))
                  else demanderBascule({ cible: c === personne ? null : c })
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
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      )}
      {libres.length > 0 && (
        // Grisé et non cliquable pour le moment (`CREATION_ESPACES_ACTIVE`).
        <DropdownMenuItem className={ENTREE} disabled={!CREATION_ESPACES_ACTIVE} onSelect={onCreer}>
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
