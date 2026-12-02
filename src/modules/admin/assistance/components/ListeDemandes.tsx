import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CelluleContenu, CelluleTexte } from '@/modules/admin/moderation/components/CelluleContenu'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { DemandeAssistance } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { CLES_STATUT, cleSujet, VARIANTES_STATUT } from '@/modules/admin/assistance/assistanceRegles'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

/**
 * La liste des demandes d'assistance (à traiter ou traitées) : qui, message,
 * sujet, date et statut (ou date de la réponse et son auteur) ; recherche et
 * filtre par sujet. « Répondre » (ou « Voir ») ouvre la demande en entier
 * (`onOuvrir` : la fenêtre est posée par la page).
 */
export function ListeDemandes({ lignes, traitees, onOuvrir }: { lignes: DemandeAssistance[]; traitees: boolean; onOuvrir: (id: string) => void }) {
  const { t } = useTranslation('admin-assistance')
  const [sujet, setSujet] = useState('tous')
  const libelleSujet = (s: string) => {
    const cle = cleSujet(s)
    return cle ? t(`sujets.${cle}`) : s
  }
  const filtrees = lignes.filter((d) => sujet === 'tous' || d.sujet === sujet)
  const sujets = [...new Set(lignes.map((d) => d.sujet))].map((s) => ({ valeur: s, libelle: libelleSujet(s) }))
  const textes = traitees
    ? { titre: t('traitees.titre'), vide: t('traitees.vide'), unite: t('traitees.unite') }
    : { titre: t('aTraiter.titre'), vide: t('aTraiter.vide'), unite: t('aTraiter.unite') }

  return (
    <TableauDonnees
      label={textes.titre}
      donnees={filtrees}
      getId={(d) => d.id}
      recherche={{ placeholder: t('recherche'), texte: (d) => `${d.nom ?? ''} ${d.contact ?? ''} ${d.message} ${d.sujet} ${d.reponse?.par ?? ''}` }}
      filtres={<FiltreDeroulant label={t('filtres.sujet')} tous={{ valeur: 'tous', libelle: t('filtres.tousSujets') }} valeur={sujet} surChoix={setSujet} options={sujets} />}
      colonnes={[
        { id: 'qui', entete: t('colonnes.qui'), largeur: 'minmax(0, 1.5fr)', cellule: (d) => <CelluleContenu titre={d.nom || t('anonyme')} sous={d.contact && <span className="block truncate" title={d.contact}>{d.contact}</span>} auteur={d.nom || '?'} /> },
        { id: 'message', entete: t('colonnes.message'), largeur: 'minmax(0, 2fr)', cellule: (d) => <span className="block min-w-0 truncate text-foreground-soft" title={d.message}>{d.message}</span> },
        { id: 'sujet', entete: t('colonnes.sujet'), largeur: 'minmax(0, 1fr)', cellule: (d) => <CelluleTexte>{libelleSujet(d.sujet)}</CelluleTexte> },
        traitees
          ? { id: 'le', entete: t('colonnes.reponduLe'), largeur: 'minmax(0, 0.9fr)', cellule: (d) => <CelluleTexte>{d.reponse ? formaterDate(d.reponse.le, 'moyenne') : '—'}</CelluleTexte> }
          : { id: 'le', entete: t('colonnes.recueLe'), largeur: 'minmax(0, 0.9fr)', cellule: (d) => <CelluleTexte>{formaterDate(d.envoyeeLe, 'moyenne')}</CelluleTexte> },
        traitees
          ? { id: 'par', entete: t('colonnes.par'), largeur: 'minmax(0, 0.9fr)', cellule: (d) => <CelluleTexte>{d.reponse?.par ?? '—'}</CelluleTexte> }
          : { id: 'statut', entete: t('colonnes.statut'), largeur: 'minmax(0, 0.8fr)', cellule: (d) => (
                <span className="flex min-w-0 flex-col items-start gap-1">
                  <Badge variant={VARIANTES_STATUT[d.statut]}>{t(`statuts.${CLES_STATUT[d.statut]}`)}</Badge>
                  {d.statut === 'En cours' && d.luePar && <span className="max-w-full truncate text-xs font-medium text-muted-foreground">{t('statuts.par', { nom: d.luePar })}</span>}
                </span>
              ),
          },
      ]}
      actions={(d) => (
        <Button variant={d.statut === 'Traitée' ? 'outline' : 'default'} size="sm" className="text-meta" onClick={() => onOuvrir(d.id)}>
          {d.statut === 'Traitée' ? t('actions.voir') : t('actions.repondre')}
        </Button>
      )}
      largeurActions="120px"
      vide={
        lignes.length === 0
          ? { titre: textes.vide }
          : {
              titre: t('filtres.aucun'),
              action: (
                <Button variant="secondary" size="md" onClick={() => setSujet('tous')}>
                  {t('filtres.reinitialiser')}
                </Button>
              ),
            }
      }
      unite={textes.unite}
    />
  )
}
