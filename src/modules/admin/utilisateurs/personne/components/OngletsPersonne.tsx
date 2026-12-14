import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ecrireStatut } from '@/modules/admin/moderation/moderationEcritures'
import { cibleDeCle } from '@/modules/admin/moderation/moderationRegles'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { num } from '@/shared/utils/format'
import { CarteHistorique, SectionInfos, type LigneInfo } from '@/modules/admin/utilisateurs/components/Blocs'
import { RangeeContenu } from '@/modules/admin/utilisateurs/components/RangeeContenu'
import { useMoment } from '@/modules/admin/utilisateurs/hooks/useMoment'
import { useSanction } from '@/modules/admin/utilisateurs/hooks/useSanction'
import { useTypeContenu } from '@/modules/admin/utilisateurs/hooks/useTypeContenu'
import type { FichePersonneDonnees } from '@/modules/admin/utilisateurs/personne/hooks/useFichePersonne'
import { formaterDate } from '@/shared/utils/dates'
import { useCollection } from '@/data'
import { useComptes } from '@/data/hooks'
import { estEspace, genreEspace, organisationDe } from '@/modules/compte/auth/espaces'

const dateLongue = (d: string) => formaterDate(d, 'abregee')

/** Garde les lignes dont la valeur est connue. */
const connues = (lignes: (Omit<LigneInfo, 'valeur'> & { valeur?: string })[]) => lignes.flatMap((l) => (l.valeur ? [{ ...l, valeur: l.valeur }] : []))

/** Personne › Informations : chiffres, puis ce qu'elle a saisi à l'inscription et l'état du compte. */
export function InfosPersonne({ f }: { f: FichePersonneDonnees }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'personne' })
  const { t: tu } = useTranslation('admin-utilisateurs')
  const quand = useMoment()
  const sanction = useSanction()
  const { personne: p, compte: c } = f
  const [prenomDeduit, ...reste] = p.nom.split(' ')
  const nr = t('nonRenseigne')
  const ecoles = f.avis.filter((a) => a.surEcole).length
  const aTraiter = f.signalements.filter((s) => s.statut === 'a-traiter').length
  // Ses espaces (décision du 2026-12-14) : ceux qu'elle a créés, puis ceux où une école ou une entreprise l'a invitée.
  const comptes = useComptes()
  const invitations = useCollection('utilisateurs')
  const espaces = [
    ...comptes.filter((x) => estEspace(x) && x.proprietaireId === c?.id).map((x) => ({ x, role: '' })),
    ...invitations.flatMap((u) => {
      const x = u.compteId === c?.id ? comptes.find((e) => estEspace(e) && organisationDe(e) === u.etablissementId) : undefined
      return x ? [{ x, role: u.role }] : []
    }),
  ]

  return (
    <>
      <CarteSection label={t('chiffres.aria')}>
        <Grille colonnes="quatre" className="md:grid-cols-3">
          <TuileChiffre nom={t('chiffres.avis')} valeur={num(f.avis.length)} detail={f.avis.length ? t('chiffres.detailAvis', { ecoles, auto: f.avis.length - ecoles }) : undefined} />
          <TuileChiffre nom={t('chiffres.commentaires')} valeur={num(f.commentaires.length)} detail={t('chiffres.detailCommentaires')} />
          <TuileChiffre nom={t('chiffres.signalements')} valeur={num(f.signalements.length)} detail={f.signalements.length ? t('chiffres.detailSignalements', { count: aTraiter }) : undefined} />
        </Grille>
      </CarteSection>
      <Grille colonnes="deux" className="items-start">
        <SectionInfos
          titre={t('vous.titre')}
          sous={t('vous.sous', { date: dateLongue(p.inscritLe) })}
          lignes={connues([
            { cle: 'prenom', libelle: t('vous.prenom'), valeur: c?.prenom ?? prenomDeduit },
            { cle: 'nom', libelle: t('vous.nom'), valeur: c?.nom ?? reste.join(' ') },
            { cle: 'civilite', libelle: t('vous.civilite'), valeur: c?.civilite ? tu(`civilites.${c.civilite}`) : nr },
            { cle: 'nationalite', libelle: t('vous.nationalite'), valeur: c?.nationalite ?? nr },
            { cle: 'region', libelle: t('vous.region'), valeur: f.region ?? nr },
            { cle: 'departement', libelle: t('vous.departement'), valeur: f.departement ?? nr },
            { cle: 'arrondissement', libelle: t('vous.arrondissement'), valeur: f.arrondissement ?? nr },
            { cle: 'ville', libelle: t('vous.ville'), valeur: c?.ville ?? p.ville },
            { cle: 'quartier', libelle: t('vous.quartier'), valeur: c?.quartier ?? nr },
          ])}
        />
        <SectionInfos
          titre={t('acces.titre')}
          sous={t('acces.sous')}
          lignes={[
            { cle: 'tel', libelle: t('acces.telephone'), valeur: c?.telephoneVerifie === false ? `${p.telephone}\n${t('acces.nonVerifie')}` : `${p.telephone}\n${t('acces.verifie', { date: dateLongue(p.inscritLe) })}` },
            { cle: 'email', libelle: t('acces.email'), valeur: f.compte?.identifiant.includes('@') ? f.compte.identifiant : nr },
            { cle: 'mdp', libelle: t('acces.motDePasse'), valeur: t('acces.motDePasseDefini') },
          ]}
        />
        <SectionInfos
          titre={t('espaces.titre')}
          sous={espaces.length ? t('espaces.sous') : t('espaces.aucun')}
          lignes={espaces.map(({ x, role }) => ({ cle: x.id, libelle: t(`espaces.${genreEspace(x)}`), valeur: `${x.name}
${role ? t('espaces.invitee', { role }) : t('espaces.creee')}` }))}
        />
        <SectionInfos
          titre={t('profil.titre')}
          sous={t('profil.sous')}
          lignes={[
            { cle: 'photo', libelle: t('profil.photo'), valeur: c?.avatar ? t('profil.ajoutee') : t('profil.nonAjoutee') },
            { cle: 'naissance', libelle: t('profil.naissance'), valeur: c?.naissance ? dateLongue(c.naissance) : t('profil.nonRenseignee') },
          ]}
        />
        <SectionInfos
          titre={tu('reglages.titre')}
          sous={tu('reglages.sous')}
          lignes={[
            { cle: 'statut', libelle: tu('reglages.statut'), valeur: tu(`statut.${p.statut}`) },
            { cle: 'connexion', libelle: tu('reglages.connexion'), valeur: quand(p.derniereActivite) },
            { cle: 'sanctions', libelle: tu('reglages.sanctions'), valeur: p.statut === 'Suspendu' ? sanction.texte(f.sanction ?? { id: p.id, statut: 'Suspendu' }) : sanction.texte() },
          ]}
        />
      </Grille>
    </>
  )
}

/** Personne › Activité : ses avis et commentaires, qu'on peut masquer ou rétablir. */
export function ActivitePersonne({ f }: { f: FichePersonneDonnees }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'personne' })
  const { t: tu } = useTranslation('admin-utilisateurs')
  const type = useTypeContenu()
  const moi = useAdministrateur()
  const basculer = async (cle: string, visible: boolean) => {
    try {
      await ecrireStatut(cibleDeCle(cle), visible, '', moi?.nom)
      toast.success(visible ? tu('moderation.masque') : tu('moderation.retabli'))
    } catch (e) {
      console.error(e)
      toast.error(tu('erreurAction'))
    }
  }
  const vide = f.avis.length === 0 && f.commentaires.length === 0

  return (
    <CarteSection id="activite" titre={t('activite.titre')}>
      {vide ? (
        <p className="text-sm text-muted-foreground">{t('activite.vide')}</p>
      ) : (
        <div>
          {f.avis.map((a) => (
            <RangeeContenu
              key={a.id}
              type={type('Avis')}
              titre={t('activite.avisTitre', { texte: a.texte, note: a.note })}
              detail={t('activite.avisDetail', { cible: a.cible, quand: a.quand })}
              statut={a.statut}
              surBascule={() => basculer(a.id, a.statut === 'Visible')}
            />
          ))}
          {f.commentaires.map((c) => (
            <RangeeContenu
              key={c.id}
              type={type('Commentaire')}
              titre={t('activite.commentaireTitre', { texte: c.texte })}
              detail={t('activite.commentaireDetail', { publication: c.publication, quand: c.quand })}
              statut={c.statut}
              surBascule={() => basculer(c.id, c.statut === 'Visible')}
            />
          ))}
        </div>
      )}
    </CarteSection>
  )
}

/** Personne › Historique : sanction en cours, entrées de l'historique, connexion, numéro vérifié, inscription. */
export function HistoriquePersonne({ f }: { f: FichePersonneDonnees }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'personne' })
  const quand = useMoment()
  const sanction = useSanction()
  const { personne: p } = f
  return (
    <CarteHistorique
      evenements={sanction.historique(f.sanction, f.historique, [
        { id: 'connexion', icone: 'cle', titre: t('historique.connexion'), detail: quand(p.derniereActivite) },
        ...(f.compte?.telephoneVerifie === false ? [] : [{ id: 'verifie', icone: 'ok', titre: t('historique.verifie'), detail: dateLongue(p.inscritLe) }]),
        { id: 'inscription', icone: 'user', titre: t('historique.inscription'), detail: dateLongue(p.inscritLe) },
      ])}
    />
  )
}
