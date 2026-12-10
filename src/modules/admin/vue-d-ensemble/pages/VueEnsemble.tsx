import { useState } from 'react'
import { BadgeCheck, Briefcase, Building2, Flag } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { BarresHorizontales } from '@/shared/blocs/Barres'
import { AideSection, CarteSection, Grille, TuileChiffre, type Tendance } from '@/shared/blocs/Cartes'
import { ChoixPeriode } from '@/shared/blocs/ChoixPeriode'
import { EntetePage, FilAriane } from '@/shared/blocs/EntetePage'
import { GraphiqueBarres } from '@/shared/blocs/GraphiqueBarres'
import { ElementFil, TuileLien } from '@/shared/blocs/liensPage'
import { Etape, Initiales, Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { initials, num } from '@/shared/utils/format'
import type { Periode } from '@/shared/utils/periodes'
import { useCollection } from '@/data'
import { dateRelative } from '@/shared/utils/dates'
import { useVueEnsemble } from '@/modules/admin/vue-d-ensemble/hooks/useVueEnsemble'
import { postesRecherches } from '@/shared/utils/emploi'

const tendance = (v: number): Tendance => (v > 0 ? 'hausse' : v < 0 ? 'baisse' : 'neutre')

/** 1.1 Vue d'ensemble (planches « Admin » et « AdminRoleAdmin ») : chiffres clés, graphiques, à traiter, activité de l'équipe. */
export function VueEnsemble() {
  const { t } = useTranslation('admin-vue-d-ensemble')
  const [periode, setPeriode] = useState<Periode>('30')
  const v = useVueEnsemble(periode)
  const entreprises = useCollection('entreprises')
  const evo = (valeur: number) => t('chiffres.evolution', { signe: valeur > 0 ? '+' : '', valeur: num(valeur) })

  // Les entreprises inscrites qui attendent la validation de l'équipe (elles ne publient pas avant).
  const aValider = entreprises.filter((e) => e.statut === 'En attente').sort((a, b) => a.le.localeCompare(b.le))
  // Les profils professionnels envoyés, à vérifier (mention « Profil vérifié » une fois validés).
  const comptes = useCollection('comptes')
  const profilsAValider = useCollection('profilsPro')
    .filter((p) => p.statut === 'En attente')
    .sort((a, b) => (a.le ?? '').localeCompare(b.le ?? ''))
    .map((p) => ({ p, nom: comptes.find((c) => c.id === p.compteId)?.name ?? '' }))
  // Les consultants inscrits dont les justificatifs attendent la vérification de l'équipe.
  const consultantsAValider = useCollection('experts')
    .filter((x) => x.statut === 'En attente')
    .sort((a, b) => (a.le ?? '').localeCompare(b.le ?? ''))
  // Ce que les consultants ont ajouté dans leur espace : expertises et documents à vérifier.
  const experts = useCollection('experts')
  const nomExpert = (id: string) => experts.find((e) => e.id === id)?.nom ?? ''
  const expertisesAVerifier = useCollection('expertisesConsultant').filter((x) => x.statut === 'En attente')
  const documentsAVerifier = useCollection('documentsConsultant').filter((x) => x.statut === 'En attente')
  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          <Button variant="outline" onClick={() => window.print()}>
            {t('exporter')}
          </Button>
        }
      />
      <ChoixPeriode valeur={periode} onChange={setPeriode} />

      <CarteSection label={t('chiffres.aria')}>
        <Grille colonnes="cinq">
          <TuileLien to="/admin/utilisateurs/{-$onglet}">
            <TuileChiffre grande nom={t('chiffres.comptes')} valeur={num(v.comptes.total)} detail={evo(v.comptes.evolution)} tendance={tendance(v.comptes.evolution)} />
          </TuileLien>
          <TuileLien to="/admin/utilisateurs/{-$onglet}" params={{ onglet: 'ecoles' }}>
            <TuileChiffre
              grande
              nom={t('chiffres.etablissements')}
              valeur={num(v.etablissements.ecoles + v.etablissements.autoEcoles)}
              detail={t('chiffres.detailEtablissements', { ecoles: v.etablissements.ecoles, auto: v.etablissements.autoEcoles })}
            />
          </TuileLien>
          <TuileLien to="/admin/moderation/{-$onglet}">
            <TuileChiffre grande nom={t('chiffres.publications')} valeur={num(v.publications.total)} detail={t('chiffres.detailPublications', { count: v.publications.auteurs })} />
          </TuileLien>
          <TuileLien to="/admin/statistiques/{-$onglet}">
            <TuileChiffre grande nom={t('chiffres.visites')} valeur={num(v.visites.total)} detail={evo(v.visites.evolution)} tendance={tendance(v.visites.evolution)} />
          </TuileLien>
          <TuileLien to="/admin/signalements/{-$onglet}">
            <TuileChiffre
              grande
              nom={t('chiffres.signalements')}
              valeur={num(v.signalements.aTraiter)}
              detail={t('chiffres.detailSignalements', { count: v.signalements.aujourdhui })}
              tendance={v.signalements.aujourdhui ? 'baisse' : 'neutre'}
            />
          </TuileLien>
        </Grille>
      </CarteSection>

      <Grille colonnes="deux">
        <CarteSection
          id="nouveaux-comptes"
          titre={t('nouveauxComptes.titre')}
          aside={<AideSection>{t('nouveauxComptes.aide', { total: num(v.nouveauxComptes.total), unite: t(Number(periode) > 30 ? 'nouveauxComptes.semaine' : 'nouveauxComptes.jour') })}</AideSection>}
        >
          <GraphiqueBarres points={v.nouveauxComptes.points} nom={t('nouveauxComptes.barre')} />
        </CarteSection>
        <BarresHorizontales
          id="types"
          titre={t('types.titre')}
          aide={t('types.aide')}
          total={v.comptes.total}
          lignes={[
            { nom: t('types.personnes'), valeur: v.types.personnes },
            { nom: t('types.ecoles'), valeur: v.types.ecoles + v.types.autoEcoles },
            { nom: t('types.consultants'), valeur: v.types.consultants },
            { nom: t('types.entreprises'), valeur: entreprises.length },
          ]}
        />
      </Grille>
      <Grille colonnes="deux">
        <BarresHorizontales id="regions" titre={t('regions.titre')} aide={t('regions.aide', { count: v.etablissements.ecoles + v.etablissements.autoEcoles })} lignes={v.regions} total={v.etablissements.ecoles + v.etablissements.autoEcoles} />
        <BarresHorizontales id="domaines" titre={t('domaines.titre')} aide={t('domaines.aide', { count: v.domaines.total })} lignes={v.domaines.lignes.map((l) => (l.nom === 'autres' ? { ...l, nom: t('domaines.autres') } : l))} total={v.domaines.total} />
      </Grille>
      <Grille colonnes="deux">
        <BarresHorizontales id="expertise" titre={t('expertise.titre')} aide={t('expertise.aide', { count: v.expertise.total })} lignes={v.expertise.lignes} total={v.expertise.total} />
        <BarresHorizontales id="sources" titre={t('sources.titre')} aide={t('sources.aide', { total: num(v.sources.total) })} lignes={v.sources.lignes} total={v.sources.total} />
      </Grille>

      <Grille colonnes="traiter">
        <CarteSection
          id="a-traiter"
          titre={t('aTraiter.titre')}
          aside={
            <Button asChild variant="link">
              <Link to="/admin/signalements/{-$onglet}">{t('aTraiter.tous', { count: v.signalements.aTraiter })}</Link>
            </Button>
          }
        >
          <div>
            {v.signalements.liste.length === 0 && aValider.length === 0 && profilsAValider.length === 0 && consultantsAValider.length === 0 && expertisesAVerifier.length === 0 && documentsAVerifier.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t('aTraiter.vide')}</p>}
            {aValider.map((e) => (
              <Rangee
                key={e.id}
                debut={<Pastille icone={Building2} ton="ambre" />}
                titre={t('aTraiter.entreprise', { nom: e.nom })}
                detail={t('aTraiter.entrepriseDetail', { ville: e.ville, quand: dateRelative(e.le) })}
                fin={
                  <Button asChild size="sm" className="text-meta">
                    <Link to="/admin/utilisateurs/entreprises/$id/{-$onglet}" params={{ id: e.id, onglet: undefined }}>
                      {t('aTraiter.examiner')}
                    </Link>
                  </Button>
                }
              />
            ))}
            {profilsAValider.map(({ p, nom }) => (
              <Rangee
                key={p.id}
                debut={<Pastille icone={BadgeCheck} ton="ambre" />}
                titre={t('aTraiter.profilPro', { nom })}
                detail={t('aTraiter.profilProDetail', { metier: postesRecherches(p), quand: p.le ? dateRelative(p.le) : '' })}
                fin={
                  <Button asChild size="sm" className="text-meta">
                    <Link to="/admin/utilisateurs/personnes/$id/{-$onglet}" params={{ id: p.compteId, onglet: 'profil-pro' }}>
                      {t('aTraiter.examiner')}
                    </Link>
                  </Button>
                }
              />
            ))}
            {consultantsAValider.map((x) => (
              <Rangee
                key={x.id}
                debut={<Pastille icone={Briefcase} ton="ambre" />}
                titre={t('aTraiter.consultant', { nom: x.nom })}
                detail={t('aTraiter.consultantDetail', { ville: x.ville, quand: x.le ? dateRelative(x.le) : '' })}
                fin={
                  <Button asChild size="sm" className="text-meta">
                    <Link to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id: x.id, onglet: 'documents' }}>
                      {t('aTraiter.examiner')}
                    </Link>
                  </Button>
                }
              />
            ))}
            {expertisesAVerifier.map((x) => (
              <Rangee
                key={x.id}
                debut={<Pastille icone={Briefcase} ton="violet" />}
                titre={t('aTraiter.expertise', { titre: x.titre })}
                detail={t('aTraiter.expertiseDetail', { nom: nomExpert(x.expertId), quand: dateRelative(x.le) })}
                fin={
                  <Button asChild size="sm" className="text-meta">
                    <Link to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id: x.expertId, onglet: 'expertises' }}>
                      {t('aTraiter.examiner')}
                    </Link>
                  </Button>
                }
              />
            ))}
            {documentsAVerifier.map((x) => (
              <Rangee
                key={x.id}
                debut={<Pastille icone={Briefcase} ton="violet" />}
                titre={t('aTraiter.document', { titre: x.intitule })}
                detail={t('aTraiter.documentDetail', { nom: nomExpert(x.expertId), quand: dateRelative(x.le) })}
                fin={
                  <Button asChild size="sm" className="text-meta">
                    <Link to="/admin/utilisateurs/consultants/$id/{-$onglet}" params={{ id: x.expertId, onglet: 'documents' }}>
                      {t('aTraiter.examiner')}
                    </Link>
                  </Button>
                }
              />
            ))}
            {v.signalements.liste.map((s) => (
              <Rangee
                key={s.id}
                debut={<Pastille icone={Flag} ton="rouge" />}
                titre={`${s.type} ${s.contenu}`}
                detail={t('aTraiter.detail', { auteur: s.auteur, motif: s.motif.toLowerCase(), quand: s.quand.toLowerCase() })}
                fin={
                  <>
                    <Badge variant="gray">{t('aTraiter.nombre', { count: s.nombre })}</Badge>
                    <Button asChild variant="secondary" size="sm" className="text-meta">
                      <Link to="/admin/signalements/{-$onglet}">{t('aTraiter.traiter')}</Link>
                    </Button>
                  </>
                }
              />
            ))}
          </div>
        </CarteSection>
        <CarteSection id="equipe" titre={t('equipe.titre')}>
          <div>
            {v.activite.map((j) => (
              <Etape key={j.id} debut={<Initiales texte={initials(j.qui)} />} quand={j.quand}>
                <b>{j.qui}</b> · {j.action} : {j.objet}
              </Etape>
            ))}
          </div>
          <Button asChild variant="link" className="self-start">
            <Link to="/admin/parametres/{-$onglet}" params={{ onglet: 'journal' }}>
              {t('equipe.journal')}
            </Link>
          </Button>
        </CarteSection>
      </Grille>
    </>
  )
}
