import { useState } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import { FenetreConfirmation } from '@/modules/admin/referentiels/components/Fenetres'
import type { OngletListe } from '@/modules/admin/referentiels/referentiels'
import { useActionsReferentiel, useReferentiel, type ElementReferentiel, type Usage } from '@/modules/admin/referentiels/listes/hooks/useReferentiel'
import { FenetreElement, type ValeursElement } from './FenetreElement'
import { apparenceIcone, suggestionDiplome } from '@/shared/utils/iconesFormations'
import { cn } from '@/shared/utils/cn'

type Fenetre = { type: 'ajouter' } | { type: 'renommer'; element: ElementReferentiel } | { type: 'supprimer'; element: ElementReferentiel } | null

/**
 * 10.1 à 10.5 : une liste de référentiel (planche « LISTES ») : « Bon à
 * savoir », recherche, « + Ajouter », Nom · Utilisé par · Statut, « Renommer »
 * et le menu « … » (Monter, Descendre, Désactiver ou Activer, Supprimer si
 * l'élément n'est utilisé nulle part).
 */
export function TableauReferentiel({ onglet, titreVisible = false }: { onglet: OngletListe; /** Le titre de la liste au-dessus (plusieurs listes sur la même page : Galerie, Emploi). */ titreVisible?: boolean }) {
  const { t } = useTranslation('admin-referentiels')
  const elements = useReferentiel(onglet)
  const actions = useActionsReferentiel(onglet)
  const [fenetre, setFenetre] = useState<Fenetre>(null)
  const fermer = () => setFenetre(null)

  const nomAffiche = (e: ElementReferentiel) => (e.code ? t('listes.permis', { code: e.code, nom: e.nom }) : e.nom)
  const usage = (u: Usage) => {
    const parts = [
      u.experts && t('listes.usage.experts', { count: u.experts }),
      u.entreprises && t('listes.usage.entreprises', { count: u.entreprises }),
      u.publications && t('listes.usage.publications', { count: u.publications }),
      u.formations && t('listes.usage.formations', { count: u.formations }),
      u.autoEcoles && t('listes.usage.autoEcoles', { count: u.autoEcoles }),
      u.etablissements && t('listes.usage.etablissements', { count: u.etablissements }),
      u.offres && t('listes.usage.offres', { count: u.offres }),
      u.profils && t('listes.usage.profils', { count: u.profils }),
    ].filter(Boolean)
    return parts.length ? parts.join(' · ') : t('listes.usage.aucun')
  }

  const ajouter = async (v: ValeursElement) => {
    await actions.ajouter({ ...v, rang: Math.max(-1, ...elements.map((e) => e.rang)) + 1 })
    toast.success(t('listes.toasts.ajoute', { nom: v.nom }))
    fermer()
  }
  const renommer = async (element: ElementReferentiel, v: ValeursElement) => {
    if (v.nom !== element.nom) {
      await actions.renommer(element, v.nom)
      toast.success(t('listes.toasts.renomme', { ancien: element.nom, nom: v.nom }))
    }
    if (v.motsCles && JSON.stringify(v.motsCles) !== JSON.stringify(element.motsCles ?? [])) {
      await actions.changerMotsCles(element, v.motsCles)
      if (v.nom === element.nom) toast.success(t('listes.toasts.motsCles', { nom: v.nom }))
    }
    if (v.apparence && (v.apparence.icone !== element.icone || v.apparence.couleur !== element.couleur)) {
      await actions.changerApparence(element, v.apparence)
      if (v.nom === element.nom) toast.success(t('apparence.change', { nom: v.nom }))
    }
    fermer()
  }
  const basculer = async (e: ElementReferentiel) => {
    await actions.basculer(e)
    toast.success(t(e.actif ? 'listes.toasts.desactive' : 'listes.toasts.active', { nom: nomAffiche(e) }))
  }
  const supprimer = async (e: ElementReferentiel) => {
    await actions.supprimer(e)
    toast.success(t('listes.toasts.supprime', { nom: nomAffiche(e) }))
  }
  const deplacer = async (e: ElementReferentiel, sens: -1 | 1) => {
    await actions.deplacer(elements, elements.indexOf(e), sens)
    toast.success(t('listes.toasts.deplace', { nom: nomAffiche(e) }))
  }

  const colonnes: Colonne<ElementReferentiel>[] = [
    {
      id: 'nom',
      entete: t('listes.colonnes.nom'),
      largeur: 'minmax(0, 1.6fr)',
      cellule: (e) => (
        <span className="flex min-w-0 items-center gap-3">
          {onglet === 'diplomes' && <IconeDiplome element={e} />}
          <b className="min-w-0 text-ui">{nomAffiche(e)}</b>
        </span>
      ),
    },
    { id: 'usage', entete: t('listes.colonnes.utilisePar'), largeur: 'minmax(0, 1.4fr)', cellule: (e) => <span className="text-foreground-soft">{usage(e.usage)}</span> },
    {
      id: 'statut',
      entete: t('listes.colonnes.statut'),
      largeur: 'minmax(0, 0.8fr)',
      cellule: (e) => <Badge variant={e.actif ? 'green' : 'gray'}>{t(e.actif ? 'listes.statut.actif' : 'listes.statut.desactive')}</Badge>,
    },
  ]

  return (
    <>
      <TableauDonnees
        label={t(`listes.titres.${onglet}`)}
        tuiles={titreVisible ? <h2 className="text-lg font-extrabold text-foreground">{t(`listes.titres.${onglet}`)}</h2> : undefined}
        donnees={elements}
        colonnes={colonnes}
        getId={(e) => e.cle}
        conseil={
          <>
            <b>{t('bonASavoir')}</b>
            <span>{t('listes.conseil')}</span>
          </>
        }
        recherche={{ placeholder: t('listes.recherche'), texte: (e) => nomAffiche(e) }}
        ajout={
          <Button className="w-full md:w-auto" onClick={() => setFenetre({ type: 'ajouter' })}>
            {t(`listes.ajouter.${onglet}`)}
          </Button>
        }
        largeurActions="200px"
        actions={(e) => {
          const i = elements.indexOf(e)
          return (
            <>
              <Button variant="outline" size="sm" className="text-meta" onClick={() => setFenetre({ type: 'renommer', element: e })}>
                {t('listes.renommer')}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={t('listes.actionsPour', { nom: nomAffiche(e) })}>
                    <MoreHorizontal className="size-[18px]" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem disabled={i <= 0} onSelect={() => void deplacer(e, -1)}>
                    {t('listes.menu.monter')}
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={i >= elements.length - 1} onSelect={() => void deplacer(e, 1)}>
                    {t('listes.menu.descendre')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void basculer(e)}>{t(e.actif ? 'listes.menu.desactiver' : 'listes.menu.activer')}</DropdownMenuItem>
                  {e.total === 0 && (
                    <DropdownMenuItem variant="destructive" onSelect={() => setFenetre({ type: 'supprimer', element: e })}>
                      {t('listes.menu.supprimer')}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )
        }}
        vide={{ titre: t('listes.vide.titre'), texte: t('listes.vide.texte') }}
        unite={t('listes.unite')}
      />
      {fenetre?.type === 'ajouter' && <FenetreElement onglet={onglet} elements={elements} onFermer={fermer} onValider={ajouter} />}
      {fenetre?.type === 'renommer' && <FenetreElement onglet={onglet} element={fenetre.element} elements={elements} onFermer={fermer} onValider={(v) => renommer(fenetre.element, v)} />}
      <FenetreConfirmation
        ouverte={fenetre?.type === 'supprimer'}
        onFermer={fermer}
        titre={fenetre?.type === 'supprimer' ? t('listes.fenetreSupprimer.titre', { nom: nomAffiche(fenetre.element) }) : ''}
        texte={t('listes.fenetreSupprimer.texte')}
        libelleValider={t('listes.fenetreSupprimer.valider')}
        onValider={() => {
          if (fenetre?.type === 'supprimer') void supprimer(fenetre.element)
          fermer()
        }}
      />
    </>
  )
}

/** L'icône d'un diplôme dans la liste, dans sa couleur, telle que le site la montre. */
function IconeDiplome({ element: e }: { element: ElementReferentiel }) {
  const s = suggestionDiplome(e.nom)
  const { icone: Icone, pastille } = apparenceIcone(e.icone ?? s.icone, e.couleur ?? s.couleur)
  return (
    <span className={cn('grid size-9 shrink-0 place-items-center rounded-md', pastille)}>
      <Icone className="size-[18px]" aria-hidden />
    </span>
  )
}
