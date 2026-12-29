import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { ChangerMotDePasse, ChoixLangueCompte, ReglagesNotifications, SuppressionCompte } from '@/modules/compte/mon-espace/components/ParametresCompte'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ListeNotifications } from '@/shared/blocs/Notifications'
import { ROUTES } from '@/shared/utils/routes'

const SECTIONS = ['', 'securite', 'preferences', 'compte'] as const
type Section = (typeof SECTIONS)[number]
const CLES = { '': 'notifications', securite: 'securite', preferences: 'preferences', compte: 'compte' } as const

/**
 * « Paramètres » d'une personne, organisés comme ceux de l'entreprise (demande
 * du 2026-12-28 : « mélangé, avec les onglets ») : Notifications (la liste et
 * ses réglages SMS / e-mail ; la cloche y mène), Sécurité (mot de passe),
 * Préférences (langue), Compte (suppression). Ce que voient les entreprises :
 * Profil professionnel › Confidentialité et visibilité.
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
        onglets={SECTIONS.map((s) => ({ label: libelle(s), to: ROUTES.parametres(s || undefined), end: s === '' }))}
      />
      <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
        {ouverte === '' && (
          <>
            <ListeNotifications compteId={account.id} adresse={ROUTES.parametres()} />
            <ReglagesNotifications />
          </>
        )}
        {ouverte === 'securite' && <ChangerMotDePasse />}
        {ouverte === 'preferences' && <ChoixLangueCompte />}
        {ouverte === 'compte' && <SuppressionCompte />}
      </ChargementDonnees>
    </CadreMonCompte>
  )
}
