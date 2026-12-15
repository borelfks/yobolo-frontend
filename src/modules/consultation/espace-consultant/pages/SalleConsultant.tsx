import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Presentation, Video } from 'lucide-react'
import { useCollection } from '@/data'
import { useTextesService } from '@/modules/consultation/consultants/hooks/useTextesService'
import { useDatesSession } from '@/modules/consultation/consultants/hooks/useTextesSession'
import { BandeauVerification, EnteteEspace } from '@/modules/consultation/espace-consultant/components/BlocsEspace'
import { useMoiConsultant } from '@/modules/consultation/espace-consultant/hooks/useMoiConsultant'
import { CartePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import { finSession, peutRejoindreSession, placesPrises } from '@/shared/utils/formations'
import { dateEtHeure } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

/** « Salle de consultation » (canevas, page 7) : ses rendez-vous en ligne confirmés, à rejoindre ; puis ses sessions de formation en ligne (le jour prévu). */
export function SalleConsultant() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Liste />
    </ChargementDonnees>
  )
}

function Liste() {
  const { t } = useTranslation('consultant', { keyPrefix: 'salle' })
  const { duree } = useTextesService()
  const { ligne: datesDe } = useDatesSession()
  const moi = useMoiConsultant()
  const liste = useCollection('rendezVous')
    .filter((r) => r.expertId === moi?.id && r.statut === 'confirme' && r.mode === 'enLigne')
    .sort((a, b) => a.quand.localeCompare(b.quand))
  // Ses sessions de formation en ligne à venir : elles se rejoignent le jour prévu.
  const services = useCollection('servicesConsultant')
  const inscriptions = useCollection('inscriptionsFormation')
  const [maintenant] = useState(() => new Date())
  const sessions = useCollection('sessionsFormation')
    .filter((s) => s.expertId === moi?.id && s.mode === 'enLigne' && finSession(s) > maintenant)
    .sort((a, b) => a.quand.localeCompare(b.quand))
  if (!moi) return <MessagePage type="404" />
  return (
    <div className="flex flex-col gap-2">
      <BandeauVerification moi={moi} />
      <EnteteEspace titre={t('titre')} sousTitre={t('sousTitre')} />
      <CartePro titre={t('aVenir', { count: liste.length })}>
        {liste.length === 0 ? (
          <EmptyState icone={Video} titre={t('vide')} texte={t('videTexte')} className="border-x-0 border-b-0 bg-transparent" />
        ) : (
          <div>
            {liste.map((r) => (
              <Rangee
                key={r.id}
                debut={<Pastille icone={Video} ton="bleu" />}
                titre={r.titre}
                detail={`${r.clientNom} · ${dateEtHeure(r.quand)} · ${duree(r.duree)}`}
                fin={
                  <span className="flex flex-wrap gap-2">
                    <Button asChild variant="secondary" size="sm">
                      <Lien to={ROUTES.espaceConsultant.rendezVous(r.id)}>{t('voir')}</Lien>
                    </Button>
                    <Button asChild size="sm">
                      <Lien to={ROUTES.salle(r.id)}>{t('entrer')}</Lien>
                    </Button>
                  </span>
                }
              />
            ))}
          </div>
        )}
      </CartePro>
      {sessions.length > 0 && (
        <CartePro titre={t('sessions', { count: sessions.length })}>
          <div>
            {sessions.map((s) => (
              <Rangee
                key={s.id}
                debut={<Pastille icone={Presentation} ton="violet" />}
                titre={services.find((x) => x.id === s.serviceId)?.titre ?? ''}
                detail={`${t('sessionPlaces', { count: placesPrises(s, inscriptions) })} · ${datesDe(s)}`}
                fin={
                  <span className="flex flex-wrap gap-2">
                    <Button asChild variant="secondary" size="sm">
                      <Lien to={ROUTES.espaceConsultant.sessions(s.serviceId)}>{t('voir')}</Lien>
                    </Button>
                    {peutRejoindreSession(s, maintenant) && (
                      <Button asChild size="sm">
                        <Lien to={ROUTES.espaceConsultant.sessions(s.serviceId, s.id)}>{t('entrer')}</Lien>
                      </Button>
                    )}
                  </span>
                }
              />
            ))}
          </div>
        </CartePro>
      )}
    </div>
  )
}
