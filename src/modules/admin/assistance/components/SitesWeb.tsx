import { useState, type ComponentProps } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { formaterDate } from '@/shared/utils/dates'
import { num } from '@/shared/utils/format'
import { CelluleTexte } from '@/modules/admin/moderation/components/CelluleContenu'
import { CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import { CLES_STATUT, VARIANTES_STATUT } from '@/modules/admin/assistance/assistanceRegles'
import { useSitesWeb, type LigneSiteWeb } from '@/modules/admin/assistance/hooks/useSitesWeb'

type Puce = 'toutes' | 'demande' | 'ecoles' | 'entreprises'
const PUCES: Puce[] = ['toutes', 'demande', 'ecoles', 'entreprises']
const garder = (p: Puce, l: LigneSiteWeb) => p === 'toutes' || (p === 'demande' ? !!l.demande : p === 'entreprises' ? l.genre === 'entreprise' : l.genre !== 'entreprise')

/** Le lien vers la fiche de l'organisation dans Utilisateurs (habillé en bouton par `Button asChild`, qui lui passe sa classe). */
function LienFiche({ ligne, ...lien }: { ligne: LigneSiteWeb } & Pick<ComponentProps<'a'>, 'className' | 'children' | 'aria-label'>) {
  const params = { id: ligne.id, onglet: undefined }
  if (ligne.genre === 'entreprise') return <Link to="/admin/utilisateurs/entreprises/$id/{-$onglet}" params={params} {...lien} />
  if (ligne.genre === 'Auto-école') return <Link to="/admin/utilisateurs/auto-ecoles/$id/{-$onglet}" params={params} {...lien} />
  return <Link to="/admin/utilisateurs/ecoles/$id/{-$onglet}" params={params} {...lien} />
}

/**
 * Assistance › Sites web : les écoles (auto-écoles comprises) et les
 * entreprises **sans site web**, que YIBOLO peut proposer de créer. En tête,
 * celles qui ont demandé à être contactées (« Être contacté » de la fenêtre
 * « Vous n’avez pas encore de site web ? ») : « Répondre » ouvre leur demande,
 * traitée comme toute demande d'assistance. Les autres se contactent depuis
 * leur fiche.
 */
export function SitesWeb({ onOuvrir }: { onOuvrir: (id: string) => void }) {
  const { t } = useTranslation('admin-assistance', { keyPrefix: 'sitesWeb' })
  const { t: ta } = useTranslation('admin-assistance')
  const s = useSitesWeb()
  const [puce, setPuce] = useState<Puce>('toutes')
  const nb = (p: Puce) => s.sansSite.filter((l) => garder(p, l)).length
  const genre = (l: LigneSiteWeb) => (l.genre === 'entreprise' ? t('genres.entreprise') : l.genre === 'Auto-école' ? t('genres.autoEcole') : l.genre === 'Autre' ? t('genres.autre') : l.genre)

  return (
    <TableauDonnees
      label={t('titre')}
      donnees={s.sansSite.filter((l) => garder(puce, l))}
      getId={(l) => `${l.genre}:${l.id}`}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('tuiles.ecoles')} valeur={num(s.ecoles.sansSite)} detail={t('tuiles.sur', { total: num(s.ecoles.total) })} />
          <TuileChiffre nom={t('tuiles.entreprises')} valeur={num(s.entreprises.sansSite)} detail={t('tuiles.sur', { total: num(s.entreprises.total) })} />
          <TuileChiffre nom={t('tuiles.aTraiter')} valeur={num(s.demandes.aTraiter)} detail={t('tuiles.aTraiterDetail')} />
          <TuileChiffre nom={t('tuiles.traitees')} valeur={num(s.demandes.traitees)} detail={t('tuiles.traiteesDetail')} />
        </Grille>
      }
      conseil={t('conseil')}
      recherche={{ placeholder: t('recherche'), texte: (l) => `${l.nom} ${l.contact ?? ''}` }}
      puces={
        <ToggleGroup type="single" variant="outline" value={puce} onValueChange={(v) => setPuce(PUCES.find((p) => p === v) ?? 'toutes')} aria-label={t('filtrer')} className="flex-wrap">
          {PUCES.map((p) => (
            <ToggleGroupItem key={p} value={p}>
              {t(`puces.${p}`, { n: nb(p) })}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      }
      colonnes={[
        { id: 'qui', entete: t('colonnes.qui'), largeur: 'minmax(0, 1.6fr)', cellule: (l) => <CelluleIdentite nom={l.nom} sous={genre(l)} image={l.logo} /> },
        { id: 'contact', entete: t('colonnes.contact'), largeur: 'minmax(0, 1.2fr)', cellule: (l) => <CelluleTexte>{l.contact ?? '—'}</CelluleTexte> },
        {
          id: 'demande',
          entete: t('colonnes.demande'),
          largeur: 'minmax(0, 1fr)',
          cellule: (l) =>
            l.demande ? (
              <span className="flex min-w-0 flex-col items-start gap-1">
                <Badge variant={VARIANTES_STATUT[l.demande.statut]}>{ta(`statuts.${CLES_STATUT[l.demande.statut]}`)}</Badge>
                <span className="text-xs font-medium text-muted-foreground">{t('demandeeLe', { date: formaterDate(l.demande.envoyeeLe, 'moyenne') })}</span>
              </span>
            ) : (
              <CelluleTexte>{t('aucuneDemande')}</CelluleTexte>
            ),
        },
      ]}
      actions={({ demande: d, ...l }) => (
        <>
          {d && (
            <Button variant={d.statut === 'Traitée' ? 'outline' : 'default'} size="sm" className="text-meta" onClick={() => onOuvrir(d.id)}>
              {d.statut === 'Traitée' ? ta('actions.voir') : ta('actions.repondre')}
            </Button>
          )}
          <Button asChild variant="secondary" size="sm" className="text-meta">
            <LienFiche ligne={l} aria-label={t('ficheDe', { nom: l.nom })}>
              {t('fiche')}
            </LienFiche>
          </Button>
        </>
      )}
      largeurActions="200px"
      vide={{ titre: s.sansSite.length ? t('videFiltre') : t('vide') }}
      unite={t('unite')}
    />
  )
}
