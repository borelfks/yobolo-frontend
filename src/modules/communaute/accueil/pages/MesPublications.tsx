import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Eye, FileText, Heart, Megaphone, MessageCircle, Play, Plus, Search } from 'lucide-react'
import { data, useCollection } from '@/data'
import { extraitDe } from '@/modules/communaute/accueil/accueilFil'
import { FILTRES_PUBLICATIONS, type EtatPublication, type FiltrePublications } from '@/modules/communaute/accueil/accueilPublier'
import { EditeurPublication } from '@/modules/communaute/accueil/components/Publier'
import { useNombreDeCommentaires, useVues } from '@/modules/communaute/accueil/hooks/useCompteursPublication'
import { useJaime } from '@/modules/communaute/accueil/hooks/useJaime'
import { useMaFiche } from '@/modules/communaute/accueil/hooks/useMaFiche'
import { CadreMonCompte } from '@/modules/compte/auth/components/CadreMonCompte'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { CarteCompte, EnTeteCompte, LigneCompte, PucesCompte } from '@/shared/blocs/CadreCompte'
import { EmptyState } from '@/shared/blocs/Etats'
import { ChampTexte, Encadre } from '@/shared/blocs/Formulaire'
import { useParametresRecherche } from '@/shared/hooks/useParametresRecherche'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/shared/shadcn/alert-dialog'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { Expert, Publication } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'
import { texteBrut } from '@/shared/utils/texteEnrichi'
import { mediasDe, vignetteDe } from '@/shared/utils/publications'

/**
 * « Mes publications » d'un consultant (décision du 2026-12-08, inspirée de
 * yibolo-client) : ce qu'il a publié sur l'accueil, ses brouillons et ce que
 * YIBOLO a masqué (avec le motif) ; filtres et recherche ; publier, continuer,
 * modifier, voir, supprimer.
 */
export function MesPublications() {
  const { account } = useSession()
  const { fiche, peutPublier } = useMaFiche()
  if (!account) return <Navigate to={ROUTES.signIn} replace />
  if (!fiche) return <Navigate to={account.home} replace />
  return (
    <CadreMonCompte page="publications">
      <ListePublications fiche={fiche} peutPublier={peutPublier} />
    </CadreMonCompte>
  )
}

function ListePublications({ fiche, peutPublier }: { fiche: Expert; peutPublier: boolean }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'mesPublications' })
  const [parametres] = useParametresRecherche()
  const [recherche, setRecherche] = useState('')
  const [creer, setCreer] = useState(false)
  const moderations = useCollection('moderations')
  const miennes = useCollection('publications')
    .filter((p) => p.auteurType === 'expert' && p.auteurId === fiche.id)
    .toSorted((a, b) => b.publieeLe.localeCompare(a.publieeLe))
  const masque = (p: Publication) => moderations.find((m) => m.id === `publications:${p.id}`)
  const etat = (p: Publication): EtatPublication => (masque(p) ? 'masquee' : p.statut === 'brouillon' ? 'brouillon' : 'enLigne')
  const filtre: FiltrePublications = FILTRES_PUBLICATIONS.find((f) => f === parametres.get('etat')) ?? 'toutes'
  const q = recherche.trim().toLowerCase()
  const affichees = miennes.filter((p) => (filtre === 'toutes' || etat(p) === filtre) && (!q || `${p.titre ?? ''} ${texteBrut(p.texte)}`.toLowerCase().includes(q)))
  const nombre = (f: FiltrePublications) => miennes.filter((p) => f === 'toutes' || etat(p) === f).length

  return (
    <CarteCompte>
      <EnTeteCompte
        titre={t('titre')}
        texte={t('texte')}
        action={
          peutPublier && (
            <Button size="md" onClick={() => setCreer(true)}>
              <Plus aria-hidden /> {t('creer')}
            </Button>
          )
        }
      />
      {!peutPublier ? (
        <EmptyState icone={Megaphone} titre={t('attenteTitre')} texte={t('attenteTexte')} />
      ) : miennes.length === 0 ? (
        <EmptyState
          icone={Megaphone}
          titre={t('videTitre')}
          texte={t('videTexte')}
          action={
            <Button size="sm" onClick={() => setCreer(true)}>
              {t('creer')}
            </Button>
          }
        />
      ) : (
        <>
          <PucesCompte
            titre={t('filtres')}
            puces={FILTRES_PUBLICATIONS.map((f) => ({ cle: f, vers: f === 'toutes' ? ROUTES.mesPublications : `${ROUTES.mesPublications}?etat=${f}`, libelle: t(`etats.${f}`, { count: nombre(f) }), actif: f === filtre }))}
          />
          <label className="relative block">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <ChampTexte value={recherche} onChange={(ev) => setRecherche(ev.target.value)} placeholder={t('rechercher')} aria-label={t('rechercher')} className="pl-10" />
          </label>
          <div>
            {affichees.map((p) => (
              <LignePublication key={p.id} p={p} fiche={fiche} etat={etat(p)} motif={masque(p)?.motif} />
            ))}
            {affichees.length === 0 && <p className="border-t border-border py-6 text-center text-sm text-muted-foreground">{t('aucune')}</p>}
          </div>
        </>
      )}
      {peutPublier && creer && <EditeurPublication fiche={fiche} onFermer={() => setCreer(false)} />}
    </CarteCompte>
  )
}

/** Une publication de l'auteur : vignette, état, titre, date, chiffres ; ses actions selon son état. */
function LignePublication({ p, fiche, etat, motif }: { p: Publication; fiche: Expert; etat: EtatPublication; motif?: string }) {
  const { t } = useTranslation('accueil', { keyPrefix: 'mesPublications' })
  const vues = useVues(p)
  const commentaires = useNombreDeCommentaires(p)
  const { nombre: jaimes } = useJaime(p)
  const [modifier, setModifier] = useState(false)
  const [supprimer, setSupprimer] = useState(false)
  const medias = mediasDe(p)
  const images = medias.filter((m) => m.type === 'image').length
  const video = medias.some((m) => m.type === 'video')
  const document = medias.some((m) => m.type === 'document')
  const vignette = vignetteDe(p)
  const titre = p.titre ?? extraitDe(p).extrait.split('\n')[0]?.slice(0, 90) ?? t('sansTitre')
  const publier = async () => {
    await data.update('publications', p.id, { statut: 'publiee', publieeLe: new Date().toISOString() })
    toast.success(t('publiee'))
  }
  const effacer = async () => {
    await data.remove('publications', p.id)
    setSupprimer(false)
    toast.success(t('supprimee'))
  }
  return (
    <>
      <LigneCompte
        image={
          vignette ? (
            <span className="relative block size-full">
              <img src={vignette} alt="" className="size-full object-cover" />
              {video && <Play aria-hidden className="absolute inset-0 m-auto size-8 fill-card text-card drop-shadow" />}
            </span>
          ) : (
            <span className="grid size-full place-items-center bg-secondary text-muted-foreground">{document ? <FileText className="size-8" aria-hidden /> : <Megaphone className="size-8" aria-hidden />}</span>
          )
        }
        badges={
          <>
            {etat === 'brouillon' && <Badge variant="gray">{t('badges.brouillon')}</Badge>}
            {etat === 'enLigne' && <Badge variant="green">{t('badges.enLigne')}</Badge>}
            {etat === 'masquee' && <Badge variant="red">{t('badges.masquee')}</Badge>}
            {images > 1 && <Badge variant="outline">{t('badges.images', { count: images })}</Badge>}
            {video && <Badge variant="outline">{t('badges.video')}</Badge>}
            {document && <Badge variant="outline">{t('badges.document')}</Badge>}
          </>
        }
        titre={titre}
        sous={etat === 'brouillon' ? t('enregistreLe', { date: formaterDate(p.publieeLe, 'moyenne') }) : [t('publieeLe', { date: formaterDate(p.publieeLe, 'moyenne') }), p.modifieeLe && t('modifiee')].filter(Boolean).join(' · ')}
        details={
          etat === 'brouillon' ? undefined : (
            <span className="flex flex-wrap gap-x-3.5 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3.5" aria-hidden /> {t('chiffres.lectures', { count: vues.nombre })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart className="size-3.5" aria-hidden /> {t('chiffres.jaimes', { count: jaimes })}
              </span>
              <span className="inline-flex items-center gap-1">
                <MessageCircle className="size-3.5" aria-hidden /> {t('chiffres.commentaires', { count: commentaires })}
              </span>
            </span>
          )
        }
        actions={
          <>
            {etat === 'brouillon' ? (
              <>
                <Button size="sm" onClick={() => void publier()}>
                  {t('actions.publier')}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setModifier(true)}>
                  {t('actions.continuer')}
                </Button>
              </>
            ) : (
              <>
                {etat === 'enLigne' && (
                  <Button asChild size="sm" variant="outline">
                    <Lien to={ROUTES.publication(p.id)}>{t('actions.voir')}</Lien>
                  </Button>
                )}
                {etat === 'enLigne' && (
                  <Button size="sm" variant="outline" onClick={() => setModifier(true)}>
                    {t('actions.modifier')}
                  </Button>
                )}
              </>
            )}
            <Button size="sm" variant="link-muted" className="text-destructive-hover" onClick={() => setSupprimer(true)}>
              {t('actions.supprimer')}
            </Button>
          </>
        }
      />
      {etat === 'masquee' && (
        <Encadre ton="erreur" className="-mt-2 mb-4">
          {motif ? t('masqueeMotif', { motif }) : t('masqueeSansMotif')}
        </Encadre>
      )}
      {modifier && <EditeurPublication fiche={fiche} publication={p} onFermer={() => setModifier(false)} />}
      <AlertDialog open={supprimer} onOpenChange={setSupprimer}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-extrabold">{t('confirmerTitre')}</AlertDialogTitle>
            <AlertDialogDescription>{t('confirmerTexte')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('annuler')}</AlertDialogCancel>
            <Button variant="destructive-solid" onClick={() => void effacer()}>
              {t('actions.supprimer')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
