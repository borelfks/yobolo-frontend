import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, type CollectionName } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { type Duree, type Motif, type TypeCompte } from '@/modules/admin/utilisateurs/utilisateursRegles'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { notifier } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'

/** Le compte visé par une action : son type, son identifiant, son nom (et un nom court pour les titres). */
export type CibleCompte = { type: TypeCompte; id: string; nom: string; nomCourt?: string }

const TABLES: Record<TypeCompte, Extract<CollectionName, 'comptes' | 'etablissements' | 'experts' | 'entreprises'>> = {
  personne: 'comptes',
  ecole: 'etablissements',
  'auto-ecole': 'etablissements',
  consultant: 'experts',
  entreprise: 'entreprises',
}

/**
 * Suspendre, réactiver et supprimer un compte, pour de vrai : le statut est
 * enregistré (la ligne de `statutsComptes`, qui garde motif, durée, date et
 * auteur ; la connexion du site la lit), l'action est notée au journal de l'équipe,
 * puis un message éphémère le confirme.
 */
export function useActionsCompte() {
  const { t } = useTranslation('admin-utilisateurs')
  const moi = useAdministrateur()
  // Le journal est une donnée : il s'écrit en français, comme le reste des données.
  const fr = i18next.getFixedT('fr', 'admin-utilisateurs')


  /**
   * Un espace (école, entreprise, consultant) suspendu ou rouvert : la personne
   * qui le possède est prévenue (il reste grisé dans « Mes espaces »). Une
   * personne suspendue ne se connecte plus : rien à lui écrire.
   */
  const prevenirLeProprietaire = async (cible: CibleCompte, suspendu: boolean) => {
    if (cible.type === 'personne') return
    const espaces = (await data.list('comptes')).filter((c) => (cible.type === 'entreprise' ? c.entrepriseId : cible.type === 'consultant' ? c.consultantId : c.ecoleId) === cible.id)
    const f = i18next.getFixedT('fr', 'common', suspendu ? 'notifications.suspension' : 'notifications.reactivation')
    for (const e of espaces) if (e.proprietaireId) await notifier(e.proprietaireId, { type: 'info', titre: f('titre'), texte: f('texte', { nom: cible.nom }), vers: ROUTES.notifications })
  }

  const essayer = async (faire: () => Promise<void>) => {
    try {
      await faire()
      return true
    } catch (erreur) {
      console.error(erreur)
      toast.error(t('erreurAction'))
      return false
    }
  }

  return {
    suspendre: (cible: CibleCompte, choix: { motif: Motif; duree: Duree }) =>
      essayer(async () => {
        await data.put('statutsComptes', { id: cible.id, statut: 'Suspendu', motif: choix.motif, duree: choix.duree, le: new Date().toISOString(), par: moi?.nom })
        await prevenirLeProprietaire(cible, true)
        await ajouterAuJournal({ qui: moi?.nom ?? '', action: fr('journal.suspension'), objet: `${cible.nom} · ${fr(`duree.${choix.duree}`)} · ${fr(`motifs.${choix.motif}`).toLowerCase()}`, ton: 'red' })
        toast.success(t('suspension.faite', { nom: cible.nom }))
      }),

    reactiver: (cible: CibleCompte) =>
      essayer(async () => {
        await data.remove('statutsComptes', cible.id)
        await prevenirLeProprietaire(cible, false)
        await ajouterAuJournal({ qui: moi?.nom ?? '', action: fr('journal.reactivation'), objet: cible.nom, ton: 'green' })
        toast.success(t('reactivation.faite', { nom: cible.nom }))
      }),

    supprimer: (cible: CibleCompte) =>
      essayer(async () => {
        await data.remove(TABLES[cible.type], cible.id)
        await data.remove('statutsComptes', cible.id)
        // Une entreprise supprimée emporte ses offres, ses candidatures et ses comptes.
        if (cible.type === 'entreprise') {
          for (const o of (await data.list('offres')).filter((x) => x.entrepriseId === cible.id)) await data.remove('offres', o.id)
          for (const c of (await data.list('candidatures')).filter((x) => x.entrepriseId === cible.id)) await data.remove('candidatures', c.id)
          for (const c of (await data.list('comptes')).filter((x) => x.entrepriseId === cible.id)) await data.remove('comptes', c.id)
        }
        await ajouterAuJournal({ qui: moi?.nom ?? '', action: fr('journal.suppression'), objet: cible.nom, ton: 'red' })
        toast.success(t('suppression.faite', { nom: cible.nom }))
      }),
  }
}
