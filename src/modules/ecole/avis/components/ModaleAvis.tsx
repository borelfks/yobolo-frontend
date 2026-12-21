import { useState } from 'react'
import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Star } from 'lucide-react'
import { data } from '@/data'
import type { ProfilAvis, RendezVous } from '@/shared/types'
import { PROFILS_AVIS } from '@/modules/ecole/avis/avisProfils'
import { RadioGroup, RadioGroupOption } from '@/shared/shadcn/radio-group'
import { notifierEcole } from '@/shared/utils/notifications'
import { donnerAvis } from '@/shared/utils/rendezVous'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Champ } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Textarea } from '@/shared/shadcn/textarea'
import { cn } from '@/shared/utils/cn'

/** Valeurs préremplies de la maquette : 4/5. */
const NOTE_DEPART = 4

/** Cinq étoiles à cliquer (note de 1 à 5). */
function SaisieEtoiles({ valeur, onChange, grande, libelle }: { valeur: number; onChange: (v: number) => void; grande?: boolean; libelle: string }) {
  const { t } = useTranslation('reviews')
  return (
    <span role="group" aria-label={libelle} className="inline-flex">
      {[1, 2, 3, 4, 5].map((i) => (
        <Button key={i} type="button" variant="ghost" size={grande ? 'icon' : 'icon-sm'} aria-label={t('donnerAvis.etoiles', { count: i })} aria-pressed={i <= valeur} onClick={() => onChange(i)} className="hover:bg-transparent">
          <Star className={cn(grande ? 'size-7' : 'size-[18px]', i <= valeur ? 'fill-warning-bright text-warning-bright' : 'fill-track text-track')} aria-hidden />
        </Button>
      ))}
    </span>
  )
}

/**
 * « Donner mon avis », dans une fenêtre, sur la fiche d'un établissement,
 * d'une auto-école ou d'un talent (une entreprise donne son avis sur un
 * talent), ou sur un consultant après un rendez-vous terminé : note globale (obligatoire) et commentaire de 10 caractères au
 * moins. L'avis est enregistré : la note et le nombre d'avis, calculés,
 * suivent ; l'établissement est prévenu.
 */
export function ModaleAvis({ genre, id, nom, open, onClose, entrepriseId, rendezVous }: { genre: 'etablissement' | 'auto-ecole' | 'talent' | 'consultant'; id: string; nom: string; open: boolean; onClose: () => void; /** L'entreprise qui donne son avis sur un talent. */ entrepriseId?: string; /** Le rendez-vous terminé, ou la mission terminée (`mission`), noté (avis sur un consultant). */ rendezVous?: Pick<RendezVous, 'id' | 'expertId' | 'titre'> & { mission?: boolean; inscription?: boolean } }) {
  const { t } = useTranslation('reviews')
  // Les notifications sont écrites en français, comme toutes les données.
  const fr = i18next.getFixedT('fr', 'reviews')
  const { account } = useSession()
  const ae = genre === 'auto-ecole'
  const [note, setNote] = useState(NOTE_DEPART)
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreurs, setErreurs] = useState<{ note?: string; texte?: string; profil?: string }>({})
  // Établissement et auto-école : qui écrit (étudiant, ancien étudiant, entreprise) ; une entreprise est choisie d'avance.
  const profilDepart: ProfilAvis | '' = account?.role === 'entreprise' ? 'entreprise' : ''
  const [profil, setProfil] = useState<ProfilAvis | ''>(profilDepart)

  const fermer = () => {
    setNote(NOTE_DEPART)
    setTexte('')
    setProfil(profilDepart)
    setErreurs({})
    onClose()
  }

  const publier = async () => {
    const suite = {
      note: note === 0 ? t('donnerAvis.toasts.note') : undefined,
      texte: texte.trim().length < 10 ? t('donnerAvis.toasts.tropCourt') : undefined,
      profil: (genre === 'etablissement' || ae) && !profil ? t('donnerAvis.toasts.profil') : undefined,
    }
    setErreurs(suite)
    if (suite.note || suite.texte || suite.profil) return
    setEnvoi(true)
    try {
      // Auteur : le compte connecté, sinon « Visiteur ». Sa date (ISO) s'affiche « à l'instant », « il y a 3 jours »…
      const auteur = { compteId: account?.id, nom: account?.name ?? t('donnerAvis.visiteur'), avatar: account?.avatar ?? '', le: new Date().toISOString(), note, texte: texte.trim() }
      if (genre === 'consultant' && rendezVous) {
        await donnerAvis(rendezVous, { compteId: account?.id ?? '', nom: auteur.nom, avatar: auteur.avatar }, note, texte)
      } else if (genre === 'talent') {
        await data.create('avisTalents', { ...auteur, talentId: id, entrepriseId: entrepriseId ?? '', utile: 0 }, 'avis')
      } else if (ae) {
        await data.create('avisAutoEcoles', { ...auteur, autoEcoleId: id, profil: profil || 'etudiant', utile: 0 }, 'avis')
      } else {
        const qui = profil || 'etudiant'
        await data.create('avisEtablissements', { ...auteur, etablissementId: id, profil: qui, role: fr(`donnerAvis.profils.${qui}`), utile: 0 }, 'avis')
      }
      // L'école ou l'auto-école est prévenue ; la notification ouvre l'onglet Avis de sa fiche, où elle répond.
      if (genre === 'etablissement' || genre === 'auto-ecole') await notifierEcole(id, { type: 'review', titre: fr('donnerAvis.notification.titre'), texte: fr('donnerAvis.notification.texte', { name: auteur.nom, note }), vers: window.location.pathname })
      toast.success(t('donnerAvis.toasts.merci'))
      fermer()
    } catch {
      toast.error(t('donnerAvis.toasts.echec'))
    } finally {
      setEnvoi(false)
    }
  }

  return (
    <Fenetre
      ouverte={open}
      onFermer={fermer}
      titre={t('donnerAvis.title')}
      sousTitre={nom}
      pied={
        <>
          <Button variant="outline" onClick={fermer}>
            {t('donnerAvis.annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void publier()}>
            {t('donnerAvis.publier')}
          </Button>
        </>
      }
    >
      <p className="text-sm text-foreground-soft">{genre === 'talent' ? t('donnerAvis.introTalent') : genre === 'consultant' ? t('donnerAvis.introConsultant') : t('donnerAvis.intro')}</p>
      {(genre === 'etablissement' || ae) && (
        <Champ id="avis-profil" label={t('donnerAvis.profil')} requis erreur={erreurs.profil}>
          <RadioGroup
            id="avis-profil"
            aria-label={t('donnerAvis.profil')}
            value={profil}
            onValueChange={(v) => {
              setProfil(v as ProfilAvis)
              setErreurs((x) => ({ ...x, profil: undefined }))
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            {PROFILS_AVIS.map((p) => (
              <RadioGroupOption key={p} value={p}>
                {t(`donnerAvis.profils.${p}`)}
              </RadioGroupOption>
            ))}
          </RadioGroup>
        </Champ>
      )}
      <Champ id="avis-note" label={t('donnerAvis.noteGlobale')} requis erreur={erreurs.note}>
        <SaisieEtoiles
          grande
          libelle={t('donnerAvis.noteGlobale')}
          valeur={note}
          onChange={(v) => {
            setNote(v)
            setErreurs((x) => ({ ...x, note: undefined }))
          }}
        />
      </Champ>
      <Champ id="avis-commentaire" label={t('donnerAvis.commentaire')} requis erreur={erreurs.texte} aide={t('donnerAvis.compteur', { n: texte.length })}>
        <Textarea
          id="avis-commentaire"
          rows={4}
          maxLength={500}
          value={texte}
          aria-invalid={Boolean(erreurs.texte)}
          onChange={(ev) => {
            setTexte(ev.target.value)
            setErreurs((x) => ({ ...x, texte: undefined }))
          }}
          placeholder={genre === 'talent' ? t('donnerAvis.placeholder.talent') : genre === 'consultant' ? t('donnerAvis.placeholder.consultant') : ae ? t('donnerAvis.placeholder.autoEcole') : t('donnerAvis.placeholder.ecole')}
        />
      </Champ>
    </Fenetre>
  )
}
