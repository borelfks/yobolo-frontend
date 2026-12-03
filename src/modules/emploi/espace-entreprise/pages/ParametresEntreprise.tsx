import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ListeNotifications } from '@/modules/compte/mon-espace/components/ListeNotifications'
import { ReglagesNotifications } from '@/modules/compte/mon-espace/components/ParametresCompte'
import { APropos } from '@/modules/ecole/espace-pro/components/parametres/APropos'
import { Compte } from '@/modules/ecole/espace-pro/components/parametres/Compte'
import { Securite } from '@/modules/ecole/espace-pro/components/parametres/Securite'
import { Utilisateurs } from '@/modules/ecole/espace-pro/components/parametres/Utilisateurs'
import { EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { ROUTES } from '@/shared/utils/routes'

const SECTIONS = ['', 'securite', 'notifications', 'utilisateurs', 'a-propos'] as const
type Section = (typeof SECTIONS)[number]
const CLES = { '': 'compte', securite: 'securite', notifications: 'notifications', utilisateurs: 'utilisateurs', 'a-propos': 'aPropos' } as const

/**
 * Paramètres de l'espace entreprise (canevas « Entreprise › Paramètres ») : les
 * rubriques de l'espace pro d'une école (Compte et accès, Sécurité,
 * Utilisateurs, À propos ; un seul code), et les notifications de l'entreprise
 * avec leurs réglages (la cloche y mène).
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
        {ouverte === 'notifications' && account && (
          <>
            <ListeNotifications compteId={account.id} adresse={ROUTES.entreprise.parametres('notifications')} />
            <ReglagesNotifications entreprise />
          </>
        )}
        {ouverte === 'utilisateurs' && <Utilisateurs />}
        {ouverte === 'a-propos' && <APropos />}
      </ChargementDonnees>
    </div>
  )
}
