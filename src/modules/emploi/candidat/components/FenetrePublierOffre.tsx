import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { Building2, Info } from 'lucide-react'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { ConfirmerDeconnexion } from '@/shared/blocs/ConfirmerDeconnexion'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Publier une offre » pour une personne connectée (demande du 2026-12-28) :
 * publier demande un compte Entreprise, distinct du sien (un compte, un type) ;
 * la fenêtre le dit avant toute déconnexion. « Créer un compte entreprise » :
 * l'inscription, profil Entreprise déjà choisi ; « Vous avez déjà un compte
 * entreprise ? Se connecter » : la connexion ; deux boutons seulement en bas,
 * pour qu'ils tiennent sur une ligne ; dans les deux cas la personne est déconnectée,
 * une fois arrivée, après la confirmation « Se déconnecter ? » (son propre
 * message). « Annuler » : elle reste connectée.
 */
export function FenetrePublierOffre({ ouverte, onFermer }: { ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'publier' })
  const { signOut } = useSession()
  const navigate = useNavigate()
  const [enCours, setEnCours] = useState(false)
  // Où aller une fois la déconnexion confirmée (« Se déconnecter ? », avec le message de ce cas).
  const [confirmer, setConfirmer] = useState<'inscription' | 'connexion' | null>(null)
  // Partir d'abord (la page quittée est réservée aux comptes), puis se déconnecter.
  const partir = async (vers: string) => {
    setEnCours(true)
    await navigate({ href: vers })
    signOut()
  }
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={t('titre')}
      pied={
        <>
          <Button variant="outline" onClick={onFermer} disabled={enCours}>
            {t('annuler')}
          </Button>
          <Button onClick={() => setConfirmer('inscription')} loading={enCours}>
            {t('creer')}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-primary-soft text-primary">
          <Building2 className="size-6" aria-hidden />
        </span>
        <p className="text-sm text-foreground">
          <b>{t('texte')}</b> {t('verification')}
        </p>
      </div>
      <Encadre ton="info" icone={Info}>
        {t('deconnexion')}
      </Encadre>
      <p className="text-sm text-foreground-soft">
        {t('dejaCompte')}{' '}
        <Button variant="link" className="h-auto p-0 text-sm font-bold" onClick={() => setConfirmer('connexion')} disabled={enCours}>
          {t('seConnecter')}
        </Button>
      </p>
      <ConfirmerDeconnexion
        ouverte={!!confirmer}
        onFermer={() => setConfirmer(null)}
        texte={confirmer === 'connexion' ? t('confirmerConnexion') : t('confirmerInscription')}
        onConfirmer={() => void partir(confirmer === 'connexion' ? ROUTES.signIn : ROUTES.signUpEntreprise)}
      />
    </Fenetre>
  )
}
