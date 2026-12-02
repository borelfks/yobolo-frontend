import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { parseISO } from 'date-fns'
import { useCollection } from '@/data'
import { Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { Champ } from '@/shared/blocs/Formulaire'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Textarea } from '@/shared/shadcn/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import type { Entreprise, StatutEntreprise } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { CLE_STATUT_ENTREPRISE, etatOffre, TON_ENTREPRISE } from '@/shared/utils/emploi'
import { num } from '@/shared/utils/format'
import { CelluleIdentite } from '@/modules/admin/utilisateurs/components/Blocs'
import { useValidationEntreprise } from '@/modules/admin/utilisateurs/hooks/useValidationEntreprise'

type Filtre = 'toutes' | StatutEntreprise
export type LigneEntreprise = Entreprise & { domaineNom: string; offresEnLigne: number }

/** Le statut d'une entreprise : « En attente de validation » (ambre), « Validée » (vert), « Refusée » (rouge). */
function BadgeEntreprise({ statut }: { statut: StatutEntreprise }) {
  const { t } = useTranslation()
  return <Badge variant={TON_ENTREPRISE[statut]}>{t(`emploi.statuts.${CLE_STATUT_ENTREPRISE[statut]}`)}</Badge>
}

/** Une ligne de la fenêtre : intitulé à gauche, valeur à droite. */
function Info({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-2.5 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-meta font-semibold text-muted-foreground">{nom}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  )
}

/**
 * « Examiner » une entreprise : ses informations, son RCCM et son NIU (avec
 * les documents joints), puis Valider ou Refuser (motif obligatoire).
 */
function FenetreEntreprise({ entreprise, onFermer }: { entreprise: LigneEntreprise | null; onFermer: () => void }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprises' })
  const { t: tc } = useTranslation()
  const fichiers = useCollection('fichiers')
  const { valider, refuser } = useValidationEntreprise()
  const [refus, setRefus] = useState(false)
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState(false)
  const e = entreprise
  const fermer = () => {
    setRefus(false)
    setMotif('')
    setErreur(false)
    onFermer()
  }
  const piece = (fichierId?: string) => {
    const f = fichiers.find((x) => x.id === fichierId)
    return f ? (
      <a href={f.dataUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold">
        <FileText className="size-4" aria-hidden />
        {t('voirDocument')}
      </a>
    ) : (
      <span className="text-muted-foreground">{t('sansDocument')}</span>
    )
  }
  return (
    <Dialog open={!!e} onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="sm:max-w-[600px]">
        {e && (
          <>
            <DialogHeader>
              <DialogTitle>{e.nom}</DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <BadgeEntreprise statut={e.statut} />
              </DialogDescription>
            </DialogHeader>
            <dl className="max-h-[50vh] overflow-y-auto">
              <Info nom={t('colonnes.domaine')}>{e.domaineNom}</Info>
              <Info nom={t('taille')}>{tc(`emploi.tailles.${e.taille}`)}</Info>
              <Info nom={t('colonnes.ville')}>{[e.adresse, e.quartier, e.ville].filter(Boolean).join(', ')}</Info>
              <Info nom={t('contact')}>{[e.responsable, e.telephone, e.email].filter(Boolean).join(' · ')}</Info>
              <Info nom={t('rccm')}>
                <span className="flex flex-col gap-1">
                  {t('rccmDetail', { numero: e.rccm, date: formaterDate(parseISO(e.dateRccm), 'abregee') })}
                  {piece(e.rccmFichierId)}
                </span>
              </Info>
              <Info nom={t('niu')}>
                <span className="flex flex-col gap-1">
                  {e.niu}
                  {piece(e.niuFichierId)}
                </span>
              </Info>
              {e.statut === 'Refusée' && e.motifRefus && <Info nom={t('motif')}>{e.motifRefus}</Info>}
            </dl>
            {refus && (
              <Champ id="motif-refus" label={t('motif')} requis erreur={erreur ? t('motifRequis') : undefined}>
                <Textarea id="motif-refus" className="h-[90px]" value={motif} placeholder={t('motifExemple')} aria-invalid={erreur || undefined} onChange={(ev) => setMotif(ev.target.value)} />
              </Champ>
            )}
            <DialogFooter className="flex-row flex-wrap justify-end gap-2">
              <DialogClose asChild>
                <Button variant="outline">{t('fermer')}</Button>
              </DialogClose>
              {e.statut !== 'Refusée' && (
                <Button
                  variant="outline"
                  className="border-destructive text-destructive-hover"
                  onClick={async () => {
                    if (!refus) return setRefus(true)
                    if (motif.trim().length < 5) return setErreur(true)
                    if (await refuser(e, motif)) fermer()
                  }}
                >
                  {refus ? t('confirmerRefus') : t('refuser')}
                </Button>
              )}
              {e.statut !== 'Validée' && !refus && (
                <Button
                  onClick={async () => {
                    if (await valider(e)) fermer()
                  }}
                >
                  {t('valider')}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/**
 * Utilisateurs › Entreprises : chiffres, « Bon à savoir », puces par statut et
 * la liste ; « Examiner » ouvre l'entreprise pour la valider ou la refuser.
 */
export function ListeEntreprises() {
  const { t } = useTranslation('admin-utilisateurs')
  const entreprises = useCollection('entreprises')
  const domaines = useCollection('domainesExpertise')
  const offres = useCollection('offres')
  const [aujourdhui] = useState(() => new Date())
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [ouverte, setOuverte] = useState<string | null>(null)
  const lignes: LigneEntreprise[] = [...entreprises]
    .sort((a, b) => b.le.localeCompare(a.le))
    .map((e) => ({ ...e, domaineNom: domaines.find((d) => d.id === e.domaine)?.nom ?? '—', offresEnLigne: offres.filter((o) => o.entrepriseId === e.id && etatOffre(o, aujourdhui) !== 'fermee').length }))
  const nombre = (s: StatutEntreprise) => lignes.filter((l) => l.statut === s).length
  const visibles = lignes.filter((l) => filtre === 'toutes' || l.statut === filtre)
  const colonnes: Colonne<LigneEntreprise>[] = [
    { id: 'entreprise', entete: t('entreprises.colonne'), largeur: 'minmax(0, 1.8fr)', cellule: (l) => <CelluleIdentite nom={l.nom} sous={l.domaineNom} image={l.logo} /> },
    { id: 'ville', entete: t('entreprises.colonnes.ville'), largeur: '0.8fr', cellule: (l) => l.ville },
    { id: 'offres', entete: t('entreprises.colonnes.offres'), largeur: '0.7fr', cellule: (l) => num(l.offresEnLigne) },
    { id: 'inscrite', entete: t('entreprises.colonnes.inscrite'), largeur: '0.8fr', cellule: (l) => formaterDate(parseISO(l.le), 'abregee') },
    { id: 'statut', entete: t('entreprises.colonnes.statut'), largeur: '1fr', cellule: (l) => <BadgeEntreprise statut={l.statut} /> },
  ]
  return (
    <>
      <TableauDonnees
        label={t('onglets.entreprises')}
        donnees={visibles}
        colonnes={colonnes}
        getId={(l) => l.id}
        recherche={{ placeholder: t('entreprises.recherche'), texte: (l) => `${l.nom} ${l.sigle ?? ''} ${l.domaineNom} ${l.ville}` }}
        tuiles={
          <Grille colonnes="quatre">
            <TuileChiffre nom={t('entreprises.tuiles.total')} valeur={num(lignes.length)} />
            <TuileChiffre nom={t('entreprises.tuiles.enAttente')} valeur={num(nombre('En attente'))} />
            <TuileChiffre nom={t('entreprises.tuiles.validees')} valeur={num(nombre('Validée'))} />
            <TuileChiffre nom={t('entreprises.tuiles.offres')} valeur={num(lignes.reduce((n, l) => n + l.offresEnLigne, 0))} />
          </Grille>
        }
        conseil={
          <>
            <b>{t('bonASavoir')}</b>
            <span>{t('entreprises.conseil')}</span>
          </>
        }
        puces={
          <ToggleGroup type="single" variant="outline" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('entreprises.colonnes.statut')} className="flex-wrap">
            <ToggleGroupItem value="toutes">{t('entreprises.puces.toutes', { count: lignes.length })}</ToggleGroupItem>
            <ToggleGroupItem value="En attente">{t('entreprises.puces.enAttente', { count: nombre('En attente') })}</ToggleGroupItem>
            <ToggleGroupItem value="Validée">{t('entreprises.puces.validees', { count: nombre('Validée') })}</ToggleGroupItem>
            <ToggleGroupItem value="Refusée">{t('entreprises.puces.refusees', { count: nombre('Refusée') })}</ToggleGroupItem>
          </ToggleGroup>
        }
        actions={(l) => (
          <Button variant={l.statut === 'En attente' ? 'default' : 'secondary'} size="sm" className="text-meta" onClick={() => setOuverte(l.id)} aria-label={t('entreprises.examinerNom', { nom: l.nom })}>
            {l.statut === 'En attente' ? t('entreprises.examiner') : t('actions.voir')}
          </Button>
        )}
        largeurActions="120px"
        vide={{ titre: t('entreprises.vide'), texte: t('filtres.videTexteRecherche') }}
        unite={t('entreprises.unite')}
      />
      <FenetreEntreprise entreprise={lignes.find((l) => l.id === ouverte) ?? null} onFermer={() => setOuverte(null)} />
    </>
  )
}
