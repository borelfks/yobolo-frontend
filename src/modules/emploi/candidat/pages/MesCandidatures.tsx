import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BriefcaseBusiness } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/data'
import { useCandidaturesCompte, useCandidatureVerifiee, useOffresResumees } from '@/data/hooks'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { retirerCandidature } from '@/modules/emploi/candidat/candidatCandidature'
import { LogoEcole } from '@/modules/ecole/etablissements/components/Vignette'
import { AstuceCompte, CarteCompte, EnTeteCompte, LigneCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { EmptyState } from '@/shared/blocs/Etats'
import { SkeletonList, SkeletonZone } from '@/shared/blocs/Squelettes'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Candidature } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'
import { entretienDe, FILTRES_ETAT, filtreDeLEtat, type FiltreEtat } from '@/shared/utils/entretiens'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'
import { BadgeCandidature } from '@/shared/blocs/BadgesEmploi'
import { EntretienCandidat } from '@/modules/emploi/candidat/components/EntretienCandidat'

type Filtre = 'toutes' | FiltreEtat
const FILTRES: Filtre[] = ['toutes', ...FILTRES_ETAT]

/**
 * « Mes candidatures » (canevas, menu du compte) : la page « Mes favoris »,
 * avec les candidatures envoyées. Le filtre est dans l'adresse
 * (`/candidatures?statut=acceptee`). Une candidature peut être retirée tant
 * que l'entreprise n'a pas recruté ni refusé.
 */
export function MesCandidatures() {
  return (
    <CadreMonCompte page="candidatures">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <ListeCandidatures />
      </ChargementDonnees>
    </CadreMonCompte>
  )
}

function ListeCandidatures() {
  const { t } = useTranslation('candidat')
  const { account } = useSession()
  const [parametres] = useParametresRecherche()
  const { contrat } = useLibellesEmploi()
  const candidatures = useCandidaturesCompte(account?.id)
  const verifiee = useCandidatureVerifiee()
  const offres = useOffresResumees({ fermees: true })
  const [aRetirer, setARetirer] = useState<Candidature | null>(null)
  const entretiens = useCollection('entretiens')
  const etatDe = useEtatCandidature()
  const filtre: Filtre = FILTRES.find((f) => f === parametres.get('statut')) ?? 'toutes'
  // Le même état que chez l'entreprise (avec l'entretien) : « des statuts cohérents ».
  const nombre = (f: Filtre) => candidatures.filter((c) => f === 'toutes' || filtreDeLEtat(etatDe(c)) === f).length
  const affichees = candidatures.filter((c) => filtre === 'toutes' || filtreDeLEtat(etatDe(c)) === filtre)
  const offreDe = (c: Candidature) => offres.find((o) => o.id === c.offreId)

  const retirer = async () => {
    if (!aRetirer) return
    try {
      // Ses entretiens partent avec elle : l'entreprise ne les voit plus.
      await retirerCandidature(aRetirer, entretiens)
      toast(t('candidatures.retiree'))
    } catch (e) {
      console.error(e)
      toast.error(t('echec'))
    }
    setARetirer(null)
  }

  const etat = (c: Candidature) => {
    const x = etatDe(c)
    return x === 'refusee' ? (c.motif ? t('candidatures.etat.refusee', { motif: c.motif }) : t('candidatures.etat.refuseeSansMotif')) : t(`candidatures.etat.${x}`)
  }

  return (
    <CarteCompte>
      <EnTeteCompte titre={t('candidatures.titre')} texte={t('candidatures.texte')} />
      <PucesCompte
        titre={t('candidatures.filtresAria')}
        puces={FILTRES.map((f) => ({ cle: f, vers: f === 'toutes' ? ROUTES.candidatures : `${ROUTES.candidatures}?statut=${f}`, libelle: t(`candidatures.filtres.${f}`, { count: nombre(f) }), actif: f === filtre }))}
      />
      {affichees.length > 0 ? (
        <div>
          {affichees.map((c) => {
            const o = offreDe(c)
            const envoyee = verifiee(c) ? t('candidatures.envoyeeVerifie', { quand: dateRelative(c.le) }) : t('candidatures.envoyee', { quand: dateRelative(c.le) })
            return (
              <LigneCompte
                key={c.id}
                image={o && <LogoEcole src={o.entreprise.logo} nom={o.entreprise.nom} genre="entreprise" className="size-full text-2xl" />}
                badges={
                  <>
                    <BadgeCandidature etat={etatDe(c)} candidat />
                    {o && <Badge variant="gray">{contrat(o)}</Badge>}
                  </>
                }
                titre={o?.titre ?? '—'}
                sous={o ? `${o.entreprise.nom} · ${o.ville}` : undefined}
                details={
                  <>
                    {`${envoyee} · ${etat(c)}`}
                    {/* L'entretien proposé par l'entreprise (images du client, 2026-12-15). */}
                    {entretienDe(entretiens, c.id) && <EntretienCandidat e={entretienDe(entretiens, c.id)!} entreprise={o?.entreprise.nom ?? ''} />}
                  </>
                }
                actions={
                  <>
                    {/* Le suivi de la candidature : ses étapes, la conversation avec l'entreprise (2026-12-28). */}
                    <Button asChild size="md">
                      <Lien to={ROUTES.candidature(c.id)}>{t('candidature.suivre')}</Lien>
                    </Button>
                    {o && (
                      <Button asChild variant="secondary" size="md">
                        <Lien to={ROUTES.offre(o.id)}>{t('candidatures.voirOffre')}</Lien>
                      </Button>
                    )}
                    {/* Retirer sa candidature : tant que l'entreprise n'a pas recruté ni refusé. */}
                    {c.statut !== 'recrutee' && c.statut !== 'refusee' && (
                      <Button variant="outline" size="md" onClick={() => setARetirer(c)}>
                        {t('candidatures.retirer')}
                      </Button>
                    )}
                  </>
                }
              />
            )
          })}
        </div>
      ) : (
        <EmptyState
          icone={BriefcaseBusiness}
          titre={t('candidatures.vide.titre')}
          texte={t('candidatures.vide.texte')}
          action={
            <Button asChild>
              <Lien to={ROUTES.emploi}>{t('candidatures.vide.action')}</Lien>
            </Button>
          }
          className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
        />
      )}
      <AstuceCompte titre={t('candidatures.astuce.titre')} texte={t('candidatures.astuce.texte')} />
      <AlertDialog open={!!aRetirer} onOpenChange={(o) => !o && setARetirer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('candidatures.confirmer.titre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('candidatures.confirmer.texte', { offre: aRetirer ? (offreDe(aRetirer)?.titre ?? '') : '' })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('candidatures.confirmer.annuler')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => void retirer()}>{t('candidatures.confirmer.retirer')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CarteCompte>
  )
}
