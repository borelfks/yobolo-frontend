import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ShieldCheck, Star } from 'lucide-react'
import { data } from '@/data'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { Champ, Encadre } from '@/shared/blocs/Formulaire'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/shadcn/dialog'
import { Textarea } from '@/shared/shadcn/textarea'
import { cn } from '@/shared/utils/cn'

/** Libellé de chaque note, de 1 à 5 étoiles. */
const LIBELLES = ['decevant', 'moyen', 'bien', 'tresBien', 'excellent'] as const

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
 * « Donner mon avis », dans une fenêtre, sur la fiche d'un établissement ou
 * d'une auto-école : note globale (obligatoire) et commentaire de 10
 * caractères au moins. L'avis est enregistré : la note et le nombre d'avis,
 * calculés, suivent ; l'établissement est prévenu.
 */
export function ModaleAvis({ genre, id, nom, open, onClose }: { genre: 'etablissement' | 'auto-ecole'; id: string; nom: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation('reviews')
  const { account } = useSession()
  const ae = genre === 'auto-ecole'
  const [note, setNote] = useState(NOTE_DEPART)
  const [texte, setTexte] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreurs, setErreurs] = useState<{ note?: string; texte?: string }>({})

  const fermer = () => {
    setNote(NOTE_DEPART)
    setTexte('')
    setErreurs({})
    onClose()
  }

  const publier = async () => {
    const suite = {
      note: note === 0 ? t('donnerAvis.toasts.note') : undefined,
      texte: texte.trim().length < 10 ? t('donnerAvis.toasts.tropCourt') : undefined,
    }
    setErreurs(suite)
    if (suite.note || suite.texte) return
    setEnvoi(true)
    try {
      // Auteur : le compte connecté, sinon « Visiteur ». Sa date (ISO) s'affiche « à l'instant », « il y a 3 jours »…
      const auteur = { compteId: account?.id, nom: account?.name ?? t('donnerAvis.visiteur'), avatar: account?.avatar ?? '', le: new Date().toISOString(), note, texte: texte.trim() }
      if (ae) {
        await data.create('avisAutoEcoles', { ...auteur, autoEcoleId: id }, 'avis')
      } else {
        await data.create('avisEtablissements', { ...auteur, etablissementId: id, role: 'Étudiant', utile: 0 }, 'avis')
        await data.create('notifications', { etablissementId: id, type: 'avis', titre: t('donnerAvis.notification.titre'), texte: t('donnerAvis.notification.texte', { name: auteur.nom, note }), date: t('donnerAvis.aLInstant'), lu: false }, 'notification')
      }
      toast.success(t('donnerAvis.toasts.merci'))
      fermer()
    } catch {
      toast.error(t('donnerAvis.toasts.echec'))
    } finally {
      setEnvoi(false)
    }
  }

  const libelle = note > 0 ? LIBELLES[note - 1] : undefined
  return (
    <Dialog open={open} onOpenChange={(o) => !o && fermer()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto sm:max-w-[560px]">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl font-extrabold text-foreground">{t('donnerAvis.title')}</DialogTitle>
          <DialogDescription>{nom}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-foreground-soft">{t('donnerAvis.intro')}</p>
        <Champ id="avis-note" label={t('donnerAvis.noteGlobale')} requis erreur={erreurs.note}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <SaisieEtoiles
              grande
              libelle={t('donnerAvis.noteGlobale')}
              valeur={note}
              onChange={(v) => {
                setNote(v)
                setErreurs((x) => ({ ...x, note: undefined }))
              }}
            />
            {libelle && (
              <span className="rounded-sm bg-primary-tint px-2.5 py-1 text-sm text-primary-strong">
                <b>{note}/5</b> – {t(`donnerAvis.notes.${libelle}`)}
              </span>
            )}
          </div>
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
            placeholder={ae ? t('donnerAvis.placeholder.autoEcole') : t('donnerAvis.placeholder.ecole')}
          />
        </Champ>
        <Encadre ton="info" icone={ShieldCheck}>
          {t('donnerAvis.verifie.texte')}
        </Encadre>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={fermer}>
            {t('donnerAvis.annuler')}
          </Button>
          <Button loading={envoi} onClick={() => void publier()}>
            {t('donnerAvis.publier')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
