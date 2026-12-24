import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight } from 'lucide-react'
import { accueilEspace, BASCULE_ESPACES_ACTIVE } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Spinner } from '@/shared/blocs/Chargement'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/shadcn/avatar'
import { cn } from '@/shared/utils/cn'
import { suivreHistorique } from './historique'
import { ContexteBascule, useResumeEspace, type DemandeBascule, type ResumeEspace } from './useEspaces'

/** Le temps de l'écran de passage : assez pour se lire, pas assez pour attendre (yibolo-client). */
const DUREE_DU_PASSAGE = 1100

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
 * Changer d'espace comme on change de profil sur Facebook, comme yibolo-client
 * (décision du 2026-12-14) : une demande de confirmation, un écran de passage,
 * puis le nouvel espace. La page quittée est remplacée dans l'historique : le
 * retour arrière ne repasse jamais dans l'espace d'avant.
 */
export function BasculeEspaceProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation('layout')
  const { account, personne, changerEspace } = useSession()
  const navigate = useNavigate()
  const router = useRouter()
  const resumer = useResumeEspace()
  const [demande, setDemande] = useState<DemandeBascule | null>(null)
  const [passage, setPassage] = useState<ResumeEspace | null>(null)
  // Le passage écrit : on ouvre la page quand la session a pris le nouvel espace, et pas avant la fin de l'écran de passage.
  const [ouverture, setOuverture] = useState<{ id: string; vers: string; nom: string; fin: number } | null>(null)

  // « Changer d'espace » ferme aussi la fenêtre : ce n'est pas une annulation.
  const confirme = useRef(false)

  useEffect(() => suivreHistorique(router.history), [router])

  useEffect(() => {
    if (!ouverture || account?.id !== ouverture.id) return
    const minuteur = setTimeout(() => {
      void navigate({ href: ouverture.vers, replace: true })
      toast.success(t('espaces.faite', { nom: ouverture.nom }))
      setOuverture(null)
      setPassage(null)
    }, Math.max(0, ouverture.fin - Date.now()))
    return () => clearTimeout(minuteur)
  }, [ouverture, account?.id, navigate, t])

  const annuler = () => {
    demande?.onAnnuler?.()
    setDemande(null)
  }

  const confirmer = async () => {
    if (!demande || !personne) return
    const { cible, vers, onAnnuler } = demande
    const compte = cible ?? personne
    const resume = resumer(compte)
    setDemande(null)
    setPassage(resume)
    const fin = Date.now() + DUREE_DU_PASSAGE
    try {
      await changerEspace(cible?.id ?? null)
      setOuverture({ id: compte.id, vers: vers ?? accueilEspace(cible), nom: resume.nom, fin })
    } catch {
      toast.error(t('espaces.echec'))
      setPassage(null)
      onAnnuler?.()
    }
  }

  const actif = account ? resumer(account) : null
  const vise = demande && personne ? resumer(demande.cible ?? personne) : null

  return (
    <ContexteBascule value={{ demanderBascule: setDemande, enCours: demande !== null || passage !== null }}>
      {children}
      <AlertDialog
        open={vise !== null}
        onOpenChange={(o) => {
          if (!o && !confirme.current) annuler()
          confirme.current = false
        }}
      >
        {vise && (
          <AlertDialogContent className="sm:max-w-md">
            <div className="flex flex-col items-center gap-5 pt-2 text-center">
              <div className="flex items-center gap-3" aria-hidden>
                {actif && <TuileEspace resume={actif} className="size-14 text-lg opacity-60" />}
                <ArrowRight className="size-5 text-muted-foreground" />
                <TuileEspace resume={vise} className="size-14 text-lg" />
              </div>
              <div className="flex flex-col gap-1.5">
                <AlertDialogTitle>{t('espaces.proposer.titre', { nom: vise.nom })}</AlertDialogTitle>
                <AlertDialogDescription className="text-balance">{t('espaces.proposer.texte', { nom: vise.nom })}</AlertDialogDescription>
              </div>
            </div>
            <AlertDialogFooter className="sm:justify-center">
              <AlertDialogCancel>{t('espaces.proposer.annuler')}</AlertDialogCancel>
              <AlertDialogAction
                autoFocus
                // Grisé et non cliquable pour le moment (`BASCULE_ESPACES_ACTIVE`) : seul « Annuler » reste.
                disabled={!BASCULE_ESPACES_ACTIVE}
                onClick={() => {
                  confirme.current = true
                  void confirmer()
                }}
              >
                {t('espaces.proposer.passer')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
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
