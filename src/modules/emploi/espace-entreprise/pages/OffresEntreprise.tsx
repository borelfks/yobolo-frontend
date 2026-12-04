import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Pencil } from 'lucide-react'
import { parseISO } from 'date-fns'
import { data } from '@/data'
import { useNomsDomaines } from '@/data/hooks'
import { EntetePro, MenuPlus, SquelettePro } from '@/shared/blocs/BlocsPro'
import { ChargementDonnees } from '@/shared/blocs/ChargementDonnees'
import { MessagePage } from '@/shared/blocs/Etats'
import { FiltreDeroulant } from '@/shared/blocs/FiltreDeroulant'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { ToggleGroup, ToggleGroupItem } from '@/shared/shadcn/toggle-group'
import { Lien } from '@/shared/ui/Lien'
import type { Offre, TypeContrat } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { CONTRATS, etatOffre, type EtatOffre } from '@/shared/utils/emploi'
import { ROUTES } from '@/shared/utils/routes'
import { BadgeEtatOffre } from '@/shared/blocs/BadgesEmploi'
import { BandeauValidation } from '@/modules/emploi/espace-entreprise/components/BandeauValidation'
import { useMonEntreprise } from '@/modules/emploi/espace-entreprise/hooks/useMonEntreprise'

type Filtre = 'toutes' | 'enLigne' | 'fermees'
type Ligne = Offre & { etat: EtatOffre; recues: number; nouvelles: number }

/**
 * « Gérer les offres d'emploi » (canevas « Entreprise › Offres d'emploi ») :
 * recherche, contrat, puces Toutes / En ligne / Fermées, puis chaque offre
 * (contrat, lieu, candidatures, date limite, état) avec Modifier et « … »
 * (candidatures, dupliquer, fermer ou rouvrir, supprimer).
 */
export function OffresEntreprise() {
  return (
    <ChargementDonnees fallback={<SquelettePro cartes={1} />}>
      <Offres />
    </ChargementDonnees>
  )
}

function Offres() {
  const { t } = useTranslation('entreprise', { keyPrefix: 'offres' })
  const noms = useNomsDomaines()
  const nomDomaine = (id: string) => noms([id])[0]
  const { t: tc } = useTranslation()
  const navigate = useNavigate()
  const { entreprise, offres, candidatures, aujourdhui, peutPublier } = useMonEntreprise()
  const [contrat, setContrat] = useState<TypeContrat | 'tous'>('tous')
  const [filtre, setFiltre] = useState<Filtre>('toutes')
  const [aSupprimer, setASupprimer] = useState<Ligne | null>(null)
  if (!entreprise) return <MessagePage type="404" />

  const lignes: Ligne[] = offres.map((o) => {
    const siennes = candidatures.filter((c) => c.offreId === o.id)
    return { ...o, etat: etatOffre(o, aujourdhui), recues: siennes.length, nouvelles: siennes.filter((c) => c.statut === 'nouvelle').length }
  })
  const duContrat = lignes.filter((l) => contrat === 'tous' || l.contrat === contrat)
  const nombre = { toutes: duContrat.length, enLigne: duContrat.filter((l) => l.etat !== 'fermee').length, fermees: duContrat.filter((l) => l.etat === 'fermee').length }
  const visibles = duContrat.filter((l) => filtre === 'toutes' || (filtre === 'fermees') === (l.etat === 'fermee'))

  const libelleContrat = (o: Offre) => (o.dureeMois ? tc('emploi.contratDuree', { contrat: tc(`emploi.contrats.${o.contrat}`), count: o.dureeMois }) : tc(`emploi.contrats.${o.contrat}`))
  const essayer = async (faire: () => Promise<unknown>, message: string) => {
    try {
      await faire()
      toast.success(message)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    }
  }
  const basculer = (o: Ligne) => {
    if (o.fermee && etatOffre({ ...o, fermee: false }, aujourdhui) === 'fermee') return void toast.warning(t('rouvrirDateLimite'))
    void essayer(() => data.update('offres', o.id, { fermee: !o.fermee }), o.fermee ? t('rouverte', { offre: o.titre }) : t('fermee', { offre: o.titre }))
  }
  const supprimer = (o: Ligne) =>
    essayer(async () => {
      for (const c of candidatures.filter((c) => c.offreId === o.id)) await data.remove('candidatures', c.id)
      await data.remove('offres', o.id)
    }, t('supprimee', { offre: o.titre }))

  return (
    <div className="flex flex-col gap-2">
      <BandeauValidation entreprise={entreprise} />
      <EntetePro
        racine={{ label: tc('espacePro.filEntreprise'), to: ROUTES.entreprise.root }}
        miettes={[{ label: t('fil') }]}
        titre={t('titre')}
        sousTitre={t('sousTitre')}
        actions={
          peutPublier && (
            <Button asChild>
              <Lien to={ROUTES.entreprise.nouvelleOffre}>{t('publier')}</Lien>
            </Button>
          )
        }
      />
      <TableauDonnees<Ligne>
        label={t('liste')}
        donnees={visibles}
        getId={(o) => o.id}
        unite={t('unite')}
        recherche={{ placeholder: t('recherche'), texte: (o) => `${o.titre} ${o.ville}` }}
        filtres={<FiltreDeroulant label={t('contrat')} valeur={contrat} surChoix={setContrat} tous={{ valeur: 'tous', libelle: t('tousContrats') }} options={CONTRATS.map((c) => ({ valeur: c, libelle: tc(`emploi.contrats.${c}`) }))} />}
        puces={
          <ToggleGroup type="single" variant="outline" value={filtre} onValueChange={(v) => v && setFiltre(v as Filtre)} aria-label={t('colonnes.statut')} className="flex-wrap">
            <ToggleGroupItem value="toutes">{t('toutes', { count: nombre.toutes })}</ToggleGroupItem>
            <ToggleGroupItem value="enLigne">{t('enLigne', { count: nombre.enLigne })}</ToggleGroupItem>
            <ToggleGroupItem value="fermees">{t('fermees', { count: nombre.fermees })}</ToggleGroupItem>
          </ToggleGroup>
        }
        colonnes={[
          {
            id: 'offre',
            entete: t('colonnes.offre'),
            largeur: 'minmax(0, 2.2fr)',
            cellule: (o) => (
              <span className="flex min-w-0 flex-col gap-0.5">
                <b className="text-ui text-foreground">{o.titre}</b>
                <span className="text-meta text-muted-foreground">
                  {[nomDomaine(o.domaine), t('publiee', { date: formaterDate(parseISO(o.le), 'abregee') }), t('postes', { count: o.postes })].filter(Boolean).join(' · ')}
                </span>
              </span>
            ),
          },
          { id: 'contrat', entete: t('colonnes.contrat'), largeur: '130px', cellule: (o) => <Badge variant="blue">{libelleContrat(o)}</Badge> },
          { id: 'lieu', entete: t('colonnes.lieu'), largeur: 'minmax(0, 1.1fr)', cellule: (o) => `${o.ville} · ${tc(`emploi.modes.${o.mode}`)}` },
          {
            id: 'candidatures',
            entete: t('colonnes.candidatures'),
            largeur: '130px',
            cellule: (o) => (
              <Lien to={ROUTES.entreprise.candidatures(o.id)} className="font-bold">
                {o.recues} {o.nouvelles > 0 && <span className="text-meta font-semibold">{t('nouvelles', { count: o.nouvelles })}</span>}
              </Lien>
            ),
          },
          { id: 'limite', entete: t('colonnes.limite'), largeur: '120px', cellule: (o) => formaterDate(parseISO(o.dateLimite), 'abregee') },
          { id: 'statut', entete: t('colonnes.statut'), largeur: '150px', cellule: (o) => <BadgeEtatOffre etat={o.etat} /> },
        ]}
        largeurActions="92px"
        actions={(o) => (
          <>
            <Button asChild variant="secondary" size="icon" aria-label={t('modifier', { offre: o.titre })}>
              <Lien to={ROUTES.entreprise.modifierOffre(o.id)}>
                <Pencil className="size-4" aria-hidden />
              </Lien>
            </Button>
            <MenuPlus
              label={t('plus', { offre: o.titre })}
              actions={[
                { label: t('actions.candidatures'), onSelect: () => void navigate({ href: ROUTES.entreprise.candidatures(o.id) }) },
                { label: t('actions.dupliquer'), onSelect: () => void navigate({ href: `${ROUTES.entreprise.nouvelleOffre}?copie=${encodeURIComponent(o.id)}` }), masque: !peutPublier },
                { label: o.fermee ? t('actions.rouvrir') : t('actions.fermer'), onSelect: () => basculer(o), masque: !o.fermee && o.etat === 'fermee' },
                { label: t('actions.supprimer'), onSelect: () => setASupprimer(o), danger: true },
              ]}
            />
          </>
        )}
        vide={{ titre: t('videTitre'), texte: lignes.length ? t('videRecherche') : t('videTexte') }}
      />
      <AlertDialog open={!!aSupprimer} onOpenChange={(o) => !o && setASupprimer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('confirmer.titre')}</AlertDialogTitle>
            <AlertDialogDescription>{aSupprimer && t('confirmer.texte', { offre: aSupprimer.titre, count: aSupprimer.recues })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('confirmer.annuler')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive-hover"
              onClick={() => {
                if (aSupprimer) void supprimer(aSupprimer)
                setASupprimer(null)
              }}
            >
              {t('confirmer.supprimer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
