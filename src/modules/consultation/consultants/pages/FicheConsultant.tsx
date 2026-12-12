import { useTranslation } from 'react-i18next'
import { useParams } from '@tanstack/react-router'
import { BadgeCheck, Eye, Languages, MapPin } from 'lucide-react'
import { useConsultantPublic } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { ColonneConsultant, OngletAvis, OngletExperience, OngletProfil, OngletPublications, OngletRealisations, OngletServices } from '@/modules/consultation/consultants/components/fiche/OngletsFiche'
import { Etoiles } from '@/modules/ecole/avis/components/BlocsAvis'
import { Ariane, BoutonFavori } from '@/modules/ecole/etablissements/components/Bases'
import { BoutonPartager, EnteteFiche, GrilleFiche, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { usePublications } from '@/data/hooks'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { BarreActionMobile } from '@/shared/blocs/BarreActionMobile'
import { MessagePage } from '@/shared/blocs/Etats'
import { Button } from '@/shared/shadcn/button'
import { Encadre } from '@/shared/blocs/Formulaire'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { Lien } from '@/shared/ui/Lien'
import { consultantVisible } from '@/shared/utils/consultation'
import { fcfa, num } from '@/shared/utils/format'
import { reservable } from '@/shared/utils/reservations'
import { ROUTES } from '@/shared/utils/routes'

const ONGLETS = ['services', 'experience', 'realisations', 'avis', 'publications'] as const

/**
 * La page publique d'un consultant (canevas, page 4) : le gabarit de la fiche
 * d'un établissement. En-tête (photo, nom, « Consultant vérifié », titre,
 * ville, langues, note calculée), onglets Profil · Services & Tarifs ·
 * Expérience · Réalisations · Avis clients · Publications, et « En bref » à
 * droite. Le consultant la voit en aperçu, même avant sa vérification.
 */
export function FicheConsultant() {
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <Fiche />
      </ChargementDonnees>
    </div>
  )
}

function Fiche() {
  const { t } = useTranslation('consultation', { keyPrefix: 'fiche' })
  const { t: tr } = useTranslation('consultation')
  const { id = '', tab } = useParams({ strict: false }) as { id?: string; tab?: string }
  const { account } = useSession()
  const c = useConsultantPublic(id, account?.consultantId)
  const onglet = ONGLETS.find((o) => o === tab) ?? 'profil'
  const nbPublications = usePublications().filter((p) => p.auteurType === 'expert' && p.auteurId === id).length
  const apercu = !!c && account?.consultantId === c.id
  // Une vue de sa page : comptée pour ses statistiques, sauf la sienne.
  useMesureALaVue(c && !apercu ? { type: 'vueConsultant', etablissementId: c.id } : null, `consultant-${id}`)
  if (!c) return <MessagePage type="404" />
  const onglets = [
    { to: ROUTES.consultant(c.id), label: t('onglets.profil'), fin: true },
    { to: ROUTES.consultant(c.id, 'services'), label: t('onglets.services') },
    { to: ROUTES.consultant(c.id, 'experience'), label: t('onglets.experience') },
    { to: ROUTES.consultant(c.id, 'realisations'), label: t('onglets.realisations') },
    { to: ROUTES.consultant(c.id, 'avis'), label: t('onglets.avis', { n: c.nbAvis }) },
    { to: ROUTES.consultant(c.id, 'publications'), label: t('onglets.publications', { n: nbPublications }) },
  ]
  return (
    <>
      {apercu && (
        <Encadre ton="info" icone={Eye} className="rounded-md max-sm:mx-4">
          {consultantVisible(c) ? t('apercu') : t('apercuAttente')}{' '}
          <Lien to={ROUTES.espaceConsultant.root} className="font-bold whitespace-nowrap text-primary">
            {t('retour')}
          </Lien>
        </Encadre>
      )}
      <Ariane items={[{ label: tr('ariane'), to: apercu ? undefined : ROUTES.consultation }, { label: tr('liste.arianeConsultants'), to: apercu ? undefined : ROUTES.consultation }, { label: c.nom }]} />
      <EnteteFiche
        rond
        logo={c.photo || undefined}
        logoAlt={c.nom}
        nom={c.nom}
        sousTitre={c.titre ?? c.domainesNoms.join(', ')}
        meta={
          <>
            {consultantVisible(c) && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                <BadgeCheck className="size-4" aria-hidden />
                {t('verifie')}
              </span>
            )}
            <span className="flex items-center gap-1 text-muted-foreground">
              <MapPin className="size-4" aria-hidden />
              {c.ville}
            </span>
            {c.langues && c.langues.length > 0 && (
              <span className="flex items-center gap-1 text-muted-foreground">
                <Languages className="size-4" aria-hidden />
                {c.langues.join(', ')}
              </span>
            )}
            {c.nbAvis > 0 && (
              <span className="flex items-center gap-1 font-bold text-foreground">
                <Etoiles note={c.note} />
                {num(Math.round(c.note * 10) / 10)} ({t('nombreAvis', { count: c.nbAvis })})
              </span>
            )}
          </>
        }
        actions={
          apercu ? undefined : (
            <>
              <BoutonFavori id={c.id} kind="consultant" />
              <BoutonPartager titre={c.nom} />
            </>
          )
        }
        onglets={onglets}
      />
      <GrilleFiche aside={<ColonneConsultant c={c} apercu={apercu} />}>
        {onglet === 'profil' && <OngletProfil c={c} apercu={apercu} />}
        {onglet === 'services' && <OngletServices c={c} apercu={apercu} />}
        {onglet === 'experience' && <OngletExperience c={c} />}
        {onglet === 'realisations' && <OngletRealisations c={c} />}
        {onglet === 'avis' && <OngletAvis c={c} />}
        {onglet === 'publications' && <OngletPublications c={c} />}
      </GrilleFiche>
      {!apercu && (
        <BarreActionMobile>
          {c.services.some(reservable) && (
            <Button asChild size="lg" className="flex-1">
              <Lien to={ROUTES.reserver(c.id)}>{c.prixMin > 0 ? t('reserverDes', { prix: fcfa(c.prixMin) }) : t('reserver')}</Lien>
            </Button>
          )}
          <Button asChild size="lg" variant="secondary" className={c.services.some(reservable) ? undefined : 'flex-1'}>
            <Lien to={ROUTES.demander(c.id)}>{t('demanderCourt')}</Lien>
          </Button>
        </BarreActionMobile>
      )}
    </>
  )
}
