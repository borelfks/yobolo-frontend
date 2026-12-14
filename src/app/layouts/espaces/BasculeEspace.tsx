import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { accueilEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Spinner } from '@/shared/blocs/Chargement'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import type { Compte } from '@/shared/types'
import { cn } from '@/shared/utils/cn'
import { ContexteBascule, useResumeEspace, type Basculer, type ResumeEspace } from './useEspaces'

/** Le temps de l'écran d'ouverture : assez pour se lire, pas assez pour attendre. */
const DUREE_DU_PASSAGE = 600

const attendre = (ms: number) => new Promise((resoudre) => setTimeout(resoudre, ms))

/** La photo d'un espace : carrée pour une école ou une entreprise, ronde pour une personne ou un consultant. */
export function TuileEspace({ resume, className }: { resume: ResumeEspace; className?: string }) {
  return (
    <Avatar className={cn('shrink-0', resume.carree && 'rounded-md', className)}>
      {resume.photo && <AvatarImage src={resume.photo} alt="" className="object-cover" />}
      <AvatarFallback className={cn(resume.carree && 'rounded-md')}>{resume.initiales}</AvatarFallback>
    </Avatar>
  )
}

/**
 * Passer d'un espace à l'autre, comme on change de profil sur Facebook
 * (repris de yibolo-client, décision du 2026-12-14) : un court écran
 * d'ouverture, puis le tableau de bord du nouvel espace. La page quittée est
 * remplacée dans l'historique : le retour arrière ne repasse pas dans l'espace d'avant.
 */
export function BasculeEspaceProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('layout')
  const { personne, changerEspace } = useSession()
  const navigate = useNavigate()
  const resumer = useResumeEspace()
  const [passage, setPassage] = useState<ResumeEspace | null>(null)

  const basculer: Basculer = async (cible, vers) => {
    const compte: Compte | null = cible ?? personne
    if (!compte) return
    const resume = resumer(compte)
    setPassage(resume)
    const debut = performance.now()
    try {
      await changerEspace(cible?.id ?? null)
      await attendre(Math.max(0, DUREE_DU_PASSAGE - (performance.now() - debut)))
      void navigate({ href: vers ?? accueilEspace(cible), replace: true })
      toast.success(t('espaces.faite', { nom: resume.nom }))
    } catch {
      toast.error(t('espaces.echec'))
    } finally {
      setPassage(null)
    }
  }

  return (
    <ContexteBascule value={basculer}>
      {children}
      {passage &&
        createPortal(
          <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-background px-6 text-center">
            <TuileEspace resume={passage} className="size-20 text-titre-sm" />
            <span className="flex flex-col gap-1">
              <b className="text-titre-sm text-foreground">{passage.nom}</b>
              <span className="text-sm text-muted-foreground">{t('espaces.ouverture')}</span>
            </span>
            <Spinner />
          </div>,
          document.body,
        )}
    </ContexteBascule>
  )
}
