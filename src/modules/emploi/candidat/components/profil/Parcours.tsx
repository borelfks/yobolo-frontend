import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { BadgeCheck, BriefcaseBusiness, FileText, GraduationCap, X } from 'lucide-react'
import { useCollection } from '@/data'
import { useLanguesEmploi } from '@/data/hooks'
import { enregistrerProfil, manquesProfil } from '@/modules/emploi/candidat/candidatProfil'
import { BoutonJoindre } from '@/modules/emploi/candidat/components/BoutonJoindre'
import { FenetreDiplome } from '@/modules/emploi/candidat/components/profil/FenetreDiplome'
import { FenetreExperience } from '@/modules/emploi/candidat/components/profil/FenetreExperience'
import { Champ, ListeDeroulante, PiedFormulaire } from '@/shared/blocs/Formulaire'
import { Pastille, Rangee } from '@/shared/blocs/Rangees'
import { Button } from '@/shared/shadcn/button'
import { Input } from '@/shared/shadcn/input'
import type { DiplomePro, ExperienceDemandee, ExperiencePro, NiveauEtudes, NiveauLangue, ProfilPro } from '@/shared/types'
import { formaterDate } from '@/shared/utils/dates'
import { EXPERIENCES, NIVEAUX_ETUDES, NIVEAUX_LANGUE } from '@/shared/utils/emploi'
import { joindreFichier, tailleFichier, telecharger, TAILLE_MAX_DOCUMENT } from '@/shared/utils/fichiers'

/** Un titre de partie du formulaire, et sa phrase d'appoint. */
function Titre({ titre, texte }: { titre: string; texte?: string }) {
  return (
    <>
      <h2 className="text-lg font-bold">{titre}</h2>
      {texte && <p className="-mt-2 text-sm text-muted-foreground">{texte}</p>}
    </>
  )
}

/**
 * Onglet « 2. Parcours, diplômes et CV » du profil professionnel : niveau
 * d'études et diplômes / certifications (avec leur document), années
 * d'expérience et expériences, compétences et langues, CV. Chaque ajout est
 * enregistré tout de suite ; le bouton du bas enregistre le niveau et
 * l'expérience, et envoie le profil à YIBOLO tant qu'il n'est pas vérifié.
 */
export function Parcours({ compteId, profil }: { compteId: string; profil: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'profil' })
  const { t: tc } = useTranslation()
  const fichiers = useCollection('fichiers')
  const languesProposees = useLanguesEmploi()
  const [niveau, setNiveau] = useState<NiveauEtudes | ''>(profil.niveau ?? '')
  const [experience, setExperience] = useState<ExperienceDemandee | ''>(profil.experience ?? '')
  const [diplome, setDiplome] = useState<DiplomePro | 'nouveau' | null>(null)
  const [poste, setPoste] = useState<ExperiencePro | 'nouveau' | null>(null)
  const [competence, setCompetence] = useState('')
  const [langue, setLangue] = useState('')
  const [niveauLangue, setNiveauLangue] = useState('')
  const [envoi, setEnvoi] = useState(false)

  /** Enregistre un changement tout de suite (un profil validé repart en vérification si besoin). */
  const changer = async (changements: Partial<ProfilPro>) => {
    const { revalide } = await enregistrerProfil(compteId, profil, changements)
    if (revalide) toast.info(t('revalider'))
  }
  const voir = (fichierId?: string) => {
    const f = fichiers.find((x) => x.id === fichierId)
    if (f) telecharger(f.dataUrl, f.nom)
  }
  const ajouterCompetence = async () => {
    const c = competence.trim()
    if (!c) return
    if (profil.competences.some((x) => x.toLowerCase() === c.toLowerCase())) return void toast.error(t('erreurs.competenceDeja'))
    await changer({ competences: [...profil.competences, c] })
    setCompetence('')
  }
  const ajouterLangue = async () => {
    const n = NIVEAUX_LANGUE.find((x) => x === niveauLangue)
    if (!langue || !n) return void toast.error(t('erreurs.langue'))
    if (profil.langues.some((l) => l.langue === langue)) return void toast.error(t('erreurs.langueDeja'))
    await changer({ langues: [...profil.langues, { langue, niveau: n as NiveauLangue }] })
    setLangue('')
    setNiveauLangue('')
  }
  const choisirCv = async (f: File) => {
    if (f.size > TAILLE_MAX_DOCUMENT) return void toast.error(t('erreurs.tropLourd'))
    const joint = await joindreFichier(f)
    await changer({ cvFichierId: joint.id, cvNom: joint.nom })
    toast.success(t('enregistre'))
  }

  const aEnvoyer = profil.statut === undefined || profil.statut === 'Refusé'
  // Déjà envoyé : « Enregistrer » reste gris tant que le niveau et l'expérience n'ont pas changé.
  const modifie = aEnvoyer || niveau !== (profil.niveau ?? '') || experience !== (profil.experience ?? '')
  const terminer = async () => {
    const suite = { ...profil, niveau: niveau || undefined, experience: experience || undefined }
    const manques = manquesProfil(suite)
    if (aEnvoyer && manques.length) return void toast.error(t('manque', { liste: manques.map((m) => t(`manques.${m}`)).join(', ') }))
    setEnvoi(true)
    try {
      const { revalide } = await enregistrerProfil(compteId, profil, { niveau: niveau || undefined, experience: experience || undefined }, { envoyer: aEnvoyer })
      if (aEnvoyer) toast.success(t('envoye'), { description: t('envoyeTexte') })
      else toast.success(t('enregistre'), revalide ? { description: t('revalider') } : undefined)
    } catch (e) {
      console.error(e)
      toast.error(tc('errors.save'))
    } finally {
      setEnvoi(false)
    }
  }

  const periode = (x: ExperiencePro) => t('parcours.periode', { debut: formaterDate(`${x.debut}-01`, 'moisAnnee'), fin: x.fin ? formaterDate(`${x.fin}-01`, 'moisAnnee') : t('parcours.aujourdhui') })
  const cv = fichiers.find((f) => f.id === profil.cvFichierId)

  return (
    <div className="flex flex-col gap-3.5">
      <Titre titre={t('parcours.formation')} />
      <Champ id="pp-niveau" label={t('parcours.niveau')} aide={t('parcours.niveauAide')}>
        <ListeDeroulante id="pp-niveau" valeur={niveau} onChange={(v) => setNiveau(NIVEAUX_ETUDES.find((n) => n === v) ?? '')} placeholder={t('parcours.niveauChoisir')} options={NIVEAUX_ETUDES.map((n) => ({ value: n, label: tc(`emploi.niveaux.${n}`) }))} />
      </Champ>
      <p className="text-sm text-muted-foreground">{t('parcours.diplomesTexte')}</p>
      <div>
        {profil.diplomes.length === 0 && <p className="text-sm text-muted-foreground">{t('parcours.aucunDiplome')}</p>}
        {profil.diplomes.map((d) => (
          <Rangee
            key={d.id}
            debut={<Pastille icone={d.type === 'diplome' ? GraduationCap : BadgeCheck} ton="bleu" carree />}
            titre={d.intitule}
            detail={[t('ligneDiplome', { type: tc(`emploi.typesDiplome.${d.type}`), etablissement: d.etablissement, annee: d.annee }), d.fichierNom].filter(Boolean).join(' · ')}
            fin={
              <span className="flex gap-2">
                {d.fichierId && (
                  <Button variant="outline" size="sm" onClick={() => voir(d.fichierId)}>
                    {t('parcours.voir')}
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setDiplome(d)}>
                  {t('parcours.modifier')}
                </Button>
              </span>
            }
          />
        ))}
      </div>
      <Button variant="outline" className="self-start" onClick={() => setDiplome('nouveau')}>
        {t('parcours.ajouterDiplome')}
      </Button>

      <div className="h-px bg-border" />
      <Titre titre={t('parcours.experience')} />
      <Champ id="pp-annees" label={t('parcours.annees')} aide={t('parcours.anneesAide')}>
        <ListeDeroulante id="pp-annees" valeur={experience} onChange={(v) => setExperience(EXPERIENCES.find((x) => x === v) ?? '')} placeholder={t('parcours.anneesChoisir')} options={EXPERIENCES.map((x) => ({ value: x, label: tc(`emploi.experiences.${x}`) }))} />
      </Champ>
      <div>
        {profil.experiences.length === 0 && <p className="text-sm text-muted-foreground">{t('parcours.aucuneExperience')}</p>}
        {profil.experiences.map((x) => (
          <Rangee
            key={x.id}
            className="items-start"
            debut={<Pastille icone={BriefcaseBusiness} ton="bleu" carree />}
            titre={`${x.poste} · ${x.entreprise}`}
            detail={
              <>
                {[x.contrat && tc(`emploi.contrats.${x.contrat}`), periode(x), x.ville].filter(Boolean).join(' · ')}
                {x.description && <span className="mt-1 block text-sm font-normal text-foreground">{x.description}</span>}
              </>
            }
            fin={
              <Button variant="outline" size="sm" onClick={() => setPoste(x)}>
                {t('parcours.modifier')}
              </Button>
            }
          />
        ))}
      </div>
      <Button variant="outline" className="self-start" onClick={() => setPoste('nouveau')}>
        {t('parcours.ajouterExperience')}
      </Button>

      <div className="h-px bg-border" />
      <Titre titre={t('parcours.competencesLangues')} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('parcours.competences')}</legend>
        <div className="flex flex-wrap gap-2">
          {profil.competences.map((c) => (
            <Button key={c} variant="outline" size="sm" aria-label={t('parcours.retirerCompetence', { nom: c })} onClick={() => void changer({ competences: profil.competences.filter((x) => x !== c) })}>
              {c}
              <X aria-hidden />
            </Button>
          ))}
        </div>
        <form
          className="mt-2 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void ajouterCompetence()
          }}
        >
          <Input value={competence} onChange={(e) => setCompetence(e.target.value)} aria-label={t('parcours.competenceExemple')} placeholder={t('parcours.competenceExemple')} className="min-w-0 flex-1" />
          <Button type="submit" variant="outline">
            {t('parcours.ajouter')}
          </Button>
        </form>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-bold">{t('parcours.langues')}</legend>
        {profil.langues.map((l) => (
          <div key={l.langue} className="flex items-center gap-2.5 rounded-sm border border-border px-3 py-2">
            <b className="text-sm">{l.langue}</b>
            <span className="text-sm text-muted-foreground">· {tc(`emploi.niveauxLangue.${l.niveau}`)}</span>
            <Button variant="ghost" size="sm" className="ml-auto" onClick={() => void changer({ langues: profil.langues.filter((x) => x.langue !== l.langue) })}>
              {t('parcours.retirer')}
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-3">
          <Champ id="pp-langue" label={t('parcours.ajouterLangue')} className="flex-[1_1_220px]">
            <ListeDeroulante id="pp-langue" valeur={langue} onChange={setLangue} placeholder={t('parcours.choisirLangue')} options={languesProposees.filter((l) => !profil.langues.some((x) => x.langue === l)).map((l) => ({ value: l, label: l }))} />
          </Champ>
          <Champ id="pp-niveau-langue" label={t('parcours.niveauLangue')} className="flex-[1_1_220px]">
            <ListeDeroulante id="pp-niveau-langue" valeur={niveauLangue} onChange={setNiveauLangue} placeholder={t('parcours.choisirNiveau')} options={NIVEAUX_LANGUE.map((n) => ({ value: n, label: tc(`emploi.niveauxLangue.${n}`) }))} />
          </Champ>
          <Button variant="outline" onClick={() => void ajouterLangue()}>
            {t('parcours.ajouter')}
          </Button>
        </div>
      </fieldset>

      <div className="h-px bg-border" />
      <Titre titre={t('parcours.cv')} texte={t('parcours.cvTexte')} />
      <Rangee
        debut={<Pastille icone={FileText} ton="bleu" carree />}
        titre={profil.cvNom ?? t('parcours.cv')}
        detail={cv ? t('parcours.cvInfos', { taille: tailleFichier(cv.taille) }) : t('parcours.cvAide')}
        fin={
          <span className="flex gap-2">
            {cv && (
              <Button variant="outline" size="sm" onClick={() => voir(cv.id)}>
                {t('parcours.voir')}
              </Button>
            )}
            <BoutonJoindre libelle={cv ? t('parcours.remplacer') : t('parcours.joindre')} onFichier={(f) => void choisirCv(f)} />
          </span>
        }
      />
      <PiedFormulaire>
        <Button loading={envoi} disabled={!modifie} onClick={() => void terminer()}>
          {profil.statut === 'Refusé' ? t('parcours.renvoyer') : aEnvoyer ? t('parcours.envoyer') : t('parcours.enregistrer')}
        </Button>
      </PiedFormulaire>

      {diplome && (
        <FenetreDiplome
          ouverte
          diplome={diplome === 'nouveau' ? undefined : diplome}
          onFermer={() => setDiplome(null)}
          onEnregistrer={(d) => changer({ diplomes: profil.diplomes.some((x) => x.id === d.id) ? profil.diplomes.map((x) => (x.id === d.id ? d : x)) : [...profil.diplomes, d] })}
          onRetirer={(id) => changer({ diplomes: profil.diplomes.filter((x) => x.id !== id) })}
        />
      )}
      {poste && (
        <FenetreExperience
          ouverte
          experience={poste === 'nouveau' ? undefined : poste}
          onFermer={() => setPoste(null)}
          onEnregistrer={(x) => changer({ experiences: profil.experiences.some((y) => y.id === x.id) ? profil.experiences.map((y) => (y.id === x.id ? x : y)) : [x, ...profil.experiences] })}
          onRetirer={(id) => changer({ experiences: profil.experiences.filter((x) => x.id !== id) })}
        />
      )}
    </div>
  )
}
