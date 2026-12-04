import { Navigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BadgeCheck, CircleAlert, Clock, Eye, EyeOff, Info } from 'lucide-react'
import { useProfilPro } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Parcours } from '@/modules/emploi/candidat/components/profil/Parcours'
import { PosteRecherche } from '@/modules/emploi/candidat/components/profil/PosteRecherche'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Encadre } from '@/shared/blocs/Formulaire'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { Button } from '@/shared/shadcn/button'
import { tabTriggerClasses } from '@/shared/shadcn/tabs'
import type { ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { LienActif } from '@/shared/ui/LienActif'
import { formaterDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

const ONGLETS = ['', 'parcours'] as const

/**
 * Le profil professionnel d'une personne (canevas, menu du compte) : la page
 * « Mon profil », en deux onglets dans l'adresse (« 1. Poste recherché »,
 * « 2. Parcours, diplômes et CV »), avec en tête l'état de la vérification
 * par YIBOLO (pas encore envoyé, en attente, validé, non validé).
 */
export function ProfilProfessionnel() {
  const { tab = '' } = useParams({ strict: false })
  if (!(ONGLETS as readonly string[]).includes(tab)) return <Navigate to={ROUTES.profilPro()} replace />
  return (
    <CadreMonCompte page="profilPro">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={4} />
          </SkeletonZone>
        }
      >
        <Profil onglet={tab as (typeof ONGLETS)[number]} />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

/** L'état du profil, en tête de page. */
function EtatProfil({ profil }: { profil?: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profil.etats' })
  const date = (d?: string) => (d ? formaterDate(d, 'moyenne') : '')
  if (profil?.statut === 'Validé')
    return (
      <Encadre ton="succes" icone={BadgeCheck}>
        <b className="block">{t('valideTitre', { date: date(profil.decideeLe) })}</b>
        {t('valideTexte')}
      </Encadre>
    )
  if (profil?.statut === 'En attente')
    return (
      <Encadre ton="attention" icone={Clock}>
        <b className="block">{t('attenteTitre')}</b>
        {t('attenteTexte', { date: date(profil.le) })}
      </Encadre>
    )
  if (profil?.statut === 'Refusé')
    return (
      <Encadre ton="erreur" icone={CircleAlert}>
        <b className="block">{t('refuseTitre')}</b>
        {t('refuseTexte', { motif: profil.motifRefus ?? '' })}
      </Encadre>
    )
  return (
    <Encadre ton="info" icone={Info}>
      <b className="block">{t('brouillonTitre')}</b>
      {t('brouillonTexte')}
    </Encadre>
  )
}

/** Qui voit le profil : les entreprises, dans leur recherche de talents, et elles peuvent proposer un poste ; ou personne, s'il est caché. */
function VisibiliteProfil({ visible }: { visible: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profil.visible' })
  return (
    <Encadre ton={visible ? 'info' : 'attention'} icone={visible ? Eye : EyeOff}>
      <b className="block">{visible ? t('titre') : t('cacheTitre')}</b>
      {visible ? t('texte') : t('cacheTexte')}{' '}
      <Lien to={ROUTES.parametres('emploi')} className="font-bold">
        {t('action')}
      </Lien>
    </Encadre>
  )
}

function Profil({ onglet }: { onglet: (typeof ONGLETS)[number] }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profil' })
  const { account } = useSession()
  const profil = useProfilPro(account?.id)
  if (!account) return null
  return (
    <CarteCompte>
      <EnTeteCompte titre={t('titre')} texte={t('texte')} />
      <EtatProfil profil={profil} />
      <VisibiliteProfil visible={profil?.visibilite.profil ?? true} />
      <nav aria-label={t('ongletsAria')} className="mb-1 flex gap-[22px] overflow-x-auto border-b border-border [scrollbar-width:none]">
        <LienActif to={ROUTES.profilPro()} end className={tabTriggerClasses}>
          {t('onglets.poste')}
        </LienActif>
        <LienActif to={ROUTES.profilPro('parcours')} className={tabTriggerClasses}>
          {t('onglets.parcours')}
        </LienActif>
      </nav>
      {onglet === '' ? (
        <PosteRecherche compteId={account.id} profil={profil} />
      ) : profil?.metiers.length ? (
        <Parcours compteId={account.id} profil={profil} />
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">{t('parcours.avant')}</p>
          <Button asChild variant="secondary">
            <Lien to={ROUTES.profilPro()}>{t('parcours.avantAction')}</Lien>
          </Button>
        </div>
      )}
    </CarteCompte>
  )
}
