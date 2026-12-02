import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useCollection } from '@/modules/admin/donnees'
import { useAdministrateur } from '@/modules/admin/auth/hooks/useAdministrateur'
import { EntetePage, FilAriane } from '@/shared/blocs/EntetePage'
import { MessagePage } from '@/shared/blocs/Etats'
import { ElementFil } from '@/shared/blocs/liensPage'
import { Initiales } from '@/shared/blocs/Rangees'
import { TableauDonnees, type Colonne } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Administrateur } from '@/modules/admin/types'
import { initials } from '@/shared/utils/format'
import { FenetreAjout } from '../components/FenetreAjout'
import { MenuMembre } from '../components/MenuMembre'

/** Statuts des données → clé de traduction et couleur du badge. */
const STATUTS = {
  Actif: { cle: 'actif', ton: 'green' },
  'Invitation envoyée': { cle: 'invitation', ton: 'amber' },
  Désactivé: { cle: 'desactive', ton: 'gray' },
  Suspendu: { cle: 'suspendu', ton: 'red' },
} as const
const statutConnu = (s: string): s is keyof typeof STATUTS => s in STATUTS

/** 12. Équipe (réservée au super administrateur) : les membres, leur rôle et leur statut ; 12.2 Ajouter un administrateur. */
export function Equipe() {
  const { t } = useTranslation('admin-equipe')
  const moi = useAdministrateur()
  const membres = useCollection('administrateurs')
  const [ajout, setAjout] = useState(false)
  if (!moi?.estSuper) return <MessagePage type="acces" />

  const colonnes: Colonne<Administrateur>[] = [
    {
      id: 'membre',
      entete: t('colonnes.membre'),
      largeur: 'minmax(0, 1.5fr)',
      cellule: (m) => (
        <>
          <Initiales texte={initials(m.nom)} taille="moyenne" />
          <b className="min-w-0 text-ui">{m.nom}</b>
          {m.id === moi.id && <Badge variant="blue">{t('vous')}</Badge>}
        </>
      ),
    },
    { id: 'role', entete: t('colonnes.role'), largeur: '1.1fr', cellule: (m) => <span className="text-foreground-soft">{t(`roles.${m.role}`)}</span> },
    { id: 'contact', entete: t('colonnes.contact'), largeur: '1.4fr', cellule: (m) => <span className="min-w-0 truncate text-foreground-soft">{m.email}</span> },
    {
      id: 'statut',
      entete: t('colonnes.statut'),
      largeur: '1fr',
      cellule: (m) => (statutConnu(m.statut) ? <Badge variant={STATUTS[m.statut].ton}>{t(`statuts.${STATUTS[m.statut].cle}`)}</Badge> : <Badge variant="gray">{m.statut}</Badge>),
    },
    { id: 'connexion', entete: t('colonnes.connexion'), largeur: '1fr', cellule: (m) => <span className="text-foreground-soft">{m.derniereConnexion}</span> },
  ]

  return (
    <>
      <EntetePage
        fil={
          <FilAriane>
            <ElementFil to="/admin" activeOptions={{ exact: true }}>
              {t('administration')}
            </ElementFil>
            <ElementFil to="/admin/equipe" activeOptions={{ exact: true }}>
              {t('titre')}
            </ElementFil>
          </FilAriane>
        }
        titre={t('titre')}
        sousTitre={t('sousTitre')}
      />
      <TableauDonnees
        label={t('liste')}
        donnees={membres}
        colonnes={colonnes}
        tuiles={
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="text-lg font-extrabold">{t('membres', { count: membres.length })}</h2>
            <Button className="w-full md:w-auto" onClick={() => setAjout(true)}>
              <Plus aria-hidden />
              {t('ajouter')}
            </Button>
          </div>
        }
        conseil={
          <>
            <b>{t('conseil.titre')}</b>
            <span>{t('conseil.texte')}</span>
          </>
        }
        actions={(m) => (m.id === moi.id ? null : <MenuMembre membre={m} auteur={moi.nom} />)}
        largeurActions="48px"
        vide={{ titre: t('vide') }}
        unite={t('unite', { count: membres.length })}
        getId={(m) => m.id}
      />
      <FenetreAjout ouverte={ajout} onOpenChange={setAjout} membres={membres} auteur={moi.nom} />
    </>
  )
}
