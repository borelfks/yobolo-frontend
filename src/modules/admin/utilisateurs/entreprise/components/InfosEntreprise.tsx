import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { parseISO } from 'date-fns'
import { CarteSection, Grille } from '@/shared/blocs/Cartes'
import { Button } from '@/shared/shadcn/button'
import type { Fichier } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { SectionInfos } from '@/modules/admin/utilisateurs/components/Blocs'
import { TuilesChiffres, type Tuile } from '@/modules/admin/utilisateurs/components/OngletsEtablissement'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import type { FicheEntrepriseDonnees } from '@/modules/admin/utilisateurs/entreprise/hooks/useFicheEntreprise'

/** Un document joint à l'inscription : son nom, son détail, et « Voir le document » s'il est joint. */
function Piece({ nom, detail, fichier }: { nom: string; detail: string; fichier?: Fichier }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'entreprises' })
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3">
      <FileText className="size-5 shrink-0 text-primary" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-ui">{nom}</b>
        <span className="text-meta text-muted-foreground">{detail}</span>
      </span>
      {fichier ? (
        <Button asChild variant="secondary" size="sm" className="text-meta">
          <a href={fichier.dataUrl} target="_blank" rel="noreferrer">
            {t('voirDocument')}
          </a>
        </Button>
      ) : (
        <span className="text-meta text-muted-foreground">{t('sansDocument')}</span>
      )}
    </li>
  )
}

/**
 * Entreprise › Informations : chiffres, ce qu'elle a saisi (inscription et
 * profil), ses coordonnées, ses documents (RCCM, NIU) avec les pièces jointes,
 * sa validation par YIBOLO et l'état de son compte.
 */
export function InfosEntreprise({ f, tuiles }: { f: FicheEntrepriseDonnees; tuiles: Tuile[] }) {
  const { t } = useTranslation('admin-utilisateurs')
  const { t: tc } = useTranslation()
  const sanction = useSanction()
  const { e, suivi } = f
  const nr = t('fiche.nonRenseigne')
  const date = (iso: string) => formaterDate(parseISO(iso), 'abregee')
  const fonction = e.fonction ? tc(`emploi.fonctions.${e.fonction}` as 'emploi.fonctions.autre') : nr
  const decision =
    e.statut === 'En attente'
      ? t('entreprise.validation.attente')
      : t(e.statut === 'Validée' ? 'entreprise.validation.validee' : 'entreprise.validation.refusee', { date: e.decideeLe ? date(e.decideeLe) : '—', qui: e.decideePar ?? '—' })

  return (
    <>
      <TuilesChiffres label={t('fiche.chiffres')} tuiles={tuiles} />
      <Grille colonnes="deux" className="items-start">
        <SectionInfos
          titre={t('entreprise.infos.titre')}
          sous={t('entreprise.infos.sous')}
          lignes={[
            { cle: 'nom', libelle: t('entreprise.infos.nom'), valeur: e.nom },
            { cle: 'sigle', libelle: t('entreprise.infos.sigle'), valeur: e.sigle || nr },
            { cle: 'domaine', libelle: t('entreprise.infos.domaine'), valeur: f.domaine ?? nr },
            { cle: 'taille', libelle: t('entreprise.infos.taille'), valeur: tc(`emploi.tailles.${e.taille}`) },
            { cle: 'annee', libelle: t('entreprise.infos.annee'), valeur: e.anneeCreation ?? nr },
            { cle: 'site', libelle: t('entreprise.infos.site'), valeur: e.siteWeb ?? nr },
            { cle: 'description', libelle: t('entreprise.infos.description'), valeur: e.description ?? nr },
            { cle: 'presentation', libelle: t('entreprise.infos.presentation'), valeur: e.presentation ?? nr },
          ]}
        />
        <SectionInfos
          titre={t('entreprise.coordonnees.titre')}
          sous={t('entreprise.coordonnees.sous')}
          lignes={[
            { cle: 'responsable', libelle: t('entreprise.coordonnees.responsable'), valeur: e.responsable ?? nr },
            { cle: 'fonction', libelle: t('entreprise.coordonnees.fonction'), valeur: fonction },
            { cle: 'tel', libelle: t('ecole.infos.telephone'), valeur: e.whatsapp ? t('entreprise.coordonnees.whatsapp', { numero: e.telephone }) : e.telephone },
            { cle: 'autresTel', libelle: t('entreprise.infos.autresTelephones'), valeur: e.autresTelephones?.length ? e.autresTelephones.join(' · ') : nr },
            { cle: 'email', libelle: t('ecole.infos.email'), valeur: e.email },
            { cle: 'region', libelle: t('ecole.infos.region'), valeur: e.region || nr },
            { cle: 'dep', libelle: t('ecole.infos.departement'), valeur: f.departement ?? nr },
            { cle: 'arr', libelle: t('ecole.infos.arrondissement'), valeur: f.arrondissement ?? nr },
            { cle: 'quartier', libelle: t('ecole.infos.quartier'), valeur: e.quartier || nr },
            { cle: 'adresse', libelle: t('ecole.infos.adresse'), valeur: e.adresse ?? nr },
          ]}
        />
        <CarteSection titre={t('entreprise.documents.titre')}>
          <span className="-mt-2 text-meta font-medium text-muted-foreground">{t('entreprise.documents.sous')}</span>
          <ul>
            <Piece nom={t('entreprise.documents.rccm')} detail={t('entreprises.rccmDetail', { numero: e.rccm, date: date(e.dateRccm) })} fichier={f.extrait} />
            <Piece nom={t('entreprise.documents.niu')} detail={e.niu} fichier={f.certificat} />
          </ul>
        </CarteSection>
        <SectionInfos
          titre={t('reglages.titre')}
          sous={t('reglages.sous')}
          lignes={[
            { cle: 'validation', libelle: t('entreprise.validation.titre'), valeur: decision },
            ...(e.statut === 'Refusée' && e.motifRefus ? [{ cle: 'motif', libelle: t('entreprises.motif'), valeur: e.motifRefus }] : []),
            { cle: 'inscrite', libelle: t('entreprise.validation.inscrite'), valeur: date(e.le) },
            { cle: 'statut', libelle: t('reglages.statut'), valeur: t(`statut.${suivi.statut}`) },
            { cle: 'compte', libelle: t('reglages.compte'), valeur: f.comptes.map((c) => c.identifiant).join(' · ') || nr },
            { cle: 'sanctions', libelle: t('reglages.sanctions'), valeur: sanction.texte(suivi.sanction) },
          ]}
        />
      </Grille>
    </>
  )
}
