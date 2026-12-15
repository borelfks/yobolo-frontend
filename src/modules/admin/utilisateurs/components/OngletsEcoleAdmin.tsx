import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FileText } from 'lucide-react'
import { data, useCollection } from '@/data'
import { useAccords, useUtilisateurs } from '@/data/hooks'
import { useAdministrateur } from '@/modules/admin/equipe/hooks/useAdministrateur'
import { ajouterAuJournal } from '@/modules/admin/journal'
import { ecrireStatut } from '@/modules/admin/moderation/moderationEcritures'
import { cleCible } from '@/modules/admin/moderation/moderationRegles'
import { CarteSection, Grille, TuileChiffre } from '@/shared/blocs/Cartes'
import { Fenetre } from '@/shared/blocs/Fenetre'
import { Champ } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { TableauDonnees } from '@/shared/blocs/TableauDonnees'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import { Textarea } from '@/shared/shadcn/textarea'
import type { AccordEtablissement, Etablissement, PermisCode } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { telecharger } from '@/shared/utils/fichiers'
import { fcfa, num } from '@/shared/utils/format'
import { notifierEcole } from '@/shared/utils/notifications'
import { ROUTES } from '@/shared/utils/routes'
import { Lien } from '@/shared/ui/Lien'
import { saveSession } from '@/shared/utils/storage'

/** Masquer ou rétablir un contenu d'une école (formation, avis) ; l'action est notée au journal de l'équipe. */
function useMasquer() {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const moi = useAdministrateur()
  const masques = new Set(useCollection('moderations').map((m) => m.id))
  return {
    masque: (table: 'formations' | 'avisEtablissements' | 'avisAutoEcoles', id: string) => masques.has(cleCible({ table, id })),
    basculer: async (table: 'formations' | 'avisEtablissements' | 'avisAutoEcoles', id: string, objet: string) => {
      const masquer = !masques.has(cleCible({ table, id }))
      await ecrireStatut({ table, id }, masquer, '', moi?.nom ?? '')
      await ajouterAuJournal({ qui: moi?.nom ?? '', action: masquer ? t('journal.masque') : t('journal.retabli'), objet, ton: masquer ? 'red' : 'green' })
      toast.success(masquer ? t('masqueToast', { nom: objet }) : t('retabli', { nom: objet }))
    },
  }
}

/** Le bouton « Voir » d'une pièce jointe enregistrée (table `fichiers`). */
function VoirFichier({ fichierId }: { fichierId?: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const f = useCollection('fichiers').find((x) => x.id === fichierId)
  if (!f) return <span className="text-xs text-muted-foreground">{t('sansDocument')}</span>
  return (
    <Button variant="outline" size="sm" onClick={() => telecharger(f.dataUrl, f.nom)}>
      {t('voir')}
    </Button>
  )
}

/**
 * École › Documents (planche « AdminEcoleDocuments ») : les accords de
 * création et d'ouverture (à vérifier quand l'école les envoie ou les
 * change), le certificat du NIU, et le badge « Établissement vérifié »,
 * que l'équipe peut retirer ou rendre. Une correction demandée prévient l'école.
 */
export function DocumentsEtablissement({ e }: { e: Pick<Etablissement, 'id' | 'nom' | 'niu' | 'badgeRetire'> }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const moi = useAdministrateur()
  const accords = useAccords(e.id)
  const certificat = useCollection('piecesEtablissement').find((p) => p.etablissementId === e.id && p.cle === 'niu')
  const [correction, setCorrection] = useState<AccordEtablissement | null>(null)
  const [message, setMessage] = useState('')
  const [erreur, setErreur] = useState(false)
  const aVerifier = accords.filter((a) => a.aVerifier).length
  const pieces = accords.length + (certificat ? 1 : 0)
  const noter = (action: string, objet: string, ton: 'green' | 'red' | 'blue') => ajouterAuJournal({ qui: moi?.nom ?? '', action, objet, ton })

  const verifier = async (a: AccordEtablissement) => {
    await data.update('accordsEtablissement', a.id, { aVerifier: false, correction: undefined })
    await noter(t('journal.verifie'), `${t(`natures.${a.nature}`)} · ${e.nom}`, 'green')
    toast.success(t('verifieToast'))
  }
  const demander = async () => {
    if (!correction) return
    if (message.trim().length < 5) return setErreur(true)
    await data.update('accordsEtablissement', correction.id, { correction: message.trim(), correctionLe: new Date().toISOString() })
    await notifierEcole(e.id, { type: 'info', titre: t('notification.titre'), texte: t('notification.texte', { accord: t(`natures.${correction.nature}`), message: message.trim() }), vers: ROUTES.pro.profile('agrement') })
    await noter(t('journal.correction'), `${t(`natures.${correction.nature}`)} · ${e.nom}`, 'blue')
    toast.success(t('correctionToast'))
    setCorrection(null)
    setMessage('')
  }
  const basculerBadge = async () => {
    await data.update('etablissements', e.id, { badgeRetire: !e.badgeRetire })
    await noter(e.badgeRetire ? t('journal.badgeRendu') : t('journal.badgeRetire'), e.nom, e.badgeRetire ? 'green' : 'red')
    toast.success(e.badgeRetire ? t('badgeRenduToast') : t('badgeRetireToast'))
  }

  return (
    <>
      <CarteSection label={t('documents')}>
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('tuiles.pieces')} valeur={num(pieces)} />
          <TuileChiffre nom={t('tuiles.verifiees')} valeur={num(pieces - aVerifier)} />
          <TuileChiffre nom={t('tuiles.aVerifier')} valeur={num(aVerifier)} />
          <TuileChiffre nom={t('tuiles.badge')} valeur={e.badgeRetire ? t('badgeRetire') : t('badgeActif')} />
        </Grille>
      </CarteSection>
      <CarteSection titre={t('accords')}>
        <p className="text-sm text-muted-foreground">{t('accordsAide')}</p>
        <div>
          {accords.length === 0 && <p className="text-sm text-muted-foreground">{t('aucunAccord')}</p>}
          {accords.map((a) => (
            <Rangee
              key={a.id}
              debut={<Pastille icone={FileText} ton="bleu" carree />}
              titre={`${t(`natures.${a.nature}`)} · ${a.autorite}`}
              detail={[
                a.numero,
                t('delivre', { date: formaterDate(a.delivreLe, 'moyenne') }),
                a.expireLe ? t('expire', { date: formaterDate(a.expireLe, 'moyenne') }) : t('sansExpiration'),
                a.nomFichier,
                a.correction && t('correctionDemandee', { message: a.correction }),
              ]
                .filter(Boolean)
                .join(' · ')}
              fin={
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant={a.aVerifier ? 'amber' : 'green'}>{a.aVerifier ? t('aVerifier') : t('verifie')}</Badge>
                  <VoirFichier fichierId={a.fichierId} />
                  {a.aVerifier && (
                    <Button size="sm" onClick={() => void verifier(a)}>
                      {t('marquerVerifie')}
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => setCorrection(a)}>
                    {t('demanderCorrection')}
                  </Button>
                </span>
              }
            />
          ))}
        </div>
      </CarteSection>
      <CarteSection titre={t('niu')}>
        {certificat ? (
          <Rangee debut={<Pastille icone={FileText} ton="bleu" carree />} titre={t('niuTitre', { numero: e.niu ?? '' })} detail={[certificat.nom, certificat.taille].filter(Boolean).join(' · ')} fin={<VoirFichier fichierId={certificat.fichierId} />} />
        ) : (
          <p className="text-sm text-muted-foreground">{t('aucunCertificat')}</p>
        )}
      </CarteSection>
      <CarteSection
        titre={t('badgeTitre')}
        aside={
          <Button variant={e.badgeRetire ? 'default' : 'destructive'} size="sm" onClick={() => void basculerBadge()}>
            {e.badgeRetire ? t('rendreBadge') : t('retirerBadge')}
          </Button>
        }
      >
        <p className="text-sm text-muted-foreground">{t('badgeAide')}</p>
        <Badge variant={e.badgeRetire ? 'gray' : 'green'}>{e.badgeRetire ? t('badgeRetire') : t('badgeActif')}</Badge>
      </CarteSection>
      <Fenetre
        ouverte={!!correction}
        onFermer={() => setCorrection(null)}
        titre={t('correctionTitre')}
        sousTitre={correction ? `${t(`natures.${correction.nature}`)} · ${correction.autorite} · ${e.nom}` : undefined}
        pied={
          <>
            <Button variant="outline" onClick={() => setCorrection(null)}>
              {t('annuler')}
            </Button>
            <Button onClick={() => void demander()}>{t('envoyer')}</Button>
          </>
        }
      >
        <Champ id="correction" label={t('message')} requis erreur={erreur ? t('messageRequis') : undefined} aide={t('correctionAide')}>
          <Textarea
            id="correction"
            rows={4}
            value={message}
            placeholder={t('messageExemple')}
            onChange={(ev) => {
              setMessage(ev.target.value)
              setErreur(false)
            }}
          />
        </Champ>
      </Fenetre>
    </>
  )
}

/** École › Formations : ses formations (publiées dès leur enregistrement), à voir ou à masquer. */
export function FormationsEtablissement({ e, lienFormation }: { e: Pick<Etablissement, 'id'>; lienFormation: (id: string) => string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const formations = useCollection('formations').filter((f) => f.etablissementId === e.id)
  const m = useMasquer()
  const masquees = formations.filter((f) => m.masque('formations', f.id)).length
  return (
    <TableauDonnees
      label={t('formations')}
      donnees={formations}
      getId={(f) => f.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('formations')} valeur={num(formations.length)} detail={t('publiees', { count: formations.length - masquees })} />
          <TuileChiffre nom={t('masquees')} valeur={num(masquees)} />
        </Grille>
      }
      recherche={{ placeholder: t('rechercheFormation'), texte: (f) => `${f.nom} ${f.diplome} ${f.filiere}` }}
      colonnes={[
        { id: 'nom', entete: t('colonnes.formation'), largeur: 'minmax(0, 2fr)', cellule: (f) => <b className="text-ui">{f.nom}</b> },
        { id: 'diplome', entete: t('colonnes.diplome'), largeur: '0.7fr', cellule: (f) => f.diplome },
        { id: 'filiere', entete: t('colonnes.filiere'), largeur: 'minmax(0, 1.2fr)', cellule: (f) => f.domaine ?? f.filiere },
        { id: 'cours', entete: t('colonnes.cours'), largeur: '0.7fr', cellule: (f) => f.mode },
        { id: 'etat', entete: t('colonnes.etat'), largeur: '0.7fr', cellule: (f) => <Badge variant={m.masque('formations', f.id) ? 'gray' : 'green'}>{m.masque('formations', f.id) ? t('masquee') : t('publiee')}</Badge> },
      ]}
      actions={(f) => (
        <>
          <Button asChild variant="secondary" size="sm">
            <Lien to={lienFormation(f.id)} onClick={() => saveSession('retour-admin', window.location.pathname)}>
              {t('voir')}
            </Lien>
          </Button>
          <Button variant="outline" size="sm" onClick={() => void m.basculer('formations', f.id, f.nom)}>
            {m.masque('formations', f.id) ? t('retablir') : t('masquer')}
          </Button>
        </>
      )}
      largeurActions="190px"
      vide={{ titre: t('aucuneFormation') }}
      unite={t('uniteFormations')}
    />
  )
}

/** École (ou auto-école) › Avis : les avis reçus, la réponse de l'école, « Utile », à masquer ou rétablir. */
export function AvisEtablissementAdmin({ id, autoEcole = false }: { id: string; autoEcole?: boolean }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const table = autoEcole ? 'avisAutoEcoles' : 'avisEtablissements'
  const avisEcoles = useCollection('avisEtablissements').filter((a) => a.etablissementId === id)
  const avisAuto = useCollection('avisAutoEcoles').filter((a) => a.autoEcoleId === id)
  // Les deux tables d'avis, vues de la même façon.
  const avis: { id: string; nom: string; texte: string; note: number; reponse?: { texte: string }; utile?: number }[] = autoEcole ? avisAuto : avisEcoles
  const m = useMasquer()
  const note = avis.length ? avis.reduce((s, a) => s + a.note, 0) / avis.length : 0
  return (
    <TableauDonnees
      label={t('avis')}
      donnees={avis}
      getId={(a) => a.id}
      tuiles={
        <Grille colonnes="quatre">
          <TuileChiffre nom={t('note')} valeur={avis.length ? t('sur5', { note: num(Math.round(note * 10) / 10) }) : '—'} detail={t('nbAvis', { count: avis.length })} />
          <TuileChiffre nom={t('reponses')} valeur={num(avis.filter((a) => a.reponse).length)} detail={t('surAvis', { count: avis.length })} />
          <TuileChiffre nom={t('masques')} valeur={num(avis.filter((a) => m.masque(table, a.id)).length)} />
        </Grille>
      }
      colonnes={[
        {
          id: 'avis',
          entete: t('colonnes.avis'),
          largeur: 'minmax(0, 2.2fr)',
          cellule: (a) => (
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm">« {a.texte} »</span>
              <span className="text-meta text-muted-foreground">{a.nom}</span>
            </span>
          ),
        },
        { id: 'note', entete: t('colonnes.note'), largeur: '0.5fr', cellule: (a) => `★ ${a.note}` },
        { id: 'reponse', entete: t('colonnes.reponse'), largeur: 'minmax(0, 1.4fr)', cellule: (a) => <span className="text-sm text-muted-foreground">{a.reponse ? `« ${a.reponse.texte} »` : t('sansReponse')}</span> },
        { id: 'utile', entete: t('colonnes.utile'), largeur: '0.5fr', cellule: (a) => num(a.utile ?? 0) },
        { id: 'statut', entete: t('colonnes.statut'), largeur: '0.7fr', cellule: (a) => <Badge variant={m.masque(table, a.id) ? 'gray' : 'green'}>{m.masque(table, a.id) ? t('masque') : t('visible')}</Badge> },
      ]}
      actions={(a) => (
        <Button variant="outline" size="sm" onClick={() => void m.basculer(table, a.id, t('objetAvis', { nom: a.nom }))}>
          {m.masque(table, a.id) ? t('retablir') : t('masquer')}
        </Button>
      )}
      largeurActions="110px"
      vide={{ titre: t('aucunAvis') }}
      unite={t('uniteAvis')}
    />
  )
}

/** École › Équipe : le compte principal et les personnes invitées dans l'espace pro ; l'équipe YIBOLO peut retirer un accès. */
export function EquipeEtablissement({ e }: { e: Pick<Etablissement, 'id' | 'nom'> }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const moi = useAdministrateur()
  const compte = useCollection('comptes').find((c) => c.ecoleId === e.id)
  const invites = useUtilisateurs(e.id)
  const retirer = async (id: string, nom: string) => {
    await data.remove('utilisateurs', id)
    await ajouterAuJournal({ qui: moi?.nom ?? '', action: t('journal.acces'), objet: `${nom} · ${e.nom}`, ton: 'red' })
    toast.success(t('accesRetire', { nom }))
  }
  return (
    <CarteSection titre={t('equipe')}>
      <p className="text-sm text-muted-foreground">{t('equipeAide')}</p>
      <div>
        {compte && <Rangee titre={t('comptePrincipal', { nom: compte.name })} detail={[compte.identifiant, compte.telephone].filter(Boolean).join(' · ')} fin={<Badge variant="blue">{t('administrateur')}</Badge>} />}
        {invites.map((u) => (
          <Rangee
            key={u.id}
            titre={u.nom}
            detail={[u.role, u.email, u.statut, u.connexion !== '—' ? u.connexion : undefined].filter(Boolean).join(' · ')}
            fin={
              <Button variant="outline" size="sm" className="border-destructive text-destructive-hover" onClick={() => void retirer(u.id, u.nom)}>
                {t('retirerAcces')}
              </Button>
            }
          />
        ))}
      </div>
    </CarteSection>
  )
}

/** Auto-école › Permis : les permis proposés et leur prix (Permis & tarifs de son espace). */
export function PermisAutoEcole({ permis, tarifs }: { permis: PermisCode[]; tarifs: Partial<Record<PermisCode, number>> }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const catalogue = useCollection('permis')
  return (
    <CarteSection titre={t('permis')}>
      <div>
        {permis.length === 0 && <p className="text-sm text-muted-foreground">{t('aucunPermis')}</p>}
        {permis.map((c) => (
          <Rangee key={c} titre={t('permisCode', { code: c, nom: catalogue.find((p) => p.code === c)?.nom ?? '' })} fin={<b className="text-sm">{tarifs[c] ? fcfa(tarifs[c]!) : t('sansPrix')}</b>} />
        ))}
      </div>
    </CarteSection>
  )
}

/** Auto-école › Planning : ses sessions de permis (début, horaires, durée, places). */
export function PlanningAutoEcole({ id }: { id: string }) {
  const { t } = useTranslation('admin-utilisateurs', { keyPrefix: 'ecoleAdmin' })
  const sessions = useCollection('sessions').filter((s) => s.autoEcoleId === id)
  return (
    <CarteSection titre={t('planning')}>
      <div>
        {sessions.length === 0 && <p className="text-sm text-muted-foreground">{t('aucuneSession')}</p>}
        {sessions.map((s) => (
          <Rangee key={s.id} titre={t('session', { code: s.permis, debut: s.debut })} detail={[s.horaires.join(', '), s.duree].filter(Boolean).join(' · ')} fin={<Badge variant="gray">{t('places', { count: s.places })}</Badge>} />
        ))}
      </div>
    </CarteSection>
  )
}
