import { useTranslation } from 'react-i18next'
import type { OffreResumee } from '@/data/hooks'
import { Carte, TitreCarte } from '@/modules/ecole/etablissements/components/Bases'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { cn } from '@/shared/utils/cn'
import { formaterDate } from '@/shared/utils/dates'
import { correspondance, estApprentissage } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { DetailsOffre, FaitsOffre, ProfilOffre } from '@/shared/blocs/Offre'

export { DetailsOffre, FaitsOffre, ProfilOffre }

/** Une ligne « clé : valeur » de la colonne de droite ; `ok` : la valeur en vert avec une coche, `ok === false` : en ambre. */
function LigneAside({ cle, valeur, ok }: { cle: string; valeur: string; ok?: boolean }) {
  return (
    <div className="flex justify-between gap-3 text-sm text-muted-foreground">
      {cle} <b className={cn('text-right', ok === undefined ? 'text-foreground' : ok ? 'text-success' : 'text-warning-strong')}>{ok ? `✓ ${valeur}` : valeur}</b>
    </div>
  )
}

/** La carte « Votre profil et cette offre » : calculée avec le profil professionnel de la personne. */
function Correspondance({ offre: o, profil }: { offre: OffreResumee; profil?: ProfilPro }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  if (!profil?.niveau || !profil.experience)
    return (
      <Carte className="p-4">
        <TitreCarte className="text-base">{t('offre.correspondance.titre')}</TitreCarte>
        <p className="text-sm text-muted-foreground">{t('offre.correspondance.sansProfil')}</p>
        <Button asChild variant="secondary" size="md">
          <Lien to={ROUTES.profilPro()}>{t('offre.correspondance.remplir')}</Lien>
        </Button>
      </Carte>
    )
  const c = correspondance(o, profil)
  const villes = o.mode === 'teletravail' ? t('offre.correspondance.teletravail') : o.ville
  return (
    <Carte className="p-4">
      <TitreCarte className="text-base">{t('offre.correspondance.titre')}</TitreCarte>
      <LigneAside cle={t('offre.correspondance.poste')} valeur={c.poste ?? t('offre.correspondance.autrePoste')} ok={!!c.poste} />
      <LigneAside cle={t('offre.correspondance.domaine')} valeur={o.domainesNoms.join(', ')} ok={c.domaine} />
      <LigneAside cle={t('offre.correspondance.niveau')} valeur={tc(`emploi.niveaux.${profil.niveau}`)} ok={c.niveau} />
      {!estApprentissage(o) && <LigneAside cle={t('offre.correspondance.experience')} valeur={tc(`emploi.experiences.${profil.experience}`)} ok={c.experience} />}
      <LigneAside cle={t('offre.correspondance.ville')} valeur={villes} ok={c.ville} />
      <LigneAside cle={t('offre.correspondance.diplomes')} valeur={profil.diplomes.length ? t('offre.correspondance.dansProfil', { count: profil.diplomes.length }) : t('offre.correspondance.aucun')} ok={profil.diplomes.length > 0} />
      {c.competences.total > 0 && <LigneAside cle={t('offre.correspondance.competences')} valeur={t('offre.correspondance.sur', { n: c.competences.trouvees, total: c.competences.total })} ok={c.competences.manquantes.length === 0} />}
      <p className="text-xs text-muted-foreground">{c.competences.manquantes.length ? t('offre.correspondance.manque', { liste: c.competences.manquantes.join(', ') }) : t('offre.correspondance.calcule')}</p>
    </Carte>
  )
}

/**
 * La colonne de droite d'une offre : dates et « Postuler maintenant » (ou
 * « Candidature envoyée ✓ »), la correspondance avec le profil professionnel,
 * l'entreprise, ses autres offres.
 */
export function AsideOffre({ offre: o, profil, autres, envoyee, ouverte, candidat, correspondance, onPostuler }: { offre: OffreResumee; profil?: ProfilPro; autres: OffreResumee[]; envoyee: boolean; ouverte: boolean; candidat: boolean; correspondance: boolean; onPostuler: () => void }) {
  const { t } = useTranslation('candidat')
  const { t: tc } = useTranslation()
  return (
    <>
      <Carte className="p-4">
        <LigneAside cle={t('offre.publiee')} valeur={formaterDate(o.le, 'moyenne')} />
        <LigneAside cle={t('offre.limite')} valeur={formaterDate(o.dateLimite, 'moyenne')} />
        {envoyee ? (
          <Button variant="outline" size="md" disabled>
            {t('offre.envoyee.bouton')}
          </Button>
        ) : (
          candidat &&
          ouverte && (
            <Button size="md" className="max-lg:hidden" onClick={onPostuler}>
              {t('offre.postuler')}
            </Button>
          )
        )}
      </Carte>
      {correspondance && <Correspondance offre={o} profil={profil} />}
      <Carte className="p-4">
        <TitreCarte className="text-base">{t('offre.entreprise.titre')}</TitreCarte>
        <span className="flex flex-col gap-0.5">
          <b className="text-sm leading-[1.3] text-foreground">{o.entreprise.nom}</b>
          <span className="text-xs text-muted-foreground">{t('offre.entreprise.infos', { domaine: o.domainesEntreprise.join(', '), taille: tc(`emploi.tailles.${o.entreprise.taille}`), ville: o.entreprise.ville })}</span>
        </span>
        {o.entreprise.presentation && <p className="text-sm text-muted-foreground">{o.entreprise.presentation}</p>}
        <Button asChild variant="secondary" size="md">
          <Lien to={ROUTES.entrepriseEmploi(o.entrepriseId)}>{t('pageEntreprise.voirEntreprise')}</Lien>
        </Button>
      </Carte>
      {autres.length > 0 && (
        <Carte className="gap-0 p-4">
          <TitreCarte className="pb-1.5 text-base">{t('offre.autres')}</TitreCarte>
          {autres.map((a) => (
            <Lien key={a.id} to={ROUTES.offre(a.id)} className="group flex items-center gap-3 border-t border-border py-2.5 text-foreground no-underline first-of-type:border-t">
              <Badge variant="blue">{tc(`emploi.contrats.${a.contrat}`)}</Badge>
              <b className="flex-1 text-sm group-hover:text-primary group-hover:underline">{a.titre}</b>
            </Lien>
          ))}
        </Carte>
      )}
    </>
  )
}
