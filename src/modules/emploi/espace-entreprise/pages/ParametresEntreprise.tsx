import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ListeNotifications } from '@/shared/blocs/Notifications'
import { ChoixLangueCompte, ReglagesNotifications } from '@/modules/compte/mon-espace/components/ParametresCompte'
import { APropos } from '@/modules/ecole/espace-pro/components/parametres/APropos'
import { Compte } from '@/modules/ecole/espace-pro/components/parametres/Compte'
import { Securite } from '@/modules/compte/auth/components/Securite'
import { Utilisateurs } from '@/modules/ecole/espace-pro/components/parametres/Utilisateurs'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ROUTES } from '@/shared/utils/routes'

const SECTIONS = ['', 'securite', 'notifications', 'preferences', 'utilisateurs', 'a-propos'] as const
type Section = (typeof SECTIONS)[number]
const CLES = { '': 'compte', securite: 'securite', notifications: 'notifications', preferences: 'preferences', utilisateurs: 'utilisateurs', 'a-propos': 'aPropos' } as const

/**
 * Paramètres de l'espace entreprise, sur le modèle de ceux de l'école (2026-12-28) :
 * Compte et accès, Sécurité, Utilisateurs, À propos (un seul code), Notifications
 * (la liste, la cloche y mène, et un lien vers leurs réglages) et Préférences
 * (paramètres de notifications, langue).
 */
export function ParametresEntreprise() {
  const { t } = useTranslation('pro', { keyPrefix: 'parametres' })
  const { t: tc } = useTranslation()
  const { t: te } = useTranslation('entreprise')
  const { account } = useSession()
  const { section = '' } = useParams({ strict: false })
  const ouverte: Section = SECTIONS.find((s) => s === section) ?? ''
  const libelle = (s: Section) => t(`onglets.${CLES[s]}`)
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre'), to: ROUTES.entreprise.parametres() }, ...(ouverte ? [{ label: libelle(ouverte) }] : [])]}
        titre={t('titre')}
        sousTitre={te('parametres.sousTitre')}
        onglets={SECTIONS.map((s) => ({ label: libelle(s), to: ROUTES.entreprise.parametres(s || undefined), end: s === '' }))}
      />
      <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
        {ouverte === '' && <Compte />}
        {ouverte === 'securite' && <Securite />}
        {ouverte === 'notifications' && account && <ListeNotifications compteId={account.id} adresse={ROUTES.entreprise.parametres('notifications')} reglages={ROUTES.entreprise.parametres('preferences')} />}
        {ouverte === 'preferences' && (
          <>
            <ReglagesNotifications entreprise />
            <ChoixLangueCompte />
          </>
        )}
        {ouverte === 'utilisateurs' && <Utilisateurs />}
        {ouverte === 'a-propos' && <APropos />}
      </ChargementDonnees>
    </div>
  )
}
