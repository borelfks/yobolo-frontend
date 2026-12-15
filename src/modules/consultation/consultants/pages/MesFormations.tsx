import { useTranslation } from 'react-i18next'
import { Navigate, useParams } from '@tanstack/react-router'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ListeFormations, RecuFormation, SalleFormationClient } from '@/modules/consultation/consultants/components/mes/FormationsClient'
import { AstuceCompte, CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { mesFormationsDe } from '@/shared/utils/formations'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Mes formations » d'une personne (menu « Mon compte », demande du
 * 2026-12-15) : ses inscriptions aux sessions des formations des consultants ;
 * `?rejoindre=<session>` ouvre la session en ligne dans la page. Une école ou
 * une entreprise suit les siennes dans les Consultations de son espace.
 */
export function MesFormations() {
  const { t } = useTranslation('consultation', { keyPrefix: 'mesFormations' })
  const { account } = useSession()
  const [params] = useParametresRecherche()
  const rejoindre = params.get('rejoindre')
  const { id } = useParams({ strict: false }) as { id?: string }
  if (account && (account.ecoleId || account.role === 'entreprise')) return <Navigate to={mesFormationsDe(account)} replace />
  if (!account) return null
  // Le reçu d'une place payée : dans « Mes formations ».
  if (id)
    return (
      <CadreMonCompte page="formations">
        <ChargementDonnees fallback={<SkeletonZone><SkeletonList rows={2} /></SkeletonZone>}>
          <RecuFormation compte={account} paiementId={id} />
        </ChargementDonnees>
      </CadreMonCompte>
    )
  if (rejoindre)
    return (
      <ChargementDonnees fallback={<SkeletonZone><SkeletonList rows={2} /></SkeletonZone>}>
        <SalleFormationClient compte={account} sessionId={rejoindre} />
      </ChargementDonnees>
    )
  return (
    <CadreMonCompte page="formations">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <CarteCompte>
          <EnTeteCompte
            titre={t('titre')}
            texte={t('texte')}
            action={
              <Button asChild size="md">
                <Lien to={`${ROUTES.consultation}?vue=formations`}>{t('trouver')}</Lien>
              </Button>
            }
          />
          <ListeFormations compte={account} />
          <AstuceCompte titre={t('astuce.titre')} texte={t('astuce.texte')} />
        </CarteCompte>
      </ChargementDonnees>
    </CadreMonCompte>
  )
}
