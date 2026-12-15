import { useTranslation } from 'react-i18next'
import { useLibellesEmploi } from '@/shared/hooks/useLibellesEmploi'
import { parseISO } from 'date-fns'
import { useNomsDomaines } from '@/data/hooks'
import { BadgeCandidature, BadgeEtatOffre } from '@/shared/blocs/BadgesEmploi'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { dateRelative, formaterDate } from '@/shared/utils/dates'
import { VoirContenu } from '@/modules/admin/moderation/components/VoirContenu'
import { CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import type { CandidatureFiche, OffreFiche } from '@/modules/admin/utilisateurs/entreprise/hooks/useFicheEntreprise'
import { useEtatCandidature } from '@/shared/hooks/useEtatCandidature'

/** Entreprise › Offres : chaque offre publiée (contrat, lieu, candidatures, date limite, état). */
export function OffresDeLEntreprise({ offres }: { offres: OffreFiche[] }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.offres' })
  const { t: tc } = useTranslation()
  const noms = useNomsDomaines()
  const { contrat } = useLibellesEmploi()
  return (
    <TableauDonnees<OffreFiche>
      label={t('titre')}
      donnees={offres}
      getId={(o) => o.id}
      unite={t('unite')}
      recherche={{ placeholder: t('recherche'), texte: (o) => `${o.titre} ${o.ville}` }}
      colonnes={[
        {
          id: 'offre',
          entete: t('colonnes.offre'),
          largeur: 'minmax(0, 2fr)',
          cellule: (o) => (
            <span className="flex min-w-0 flex-col gap-0.5">
              <b className="text-ui">{o.titre}</b>
              <span className="text-meta text-muted-foreground">{[noms(o.domaines).join(', '), t('publiee', { date: formaterDate(parseISO(o.le), 'abregee') })].filter(Boolean).join(' · ')}</span>
            </span>
          ),
        },
        { id: 'contrat', entete: t('colonnes.contrat'), largeur: '130px', cellule: (o) => <Badge variant="blue">{contrat(o)}</Badge> },
        { id: 'lieu', entete: t('colonnes.lieu'), largeur: 'minmax(0, 1fr)', cellule: (o) => `${o.ville} · ${tc(`emploi.modes.${o.mode}`)}` },
        { id: 'candidatures', entete: t('colonnes.candidatures'), largeur: '120px', cellule: (o) => t('recues', { count: o.recues, nouvelles: o.nouvelles }) },
        { id: 'limite', entete: t('colonnes.limite'), largeur: '110px', cellule: (o) => formaterDate(parseISO(o.dateLimite), 'abregee') },
        { id: 'etat', entete: t('colonnes.etat'), largeur: '140px', cellule: (o) => <BadgeEtatOffre etat={o.etat} /> },
      ]}
      actions={(o) => <VoirContenu cible={{ table: 'offres', id: o.id }} qui={t('publiee', { date: formaterDate(parseISO(o.le), 'abregee') })} />}
      largeurActions="80px"
      vide={{ titre: t('vide') }}
    />
  )
}

/** Entreprise › Candidatures : les dossiers reçus pour ses offres, avec leur statut. */
export function CandidaturesDeLEntreprise({ candidatures }: { candidatures: CandidatureFiche[] }) {
  const etat = useEtatCandidature()
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprise.candidatures' })
  return (
    <TableauDonnees<CandidatureFiche>
      label={t('titre')}
      donnees={candidatures}
      getId={(c) => c.id}
      unite={t('unite')}
      recherche={{ placeholder: t('recherche'), texte: (c) => `${c.nom} ${c.offre} ${c.ville ?? ''}` }}
      colonnes={[
        { id: 'candidat', entete: t('colonnes.candidat'), largeur: 'minmax(0, 1.6fr)', cellule: (c) => <CelluleIdentite nom={c.nom} sous={[c.ville, c.profil].filter(Boolean).join(' · ')} rond /> },
        { id: 'offre', entete: t('colonnes.offre'), largeur: 'minmax(0, 1.3fr)', cellule: (c) => c.offre },
        { id: 'recue', entete: t('colonnes.recue'), largeur: '120px', cellule: (c) => dateRelative(c.le) },
        { id: 'pieces', entete: t('colonnes.pieces'), largeur: 'minmax(0, 1fr)', cellule: (c) => c.pieces.map((p) => p.nom).join(', ') },
        { id: 'statut', entete: t('colonnes.statut'), largeur: '110px', cellule: (c) => <BadgeCandidature etat={etat(c)} /> },
      ]}
      vide={{ titre: t('vide') }}
    />
  )
}
