import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CalendarClock, MapPin, MonitorPlay } from 'lucide-react'
import { isToday, isTomorrow } from 'date-fns'
import { useCollection } from '@/data'
import { usePhotoPro } from '@/data/hooks'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'
import { BadgeEntretien } from '@/shared/blocs/BadgesEmploi'
import { BandeauChiffres, CartePro, EntetePro, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState, MessagePage } from '@/shared/blocs/Etats'
import { Portrait, Rangee } from '@/shared/blocs/Rangees'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Entretien } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { peutRejoindre, enRetard, vueDe, VUES_ENTRETIENS, type VueEntretiens } from '@/shared/utils/entretiens'
import { num } from '@/shared/utils/format'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Entretiens » (image du client) : les chiffres (à confirmer, à venir,
 * terminés), les onglets À confirmer · À venir · Terminés · Annulés (dans
 * l'adresse), puis chaque entretien : le jour et l'heure, le candidat et le
 * poste, le format, son état ; « Rejoindre l'entretien » le jour d'un entretien
 * en ligne confirmé, « Détails ». « Proposer un entretien » en tête.
 */
export function EntretiensEntreprise() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const { t: tc } = useTranslation()
  return (
    <div className="flex flex-col gap-2">
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('titre') }]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button asChild>
            <Lien to={ROUTES.entreprise.nouvelEntretien()}>{t('proposerTitre')}</Lien>
          </Button>
        }
      />
      <ChargementDonnees fallback={<SquelettePro cartes={2} entete={false} />}>
        <Liste />
      </ChargementDonnees>
    </div>
  )
}

function Liste() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'entretiens' })
  const [params, setParams] = useParametresRecherche()
  const { entreprise, offres } = useMonEntreprise()
  const tous = useCollection('entretiens').filter((e) => e.entrepriseId === entreprise?.id)
  const comptes = useCollection('comptes')
  const [maintenant] = useState(() => new Date())
  // La photo du candidat : celle de son profil professionnel, sinon de son compte.
  const photoPro = usePhotoPro()
  if (!entreprise) return <MessagePage type="404" />
  const vue: VueEntretiens = VUES_ENTRETIENS.find((v) => v === params.get('vue')) ?? 'aVenir'
  const nombre = (v: VueEntretiens) => tous.filter((e) => vueDe(e) === v).length
  // À venir et à confirmer : le plus proche d'abord ; terminés et annulés : le plus récent d'abord.
  const proches = vue === 'aVenir' || vue === 'aConfirmer'
  const liste = tous.filter((e) => vueDe(e) === vue).sort((a, b) => (proches ? a.quand.localeCompare(b.quand) : b.quand.localeCompare(a.quand)))
  const jour = (e: Entretien) => (isToday(new Date(e.quand)) ? t('aujourdhui') : isTomorrow(new Date(e.quand)) ? t('demain') : formaterDate(e.quand, 'jourCourt'))
  const candidat = (e: Entretien) => comptes.find((c) => c.id === e.compteId)

  return (
    <>
      <CartePro titre={t('chiffresTitre')} titreMasque>
        <BandeauChiffres
          colonnes={3}
          colonnesMobile={3}
          bordure="bas"
          chiffres={[
            { nom: t('chiffres.aConfirmer'), valeur: num(nombre('aConfirmer')), to: ROUTES.entreprise.entretiens('aConfirmer') },
            { nom: t('chiffres.aVenir'), valeur: num(nombre('aVenir')), to: ROUTES.entreprise.entretiens('aVenir') },
            { nom: t('chiffres.termines'), valeur: num(nombre('termines')), to: ROUTES.entreprise.entretiens('termines') },
          ]}
        />
        <ToggleGroup type="single" variant="outline" value={vue} onValueChange={(v) => v && setParams(new URLSearchParams(v === 'aVenir' ? {} : { vue: v }), { replace: true })} aria-label={t('vuesAria')} className="flex-wrap">
          {VUES_ENTRETIENS.map((v) => (
            <ToggleGroupItem key={v} value={v}>
              {t(`vues.${v}`, { count: nombre(v) })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {liste.length === 0 ? (
          <EmptyState icone={CalendarClock} titre={t(`vides.${vue}`)} className="border-0 bg-transparent py-6" />
        ) : (
          <ul>
            {liste.map((e) => {
              const c = candidat(e)
              const offre = offres.find((o) => o.id === e.offreId)
              return (
                <li key={e.id}>
                  <Rangee
                    debut={
                      <>
                        <span className="flex w-[84px] shrink-0 flex-col items-center rounded-md bg-primary-wash px-2 py-1.5 text-center">
                          <span className="text-xs font-semibold text-primary-strong">{jour(e)}</span>
                          <b className="text-lg text-foreground">{formaterDate(e.quand, 'heure')}</b>
                        </span>
                        <Portrait src={photoPro(c)} civilite={c?.civilite} taille="moyenne" />
                      </>
                    }
                    titre={e.candidatNom}
                    detail={
                      <span className="flex flex-col gap-0.5">
                        <span className="[overflow-wrap:anywhere]">{offre?.titre}</span>
                        <span className="inline-flex items-center gap-1.5 [overflow-wrap:anywhere]">
                          {e.format === 'enLigne' ? <MonitorPlay className="size-3.5 shrink-0" aria-hidden /> : <MapPin className="size-3.5 shrink-0" aria-hidden />}
                          {e.format === 'enLigne' ? t('enLigne') : t('presentielA', { adresse: e.adresse ?? '' })}
                        </span>
                        {enRetard(e, maintenant) && <span className="font-semibold text-warning-strong">{t('aTerminer')}</span>}
                      </span>
                    }
                    fin={
                      <span className="flex flex-wrap items-center gap-2">
                        <BadgeEntretien e={e} />
                        {peutRejoindre(e, maintenant) && (
                          <Button asChild size="sm">
                            <Lien to={ROUTES.entreprise.entretien(e.id, true)}>{t('bureau')}</Lien>
                          </Button>
                        )}
                        <Button asChild variant="outline" size="sm">
                          <Lien to={ROUTES.entreprise.entretien(e.id)}>{t('details')}</Lien>
                        </Button>
                      </span>
                    }
                  />
                </li>
              )
            })}
          </ul>
        )}
      </CartePro>
    </>
  )
}
