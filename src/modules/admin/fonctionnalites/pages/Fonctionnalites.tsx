import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data, useCollection } from '@/modules/admin/donnees'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { Conseil } from '@/modules/admin/equipe/components/Conseil'
import { ajouterAuJournal, dateDuJour } from '@/modules/admin/journal'
import { Grille } from '@/shared/blocs/Cartes'
import { EntetePage, FilAriane } from '@/shared/blocs/EntetePage'
import { ElementFil } from '@/shared/blocs/liensPage'
import { EmptyState } from '@/shared/blocs/Etats'
import type { Fonctionnalite } from '@/modules/admin/types'
import { CarteFonctionnalite, type EtatFonctionnalite } from '../components/CarteFonctionnalite'

/** 11. Fonctionnalités à venir : ouvrir un univers ou un type de compte quand il est prêt (état enregistré, ligne au journal). */
export function Fonctionnalites() {
  const { t, i18n } = useTranslation('admin-fonctionnalites')
  const moi = useAdministrateur()
  const fonctionnalites = useCollection('fonctionnalites')
  const [enCours, setEnCours] = useState<string | null>(null)

  const changer = async (f: Fonctionnalite, etat: EtatFonctionnalite) => {
    if (!moi) return
    // Les données (journal, « dernière modification ») restent en français.
    const fr = i18n.getFixedT('fr', 'admin-fonctionnalites')
    setEnCours(f.id)
    try {
      await data.update('fonctionnalites', f.id, { etat, misAJour: `${dateDuJour()} · ${moi.nom}` })
      await ajouterAuJournal({ qui: moi.nom, action: fr('journal.action'), objet: fr('journal.objet', { nom: f.nom, etat: fr(`etats.${etat}`) }), ton: 'blue' })
      toast.success(t('succes', { nom: f.nom, etat: t(`etats.${etat}`) }))
    } catch (e) {
      console.error(e)
      toast.error(t('erreur'))
    } finally {
      setEnCours(null)
    }
  }

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/fonctionnalites" activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
      />
      <div className="px-4 md:px-0">
        <Conseil titre={t('conseil.titre')}>{t('conseil.texte')}</Conseil>
      </div>
      {fonctionnalites.length === 0 ? (
        <EmptyState titre={t('vide')} />
      ) : (
        <Grille colonnes="deux">
          {fonctionnalites.map((f) => (
            <CarteFonctionnalite key={f.id} fonctionnalite={f} enCours={enCours === f.id} onChange={(etat) => void changer(f, etat)} />
          ))}
        </Grille>
      )}
    </>
  )
}
