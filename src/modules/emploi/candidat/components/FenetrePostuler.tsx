import { useTranslation } from 'react-i18next'
import { useNavigate } from '@tanstack/react-router'
import { BadgeCheck } from 'lucide-react'
import type { OffreResumee } from '@/data/hooks'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import type { ProfilPro } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

/**
 * « Postuler » sans profil professionnel vérifié (demande du 2026-12-28 : « on
 * ne peut plus postuler sans avoir fait vérifier son profil ») : la fenêtre dit
 * où en est le profil (à préparer, en cours de validation, non validé avec le
 * motif) et mène au dossier. Avec un profil vérifié, « Postuler » ouvre la page
 * « Postuler à cette offre » (`Postuler`).
 */
export function FenetrePostuler({ offre: o, profil, ouverte, onFermer }: { offre: OffreResumee; profil?: ProfilPro; ouverte: boolean; onFermer: () => void }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'postuler.requis' })
  const navigate = useNavigate()
  // Le dossier : son suivi une fois envoyé, sinon l'étape à faire.
  const allerAuProfil = () => {
    onFermer()
    void navigate({ href: profil?.statut === 'En attente' ? ROUTES.profilPro('soumis') : ROUTES.profilPro() })
  }
  const cas = !profil?.metiers.length ? 'vide' : profil.statut === 'En attente' ? 'attente' : profil.statut === 'Refusé' ? 'refuse' : 'brouillon'
  const titre = cas === 'attente' ? t('titreAttente') : cas === 'refuse' ? t('titreRefuse') : t('titreVide')
  const texte =
    cas === 'vide'
      ? t('texteVide')
      : cas === 'attente'
        ? t('texteAttente', { date: profil?.le ? formaterDate(profil.le, 'moyenne') : '' })
        : cas === 'refuse'
          ? t('texteRefuse', { motif: profil?.motifRefus ?? '' })
          : t('texteBrouillon')
  return (
    <Fenetre
      ouverte={ouverte}
      onFermer={onFermer}
      titre={titre}
      sousTitre={t('sous', { offre: o.titre })}
      pied={
        <>
          <Button variant="outline" onClick={onFermer}>
            {t('fermer')}
          </Button>
          <Button onClick={allerAuProfil}>{cas === 'attente' ? t('voir') : t('completer')}</Button>
        </>
      }
    >
      <Encadre ton="info" icone={BadgeCheck}>
        <b className="block">{t('plusTitre')}</b>
        {t('plusTexte')}
      </Encadre>
      <p className="text-sm text-foreground-soft">{texte}</p>
    </Fenetre>
  )
}
