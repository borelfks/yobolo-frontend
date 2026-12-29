import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { Securite } from '@/modules/compte/auth/components/Securite'
import { ChoixLangueCompte, CompteEtAcces, ReglagesNotifications } from '@/modules/compte/mon-espace/components/ParametresCompte'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ListeNotifications } from '@/shared/blocs/Notifications'
import { ROUTES } from '@/shared/utils/routes'

const SECTIONS = ['', 'securite', 'notifications', 'preferences'] as const
type Section = (typeof SECTIONS)[number]
const CLES = { '': 'compte', securite: 'securite', notifications: 'notifications', preferences: 'preferences' } as const

/**
 * « Paramètres » d'une personne, sur le modèle de ceux de l'école (demande du
 * 2026-12-28) : Compte et accès (son compte, la sécurité ; pas de suppression du compte) ·
 * Sécurité (celle de l'école : mot de passe, double authentification, session, activité) ·
 * Notifications (la liste, la cloche y mène ; un lien vers leurs réglages) · Préférences
 * (paramètres de notifications SMS / e-mail, langue). Ce que voient les
 * entreprises : Profil professionnel › Confidentialité et visibilité.
 */
export function MesParametres() {
  const { t } = useTranslation('espace', { keyPrefix: 'parametres' })
  const { t: ta } = useTranslation('auth', { keyPrefix: 'compte' })
  const { account } = useSession()
  const { section = '' } = useParams({ strict: false }) as { section?: string }
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  if (account.role !== 'utilisateur') return <Navigate to={account.home} replace />
  const ouverte: Section = SECTIONS.find((s) => s === section) ?? ''
  const libelle = (s: Section) => t(`onglets.${CLES[s]}`)
  return (
    <CadreMonCompte page="parametres">
      <EntetePro
        racine={{ label: ta('menu'), to: ROUTES.monCompte }}
        miettes={[{ label: t('titre'), to: ROUTES.parametres() }, ...(ouverte ? [{ label: libelle(ouverte) }] : [])]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={SECTIONS.map((s) => ({ label: libelle(s), to: ROUTES.parametres(s || undefined) }))}
      />
      <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
        {ouverte === '' && <CompteEtAcces />}
        {ouverte === 'securite' && <Securite />}
        {ouverte === 'notifications' && (
          <>
            <ListeNotifications compteId={account.id} adresse={ROUTES.parametres('notifications')} reglages={ROUTES.parametres('preferences')} />
          </>
        )}
        {ouverte === 'preferences' && (
          <>
            <ReglagesNotifications />
            <ChoixLangueCompte />
          </>
        )}
      </ChargementDonnees>
    </CadreMonCompte>
  )
}
