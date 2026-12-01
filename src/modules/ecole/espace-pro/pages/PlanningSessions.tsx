import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays } from 'lucide-react'
import { startOfDay } from 'date-fns'
import { useMonEcole } from '@/modules/compte/auth/hooks/useSession'
import { data } from '@/data'
import { useSessions } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Lien } from '@/shared/ui/Lien'
import type { SessionAutoEcole } from '@/shared/types'
import { lireDateFrancaise } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { parDate } from '@/modules/ecole/auto-ecoles/autoEcoleFiche'
import { ecoleUrl } from '@/modules/ecole/etablissements/schoolLinks'
import { CartePro, EntetePro, SquelettePro } from '@/modules/ecole/espace-pro/components/BlocsPro'
import { TableauSessions } from '@/modules/ecole/espace-pro/components/autoEcole/BlocsAutoEcole'
import { FenetreSession } from '@/modules/ecole/espace-pro/components/autoEcole/FenetreSession'
import { GardeType } from '@/modules/ecole/espace-pro/components/GardeType'

/**
 * « Planning » (espace pro d'une auto-école) : ses sessions de permis, à
 * ajouter, modifier ou supprimer ; elles s'affichent dans l'onglet Planning
 * de sa fiche et sur la page de chaque permis.
 */
export function PlanningSessions() {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.planning' })
  return (
    <GardeType pour="auto-ecole">
      <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
        <Planning titre={t('titre')} sousTitre={t('sousTitre')} />
      </ChargementDonnees>
    </GardeType>
  )
}

function Planning({ titre, sousTitre }: { titre: string; sousTitre: string }) {
  const { t } = useTranslation('pro', { keyPrefix: 'autoEcole.planning' })
  const { ecole } = useMonEcole()
  const sessions = parDate(useSessions(ecole.id))
  const permis = ecole.permis ?? []
  const [fenetre, setFenetre] = useState<{ session: SessionAutoEcole | null } | null>(null)
  // « Ajouter une session » du tableau de bord arrive avec `?nouvelle=1`.
  const [params, setParams] = useParametresRecherche()
  const nouvelle = params.get('nouvelle') === '1' && permis.length > 0
  const fermer = () => {
    setFenetre(null)
    if (nouvelle)
      setParams((p) => {
        p.delete('nouvelle')
        return p
      }, { replace: true })
  }
  // Le jour, lu une fois : une session commencée avant est « passée ».
  const [aujourdhui] = useState(() => startOfDay(new Date()))
  const passee = (s: SessionAutoEcole) => (lireDateFrancaise(s.debut)?.getTime() ?? 0) < aujourdhui.getTime()
  const ajouter = permis.length > 0 && (
    <Button onClick={() => setFenetre({ session: null })} className="max-sm:w-full">
      {t('ajouter')}
    </Button>
  )
  return (
    <div className="flex flex-col gap-2">
      <EntetePro miettes={[{ label: titre }]} titre={titre} sousTitre={sousTitre} actions={ajouter || undefined} />
      {permis.length === 0 ? (
        <EmptyState
          icone={CalendarDays}
          titre={t('sansPermis.titre')}
          texte={t('sansPermis.texte')}
          action={
            <Button asChild>
              <Lien to={ROUTES.pro.permis}>{t('sansPermis.action')}</Lien>
            </Button>
          }
        />
      ) : sessions.length === 0 ? (
        <EmptyState icone={CalendarDays} titre={t('vide.titre')} texte={t('vide.texte')} action={ajouter || undefined} />
      ) : (
        <CartePro
          titre={t('vosSessions', { count: sessions.length })}
          action={
            <Lien to={ecoleUrl(ecole, 'planning')} className="text-sm font-bold text-primary no-underline hover:underline">
              {t('voirPlanning')}
            </Lien>
          }
        >
          <TableauSessions
            sessions={sessions}
            passee={passee}
            actions={(s) => [
              { label: t('modifier'), onSelect: () => setFenetre({ session: s }) },
              { label: t('supprimer'), danger: true, onSelect: async () => { await data.remove('sessions', s.id); toast.success(t('supprimee')) } },
            ]}
          />
        </CartePro>
      )}
      <FenetreSession open={fenetre !== null || nouvelle} autoEcoleId={ecole.id} permis={permis} session={fenetre?.session ?? null} onClose={fermer} />
    </div>
  )
}
