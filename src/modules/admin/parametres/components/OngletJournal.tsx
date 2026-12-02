import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useCollection } from '@/modules/admin/donnees'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/shadcn/select'
import type { Administrateur, EntreeJournal } from '@/modules/admin/types'
import { fenetre, type Periode } from '@/shared/utils/periodes'
import { jourDuJournal } from '@/modules/admin/journal'
import { preferencesDe } from '../reglagesAdmin'

const TOUS = 'tous'
/** Les périodes du filtre (planche Journal d'activité). */
const PERIODES_JOURNAL: Periode[] = ['30', '7', '365']

/**
 * Paramètres › Journal d'activité : tout ce que l'équipe a fait, filtré par
 * membre, action et période (lecture seule). Lignes par page : celles des
 * préférences.
 */
export function OngletJournal({ moi }: { moi: Administrateur }) {
  const { t } = useTranslation('admin-parametres')
  const journal = useCollection('journal')
  const [membre, setMembre] = useState(TOUS)
  const [action, setAction] = useState(TOUS)
  const [periode, setPeriode] = useState<Periode>('30')
  const debut = fenetre(periode).debut
  const membres = [...new Set(journal.map((j) => j.qui))].sort((a, b) => a.localeCompare(b))
  const actions = [...new Set(journal.map((j) => j.action))].sort((a, b) => a.localeCompare(b))
  const lignes = journal.filter((j) => {
    const jour = jourDuJournal(j.quand)
    return (membre === TOUS || j.qui === membre) && (action === TOUS || j.action === action) && (!jour || jour >= debut)
  })
  const filtre = membre !== TOUS || action !== TOUS || periode !== '30'
  const reinitialiser = () => {
    setMembre(TOUS)
    setAction(TOUS)
    setPeriode('30')
  }

  const colonnes: Colonne<EntreeJournal>[] = [
    { id: 'date', entete: t('journal.colonnes.date'), largeur: 'minmax(0, 0.9fr)', cellule: (j) => <span className="text-foreground-soft">{j.quand}</span> },
    { id: 'membre', entete: t('journal.colonnes.membre'), largeur: 'minmax(0, 0.9fr)', cellule: (j) => <b className="min-w-0 [overflow-wrap:anywhere]">{j.qui}</b> },
    { id: 'action', entete: t('journal.colonnes.action'), largeur: 'minmax(0, 1fr)', cellule: (j) => (
        // Une action longue (« Réponse à une demande d’assistance ») passe à la ligne au lieu de déborder.
        <span className="min-w-0">
          <Badge variant={j.ton} className="h-auto max-w-full py-1 text-left leading-tight whitespace-normal">
            {j.action}
          </Badge>
        </span>
      ),
    },
    { id: 'sur', entete: t('journal.colonnes.sur'), largeur: 'minmax(0, 1.4fr)', cellule: (j) => <span className="min-w-0 [overflow-wrap:anywhere] text-foreground-soft">{j.objet}</span> },
  ]
  const filtreSelect = 'w-full md:w-auto md:min-w-52'

  return (
    <TableauDonnees
      key={`${membre}|${action}|${periode}`}
      label={t('journal.titre')}
      donnees={lignes}
      colonnes={colonnes}
      tuiles={
        <div className="flex flex-col gap-0.5">
          <h2 className="text-lg font-extrabold">{t('journal.titre')}</h2>
          <p className="text-sm text-muted-foreground">{t('journal.aide')}</p>
        </div>
      }
      filtres={
        <>
          <Select value={membre} onValueChange={setMembre}>
            <SelectTrigger aria-label={t('journal.filtres.membre')} className={filtreSelect}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TOUS}>{t('journal.filtres.tousMembres')}</SelectItem>
              {membres.map((m) => (
                <SelectItem key={m} value={m}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={action} onValueChange={setAction}>
            <SelectTrigger aria-label={t('journal.filtres.action')} className={filtreSelect}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TOUS}>{t('journal.filtres.toutesActions')}</SelectItem>
              {actions.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={periode} onValueChange={(v) => setPeriode(v as Periode)}>
            <SelectTrigger aria-label={t('journal.filtres.periode')} className={filtreSelect}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODES_JOURNAL.map((p) => (
                <SelectItem key={p} value={p}>
                  {t(`preferences.periodes.${p}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </>
      }
      vide={{
        titre: t('journal.vide'),
        texte: filtre ? t('journal.videTexte') : undefined,
        action: filtre ? (
          <Button variant="secondary" size="md" onClick={reinitialiser}>
            {t('journal.reinitialiser')}
          </Button>
        ) : undefined,
      }}
      unite={t('journal.unite', { count: lignes.length })}
      parPage={preferencesDe(moi).lignes}
      getId={(j) => j.id}
    />
  )
}
