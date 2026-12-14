import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { data } from '@/data'
import { useDecoupage } from '@/data/hooks'
import { CarteAuth } from '@/app/layouts/AuthLayout'
import { ETAPES_ESPACE, PAR_TYPE, type EtapeEspace, type TypeEtablissement } from '@/modules/compte/auth/authInscription'
import { ChoixGenreEspace, NavigationEtapes } from '@/modules/compte/auth/components/ChoixInscription'
import { DocumentsEcole } from '@/modules/compte/auth/components/DocumentsEcole'
import { DocumentsEntreprise } from '@/modules/compte/auth/components/DocumentsEntreprise'
import { InfosConsultant, type InfosConsultantSaisies } from '@/modules/compte/auth/components/InfosConsultant'
import { InfosOrganisation, type InfosOrganisationSaisies } from '@/modules/compte/auth/components/InfosOrganisation'
import { JustificatifsConsultant } from '@/modules/compte/auth/components/JustificatifsConsultant'
import { TitreAuth } from '@/modules/compte/auth/components/TitreAuth'
import { accueilEspace, genresLibres, type GenreEspace } from '@/modules/compte/auth/espaces'
import { useSession } from '@/modules/compte/auth/hooks/useSession'
import { creerConsultant, creerEntreprise, creerEtablissement } from '@/modules/compte/auth/inscriptionOrganisation'
import { BarreEtapes } from '@/shared/blocs/Formulaire'
import type { Compte, TailleEntreprise } from '@/shared/types'
import { villeDuLieu } from '@/shared/utils/geographie'
import { formaterNumero } from '@/shared/utils/telephone'
import { ROUTES } from '@/shared/utils/routes'

/** Les champs d'un espace, tels que le compte de l'espace les garde (sans l'identifiant, donné à l'enregistrement). */
type ChampsEspace = Omit<Compte, 'id'>

/**
 * « Créer un espace » (décision du 2026-12-14, comme « Créer une entreprise »
 * de yibolo-client) : la personne connectée devient consultant, crée une
 * école ou une entreprise. Espace → Infos (→ Activité) → Documents ; pas de
 * code ni de mot de passe : on y entre par son compte. L'espace est enregistré
 * à la fin, avec sa propriétaire, et la personne y passe aussitôt. Un espace
 * de chaque type par personne, comme yibolo-client.
 */
export function CreerEspace() {
  const { t } = useTranslation('auth')
  const { account, personne, espaces, suspendus, changerEspace } = useSession()
  const navigate = useNavigate()
  const router = useRouter()
  const { arrondissements } = useDecoupage()
  const { type } = useParams({ strict: false }) as { type?: string }
  // Un espace de chaque type par personne, comme yibolo-client (un espace suspendu compte).
  const genres = genresLibres(personne, [...espaces, ...suspendus])
  const demande = genres.find((g) => g === type)
  const [genre, setGenre] = useState<GenreEspace>(demande ?? genres[0] ?? 'ecole')
  const [etape, setEtape] = useState<EtapeEspace>(demande ? 'infos' : 'genre')
  const [typeEtab, setTypeEtab] = useState<TypeEtablissement>('ipes')
  // La saisie de « Infos », gardée pour revenir des documents, et les champs de l'espace qui en viennent.
  const [saisie, setSaisie] = useState<Partial<InfosOrganisationSaisies>>({ responsable: personne?.name ?? '' })
  const [champs, setChamps] = useState<ChampsEspace | null>(null)
  const [envoi, setEnvoi] = useState(false)
  // L'espace créé : on l'ouvre quand la session l'a pris pour espace actif (la base se relit un instant après l'écriture).
  const [cree, setCree] = useState<Compte | null>(null)
  useEffect(() => {
    if (cree && account?.id === cree.id) void navigate({ href: accueilEspace(cree), replace: true })
  }, [cree, account?.id, navigate])
  const etapes = ETAPES_ESPACE[genre]
  const rang = etapes.indexOf(etape)
  const consultant = genre === 'consultant'
  const entreprise = genre === 'entreprise'
  if (!personne) return null
  // Plus rien à créer (un espace de chaque type) : retour à l'accueil.
  if (genres.length === 0 && !cree && !envoi) return <Navigate to={ROUTES.accueil} replace />

  const commun = (v: InfosOrganisationSaisies | InfosConsultantSaisies) => ({
    identifiant: v.email.trim(),
    telephone: formaterNumero(v.telephone),
    avatar: '',
    statut: 'Validé' as const,
    // Le numéro de l'espace n'a pas de code à confirmer : la personne a confirmé le sien.
    telephoneVerifie: true,
    proprietaireId: personne.id,
    whatsapp: v.whatsapp,
    adresse: v.adresse,
    region: v.region,
    departement: v.departement,
    arrondissement: v.arrondissement,
    ville: villeDuLieu(v, arrondissements),
    quartier: v.quartier.trim(),
  })

  /** École ou entreprise, « Infos » : les champs de l'espace sont prêts, on passe aux documents. */
  const infosOrganisation = (v: InfosOrganisationSaisies) => {
    setSaisie(v)
    const regles = PAR_TYPE[typeEtab]
    setChamps({
      ...commun(v),
      ...(entreprise
        ? { role: 'entreprise' as const, subtitle: 'Entreprise', home: accueilEspace({ role: 'entreprise' }), domaines: v.domaines, taille: v.taille as TailleEntreprise }
        : { role: regles.role, subtitle: 'Administrateur', home: accueilEspace({ role: regles.role }), typeEtablissement: regles.type }),
      name: v.nom.trim(),
      sigle: v.sigle,
      responsable: v.responsable,
      fonction: v.fonction,
    })
    setEtape('verification')
  }

  /** Consultant, « Activité » : un consultant est une personne ; son espace porte son nom. */
  const infosConsultant = (v: InfosConsultantSaisies) => {
    setChamps({
      ...commun(v),
      role: 'consultant',
      subtitle: 'Consultant',
      home: accueilEspace({ role: 'consultant' }),
      name: `${v.prenom.trim()} ${v.nom.trim()}`,
      prenom: v.prenom.trim(),
      nom: v.nom.trim(),
      civilite: v.civilite || undefined,
      nationalite: v.nationalite,
      avatar: personne.avatar,
      titre: v.titre.trim(),
      domaines: v.domaines,
      experience: v.experience,
      prestations: v.prestations,
      modes: v.modes,
      langues: v.langues,
      apropos: v.apropos.trim(),
    })
    setEtape('verification')
  }

  /** « Créer mon espace » : l'espace et son organisation sont enregistrés, puis la personne y entre. */
  const terminer = async (creer: (espace: Compte) => Promise<Compte>, message: (c: Compte) => string) => {
    if (!champs) return
    setEnvoi(true)
    try {
      const espace = await data.create('comptes', champs, 'compte')
      const rattache = await creer(espace)
      await changerEspace(rattache.id)
      toast.success(message(rattache))
      setCree(rattache)
    } catch {
      toast.error(t('inscription.errors.saveFailed'))
      setEnvoi(false)
    }
  }

  const textes =
    etape === 'verification'
      ? consultant
        ? { titre: t('inscription.consultant.justificatifsTitre'), texte: t('inscription.consultant.justificatifsTexte') }
        : { titre: entreprise ? t('inscription.entreprise.documentsTitre') : t('inscription.verification.title', { profile: t(`inscription.types.${typeEtab}.nom`) }), texte: t('inscription.verification.text') }
      : { titre: t(`inscription.titres.${etape}.titre`), texte: t(`inscription.titres.${etape}.texte`) }

  return (
    <div className="flex flex-col items-center">
      <CarteAuth largeur="large" section>
        <BarreEtapes nombre={etapes.length} courante={rang} noms={etapes.map((e) => (consultant && e === 'verification' ? t('inscription.consultant.etapeJustificatifs') : t(`inscription.steps.${e}`)))} />
        <TitreAuth taille="inscription" titre={textes.titre} texte={textes.texte} />

        {etape === 'genre' && (
          <>
            <ChoixGenreEspace genres={genres} valeur={genre} onChange={setGenre} />
            <NavigationEtapes onRetour={() => router.history.back()} suivant={t('inscription.continue')} onSuivant={() => setEtape('infos')} />
          </>
        )}

        {/* Revenu des justificatifs, le formulaire repart de ce qui a été saisi. */}
        {consultant && (etape === 'infos' || etape === 'activite') && <InfosConsultant partie={etape} onPartie={setEtape} personne={champs ? { ...personne, ...champs } : personne} onValider={infosConsultant} />}

        {!consultant && etape === 'infos' && <InfosOrganisation entreprise={entreprise} typeEtab={typeEtab} onTypeEtab={setTypeEtab} valeurs={saisie} onRetour={() => setEtape('genre')} onValider={infosOrganisation} />}

        {etape === 'verification' &&
          (consultant ? (
            <JustificatifsConsultant envoi={envoi} onRetour={() => setEtape('activite')} onValider={(j) => void terminer((b) => creerConsultant(b, j), () => t('inscription.consultant.cree'))} />
          ) : entreprise ? (
            <DocumentsEntreprise envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEntreprise(b, d), () => t('inscription.entreprise.creee'))} />
          ) : (
            <DocumentsEcole typeEtab={typeEtab} envoi={envoi} onRetour={() => setEtape('infos')} onValider={(d) => void terminer((b) => creerEtablissement(b, d), (c) => t('inscription.ecoleCreee', { nom: c.name }))} />
          ))}
      </CarteAuth>
    </div>
  )
}
