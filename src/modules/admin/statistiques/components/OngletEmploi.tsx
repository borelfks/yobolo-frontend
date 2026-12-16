import { useCandidatureVerifiee } from '@/data/hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { subDays } from 'date-fns'
import { useCollection } from '@/data'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { etatOffre } from '@/shared/utils/emploi'
import { num, pct } from '@/shared/utils/format'
import { jourISO } from '@/shared/utils/dates'
import { points, type Periode } from '@/shared/utils/periodes'
import { CarteGraphique } from './CarteGraphique'
import { CourbeStatistiques } from './CourbeStatistiques'

/**
 * Onglet Emploi des statistiques (planche « AdminStatistiquesEmploi ») : offres
 * en ligne, candidatures, profils professionnels vérifiés, candidats retenus ;
 * la courbe des candidatures reçues ; les offres les plus suivies (vues
 * mesurées, enregistrements, candidatures, avec la mention « Profil vérifié ») ;
 * profils professionnels (colonnes) et entreprises (barres).
 */
export function OngletEmploi({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques', { keyPrefix: 'emploi' })
  const [maintenant] = useState(() => new Date())
  const offres = useCollection('offres')
  const candidatures = useCollection('candidatures')
  const verifiee = useCandidatureVerifiee()
  const profils = useCollection('profilsPro')
  const entreprises = useCollection('entreprises')
  const evenements = useCollection('evenements')
  const favoris = useCollection('favoris')
  const jours = Number(periode)
  const debut = subDays(maintenant, jours).getTime()
  const avant = subDays(maintenant, 2 * jours).getTime()
  const instant = (le: string) => new Date(le).getTime()

  const enLigne = offres.filter((o) => etatOffre(o, maintenant) !== 'fermee')
  const recues = candidatures.filter((c) => instant(c.le) >= debut)
  const precedentes = candidatures.filter((c) => instant(c.le) >= avant && instant(c.le) < debut)
  const repondues = candidatures.filter((c) => c.statut !== 'nouvelle')
  const retenues = candidatures.filter((c) => c.statut === 'recrutee')
  const verifies = profils.filter((p) => p.statut === 'Validé')
  const ecart = recues.length - precedentes.length
  // Les candidatures reçues par jour (par semaine au-delà de 30 jours).
  const courbe = points(periode, (jour) => candidatures.filter((c) => jourISO(new Date(c.le)) === jour).length, jourISO(maintenant))

  const lignes = offres
    .map((o) => {
      const siennes = candidatures.filter((c) => c.offreId === o.id)
      return {
        id: o.id,
        titre: o.titre,
        entreprise: entreprises.find((e) => e.id === o.entrepriseId)?.nom ?? '—',
        vues: evenements.filter((e) => e.type === 'vueOffre' && e.offreId === o.id && instant(e.le) >= debut).length,
        enregistree: favoris.filter((f) => f.kind === 'offre' && f.element === o.id).length,
        candidatures: siennes.length,
        verifiees: siennes.filter(verifiee).length,
      }
    })
    .sort((a, b) => b.vues - a.vues || b.candidatures - a.candidatures)
    .slice(0, 10)

  return (
    <>
      <CarteSection label={t('titre')}>
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('tuiles.offres')} valeur={num(enLigne.length)} detail={t('tuiles.offresDetail', { publiees: offres.length, fermees: offres.length - enLigne.length })} />
          <TuileChiffre nom={t('tuiles.candidatures')} valeur={num(recues.length)} detail={t('tuiles.candidaturesDetail', { n: `${ecart >= 0 ? '+' : '−'}${Math.abs(ecart)}`, jours })} tendance={ecart > 0 ? 'hausse' : ecart < 0 ? 'baisse' : 'neutre'} />
          <TuileChiffre nom={t('tuiles.verifies')} valeur={num(verifies.length)} detail={t('tuiles.aVerifier', { count: profils.filter((p) => p.statut === 'En attente').length })} />
          <TuileChiffre nom={t('tuiles.retenus')} valeur={num(retenues.length)} detail={t('tuiles.retenusDetail', { part: pct(repondues.length ? retenues.length / repondues.length : 0) })} />
        </Grille>
      </CarteSection>
      <CourbeStatistiques
        id="courbe-candidatures"
        titre={t('courbe.titre')}
        unite={t(jours > 30 ? 'courbe.uniteSemaine' : 'courbe.uniteJour')}
        entete={t('courbe.entete')}
        points={courbe}
        quoi={(n) => t('courbe.quoi', { count: n })}
      />
      <TableauDonnees
        label={t('suivies.titre')}
        donnees={lignes}
        getId={(l) => l.id}
        colonnes={[
          {
            id: 'offre',
            entete: t('suivies.offre'),
            largeur: 'minmax(0, 2fr)',
            cellule: (l) => (
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="text-ui text-foreground">{l.titre}</b>
                <span className="text-meta text-muted-foreground">{l.entreprise}</span>
              </span>
            ),
          },
          { id: 'vues', entete: t('suivies.vues'), largeur: '0.6fr', cellule: (l) => num(l.vues) },
          { id: 'enregistree', entete: t('suivies.enregistree'), largeur: '0.7fr', cellule: (l) => num(l.enregistree) },
          { id: 'candidatures', entete: t('suivies.candidatures'), largeur: '0.7fr', cellule: (l) => num(l.candidatures) },
          { id: 'verifiees', entete: t('suivies.verifiees'), largeur: '0.9fr', cellule: (l) => num(l.verifiees) },
        ]}
        vide={{ titre: t('suivies.vide') }}
        unite={t('suivies.unite')}
      />
      <Grille colonnes="deux">
        <CarteGraphique
          forme="colonnes"
          titre={t('profils.titre')}
          sous={t('profils.sous')}
          lignes={[
            { nom: t('profils.remplis'), valeur: profils.length },
            { nom: t('profils.verifies'), valeur: verifies.length },
            { nom: t('profils.aVerifier'), valeur: profils.filter((p) => p.statut === 'En attente').length },
            { nom: t('profils.refuses'), valeur: profils.filter((p) => p.statut === 'Refusé').length },
            { nom: t('profils.visibles'), valeur: verifies.filter((p) => p.visibilite.profil).length },
          ]}
          total={profils.length}
        />
        <CarteGraphique
          titre={t('entreprises.titre')}
          sous={t('entreprises.sous')}
          lignes={[
            { nom: t('entreprises.inscrites'), valeur: entreprises.length },
            { nom: t('entreprises.validees'), valeur: entreprises.filter((e) => e.statut === 'Validée').length },
            { nom: t('entreprises.attente'), valeur: entreprises.filter((e) => e.statut === 'En attente').length },
            { nom: t('entreprises.refusees'), valeur: entreprises.filter((e) => e.statut === 'Refusée').length },
          ]}
          total={entreprises.length}
        />
      </Grille>
    </>
  )
}
