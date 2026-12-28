import { Trans, useTranslation } from 'react-i18next'
import { Award, BadgeCheck, BriefcaseBusiness, CircleAlert, CircleCheck, FileText, GraduationCap, House, IdCard, Info, MapPin, Target, UserRound } from 'lucide-react'
import { piecesDe } from '@/modules/emploi/candidat/candidatProfil'
import { CarteCompte, EnTeteCompte } from '@/shared/blocs/CadreCompte'
import { Carte, TitreCarte } from '@/shared/blocs/Fiche'
import { BarreEtapes, Encadre } from '@/shared/blocs/Formulaire'
import { Badge } from '@/shared/shadcn/badge'
import { Button } from '@/shared/shadcn/button'
import type { CategorieJustificatif, Compte, ProfilPro } from '@/shared/types'
import { Lien } from '@/shared/ui/Lien'
import { dateRelative } from '@/shared/utils/dates'
import { ROUTES } from '@/shared/utils/routes'

/** « aujourd’hui » → « Aujourd’hui ». */
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const ICONES: Record<CategorieJustificatif, typeof GraduationCap> = { identite: IdCard, diplome: FileText, certificat: Award, experience: BriefcaseBusiness }

/**
 * « Dossier soumis à vérification » (image du client, 2026-12-28) : la
 * transmission et la référence du dossier, son état (en cours de
 * vérification, vérifié, non validé avec le motif), les trois temps de
 * l'examen, le récapitulatif (le candidat, son métier, les documents reçus),
 * puis « Voir mon profil » et « Retour au tableau de bord ». Aucun délai promis.
 */
export function DossierSoumis({ compte, profil }: { compte: Compte; profil: ProfilPro }) {
  const { t } = useTranslation('candidat', { keyPrefix: 'dossier.soumis' })
  const decide = profil.statut === 'Validé' || profil.statut === 'Refusé'
  return (
    <div className="flex flex-col gap-2 lg:gap-4">
      <CarteCompte className="gap-5">
        <EnTeteCompte titre={t('titre')} />
        {profil.statut === 'Refusé' ? (
          <Encadre ton="erreur" icone={CircleAlert}>
            <b className="block">{t('refuse')}</b>
            {profil.motifRefus && t('motif', { motif: profil.motifRefus })}{' '}
            <Lien to={ROUTES.monProfil('justificatifs')} className="font-bold">
              {t('corriger')}
            </Lien>
          </Encadre>
        ) : (
          <div className="flex flex-wrap items-center gap-4 rounded-lg border border-success-soft bg-success-soft px-4 py-4 sm:px-5">
            {profil.statut === 'Validé' ? <BadgeCheck className="size-10 shrink-0 text-success" aria-hidden /> : <CircleCheck className="size-10 shrink-0 fill-success text-white" aria-hidden />}
            <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-1 border-success/30 sm:border-l sm:pl-4">
              <b className="text-base text-success sm:text-lg">{profil.statut === 'Validé' ? t('valide') : t('transmis')}</b>
              {profil.reference && <span className="text-sm text-foreground">{t('reference', { reference: profil.reference })}</span>}
            </span>
            <Badge variant="green" className="bg-success/15">{profil.statut === 'Validé' ? t('etatValide') : t('etatAttente')}</Badge>
          </div>
        )}
        <BarreEtapes
          cercles
          nombre={3}
          courante={decide ? 3 : 1}
          noms={[t('etapes.transmis'), t('etapes.verification'), t('etapes.resultat')]}
          etats={[profil.le ? majuscule(dateRelative(profil.le, { unite: 'day' })) : '', '', decide && profil.decideeLe ? majuscule(dateRelative(profil.decideeLe, { unite: 'day' })) : '']}
        />
      </CarteCompte>
      {!decide && (
        <Encadre ton="info" icone={Info}>
          <Trans t={t} i18nKey="informer" components={{ lien: <Lien to={ROUTES.monProfil('justificatifs')} className="font-bold" /> }} />
        </Encadre>
      )}
      <Carte className="gap-4">
        <TitreCarte className="text-xl font-extrabold">{t('recap')}</TitreCarte>
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-0">
          <div className="flex gap-4 lg:pr-6">
            {profil.photo || compte.avatar ? (
              <img src={profil.photo || compte.avatar} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
            ) : (
              <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                <UserRound className="size-8" aria-hidden />
              </span>
            )}
            <div className="flex min-w-0 flex-col gap-1.5">
              <b className="text-lg leading-snug [overflow-wrap:anywhere] text-foreground">{compte.name}</b>
              {(profil.ville || profil.pays) && (
                <span className="flex items-center gap-1.5 text-sm text-foreground-soft">
                  <MapPin className="size-4 shrink-0" aria-hidden />
                  {[profil.ville, profil.pays].filter(Boolean).join(', ')}
                </span>
              )}
              <span className="mt-1.5 flex items-start gap-1.5 text-sm">
                <BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-foreground-soft" aria-hidden />
                <span className="flex min-w-0 flex-col">
                  <span className="text-muted-foreground">{t('metier')}</span>
                  <b className="[overflow-wrap:anywhere] text-foreground">{profil.metiers.join(', ')}</b>
                </span>
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1 border-border lg:border-l lg:pl-6">
            <b className="text-base text-foreground">{t('documents')}</b>
            {(['identite', 'diplome', 'certificat', 'experience'] as const).map((c) => {
              const pieces = piecesDe(profil, c)
              const Icone = ICONES[c]
              // Le format, pour le diplôme seulement (« Diplôme (PDF) », comme l'image).
              const formats = c === 'diplome' ? [...new Set(pieces.map((p) => p.nom.split('.').at(-1)?.toUpperCase()).filter(Boolean))].join(', ') : ''
              return (
                <div key={c} className="flex items-center gap-3 border-t border-border py-2.5 first-of-type:border-t-0">
                  <Icone className="size-5 shrink-0 text-foreground-soft" aria-hidden />
                  <span className="flex-1 text-sm text-foreground">
                    {t(`recus.${c}`)}
                    {formats && ` (${formats})`}
                  </span>
                  {pieces.length ? <CircleCheck className="size-5 shrink-0 fill-success text-white" aria-label={t('recu', { count: pieces.length })} /> : <span className="text-sm text-muted-foreground">{t('aucun')}</span>}
                </div>
              )
            })}
          </div>
        </div>
      </Carte>
      {!decide && (
        <Encadre ton="info" icone={Target}>
          <b>{t('enAttendant')}</b>
        </Encadre>
      )}
      <div className="flex flex-col gap-2 px-4 sm:flex-row sm:justify-center sm:gap-3 lg:px-0">
        <Button asChild size="lg">
          <Lien to={ROUTES.profil}>
            <UserRound aria-hidden />
            {t('voirProfil')}
          </Lien>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Lien to={ROUTES.monCompte}>
            <House aria-hidden />
            {t('tableau')}
          </Lien>
        </Button>
      </div>
    </div>
  )
}
