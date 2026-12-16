import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ChampsSession } from '@/modules/consultation/espace-consultant/components/ChampsSession'
import { erreursSession, modesDeSession, saisieSession, versSession } from '@/modules/consultation/espace-consultant/espaceSessions'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Button } from '@/shared/shadcn/button'
import type { ServiceConsultant } from '@/shared/types'
import { creerSession } from '@/shared/utils/formations'

/**
 * « Publier une session » d'une formation (page « Sessions ») : ses dates et
 * ses horaires, en ligne ou dans un lieu, les places et le prix d'une place
 * (les champs du formulaire de la formation, `ChampsSession`). Publiée tout de
 * suite ; les personnes qui gardent la formation en favori sont prévenues.
 */
export function FenetreSession({ service, adresseParDefaut, onFermer }: { service: ServiceConsultant; adresseParDefaut?: string; onFermer: () => void }) {
  const { t } = useTranslation('consultant', { keyPrefix: 'sessions.fenetre' })
  const { t: tc } = useTranslation()
  const proposes = modesDeSession(service.modes)
  const modes = proposes.length > 0 ? proposes : modesDeSession(['enLigne', 'presentiel'])
  const [v, setV] = useState(() => saisieSession({ duree: service.duree, mode: modes[0] ?? 'enLigne', adresse: service.adresse ?? adresseParDefaut, places: service.participants, prix: service.tarif }))
  const [essai, setEssai] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [maintenant] = useState(() => new Date())
  const erreurs = essai ? erreursSession(v, maintenant) : {}
  const publier = async () => {
    setEssai(true)
    if (Object.keys(erreursSession(v, new Date())).length > 0) return
    setEnvoi(true)
    try {
      await creerSession(service, versSession(v))
      toast.success(t('publiee'))
      onFermer()
    } catch (err) {
      console.error(err)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }
  return (
    <Fenetre
      ouverte
      onFermer={onFermer}
      titre={t('titre')}
      sousTitre={service.titre}
      pied={
        <>
          <Button variant="secondary" onClick={onFermer}>
            {t('annuler')}
          </Button>
          <Button onClick={() => void publier()} loading={envoi}>
            {t('publier')}
          </Button>
        </>
      }
    >
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault()
          void publier()
        }}
      >
        <ChampsSession id="ses" v={v} onChange={setV} erreurs={erreurs} modes={modes} dureeFormation={service.duree} />
      </form>
    </Fenetre>
  )
}
