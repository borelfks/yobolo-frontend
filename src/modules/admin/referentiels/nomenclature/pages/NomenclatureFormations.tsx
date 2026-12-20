import { useState } from 'react'
import { Link, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { EnteteReferentiels } from '@/modules/admin/referentiels/components/EnteteReferentiels'
import { niveauEnfant, NIVEAUX_AVEC_ICONE, useActionsNomenclature, useNomenclatureAdmin, type Noeud } from '@/modules/admin/referentiels/nomenclature/hooks/useNomenclatureAdmin'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { SkeletonTable, SkeletonZone } from '@/shared/blocs/Squelettes'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { NiveauNomenclature } from '@/shared/types'
import { apparenceIcone, suggestionFormation, type IconeFormation } from '@/shared/utils/iconesFormations'
import { ChoixApparence, type Apparence } from '@/modules/admin/referentiels/components/ChoixApparence'
import { cn } from '@/shared/utils/cn'
import { num } from '@/shared/utils/format'

/** Retrait de chaque profondeur de l'arbre. */
const RETRAITS = ['pl-2.5', 'pl-7', 'pl-[46px]', 'pl-16', 'pl-[82px]', 'pl-[100px]'] as const
type Puce = 'tous' | 'avec' | 'desactives'
type FenetreOuverte = { type: 'ajouter'; niveau: NiveauNomenclature; parentId?: string } | { type: 'renommer'; noeud: Noeud } | null

/**
 * Référentiels › Formations (planches « AdminReferentielsNomenclature… ») :
 * la nomenclature proposée aux établissements quand ils créent une formation
 * (secteur › domaine › filière › spécialité › option). L'arbre à gauche, la
 * fiche de l'élément ouvert à droite (`?noeud=`) : ses chiffres et ses enfants ;
 * ajouter, renommer, désactiver (un élément désactivé n'est plus proposé).
 */
export function NomenclatureFormations() {
  return (
    <>
      <EnteteReferentiels />
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonTable rows={8} columns={4} />
          </SkeletonZone>
        }
      >
        <Nomenclature />
      </ChargementDonnees>
    </>
  )
}

function Nomenclature() {
  const { t } = useTranslation('admin-referentiels', { keyPrefix: 'nomenclature' })
  const { t: tl } = useTranslation('admin-referentiels', { keyPrefix: 'listes' })
  const { t: ta } = useTranslation('admin-referentiels', { keyPrefix: 'apparence' })
  const { noeud: cleNoeud } = useSearch({ strict: false }) as { noeud?: string }
  const n = useNomenclatureAdmin()
  const actions = useActionsNomenclature()
  const courant = n.noeud(cleNoeud)
  const [puce, setPuce] = useState<Puce>('tous')
  const [fenetre, setFenetre] = useState<FenetreOuverte>(null)
  const [nom, setNom] = useState('')
  const [erreur, setErreur] = useState('')
  // L'icône choisie dans la fenêtre ; tant que l'admin n'en a pas choisi, celle que le nom suggère.
  const [apparence, setApparence] = useState<Apparence | null>(null)

  const enfants = (courant ? courant.enfants : n.secteurs).map((id) => n.noeud(id)!).filter(Boolean)
  const niveauDesEnfants = niveauEnfant(courant?.niveau)
  const affiches = enfants.filter((e) => puce === 'tous' || (puce === 'avec' ? e.formations > 0 : !e.actif))
  const chemin = courant ? [...courant.chemin, courant.id] : []

  const niveauFenetre = fenetre?.type === 'ajouter' ? fenetre.niveau : fenetre?.noeud.niveau
  const avecIcone = !!niveauFenetre && NIVEAUX_AVEC_ICONE.includes(niveauFenetre)
  const apparenceAffichee = apparence ?? suggestionFormation(nom)
  /** L'icône d'un élément dans la liste : la sienne, sinon celle que son nom suggère (comme sur le site). */
  const iconeDe = (x: Noeud): IconeFormation => (x.icone ? apparenceIcone(x.icone, x.couleur) : apparenceIcone(suggestionFormation(x.nom).icone))

  const ouvrir = (f: FenetreOuverte) => {
    setFenetre(f)
    setNom(f?.type === 'renommer' ? f.noeud.nom : '')
    setApparence(f?.type === 'renommer' && f.noeud.icone ? { icone: f.noeud.icone, couleur: f.noeud.couleur ?? suggestionFormation(f.noeud.nom).couleur } : null)
    setErreur('')
  }
  const valider = async () => {
    if (!fenetre) return
    const texte = nom.trim()
    if (!texte) return setErreur(fenetre.type === 'ajouter' ? tl('erreurs.nom') : tl('erreurs.nouveauNom'))
    const choisie = avecIcone ? (apparence ?? suggestionFormation(texte)) : undefined
    try {
      if (fenetre.type === 'ajouter') {
        await actions.ajouter(fenetre.niveau, texte, fenetre.parentId, choisie)
        toast.success(tl('toasts.ajoute', { nom: texte }))
      } else {
        await actions.renommer(fenetre.noeud, texte, choisie)
        toast.success(tl('toasts.renomme', { ancien: fenetre.noeud.nom, nom: texte }))
      }
      setFenetre(null)
    } catch (e) {
      console.error(e)
      toast.error(t('erreur'))
    }
  }
  const basculer = async (x: Noeud) => {
    await actions.basculer(x)
    toast.success(x.actif ? tl('toasts.desactive', { nom: x.nom }) : tl('toasts.active', { nom: x.nom }))
  }

  // L'arbre : les secteurs, et le chemin de l'élément ouvert déplié.
  const lignes: { x: Noeud; profondeur: number }[] = []
  const pousser = (id: string, profondeur: number) => {
    const x = n.noeud(id)
    if (!x) return
    lignes.push({ x, profondeur })
    if (chemin.includes(id)) x.enfants.forEach((c) => pousser(c, profondeur + 1))
  }
  n.secteurs.forEach((s) => pousser(s, 1))
  const lien = (id?: string) => ({ noeud: id })
  const petitsEnfants = enfants.reduce((s, e) => s + e.enfants.length, 0)

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)]">
      <nav aria-label={t('arbre')} className="hidden max-h-[760px] flex-col gap-0.5 overflow-y-auto rounded-lg border border-border bg-card p-2 xl:flex">
        <Link
          to="/admin/referentiels/{-$onglet}"
          params={{ onglet: 'formations' }}
          search={lien()}
          aria-current={!courant ? 'page' : undefined}
          className={cn('flex min-h-[38px] items-center gap-1.5 rounded-md py-1.5 pr-3 pl-2.5 text-sm font-bold text-foreground no-underline hover:bg-accent', !courant && 'bg-primary-soft shadow-[inset_3px_0_0_var(--color-primary)]')}
        >
          <span className="flex-1">{t('toutes')}</span>
          <span className="grid h-[22px] min-w-6 place-items-center rounded-full bg-secondary px-[7px] text-xs font-bold text-foreground-soft">{num(n.publiees)}</span>
        </Link>
        {lignes.map(({ x, profondeur }) => {
          const ouvert = chemin.includes(x.id) && x.enfants.length > 0
          const Chevron = ouvert ? ChevronDown : ChevronRight
          const choisi = x.id === courant?.id
          return (
            <Link
              key={x.id}
              to="/admin/referentiels/{-$onglet}"
              params={{ onglet: 'formations' }}
              search={lien(x.id)}
              aria-current={choisi ? 'page' : undefined}
              aria-expanded={x.enfants.length ? ouvert : undefined}
              className={cn(
                'flex min-h-[38px] items-center gap-1.5 rounded-md py-1.5 pr-3 text-foreground no-underline hover:bg-accent',
                RETRAITS[Math.min(profondeur, 5)],
                choisi && 'bg-primary-soft shadow-[inset_3px_0_0_var(--color-primary)] hover:bg-primary-soft',
              )}
            >
              {x.enfants.length ? <Chevron className="size-4 flex-none text-muted-foreground" aria-hidden /> : <span className="size-4 flex-none" aria-hidden />}
              <span className={cn('min-w-0 flex-1 truncate text-sm', choisi || profondeur < 2 ? 'font-bold' : 'font-medium', !x.actif && 'text-subtle-foreground line-through')}>{x.nom}</span>
              {x.formations > 0 && <span className="grid h-[22px] min-w-6 flex-none place-items-center rounded-full bg-secondary px-[7px] text-xs font-bold text-foreground-soft">{num(x.formations)}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="flex min-w-0 flex-col gap-4">
        <CarteSection
          titre={courant ? courant.nom : t('toutes')}
          aside={
            <span className="flex flex-wrap gap-2">
              {niveauDesEnfants && (
                <Button size="sm" onClick={() => ouvrir({ type: 'ajouter', niveau: niveauDesEnfants, parentId: courant?.id })}>
                  {t(`ajouter.${niveauDesEnfants}`)}
                </Button>
              )}
              {courant && (
                <>
                  <Button variant="outline" size="sm" onClick={() => ouvrir({ type: 'renommer', noeud: courant })}>
                    {tl('renommer')}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void basculer(courant)}>
                    {courant.actif ? tl('menu.desactiver') : tl('menu.activer')}
                  </Button>
                </>
              )}
            </span>
          }
        >
          <p className="text-sm text-muted-foreground">{t('intro')}</p>
          <div className="flex flex-wrap items-center gap-2">
            {courant && (
              <>
                <Badge variant="blue">{t(`niveaux.${courant.niveau}`)}</Badge>
                <Badge variant={courant.actif ? 'green' : 'gray'}>{courant.actif ? tl('statut.actif') : tl('statut.desactive')}</Badge>
              </>
            )}
            <span className="text-meta text-muted-foreground">
              {courant
                ? [...courant.chemin.map((id) => n.noeud(id)?.nom), t(`compte.${niveauDesEnfants ?? 'aucun'}`, { count: enfants.length })].filter(Boolean).join(' › ')
                : t('resume', { secteurs: n.nombre('secteur'), domaines: n.nombre('domaine'), filieres: n.nombre('filiere'), specialites: n.nombre('specialite'), options: n.nombre('option') })}
            </span>
          </div>
          {courant && (
            <nav aria-label={t('fil')} className="flex flex-wrap items-center gap-1 text-sm">
              <Link to="/admin/referentiels/{-$onglet}" params={{ onglet: 'formations' }} search={lien()} className="font-semibold">
                {t('toutes')}
              </Link>
              {courant.chemin.map((id) => (
                <span key={id} className="flex items-center gap-1">
                  <span aria-hidden>›</span>
                  <Link to="/admin/referentiels/{-$onglet}" params={{ onglet: 'formations' }} search={lien(id)} className="font-semibold">
                    {n.noeud(id)?.nom}
                  </Link>
                </span>
              ))}
            </nav>
          )}
          <Grille colonnes="quatre">
            {niveauDesEnfants && <TuileChiffre nom={t(`pluriels.${niveauDesEnfants}`)} valeur={num(enfants.length)} />}
            {niveauEnfant(niveauDesEnfants) && <TuileChiffre nom={t(`pluriels.${niveauEnfant(niveauDesEnfants)!}`)} valeur={num(petitsEnfants)} />}
            <TuileChiffre nom={t('publiees')} valeur={num(courant ? courant.formations : n.publiees)} />
            {courant && <TuileChiffre nom={t('proposee')} valeur={courant.actif ? t('oui') : t('non')} />}
          </Grille>
        </CarteSection>

        {niveauDesEnfants && (
          <TableauDonnees
            label={courant ? t('enfantsDe', { niveau: t(`pluriels.${niveauDesEnfants}`), nom: courant.nom }) : t(`pluriels.${niveauDesEnfants}`)}
            donnees={affiches}
            getId={(x) => x.id}
            recherche={{ placeholder: t('recherche'), texte: (x) => x.nom }}
            puces={
              <ToggleGroup type="single" variant="outline" value={puce} onValueChange={(v) => v && setPuce(v as Puce)} aria-label={t('filtrer')} className="flex-wrap">
                <ToggleGroupItem value="tous">{t('puces.tous', { n: enfants.length })}</ToggleGroupItem>
                <ToggleGroupItem value="avec">{t('puces.avec', { n: enfants.filter((e) => e.formations > 0).length })}</ToggleGroupItem>
                <ToggleGroupItem value="desactives">{t('puces.desactives', { n: enfants.filter((e) => !e.actif).length })}</ToggleGroupItem>
              </ToggleGroup>
            }
            colonnes={[
              {
                id: 'nom',
                entete: tl('colonnes.nom'),
                largeur: 'minmax(0, 2fr)',
                cellule: (x) => (
                  <span className="flex min-w-0 items-center gap-3">
                    {NIVEAUX_AVEC_ICONE.includes(x.niveau) && <IconeElement x={x} iconeDe={iconeDe} />}
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <Link to="/admin/referentiels/{-$onglet}" params={{ onglet: 'formations' }} search={lien(x.id)} className={cn('text-ui font-bold', !x.actif && 'text-subtle-foreground line-through')}>
                        {x.nom}
                      </Link>
                      <span className="text-meta text-muted-foreground">{x.formations ? t('formations', { count: x.formations }) : t('aucuneFormation')}</span>
                    </span>
                  </span>
                ),
              },
              ...(niveauEnfant(niveauDesEnfants)
                ? [{ id: 'enfants', entete: t(`pluriels.${niveauEnfant(niveauDesEnfants)!}`), largeur: '0.9fr', cellule: (x: Noeud) => (x.enfants.length ? t(`compte.${niveauEnfant(niveauDesEnfants)!}`, { count: x.enfants.length }) : '—') }]
                : []),
              { id: 'formations', entete: t('colonneFormations'), largeur: '0.7fr', cellule: (x) => num(x.formations) },
              { id: 'statut', entete: tl('colonnes.statut'), largeur: '0.7fr', cellule: (x) => <Badge variant={x.actif ? 'green' : 'gray'}>{x.actif ? tl('statut.actif') : tl('statut.desactive')}</Badge> },
            ]}
            actions={(x) => (
              <>
                <Button variant="outline" size="sm" onClick={() => ouvrir({ type: 'renommer', noeud: x })}>
                  {tl('renommer')}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void basculer(x)}>
                  {x.actif ? tl('menu.desactiver') : tl('menu.activer')}
                </Button>
              </>
            )}
            largeurActions="200px"
            vide={{ titre: t('vide') }}
            unite={t(`pluriels.${niveauDesEnfants}`).toLowerCase()}
          />
        )}
      </div>

      <Fenetre
        ouverte={!!fenetre}
        onFermer={() => setFenetre(null)}
        titre={fenetre?.type === 'ajouter' ? t(`ajouter.${fenetre.niveau}`).replace(/^\+\s*/, '') : fenetre ? tl('fenetreRenommer.titre', { nom: fenetre.noeud.nom }) : ''}
        sousTitre={fenetre?.type === 'ajouter' && fenetre.parentId ? t('dans', { nom: n.noeud(fenetre.parentId)?.nom }) : undefined}
        pied={
          <>
            <Button variant="outline" onClick={() => setFenetre(null)}>
              {t('annuler')}
            </Button>
            <Button onClick={() => void valider()}>{fenetre?.type === 'ajouter' ? tl('fenetreAjout.valider') : tl('fenetreRenommer.valider')}</Button>
          </>
        }
      >
        <Champ id="nomenclature-nom" label={fenetre?.type === 'ajouter' ? tl('fenetreAjout.nom') : tl('fenetreRenommer.nom')} requis erreur={erreur} aide={fenetre?.type === 'ajouter' ? t('aideAjout') : tl('fenetreRenommer.texte')}>
          <Input id="nomenclature-nom" value={nom} onChange={(e) => setNom(e.target.value)} aria-invalid={!!erreur || undefined} />
        </Champ>
        {avecIcone && <ChoixApparence valeur={apparenceAffichee} nom={nom.trim()} aide={ta('aideFiliere')} onChange={setApparence} />}
      </Fenetre>
    </div>
  )
}

/** L'icône d'un élément dans la liste (domaine, filière) : dans sa pastille, telle que le site la montre. */
function IconeElement({ x, iconeDe }: { x: Noeud; iconeDe: (x: Noeud) => IconeFormation }) {
  const { icone: Icone, pastille } = iconeDe(x)
  return (
    <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', pastille)}>
      <Icone className="size-[18px]" aria-hidden />
    </span>
  )
}
