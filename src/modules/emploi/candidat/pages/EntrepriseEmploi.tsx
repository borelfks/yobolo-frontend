import { useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Briefcase } from 'lucide-react'
import { useEntreprise, useOffresResumees, useRegions, useSuspendus } from '@/data/hooks'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Ariane } from '@/modules/ecole/etablissements/components/Bases'
import { BandeauApercu, BoutonPartager, SqueletteFiche } from '@/modules/ecole/etablissements/components/fiche/Fiche'
import { ColonneEntreprise } from '@/modules/emploi/candidat/components/BlocsEntreprise'
import { EnteteEntreprise } from '@/modules/emploi/candidat/components/EnteteEntreprise'
import { OffresEntreprise } from '@/modules/emploi/candidat/components/OffresEntreprise'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { useMesureALaVue } from '@/shared/hooks/useMesureALaVue'
import { Button } from '@/shared/shadcn/button'
import type { Entreprise } from '@/shared/types'
import { ROUTES } from '@/shared/utils/routes'

/**
 * La page d'une entreprise : l'en-tête de l'image du client « Énergie Verte
 * Cameroun » (bannière, logo, nom, « Entreprise vérifiée », lieu ; « Voir les
 * offres » et « Partager ») ; dessous, ses offres en cours comme l'image
 * « Toutes les opportunités de l’entreprise » (2026-12-29 : types, filtres,
 * lignes de la liste des offres) et, à droite, « À propos de l’entreprise »
 * et « Bon à savoir ». On y arrive depuis une offre. L'entreprise y voit
 * l'aperçu de sa propre page (« Voir ma page publique »), sans « Partager ».
 */
export function EntrepriseEmploi() {
  const { id = '' } = useParams({ strict: false })
  return (
    <div className="mx-auto flex w-full max-w-page flex-col gap-2 pb-4 sm:gap-3 sm:px-4 sm:pt-4 sm:pb-10">
      <ChargementDonnees fallback={<SqueletteFiche />}>
        <EntrepriseOuIntrouvable id={id} />
      </ChargementDonnees>
    </div>
  )
}

/** Une entreprise inconnue, pas encore validée par YIBOLO ou suspendue : la page « introuvable » (sauf pour elle-même, en aperçu). */
function EntrepriseOuIntrouvable({ id }: { id: string }) {
  const { account } = useSession()
  const entreprise = useEntreprise(id)
  const suspendus = useSuspendus()
  const apercu = !!entreprise && account?.entrepriseId === entreprise.id
  if (!entreprise || (!apercu && (entreprise.statut !== 'Validée' || suspendus.has(entreprise.id)))) return <MessagePage type="404" />
  return <PageEntreprise entreprise={entreprise} apercu={apercu} />
}

function PageEntreprise({ entreprise: e, apercu }: { entreprise: Entreprise; apercu: boolean }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'pageEntreprise' })
  const { t: tl } = useTranslation('candidat', { keyPrefix: 'liste' })
  const { account } = useSession()
  // Son pays : celui de sa région (« Cameroun »).
  const pays = useRegions().find((r) => r.nom === e.region)?.pays
  // Ses offres en cours, comme les candidats les voient (publiées, pas fermées, pas masquées par YIBOLO).
  const offres = useOffresResumees().filter((o) => o.entrepriseId === e.id)
  // Une vue de sa page, pour ses statistiques : celle d'une personne seulement (pas la sienne).
  useMesureALaVue(!apercu && account?.role === 'utilisateur' ? { type: 'vueEntreprise', etablissementId: e.id } : null, `entreprise-${e.id}`)
  const voirOffres = () => document.getElementById('offres-entreprise')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      {apercu && <BandeauApercu retour={ROUTES.entreprise.root} />}
      <Ariane items={[{ label: tl('ariane'), to: apercu ? undefined : ROUTES.emploi }, { label: e.nom }]} />
      <EnteteEntreprise
        entreprise={e}
        pays={pays}
        actions={
          <>
            <Button className="max-lg:flex-1" onClick={voirOffres}>
              <Briefcase aria-hidden />
              {t('voirOffres')}
            </Button>
            {!apercu && <BoutonPartager titre={e.nom} className="max-lg:flex-1" />}
          </>
        }
      />
      <div className="grid gap-2 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
        <OffresEntreprise offres={offres} />
        <ColonneEntreprise entreprise={e} pays={pays} apercu={apercu} />
      </div>
    </>
  )
}
