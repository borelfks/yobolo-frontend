import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, type CollectionName } from '@/data'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import type { EntreeJournal } from '@/shared/types'
import { heureActuelle, type Duree, type Motif, type TypeCompte } from '../utilisateursRegles'

/** Le compte visé par une action : son type, son identifiant, son nom (et un nom court pour les titres). */
export type CibleCompte = { type: TypeCompte; id: string; nom: string; nomCourt?: string }

const TABLES: Record<TypeCompte, Extract<CollectionName, 'comptes' | 'etablissements' | 'experts'>> = {
  personne: 'comptes',
  ecole: 'etablissements',
  'auto-ecole': 'etablissements',
  consultant: 'experts',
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

  const journaliser = (action: string, objet: string, ton: EntreeJournal['ton']) =>
    data.create('journal', { quand: fr('journal.quand', { heure: heureActuelle() }), qui: moi?.nom ?? '', action, objet, ton }, 'j')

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
        await journaliser(fr('journal.suspension'), `${cible.nom} · ${fr(`duree.${choix.duree}`)} · ${fr(`motifs.${choix.motif}`).toLowerCase()}`, 'red')
        toast.success(t('suspension.faite', { nom: cible.nom }))
      }),

    reactiver: (cible: CibleCompte) =>
      essayer(async () => {
        await data.remove('statutsComptes', cible.id)
        await journaliser(fr('journal.reactivation'), cible.nom, 'green')
        toast.success(t('reactivation.faite', { nom: cible.nom }))
      }),

    supprimer: (cible: CibleCompte) =>
      essayer(async () => {
        await data.remove(TABLES[cible.type], cible.id)
        await data.remove('statutsComptes', cible.id)
        await journaliser(fr('journal.suppression'), cible.nom, 'red')
        toast.success(t('suppression.faite', { nom: cible.nom }))
      }),
  }
}
