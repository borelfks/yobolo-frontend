import { data } from '@/data'
import type { Compte } from '@/shared/types'
import { enregistrerAccord, NATURES, type AccordSaisi } from '@/shared/utils/accords'
import { lireFichier, tailleFichier } from '@/shared/utils/fichiers'

/*
 * La dernière étape de l'inscription d'une organisation (« Documents ») :
 * l'école ou l'entreprise est enregistrée avec ses pièces, et le compte y est
 * rattaché. Chaque fonction rend le compte rattaché (à connecter).
 */

/** Les documents d'une école : accords de création et d'ouverture, NIU et son certificat. */
export type DocumentsEcoleSaisis = { creation: AccordSaisi[]; ouverture: AccordSaisi[]; niu: string; certificat: File | null }
/** Les documents d'une entreprise : registre du commerce (numéro, date, extrait), NIU et son certificat. */
export type DocumentsEntrepriseSaisis = { rccm: string; dateRccm: string; extrait: File; niu: string; certificat: File }

/** Un fichier joint, enregistré dans la table `fichiers` : son identifiant. */
const joindre = async (f: File) => (await data.create('fichiers', { nom: f.name, type: f.type, taille: f.size, dataUrl: await lireFichier(f) }, 'fichier')).id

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
      domaine: brouillon.domaine ?? '',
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
      statut: 'En attente',
      le: new Date().toISOString(),
    },
    'entreprise',
  )
  return (await data.update('comptes', brouillon.id, { entrepriseId: e.id })) ?? { ...brouillon, entrepriseId: e.id }
}
