import { useTranslation } from 'react-i18next'
import { CarteSection, Grille, TuileChiffre, type Tendance } from '@/shared/blocs/Cartes'
import { num, pct } from '@/shared/utils/format'
import type { Periode } from '@/shared/utils/periodes'
import { useStatsAccueil, useStatsAudience, useStatsComptes, useStatsEcole } from '@/modules/admin/statistiques/hooks/useStatistiques'
import { CarteGraphique } from './CarteGraphique'
import { CourbeStatistiques } from './CourbeStatistiques'
import { formaterDate } from '@/shared/utils/dates'

type Tuile = { nom: string; valeur: string; detail?: string; tendance?: Tendance }

const tendance = (v: number): Tendance => (v > 0 ? 'hausse' : v < 0 ? 'baisse' : 'neutre')

/** Les quatre chiffres de la période, en tête de chaque onglet. */
function ChiffresPeriode({ tuiles }: { tuiles: Tuile[] }) {
  const { t } = useTranslation('admin-statistiques')
  return (
    <CarteSection label={t('chiffres.aria')}>
      <Grille colonnes="quatre">
        {tuiles.map((x) => (
          <TuileChiffre key={x.nom} nom={x.nom} valeur={x.valeur} detail={x.detail} tendance={x.tendance} />
        ))}
      </Grille>
    </CarteSection>
  )
}

/** « +12,4 % » ou « +12,4 % sur la période ». */
function useEvolution() {
  const { t } = useTranslation('admin-statistiques')
  return (v: number, surLaPeriode = false) => t(surLaPeriode ? 'chiffres.evolutionPeriode' : 'chiffres.evolution', { signe: v > 0 ? '+' : v < 0 ? '−' : '', valeur: num(Math.abs(v)) })
}

const jourMois = (date: string) => formaterDate(date, 'jourMois')
const semaines = (periode: Periode) => Number(periode) > 30

/** Onglet Audience : visites de la plateforme. */
export function OngletAudience({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques')
  const evo = useEvolution()
  const s = useStatsAudience(periode)
  const nomJour = (date: string) => {
    const nom = formaterDate(date, 'jourSemaine')
    return nom.charAt(0).toUpperCase() + nom.slice(1)
  }
  return (
    <>
      <ChiffresPeriode
        tuiles={[
          { nom: t('audience.tuiles.visites'), valeur: num(s.visites.total), detail: evo(s.visites.evolution), tendance: tendance(s.visites.evolution) },
          { nom: t('audience.tuiles.moyenne'), valeur: num(s.moyenne), detail: t('audience.tuiles.enMoyenne') },
          { nom: t('audience.tuiles.plusFrequente'), valeur: num(s.plusFrequente?.valeur ?? 0), detail: s.plusFrequente ? jourMois(s.plusFrequente.date) : undefined },
          { nom: t('audience.tuiles.plusCalme'), valeur: num(s.plusCalme?.valeur ?? 0), detail: s.plusCalme ? jourMois(s.plusCalme.date) : undefined },
        ]}
      />
      <CourbeStatistiques
        id="courbe-audience"
        titre={t('audience.courbe')}
        unite={t(semaines(periode) ? 'audience.uniteSemaine' : 'audience.uniteJour')}
        entete={t('audience.entete')}
        points={s.visites.points}
        quoi={(n) => t('audience.quoi', { count: n })}
      />
      <Grille colonnes="deux">
        <CarteGraphique forme="anneau" titre={t('audience.sources.titre')} sous={t('audience.sources.sous')} lignes={s.sources} mode="part" />
        <CarteGraphique
          forme="colonnes"
          titre={t('audience.jours.titre')}
          sous={t('audience.jours.sous')}
          lignes={s.joursSemaine.map((j) => ({ nom: nomJour(j.date), valeur: j.valeur }))}
          total={s.visites.total}
        />
      </Grille>
    </>
  )
}

const TYPES = { IPES: 'ipes', CFP: 'cfp', 'Centre linguistique': 'linguistiques', Autre: 'autres', 'Auto-école': 'autoEcoles' } as const
const estType = (nom: string): nom is keyof typeof TYPES => nom in TYPES

/** Onglet École : établissements, formations, vues des fiches, notes. */
export function OngletEcole({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques')
  const evo = useEvolution()
  const s = useStatsEcole(periode)
  const etablissements = s.ecoles + s.autoEcoles
  const type = (nom: string) => (estType(nom) ? t(`ecole.types.${TYPES[nom]}`) : nom)
  const vues = (n: number) => t('ecole.quoi', { count: n })
  return (
    <>
      <ChiffresPeriode
        tuiles={[
          { nom: t('ecole.tuiles.etablissements'), valeur: num(etablissements), detail: t('ecole.tuiles.detailEtablissements', { ecoles: t('ecole.tuiles.ecoles', { count: s.ecoles }), auto: t('ecole.tuiles.autoEcoles', { count: s.autoEcoles }) }) },
          { nom: t('ecole.tuiles.formations'), valeur: num(s.publiees), detail: t('ecole.tuiles.nouvelles', { valeur: num(s.nouvellesFormations) }), tendance: s.nouvellesFormations ? 'hausse' : 'neutre' },
          { nom: t('ecole.tuiles.vues'), valeur: num(s.vuesFiches.total), detail: evo(s.vuesFiches.evolution), tendance: tendance(s.vuesFiches.evolution) },
          s.note.avis
            ? { nom: t('ecole.tuiles.note'), valeur: t('graphiques.note', { note: num(s.note.moyenne) }), detail: t('ecole.tuiles.avis', { count: s.note.avis }) }
            : { nom: t('ecole.tuiles.note'), valeur: '—', detail: t('ecole.tuiles.sansAvis') },
        ]}
      />
      <CourbeStatistiques
        id="courbe-ecole"
        titre={t('ecole.courbe')}
        unite={t(semaines(periode) ? 'ecole.uniteSemaine' : 'ecole.uniteJour')}
        entete={t('ecole.entete')}
        points={s.vuesFiches.points}
        quoi={vues}
      />
      <Grille colonnes="deux">
        <CarteGraphique forme="anneau" titre={t('ecole.parType.titre')} sous={t('ecole.parType.sous', { count: etablissements })} lignes={s.parType.map((l) => ({ ...l, nom: type(l.nom) }))} total={etablissements} />
        <CarteGraphique titre={t('ecole.parRegion.titre')} sous={t('ecole.parRegion.sous')} lignes={s.parRegion} total={etablissements} />
        <CarteGraphique
          titre={t('ecole.parDomaine.titre')}
          sous={t('ecole.parDomaine.sous', { count: s.publiees })}
          lignes={[...s.parDomaine.lignes, ...(s.parDomaine.reste ? [{ nom: t('ecole.parDomaine.autres', { count: s.parDomaine.reste.nombre }), valeur: s.parDomaine.reste.valeur }] : [])]}
          total={s.publiees}
        />
        <CarteGraphique forme="colonnes" titre={t('ecole.parDiplome.titre')} sous={t('ecole.parDiplome.sous')} lignes={s.parDiplome} total={s.publiees} />
        <CarteGraphique titre={t('ecole.notes.titre')} sous={t('ecole.notes.sous')} lignes={s.notesParType.map((l) => ({ ...l, nom: type(l.nom) }))} mode="note" />
      </Grille>
    </>
  )
}

/** Onglet Accueil : publications du fil et leurs lectures. */
export function OngletAccueil({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques')
  const evo = useEvolution()
  const s = useStatsAccueil(periode)
  const lectures = (n: number) => t('accueil.quoi', { count: n })
  return (
    <>
      <ChiffresPeriode
        tuiles={[
          { nom: t('accueil.tuiles.publications'), valeur: num(s.publications), detail: t('accueil.tuiles.experts', { count: s.experts }) },
          { nom: t('accueil.tuiles.lectures'), valeur: num(s.lectures.total), detail: evo(s.lectures.evolution), tendance: tendance(s.lectures.evolution) },
          { nom: t('accueil.tuiles.jaimes'), valeur: num(s.jaimes), detail: t('accueil.tuiles.toutes') },
          { nom: t('accueil.tuiles.commentaires'), valeur: num(s.commentaires.total), detail: t('accueil.tuiles.masques', { count: s.commentaires.masques }) },
        ]}
      />
      <CourbeStatistiques
        id="courbe-accueil"
        titre={t('accueil.courbe')}
        unite={t(semaines(periode) ? 'accueil.uniteSemaine' : 'accueil.uniteJour')}
        entete={t('accueil.entete')}
        points={s.lectures.points}
        quoi={lectures}
      />
      <Grille colonnes="deux">
        <CarteGraphique forme="anneau" titre={t('accueil.parDomaine.titre')} sous={t('accueil.parDomaine.sous', { count: s.publications })} lignes={s.parDomaine} total={s.publications} />
        <CarteGraphique forme="colonnes" titre={t('accueil.sujets.titre')} sous={t('accueil.sujets.sous', { count: s.sujets.total })} lignes={s.sujets.lignes} unite={(n) => t('accueil.publications', { count: n })} />
        <CarteGraphique titre={t('accueil.experts.titre')} sous={t('accueil.experts.sous')} lignes={s.expertsLus} unite={lectures} />
        <CarteGraphique titre={t('accueil.plusLues.titre')} sous={t('accueil.plusLues.sous')} lignes={s.plusLues} unite={lectures} />
      </Grille>
    </>
  )
}

/** Onglet Comptes : comptes, inscriptions, activité, suspensions. */
export function OngletComptes({ periode }: { periode: Periode }) {
  const { t } = useTranslation('admin-statistiques')
  const evo = useEvolution()
  const s = useStatsComptes(periode)
  const detailSuspendus = [
    s.suspension.personnes && t('comptes.tuiles.personnes', { count: s.suspension.personnes }),
    s.suspension.ecoles && t('comptes.tuiles.ecoles', { count: s.suspension.ecoles }),
    s.suspension.consultants && t('comptes.tuiles.consultants', { count: s.suspension.consultants }),
  ]
    .filter(Boolean)
    .join(' · ')
  const types = [
    { nom: t('comptes.parType.personnes'), valeur: s.parType.personnes },
    // Une auto-école est une école (décision du 2026-12-03) : un seul total.
    { nom: t('comptes.parType.ecoles'), valeur: s.parType.ecoles + s.parType.autoEcoles },
    { nom: t('comptes.parType.consultants'), valeur: s.parType.consultants },
  ].sort((a, b) => b.valeur - a.valeur)
  return (
    <>
      <ChiffresPeriode
        tuiles={[
          { nom: t('comptes.tuiles.comptes'), valeur: num(s.total), detail: evo(s.croissance, true), tendance: tendance(s.croissance) },
          { nom: t('comptes.tuiles.nouveaux'), valeur: num(s.nouveaux.total), detail: evo(s.nouveaux.evolution), tendance: tendance(s.nouveaux.evolution) },
          { nom: t('comptes.tuiles.actifs'), valeur: num(s.actifs), detail: t('comptes.tuiles.partActifs', { part: pct(s.total ? s.actifs / s.total : 0) }) },
          { nom: t('comptes.tuiles.suspendus'), valeur: num(s.totalSuspendus), detail: detailSuspendus || t('comptes.tuiles.aucun') },
        ]}
      />
      <CourbeStatistiques
        id="courbe-comptes"
        titre={t('comptes.courbe')}
        unite={t(semaines(periode) ? 'comptes.uniteSemaine' : 'comptes.uniteJour')}
        entete={t('comptes.entete')}
        points={s.nouveaux.points}
        quoi={(n) => t('comptes.quoi', { count: n })}
      />
      <Grille colonnes="deux">
        <CarteGraphique forme="anneau" titre={t('comptes.parType.titre')} sous={t('comptes.parType.sous', { total: num(s.total) })} lignes={[...types, { nom: t('comptes.parType.entreprises'), valeur: s.parType.entreprises }]} total={s.total} />
        <CarteGraphique
          titre={t('comptes.parRegion.titre')}
          sous={t('comptes.parRegion.sous')}
          lignes={[...s.parRegion.lignes, ...(s.parRegion.autres ? [{ nom: t('comptes.parRegion.autres'), valeur: s.parRegion.autres }] : [])].map((l) => ({ ...l, valeur: s.personnes ? l.valeur / s.personnes : 0 }))}
          mode="part"
        />
        <CarteGraphique
          forme="colonnes"
          titre={t('comptes.statuts.titre')}
          sous={t('comptes.statuts.sous')}
          lignes={[
            { nom: t('comptes.statuts.actifs'), valeur: s.total - s.totalSuspendus },
            { nom: t('comptes.statuts.suspendus'), valeur: s.totalSuspendus },
          ]}
          total={s.total}
        />
      </Grille>
    </>
  )
}
