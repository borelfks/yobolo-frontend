import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Champ } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/shared/shadcn/dialog'
import { Textarea } from '@/shared/shadcn/textarea'
import type { DemandeAssistance } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { CLES_STATUT, cleSujet, VARIANTES_STATUT } from '@/modules/admin/assistance/assistanceRegles'
import { useActionsAssistance } from '@/modules/admin/assistance/hooks/useActionsAssistance'

/** La réponse de l'équipe : au moins 10 caractères (clé du message d'erreur). */
const schemaReponse = z.object({ texte: z.string().trim().min(10, 'reponseCourte') })

/**
 * Une demande d'assistance en entier : qui (nom, e-mail ou téléphone), sujet,
 * date, statut et message ; puis la réponse de l'équipe si elle existe, et le
 * champ pour répondre tant que la demande n'est pas traitée (elle passe alors
 * dans « Traitées »). « Rouvrir » (traitée → lue) ramène à l'onglet « À
 * traiter », fenêtre ouverte et champ prêt (`onRouverte`).
 */
export function FenetreDemande({ demande: d, ouverte, onOpenChange, onRouverte }: { demande: DemandeAssistance; ouverte: boolean; onOpenChange: (o: boolean) => void; onRouverte: () => void }) {
  const { t } = useTranslation('admin-assistance')
  const actions = useActionsAssistance()
  const { register, handleSubmit, formState, reset, setFocus } = useForm({ resolver: zodResolver(schemaReponse), defaultValues: { texte: '' } })
  const erreur = formState.errors.texte?.message
  const sujet = cleSujet(d.sujet)
  const aRepondre = d.statut !== 'Traitée'
  // Ouvrir une demande nouvelle la marque « Lue » (par l'administrateur connecté).
  // Une seule fois, à l'ouverture de la fenêtre (la demande telle qu'elle était alors).
  const ouverture = useRef({ marquerLue: actions.marquerLue, demande: d, faite: false })
  useEffect(() => {
    // `faite` : l'effet peut être rejoué (mode strict de React en développement) ; la demande n'est marquée qu'une fois.
    if (ouverture.current.faite) return
    ouverture.current.faite = true
    void ouverture.current.marquerLue(ouverture.current.demande)
  }, [])
  // Après « Rouvrir », le champ de réponse apparaît : on y place le curseur.
  const ecrire = useRef(false)
  useEffect(() => {
    if (ecrire.current && aRepondre) {
      ecrire.current = false
      setFocus('texte')
    }
  }, [aRepondre, setFocus])
  const envoyer = handleSubmit(async (v) => {
    if (await actions.repondre(d, v.texte.trim())) {
      reset()
      onOpenChange(false)
    }
  })

  return (
    <Dialog open={ouverte} onOpenChange={onOpenChange}>
      <DialogContent className="gap-3.5 p-5 sm:max-w-[560px]">
        <DialogTitle className="pr-10 text-xl font-extrabold">{t('fenetre.titre')}</DialogTitle>
        <DialogDescription className="font-semibold [overflow-wrap:anywhere] text-foreground">
          {d.nom || t('anonyme')}
          {d.contact && <span className="font-medium text-muted-foreground"> · {d.contact}</span>}
        </DialogDescription>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant={VARIANTES_STATUT[d.statut]}>{d.statut === 'En cours' && d.luePar ? t('statuts.luePar', { nom: d.luePar }) : d.statut === 'Traitée' && d.reponse ? t('statuts.traiteePar', { nom: d.reponse.par }) : t(`statuts.${CLES_STATUT[d.statut]}`)}</Badge>
          {t('fenetre.details', { sujet: sujet ? t(`sujets.${sujet}`) : d.sujet, le: formaterDate(d.envoyeeLe, 'dateHeure') })}
        </p>
        <div className="max-h-[30vh] overflow-y-auto rounded-md bg-background px-3.5 py-3 text-sm whitespace-pre-line [overflow-wrap:anywhere] text-foreground">{d.message}</div>

        {d.reponse && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-meta font-bold text-foreground">{t('fenetre.reponseDe', { par: d.reponse.par, le: formaterDate(d.reponse.le, 'dateHeure') })}</h3>
            <div className="max-h-[30vh] overflow-y-auto rounded-md border border-primary-line bg-primary-wash px-3.5 py-3 text-sm whitespace-pre-line [overflow-wrap:anywhere] text-foreground">{d.reponse.texte}</div>
          </section>
        )}
        {!aRepondre ? (
          <DialogFooter className="flex-row flex-wrap justify-end">
            <Button
              variant="outline"
              onClick={() => {
                // Avant l'enregistrement : la fenêtre peut se redessiner avec le champ avant la fin de l'action.
                ecrire.current = true
                void actions.rouvrir(d).then((ok) => {
                  if (ok) onRouverte()
                  else ecrire.current = false
                })
              }}
            >
              {t('actions.rouvrir')}
            </Button>
            <DialogClose asChild>
              <Button>{t('actions.fermer')}</Button>
            </DialogClose>
          </DialogFooter>
        ) : (
          <form noValidate onSubmit={(e) => void envoyer(e)} className="flex flex-col gap-3.5">
            <Champ id={`reponse-${d.id}`} label={t('fenetre.votreReponse')} aide={d.contact ? t('fenetre.aide', { contact: d.contact }) : undefined} erreur={erreur ? t('erreurs.reponseCourte') : undefined}>
              <Textarea id={`reponse-${d.id}`} placeholder={t('fenetre.exemple')} className="h-[120px]" aria-invalid={!!erreur || undefined} {...register('texte')} />
            </Champ>
            <DialogFooter className="flex-row flex-wrap justify-end">
              <DialogClose asChild>
                <Button variant="outline">{t('actions.annuler')}</Button>
              </DialogClose>
              <Button type="submit" loading={formState.isSubmitting}>
                {t('actions.envoyerReponse')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
