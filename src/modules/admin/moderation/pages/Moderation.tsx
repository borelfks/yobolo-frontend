import { useTranslation } from 'react-i18next'
import { EntetePage, FilAriane, OngletsPage } from '@/shared/blocs/EntetePage'
import { ElementFil, OngletLien } from '@/shared/blocs/liensPage'
import { ListeAvis } from '@/modules/admin/moderation/components/ListeAvis'
import { ListeCommentaires } from '@/modules/admin/moderation/components/ListeCommentaires'
import { ListeOffres } from '@/modules/admin/moderation/components/ListeOffres'
import { ListeContenusEcoles } from '@/modules/admin/moderation/components/ListeContenusEcoles'
import { ListePublications } from '@/modules/admin/moderation/components/ListePublications'
import { useModeration } from '@/modules/admin/moderation/hooks/useModeration'
import { ONGLETS_MODERATION, type OngletModeration } from '@/modules/admin/moderation/moderationRegles'

/**
 * 8. Modération (planches « AdminModeration », « …Avis », « …Commentaires »,
 * « …Ecoles ») : tous les contenus publiés sur YIBOLO, à masquer, rétablir ou
 * supprimer. L'onglet est dans l'adresse (`/moderation/avis`…).
 */
export function Moderation({ onglet }: { onglet: OngletModeration }) {
  const { t } = useTranslation('admin-moderation')
  const m = useModeration()

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('fil')}
            </ElementFil>
            <ElementFil to="/admin/moderation/{-$onglet}" params={{ onglet: undefined }} activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
            {onglet !== 'publications' && (
              <ElementFil to="/admin/moderation/{-$onglet}" params={{ onglet }} activeOptions={{ exact: true }}>
                {t(`onglets.${onglet}`)}
              </ElementFil>
            )}
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        onglets={
          <OngletsPage>
            {ONGLETS_MODERATION.map((o) => (
              <OngletLien key={o} to="/admin/moderation/{-$onglet}" params={{ onglet: o === 'publications' ? undefined : o }} activeOptions={{ exact: true }}>
                {t(`onglets.${o}`)}
              </OngletLien>
            ))}
          </OngletsPage>
        }
      />
      {onglet === 'publications' && <ListePublications lignes={m.publications} />}
      {onglet === 'avis' && <ListeAvis lignes={m.avis} />}
      {onglet === 'commentaires' && <ListeCommentaires lignes={m.commentaires} />}
      {onglet === 'contenus-ecoles' && <ListeContenusEcoles lignes={m.contenus} />}
      {onglet === 'offres' && <ListeOffres lignes={m.offres} />}
    </>
  )
}
