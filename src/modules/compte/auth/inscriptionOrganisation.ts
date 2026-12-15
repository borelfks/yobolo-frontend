import { data } from '@/data'
import type { Compte, PieceIdentite } from '@/shared/types'
import { enregistrerAccord, NATURES, type AccordSaisi } from '@/shared/utils/accords'
import { joindreFichier, tailleFichier } from '@/shared/utils/fichiers'

/*
 * La dernière étape de l'inscription d'une organisation (« Documents ») :
 * l'école ou l'entreprise est enregistrée avec ses pièces, et le compte y est
 * rattaché. Chaque fonction rend le compte rattaché (à connecter).
 */

/** Les documents d'une école : accords de création et d'ouverture, NIU et son certificat. */
export type DocumentsEcoleSaisis = { creation: AccordSaisi[]; ouverture: AccordSaisi[]; niu: string; certificat: File | null }
/** Les documents d'une entreprise : registre du commerce (numéro, date, extrait), NIU et son certificat. */
export type DocumentsEntrepriseSaisis = { rccm: string; dateRccm: string; extrait: File; niu: string; certificat: File; adresse: File; representant: File }

/** Un diplôme ou une certification saisi à l'inscription d'un consultant, avec son document. */
export type DiplomeSaisi = { intitule: string; organisme: string; annee: string; document: File }
/**
 * Les justificatifs d'un consultant : CV, diplômes / certifications, NIU et son
 * certificat ; la pièce d'identité d'un indépendant, le registre du commerce d'un cabinet.
 */
export type JustificatifsConsultantSaisis = {
  piece: { type: PieceIdentite; numero: string; expiration: string; fichier: File }
  cv: File
  diplomes: DiplomeSaisi[]
  attestation: File | null
  niu: string
  certificat: File
}

/** Un fichier joint, enregistré dans la table `fichiers` : son identifiant. */
const joindre = async (f: File) => (await joindreFichier(f)).id

/** L'école est enregistrée (sans validation) avec ses accords et son certificat du NIU. */
export async function creerEtablissement(brouillon: Compte, documents: DocumentsEcoleSaisis): Promise<Compte> {
  const etablissement = await data.create(
    'etablissements',
    {
      nom: brouillon.name,
      sigle: brouillon.sigle ?? '',
      type: brouillon.typeEtablissement ?? 'IPES',
      region: brouillon.region ?? '',
      departement: brouillon.departement,
      arrondissement: brouillon.arrondissement,
      ville: brouillon.ville ?? '',
      quartier: brouillon.quartier ?? '',
      adresse: brouillon.adresse || undefined,
      note: 0,
      avis: 0,
      image: '/images/maquette/ecoles-hero.jpg',
      filieres: [],
      formations: 0,
      description: '',
      telephone: brouillon.telephone,
      email: brouillon.identifiant,
      rentree: '',
      niu: documents.niu.trim(),
    },
    'etablissement',
  )
  for (const nature of NATURES) for (const accord of documents[nature]) await enregistrerAccord(etablissement.id, nature, accord)
  const c = documents.certificat
  if (c) await data.create('piecesEtablissement', { etablissementId: etablissement.id, cle: 'niu', nom: c.name, taille: tailleFichier(c.size), statut: 'Validé', fichierId: await joindre(c) }, 'piece')
  return (await data.update('comptes', brouillon.id, { ecoleId: etablissement.id })) ?? { ...brouillon, ecoleId: etablissement.id }
}

/** L'entreprise est enregistrée « En attente » de validation par YIBOLO (décision du 2026-12-02), avec ses pièces. */
export async function creerEntreprise(brouillon: Compte, d: DocumentsEntrepriseSaisis): Promise<Compte> {
  const e = await data.create(
    'entreprises',
    {
      nom: brouillon.name,
      sigle: brouillon.sigle || undefined,
      domaines: brouillon.domaines ?? [],
      taille: brouillon.taille ?? '1-10',
      responsable: brouillon.responsable || undefined,
      fonction: brouillon.fonction || undefined,
      telephone: brouillon.telephone,
      whatsapp: brouillon.whatsapp,
      email: brouillon.identifiant,
      region: brouillon.region ?? '',
      departement: brouillon.departement,
      arrondissement: brouillon.arrondissement,
      ville: brouillon.ville ?? '',
      quartier: brouillon.quartier ?? '',
      adresse: brouillon.adresse || undefined,
      rccm: d.rccm,
      dateRccm: d.dateRccm,
      rccmFichierId: await joindre(d.extrait),
      niu: d.niu,
      niuFichierId: await joindre(d.certificat),
      adresseFichierId: await joindre(d.adresse),
      representantFichierId: await joindre(d.representant),
      statut: 'En attente',
      le: new Date().toISOString(),
    },
    'entreprise',
  )
  return (await data.update('comptes', brouillon.id, { entrepriseId: e.id })) ?? { ...brouillon, entrepriseId: e.id }
}

/**
 * Le consultant est enregistré « En attente » de vérification par YIBOLO
 * (décision du 2026-12-07, comme une entreprise), avec ses justificatifs ; il
 * n'est montré sur le site qu'une fois validé.
 */
export async function creerConsultant(brouillon: Compte, j: JustificatifsConsultantSaisis): Promise<Compte> {
  const diplomes = []
  for (const d of j.diplomes) diplomes.push({ intitule: d.intitule, organisme: d.organisme, annee: d.annee, fichierId: await joindre(d.document) })
  const x = await data.create(
    'experts',
    {
      nom: brouillon.name,
      photo: '',
      domaines: brouillon.domaines ?? [],
      ville: brouillon.ville ?? '',
      compteId: brouillon.id,
      statut: 'En attente',
      civilite: brouillon.civilite,
      nationalite: brouillon.nationalite,
      titre: brouillon.titre,
      experience: brouillon.experience,
      prestations: brouillon.prestations,
      modes: brouillon.modes,
      langues: brouillon.langues,
      apropos: brouillon.apropos || undefined,
      telephone: brouillon.telephone,
      whatsapp: brouillon.whatsapp,
      email: brouillon.identifiant,
      region: brouillon.region,
      departement: brouillon.departement,
      arrondissement: brouillon.arrondissement,
      quartier: brouillon.quartier,
      adresse: brouillon.adresse || undefined,
      pieceType: j.piece.type,
      pieceNumero: j.piece.numero,
      pieceExpiration: j.piece.expiration,
      identiteFichierId: await joindre(j.piece.fichier),
      cvFichierId: await joindre(j.cv),
      diplomes,
      attestationFichierId: j.attestation ? await joindre(j.attestation) : undefined,
      niu: j.niu,
      niuFichierId: await joindre(j.certificat),
      le: new Date().toISOString(),
    },
    'consultant',
  )
  return (await data.update('comptes', brouillon.id, { consultantId: x.id })) ?? { ...brouillon, consultantId: x.id }
}
