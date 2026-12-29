import { useEffect, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { FileText } from 'lucide-react'
import { parseISO } from 'date-fns'
import { data, useCollection } from '@/data'
import { useCandidatureVerifiee, useProfilPro } from '@/data/hooks'
import { BadgeCandidature, BadgeVerifie } from '@/shared/blocs/BadgesEmploi'
import { BoutonCvYibolo } from '@/shared/blocs/CvYibolo'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Conversation } from '@/shared/blocs/Salle'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { notifier } from '@/shared/utils/notifications'
import { Button } from '@/shared/shadcn/button'
import type { Candidature, Offre, DecisionCandidature } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { formaterDate } from '@/shared/utils/dates'
import { correspondance, postesRecherches, profilVerifie } from '@/shared/utils/emploi'
import { tailleFichier } from '@/shared/utils/fichiers'
import { ROUTES } from '@/shared/utils/routes'
import { etatCandidature } from '@/shared/utils/entretiens'
import { ActionsCandidature } from '@/modules/emploi/espace-entreprise/components/ActionsCandidature'
import { BoutonVoirFichier } from '@/shared/blocs/ApercuFichier'

/** Une ligne du dossier : intitulé à gauche, valeur à droite. */
function Info({ nom, children }: { nom: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 border-t border-border py-2.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-meta font-semibold text-muted-foreground">{nom}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  )
}

/**
 * Le dossier d'un candidat (canevas « Voir le dossier ») : statut et mention
 * « Profil vérifié », lien vers son profil professionnel, l'offre, la date,
 * son profil et sa correspondance avec l'offre, sa ville, son contact (celui
 * de son compte), son message et ses pièces, puis Refuser / Retenir. Les
 * documents des diplômes ne sont jamais montrés (seulement à YIBOLO).
 */
export function FenetreDossier({ candidature, offre, onFermer, onDecider }: { candidature: Candidature | null; offre?: Offre; onFermer: () => void; onDecider: (c: Candidature, statut: DecisionCandidature) => void }) {
  const { t } = useTranslation('entreprise', { keyPrefix: 'candidatures' })
  const { t: tc } = useTranslation()
  const compte = useCollection('comptes').find((c) => c.id === candidature?.compteId)
  const fichiers = useCollection('fichiers')
  const entretiens = useCollection('entretiens')
  const profil = useProfilPro(candidature?.compteId)
  const verifiee = useCandidatureVerifiee()
  const c = candidature
  const email = compte?.identifiant.includes('@') ? compte.identifiant : ''
  const telephone = compte ? [compte.telephone, compte.whatsapp ? t('dossier.whatsapp') : ''].filter(Boolean).join(' · ') : ''
  const corr = offre && profil ? correspondance(offre, profil) : undefined
  const { account } = useSession()
  // L'entreprise ouvre le dossier : l'étape « Dossier consulté » du suivi du candidat (une seule fois).
  useEffect(() => {
    if (c && !c.vueLe) void data.update('candidatures', c.id, { vueLe: new Date().toISOString() })
  }, [c])
  // Sa réponse dans la conversation : le candidat est prévenu, s'il n'a pas coupé les notifications de cette candidature.
  const prevenir = async () => {
    if (c?.compteId && c.notifications !== false)
      await notifier(c.compteId, { type: 'message', titre: t('dossier.notifTitre'), texte: t('dossier.notifTexte', { entreprise: account?.name ?? '', offre: offre?.titre ?? '' }), vers: ROUTES.candidature(c.id, 'messages') })
  }
  const coche = (ok: boolean, libelle: string) => `${ok ? '✓' : '✗'} ${libelle}`
  return (
    <Fenetre
      ouverte={!!c}
      onFermer={onFermer}
      titre={c ? t('dossier.titre', { nom: c.nom }) : ''}
      pied={
        c && (
          <>
            <Button variant="outline" onClick={onFermer}>
              {t('dossier.fermer')}
            </Button>
            {/* Les actions que permet l'état de la candidature (les mêmes que dans la liste et l'entretien). */}
            <ActionsCandidature c={c} onDecider={onDecider} onRefuser={(x) => onDecider(x, 'refusee')} />
          </>
        )
      }
    >
      {c && (
        <>
          <div className="-mt-3 flex flex-wrap items-center gap-2">
            <BadgeCandidature etat={etatCandidature(c, entretiens)} />
            {verifiee(c) && <BadgeVerifie long />}
            {profil && profilVerifie(profil) && profil.visibilite.profil && c.compteId && (
              <Lien to={ROUTES.entreprise.talent(c.compteId)} className="text-sm font-bold">
                {t('dossier.voirProfil')}
              </Lien>
            )}
          </div>
          <dl>
            <Info nom={t('dossier.offre')}>{offre?.titre ?? '—'}</Info>
            {c.reference && <Info nom={t('dossier.reference')}>{c.reference}</Info>}
            <Info nom={t('dossier.recue')}>{formaterDate(parseISO(c.le), 'dateHeure')}</Info>
            {profil?.metiers.length ? (
              <Info nom={t('dossier.profil')}>
                {[postesRecherches(profil), profil.niveau && tc(`emploi.niveaux.${profil.niveau}`), profil.experience && tc(`emploi.experiences.${profil.experience}`), profilVerifie(profil) && t('dossier.valide')].filter(Boolean).join(' · ')}
              </Info>
            ) : (
              c.profil && <Info nom={t('dossier.profil')}>{c.profil}</Info>
            )}
            {corr && (
              <Info nom={t('dossier.correspondance')}>
                {[
                  coche(corr.ville, t('dossier.ville')),
                  corr.competences.total > 0 && t('dossier.competences', { n: corr.competences.trouvees, total: corr.competences.total }) + (corr.competences.manquantes.length ? ` (${t('dossier.manquant', { liste: corr.competences.manquantes.join(', ') })})` : ''),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Info>
            )}
            {profil && (profil.outils?.length ?? 0) > 0 && <Info nom={t('dossier.outils')}>{profil.outils!.join(', ')}</Info>}
            {profil && profil.diplomes.length > 0 && <Info nom={t('dossier.diplomes')}>{profil.diplomes.map((d) => `${d.intitule} (${d.etablissement}, ${d.annee})`).join(' · ')}</Info>}
            {c.ville && <Info nom={t('dossier.ville')}>{c.ville}</Info>}
            {telephone && <Info nom={t('dossier.telephone')}>{telephone}</Info>}
            {email && <Info nom={t('dossier.email')}>{email}</Info>}
            {/* Le CV YIBOLO, tiré du profil professionnel vérifié du candidat. */}
            {c.cvYibolo && compte && profil && (
              <Info nom={t('dossier.cv')}>
                <BoutonCvYibolo compte={compte} profil={profil} libelle={t('dossier.voirCv')} taille="sm" />
              </Info>
            )}
            {c.lettre && (
              <Info nom={t('dossier.lettre')}>
                <span className="whitespace-pre-line">{c.lettre}</span>
              </Info>
            )}
            {c.message && <Info nom={t('dossier.message')}>{c.message}</Info>}
            <Info nom={t('dossier.pieces')}>
              {/* Une candidature à un apprentissage peut arriver sans pièce (CV facultatif). */}
              {c.pieces.filter((p) => p.fichierId || !c.cvYibolo).length === 0 && <span className="text-muted-foreground">{t('dossier.aucunePiece')}</span>}
              <ul className="flex flex-col gap-1.5 empty:hidden">
                {c.pieces.filter((p) => p.fichierId || !c.cvYibolo).map((p) => {
                  const f = fichiers.find((x) => x.id === p.fichierId)
                  return (
                    <li key={p.nom} className="flex items-center gap-2">
                      <FileText className="size-4 shrink-0 text-primary" aria-hidden />
                      {f ? (
                        <BoutonVoirFichier fichier={f} variant="link" className="h-auto p-0 text-left font-semibold whitespace-normal">
                          {f.nom} · {tailleFichier(f.taille)} · {t('dossier.ouvrir')}
                        </BoutonVoirFichier>
                      ) : (
                        <span>
                          {p.nom} <span className="text-muted-foreground">({t('dossier.nonJointe')})</span>
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </Info>
          </dl>
          {/* La conversation de la candidature (« Contacter l'entreprise » chez le candidat), gardée dans YIBOLO. */}
          {account && c.compteId && (
            <section className="flex flex-col gap-2 border-t border-border pt-3">
              <b className="text-sm text-foreground">{t('dossier.messages')}</b>
              <Conversation fil={{ candidatureId: c.id }} ouvert moi={account} nomMoi={account.name} onEnvoye={prevenir} messagerie={{}} />
            </section>
          )}
        </>
      )}
    </Fenetre>
  )
}
