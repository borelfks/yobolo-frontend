import { ApercuDuContenu } from '@/modules/admin/moderation/components/ApercuDuContenu'
import { ApercuContenu } from '@/modules/admin/moderation/components/Fenetres'
import { useLectures } from '@/data/hooks'
import { nombreDeVues } from '@/shared/utils/publications'
import { useState } from 'react'
import { MoreHorizontal, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { Grille } from '@/shared/blocs/Cartes'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/shared/shadcn/dropdown-menu'
import type { Publication } from '@/shared/types'
import { num } from '@/shared/utils/format'
import { SectionInfos } from '@/modules/admin/utilisateurs/components/Blocs'
import { TuilesChiffres } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { useDetailPubliees } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import type { FicheConsultantDonnees } from '@/modules/admin/utilisateurs/consultant/hooks/useFicheConsultant'
import type { ExperienceConsultant } from '@/shared/utils/consultation'
import { formaterDate } from '@/shared/utils/dates'
import { texteBrut } from '@/shared/utils/texteEnrichi'
import type { NATIONALITES } from '@/shared/utils/personne'

/** Le titre d'une publication : son titre, sinon la première ligne de son texte, coupé à 90 caractères. */
const titreDe = (p: Publication) => {
  const texte = p.titre?.trim() || texteBrut(p.texte).trim().split('\n')[0] || ''
  return texte.length > 90 ? `${texte.slice(0, 90).trimEnd()}…` : texte
}
const date = (d: string) => formaterDate(d, 'abregee')

/** Consultant › Informations : chiffres, création du compte (ce qu'il a saisi à l'inscription), profil public, état du compte. */
export function InfosConsultant({ f }: { f: FicheConsultantDonnees }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { t: tc } = useTranslation()
  const sanction = useSanction()
  const detailPubliees = useDetailPubliees()
  const nr = t('fiche.nonRenseigne')
  const brouillons = f.publications.filter((p) => p.statut === 'brouillon').length
  const aTraiter = f.signalements.filter((s) => s.statut === 'a-traiter').length
  return (
    <>
      <TuilesChiffres
        label={t('fiche.chiffres')}
        tuiles={[
          { cle: 'pubs', nom: t('consultant.tuiles.publications'), valeur: num(f.publications.length), detail: detailPubliees(f.publications.length, f.publications.length - brouillons) },
          { cle: 'lectures', nom: t('consultant.tuiles.lectures'), valeur: num(f.lectures), detail: t('consultant.tuiles.surPublications') },
          { cle: 'jaimes', nom: t('consultant.tuiles.jaimes'), valeur: num(f.jaimes), detail: t('consultant.tuiles.surPublications') },
          { cle: 'sig', nom: t('consultant.tuiles.signalements'), valeur: num(f.signalements.length), detail: t('fiche.tuiles.aTraiter', { count: aTraiter }) },
        ]}
      />
      <Grille colonnes="deux" className="items-start">
        <SectionInfos
          titre={t('consultant.creation.titre')}
          sous={f.x.compteId ? t('consultant.creation.sousInscrit') : t('consultant.creation.sous')}
          lignes={[
            { cle: 'nom', libelle: t('consultant.creation.nom'), valeur: f.x.nom },
            ...(f.x.compteId
              ? [
                  { cle: 'civilite', libelle: t('consultant.creation.civilite'), valeur: f.x.civilite ? tc(`personne.civilites.${f.x.civilite}`) : nr },
                  { cle: 'nationalite', libelle: t('consultant.creation.nationalite'), valeur: f.x.nationalite ? tc(`personne.nationalites.${f.x.nationalite as (typeof NATIONALITES)[number]}`) : nr },
                  { cle: 'titre', libelle: t('consultant.creation.titrePro'), valeur: f.x.titre || nr },
                  { cle: 'experience', libelle: t('consultant.creation.experience'), valeur: f.x.experience ? tc(`consultation.experiences.${f.x.experience as ExperienceConsultant}`) : nr },
                  { cle: 'prestations', libelle: t('consultant.creation.prestations'), valeur: (f.x.prestations ?? []).map((p) => tc(`consultation.prestations.${p}`)).join(', ') || nr },
                  { cle: 'modes', libelle: t('consultant.creation.modes'), valeur: (f.x.modes ?? []).map((m) => tc(`consultation.modes.${m}`)).join(', ') || nr },
                  { cle: 'langues', libelle: t('consultant.creation.langues'), valeur: (f.x.langues ?? []).join(', ') || nr },
                ]
              : []),
            { cle: 'domaine', libelle: t('consultant.creation.domaine'), valeur: f.domaine ?? nr },
            { cle: 'ville', libelle: t('consultant.creation.ville'), valeur: [f.x.quartier, f.x.ville].filter(Boolean).join(', ') },
            ...(f.x.compteId
              ? [
                  { cle: 'telephone', libelle: t('consultant.creation.telephone'), valeur: f.x.telephone || nr },
                  { cle: 'email', libelle: t('consultant.creation.email'), valeur: f.x.email || nr },
                  { cle: 'apropos', libelle: t('consultant.creation.apropos'), valeur: f.x.apropos || nr },
                ]
              : []),
          ]}
        />
        <SectionInfos
          titre={t('consultant.profil.titre')}
          sous={t('consultant.profil.sous')}
          lignes={[
            { cle: 'sujets', libelle: t('consultant.profil.sujets'), valeur: f.sujets.join(', ') || nr },
            { cle: 'photo', libelle: t('consultant.profil.photo'), valeur: f.x.photo ? t('consultant.profil.ajoutee') : t('consultant.profil.nonAjoutee') },
            { cle: 'derniere', libelle: t('consultant.profil.derniere'), valeur: f.publications[0] ? date(f.publications[0].publieeLe) : nr },
          ]}
        />
        <SectionInfos
          titre={t('reglages.titre')}
          sous={t('reglages.sous')}
          lignes={[
            { cle: 'statut', libelle: t('reglages.statut'), valeur: t(`statut.${f.statut}`) },
            { cle: 'sanctions', libelle: t('reglages.sanctions'), valeur: sanction.texte(f.sanction) },
          ]}
        />
      </Grille>
    </>
  )
}

/** Consultant › Publications : la liste de ses publications (recherche, lectures, date, statut, suppression). */
export function PublicationsConsultant({ f }: { f: FicheConsultantDonnees }) {
  const { t } = useTranslation('admin-utilisateurs')
  const [aSupprimer, setASupprimer] = useState<Publication | null>(null)
  const [aVoir, setAVoir] = useState<Publication | null>(null)
  const lectures = useLectures()
  const { t: tm } = useTranslation('admin-moderation')
  const [envoi, setEnvoi] = useState(false)
  const supprimer = async () => {
    if (!aSupprimer) return
    setEnvoi(true)
    try {
      await data.remove('publications', aSupprimer.id)
      toast.success(t('consultant.publications.supprimee'))
      setASupprimer(null)
    } catch (e) {
      console.error(e)
      toast.error(t('erreurAction'))
    }
    setEnvoi(false)
  }
  const colonnes: Colonne<Publication>[] = [
    {
      id: 'publication',
      entete: t('consultant.publications.colonnes.publication'),
      largeur: 'minmax(0, 2.4fr)',
      cellule: (p) => (
        <span className="flex min-w-0 flex-col gap-0.5">
          <b className="text-ui [overflow-wrap:anywhere]">{titreDe(p)}</b>
          {p.sujets.length > 0 && <span className="text-xs font-medium text-muted-foreground">{p.sujets.map(f.nomSujet).join(' · ')}</span>}
        </span>
      ),
    },
    { id: 'lectures', entete: t('consultant.publications.colonnes.lectures'), largeur: '0.7fr', cellule: (p) => num(nombreDeVues(p, lectures)) },
    { id: 'publiee', entete: t('consultant.publications.colonnes.publiee'), largeur: '0.8fr', cellule: (p) => date(p.publieeLe) },
    {
      id: 'statut',
      entete: t('consultant.publications.colonnes.statut'),
      largeur: '0.8fr',
      cellule: (p) => <Badge variant={p.statut === 'publiee' ? 'green' : 'gray'}>{t(`consultant.publications.statut.${p.statut}`)}</Badge>,
    },
  ]
  return (
    <>
      <TableauDonnees
        label={t('consultant.publications.titre', { nom: f.x.nom })}
        donnees={f.publications}
        colonnes={colonnes}
        getId={(p) => p.id}
        recherche={{ placeholder: t('consultant.publications.recherche'), texte: (p) => `${p.titre ?? ''} ${p.texte} ${p.sujets.map(f.nomSujet).join(' ')}` }}
        actions={(p) => (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t('actions.plus', { nom: titreDe(p) })}>
                <MoreHorizontal className="size-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setAVoir(p)}>{tm('actions.voirPublication')}</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={() => setASupprimer(p)}>
                <Trash2 /> {t('consultant.publications.supprimer')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        largeurActions="60px"
        vide={{ titre: t('consultant.publications.vide'), texte: t('filtres.videTexteRecherche') }}
        unite={t('consultant.publications.unite')}
      />
      <ApercuContenu ouverte={aVoir !== null} onOpenChange={(o) => !o && setAVoir(null)} titre={tm('apercu.publication')} qui={aVoir ? `${f.x.nom} · ${date(aVoir.publieeLe)}` : ''} pleinePage="publication">
        {aVoir && <ApercuDuContenu cible={{ table: 'publications', id: aVoir.id }} />}
      </ApercuContenu>
      <AlertDialog open={aSupprimer !== null} onOpenChange={(o) => !o && setASupprimer(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-extrabold">{t('consultant.publications.confirmerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('consultant.publications.confirmerTexte', { titre: aSupprimer ? titreDe(aSupprimer) : '' })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
            <Button variant="destructive-solid" loading={envoi} onClick={() => void supprimer()}>
              {t('consultant.publications.supprimer')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
