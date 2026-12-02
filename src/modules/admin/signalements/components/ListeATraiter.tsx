import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CelluleContenu, CelluleTexte } from '@/modules/admin/moderation/components/CelluleContenu'
import { useLibelles } from '@/modules/admin/moderation/hooks/useLibelles'
import { cleType } from '@/modules/admin/moderation/moderationRegles'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Button } from '@/shared/shadcn/button'
import { num } from '@/shared/utils/format'
import type { LigneSignalement } from '@/modules/admin/signalements/hooks/useSignalements'
import { ActionsATraiter } from './ActionsSignalement'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'

/** 9.1 Signalements › À traiter : recherche, filtres (type, motif), « Masquer » / « Ignorer » sur chaque ligne. */
export function ListeATraiter({ lignes }: { lignes: LigneSignalement[] }) {
  const { t } = useTranslation('admin-signalements')
  const libelles = useLibelles()
  const [type, setType] = useState('tous')
  const [motif, setMotif] = useState('tous')
  const filtrees = lignes.filter((l) => (type === 'tous' || l.s.type === type) && (motif === 'tous' || l.s.motif === motif))
  const types = [...new Set(lignes.map((l) => l.s.type))].map((v) => {
    const cle = cleType(v)
    return { valeur: v, libelle: cle ? t(`typesPluriel.${cle}`) : v }
  })
  const motifs = [...new Set(lignes.map((l) => l.s.motif))].map((v) => ({ valeur: v, libelle: libelles.motif(v) }))
  const reinitialiser = () => {
    setType('tous')
    setMotif('tous')
  }

  return (
    <TableauDonnees
      label={t('aTraiter.titre')}
      donnees={filtrees}
      getId={(l) => l.id}
      recherche={{ placeholder: t('recherche'), texte: (l) => `${l.s.contenu} ${l.s.auteur} ${l.s.motif}` }}
      filtres={
        <>
          <FiltreDeroulant label={t('filtres.type')} tous={{ valeur: 'tous', libelle: t('filtres.tousTypes') }} valeur={type} surChoix={setType} options={types} />
          <FiltreDeroulant label={t('filtres.motif')} tous={{ valeur: 'tous', libelle: t('filtres.tousMotifs') }} valeur={motif} surChoix={setMotif} options={motifs} />
        </>
      }
      colonnes={[
        { id: 'contenu', entete: t('colonnes.contenu'), largeur: 'minmax(0, 2.3fr)', cellule: (l) => <CelluleContenu titre={l.s.contenu} sous={`${libelles.type(l.s.type)} · ${l.s.auteur}`} /> },
        { id: 'motif', entete: t('colonnes.motif'), largeur: 'minmax(0, 1fr)', cellule: (l) => <CelluleTexte>{libelles.motif(l.s.motif)}</CelluleTexte> },
        { id: 'fois', entete: t('colonnes.fois'), largeur: 'minmax(0, 0.6fr)', cellule: (l) => <CelluleTexte fort>{num(l.s.nombre)}</CelluleTexte> },
        { id: 'depuis', entete: t('colonnes.depuis'), largeur: 'minmax(0, 0.8fr)', cellule: (l) => <CelluleTexte>{l.s.quand}</CelluleTexte> },
      ]}
      actions={(l) => <ActionsATraiter ligne={l} />}
      largeurActions="260px"
      vide={
        lignes.length === 0
          ? { titre: t('aTraiter.vide'), texte: t('aTraiter.videTexte') }
          : {
              titre: t('aTraiter.videFiltre'),
              action:
                type !== 'tous' || motif !== 'tous' ? (
                  <Button variant="secondary" size="md" onClick={reinitialiser}>
                    {t('filtres.reinitialiser')}
                  </Button>
                ) : undefined,
            }
      }
      unite={t('aTraiter.unite')}
    />
  )
}
