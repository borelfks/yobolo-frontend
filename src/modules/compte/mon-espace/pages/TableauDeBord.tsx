import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { endOfMonth, parseISO, startOfMonth, subMonths } from "date-fns";
import {
  Award,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CircleAlert,
  ClipboardList,
  CreditCard,
  FileSignature,
  GraduationCap,
  Handshake,
  IdCard,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useCollection } from "@/data";
import { useNotificationsCompte } from "@/data/hooks";
import { CadreMonCompte } from "@/modules/compte/auth/components/CadreMonCompte";
import {
  GraphiqueCandidatures,
  GraphiqueCompetences,
  GraphiqueFormations,
} from "@/modules/compte/mon-espace/components/GraphiquesTableau";
import { useEtatCandidature } from "@/shared/hooks/useEtatCandidature";
import { filtreDeLEtat } from "@/shared/utils/entretiens";
import { useSession } from "@/modules/compte/auth/hooks/useSession";
import { CartePro, SquelettePro } from "@/shared/blocs/BlocsPro";
import { CarteAFaire, type Tache } from "@/shared/blocs/BlocsTableau";
import { TuileChiffre } from "@/shared/blocs/Cartes";
import { ChargementDonnees } from "@/shared/blocs/ChargementDonnees";
import { LogoEcole } from "@/shared/blocs/Fiche";
import { Pastille, type TonPastille } from "@/shared/blocs/Rangees";
import { Button } from "@/shared/shadcn/button";
import type { Compte, ProfilPro } from "@/shared/types";
import { Lien } from "@/shared/ui/Lien";
import { cn } from "@/shared/utils/cn";
import { formaterDate } from "@/shared/utils/dates";
import { num } from "@/shared/utils/format";
import { etatSession, participeA } from "@/shared/utils/formations";
import { mesConsultationsDe } from "@/shared/utils/rendezVous";
import { occupe } from "@/shared/utils/reservations";
import { ROUTES } from "@/shared/utils/routes";
import { lienGrise } from "@/modules/compte/auth/monCompte";

/**
 * Le tableau de bord d'une personne (première page de « Mon compte »), comme
 * l'image du client (2026-12-29) : « Bonjour » et sa photo, l'état de son
 * dossier de candidat ; quatre chiffres (candidatures actives, compétences
 * validées, formations en cours, prochaine session) ; trois graphiques
 * (compétences validées sur six mois, état des formations, candidatures) ;
 * « À faire » et ses prochains rendez-vous, sessions et entretiens (à la place
 * du « bureau privé », refusé le 2026-12-15) ; « Conseil carrière YIBOLO » ;
 * « Parcourir les offres ». Tout est calculé.
 */
export function TableauDeBord() {
  const { account } = useSession();
  if (!account) return null;
  return (
    <CadreMonCompte page="tableau">
      <ChargementDonnees fallback={<SquelettePro cartes={4} entete={false} />}>
        <Tableau compte={account} />
      </ChargementDonnees>
    </CadreMonCompte>
  );
}

/** Un moment à venir : un rendez-vous, une session de formation, un entretien. */
type Prochain = {
  id: string;
  quand: string;
  titre: string;
  detail: string;
  to: string;
  icone: LucideIcon;
  ton: TonPastille;
};

function Tableau({ compte }: { compte: Compte }) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau" });
  const [maintenant] = useState(() => new Date());
  const rendezVous = useCollection("rendezVous").filter(
    (r) => r.clientCompteId === compte.id,
  );
  const missions = useCollection("missions").filter(
    (m) => m.clientCompteId === compte.id,
  );
  const sessions = useCollection("sessionsFormation");
  const services = useCollection("servicesConsultant");
  // Ses formations : payées ou suivies comme participant.
  const inscriptions = useCollection("inscriptionsFormation").filter((i) =>
    participeA(i, compte.id),
  );
  const avisDonnes = useCollection("avisConsultants").filter(
    (a) => a.compteId === compte.id && a.inscriptionId,
  );
  const candidatures = useCollection("candidatures").filter(
    (c) => c.compteId === compte.id,
  );
  const entretiens = useCollection("entretiens").filter(
    (e) => e.compteId === compte.id,
  );
  const offres = useCollection("offres");
  const entreprises = useCollection("entreprises");
  const experts = useCollection("experts");
  const profil = useCollection("profilsPro").find(
    (p) => p.compteId === compte.id,
  );
  const nonLues = useNotificationsCompte(compte.id).filter((n) => !n.lu).length;
  const etatDe = useEtatCandidature();

  const futur = (iso: string) => parseISO(iso) > maintenant;
  const rdvAVenir = rendezVous.filter((r) => occupe(r) && futur(r.quand));
  const aPayer = rendezVous.filter((r) => r.statut === "aPayer");
  const mesSessions = inscriptions.flatMap((i) => {
    const s = sessions.find((x) => x.id === i.sessionId);
    return s
      ? [{ i, s, service: services.find((x) => x.id === s.serviceId) }]
      : [];
  });
  const sessionsAVenir = mesSessions.filter(({ s }) =>
    ["aVenir", "enCours"].includes(etatSession(s, maintenant)),
  );
  const sessionsSansAvis = mesSessions.filter(
    ({ i, s }) =>
      etatSession(s, maintenant) === "passee" &&
      !avisDonnes.some((a) => a.inscriptionId === i.id),
  );
  const rdvSansAvis = rendezVous.filter(
    (r) => r.statut === "termine" && !r.avisId,
  );
  const enCours = candidatures.filter(
    (c) => c.statut !== "recrutee" && c.statut !== "refusee" && c.statut !== "retiree",
  );
  const aConfirmer = entretiens.filter(
    (e) => e.statut === "propose" && futur(e.quand),
  );
  const propositions = missions.filter((m) => m.statut === "proposee");
  const offreDe = (id: string) => offres.find((o) => o.id === id);
  const entrepriseDe = (id: string) =>
    entreprises.find((e) => e.id === id)?.nom ?? "";

  const taches: Tache[] = [
    ...aConfirmer.map((e) => ({
      id: `entretien-${e.id}`,
      icone: Video,
      ton: "violet" as const,
      titre: t("aFaire.entretien"),
      texte: t("aFaire.entretienTexte", {
        offre: offreDe(e.offreId)?.titre ?? "",
        entreprise: entrepriseDe(e.entrepriseId),
        quand: formaterDate(e.quand, "dateHeure"),
      }),
      action: t("aFaire.voir"),
      to: ROUTES.entretienCandidature(e.id),
      principale: true,
    })),
    ...aPayer.map((r) => ({
      id: `payer-${r.id}`,
      icone: CreditCard,
      ton: "ambre" as const,
      titre: t("aFaire.payer"),
      texte: t("aFaire.payerTexte", {
        titre: r.titre,
        quand: formaterDate(r.quand, "dateHeure"),
      }),
      action: t("aFaire.payerBouton"),
      to: mesConsultationsDe(compte, "rendez-vous", r.id),
      principale: true,
    })),
    ...propositions.map((m) => ({
      id: `mission-${m.id}`,
      icone: FileSignature,
      ton: "bleu" as const,
      titre: t("aFaire.mission"),
      texte: t("aFaire.missionTexte", {
        titre: m.titre,
        consultant: experts.find((x) => x.id === m.expertId)?.nom ?? "",
      }),
      action: t("aFaire.voir"),
      to: mesConsultationsDe(compte, "missions", m.id),
    })),
    ...(!profil
      ? [
          {
            id: "profil",
            icone: IdCard,
            ton: "bleu" as const,
            titre: t("aFaire.profil"),
            texte: t("aFaire.profilTexte"),
            action: t("aFaire.profilBouton"),
            to: ROUTES.profilPro(),
          },
        ]
      : profil.statut === "Refusé"
        ? [
            {
              id: "profil",
              icone: IdCard,
              ton: "rouge" as const,
              titre: t("aFaire.profilRefuse"),
              texte: profil.motifRefus
                ? t("aFaire.profilRefuseTexte", { motif: profil.motifRefus })
                : t("aFaire.profilTexte"),
              action: t("aFaire.profilCorriger"),
              to: ROUTES.profilPro(),
            },
          ]
        : []),
    ...(rdvSansAvis.length + sessionsSansAvis.length > 0
      ? [
          {
            id: "avis",
            icone: Star,
            ton: "ambre" as const,
            titre: t("aFaire.avis"),
            texte: t("aFaire.avisTexte", {
              count: rdvSansAvis.length + sessionsSansAvis.length,
            }),
            action: t("aFaire.avisBouton"),
            to:
              rdvSansAvis.length > 0
                ? ROUTES.mesConsultations
                : ROUTES.mesFormations,
          },
        ]
      : []),
    ...(nonLues > 0
      ? [
          {
            id: "notifications",
            icone: Bell,
            ton: "gris" as const,
            titre: t("aFaire.notifications"),
            texte: t("aFaire.notificationsTexte", { count: nonLues }),
            action: t("aFaire.voir"),
            to: ROUTES.parametres('notifications'),
          },
        ]
      : []),
  ];

  const prochains: Prochain[] = [
    ...rdvAVenir.map((r) => ({
      id: r.id,
      quand: r.quand,
      titre: r.titre,
      detail: t("prochains.rendezVous", {
        consultant: experts.find((x) => x.id === r.expertId)?.nom ?? "",
      }),
      to: mesConsultationsDe(compte, "rendez-vous", r.id),
      icone: Handshake,
      ton: "violet" as const,
    })),
    ...sessionsAVenir.map(({ s, service }) => ({
      id: s.id,
      quand: s.quand,
      titre: service?.titre ?? "",
      detail: t("prochains.formation", {
        consultant: experts.find((x) => x.id === s.expertId)?.nom ?? "",
      }),
      to: ROUTES.mesFormations,
      icone: GraduationCap,
      ton: "vert" as const,
    })),
    ...entretiens
      .filter(
        (e) =>
          (e.statut === "confirme" || e.statut === "propose") && futur(e.quand),
      )
      .map((e) => ({
        id: e.id,
        quand: e.quand,
        titre: offreDe(e.offreId)?.titre ?? "",
        detail: t("prochains.entretien", {
          entreprise: entrepriseDe(e.entrepriseId),
        }),
        to: ROUTES.entretienCandidature(e.id),
        icone: BriefcaseBusiness,
        ton: "bleu" as const,
      })),
  ]
    .toSorted((a, b) => a.quand.localeCompare(b.quand))
    .slice(0, 5);

  // Les compétences validées : celles du profil professionnel, à partir du mois de sa validation par YIBOLO.
  const valideLe = profil?.statut === "Validé" ? profil.decideeLe : undefined;
  const competences = valideLe ? profil?.competences.length ?? 0 : 0;
  const moisListe = Array.from({ length: 6 }, (_, k) =>
    startOfMonth(subMonths(maintenant, 5 - k)),
  );
  const courbe = moisListe.map((m) => ({
    mois: formaterDate(m, "moisCourt"),
    nombre: valideLe && parseISO(valideLe) <= endOfMonth(m) ? competences : 0,
  }));
  // L'état de ses formations : en cours, terminées, à commencer.
  const etatsFormations = mesSessions.map(({ s }) => etatSession(s, maintenant));
  const formationsEnCours = etatsFormations.filter((e) => e === "enCours").length;
  const anneau = [
    { nom: t("graphiques.formationsEtat.enCours"), valeur: formationsEnCours },
    { nom: t("graphiques.formationsEtat.terminees"), valeur: etatsFormations.filter((e) => e === "passee").length },
    { nom: t("graphiques.formationsEtat.aCommencer"), valeur: etatsFormations.filter((e) => e === "aVenir").length },
  ];
  // Ses candidatures (sauf retirées) : à l'étude, en entretien, réponse reçue.
  const groupeDe = (c: (typeof candidatures)[number]) => {
    const f = filtreDeLEtat(etatDe(c));
    return f === "entretien" ? "entretien" : f === "recrutee" || f === "refusee" ? "reponse" : "etude";
  };
  const actives = candidatures.filter((c) => c.statut !== "retiree");
  const parEtat = (["etude", "entretien", "reponse"] as const).map((g) => ({
    etat: t(`graphiques.etats.${g}`),
    nombre: actives.filter((c) => groupeDe(c) === g).length,
  }));
  // La prochaine session de formation (pas commencée).
  const prochaineSession = mesSessions
    .filter(({ s }) => etatSession(s, maintenant) === "aVenir")
    .map(({ s }) => s.quand)
    .toSorted()[0];

  const tuiles: { cle: string; nom: string; valeur: string; detail?: string; icone: LucideIcon; ton: TonPastille; to: string }[] = [
    { cle: "candidatures", nom: t("tuiles.candidatures"), valeur: num(enCours.length), icone: ClipboardList, ton: "bleu", to: ROUTES.candidatures },
    { cle: "competences", nom: t("tuiles.competences"), valeur: num(competences), icone: Award, ton: "vert", to: ROUTES.profilPro() },
    { cle: "formations", nom: t("tuiles.formations"), valeur: num(formationsEnCours), icone: GraduationCap, ton: "bleu", to: ROUTES.mesFormations },
    {
      cle: "session",
      nom: t("tuiles.session"),
      // Le jour en grand, l'heure dessous : la tuile garde la taille des autres.
      valeur: prochaineSession ? formaterDate(prochaineSession, "jourMoisSimple") : t("tuiles.aucune"),
      detail: prochaineSession ? t("tuiles.heure", { heure: formaterDate(prochaineSession, "heure") }) : undefined,
      icone: CalendarDays,
      ton: "bleu",
      to: ROUTES.mesFormations,
    },
  ];

  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      {/* Le bonjour et l'état du dossier dans une seule carte (demande du 2026-12-29 : « affiche mieux ça »). */}
      <section className="flex flex-col gap-4 border-y border-border bg-card p-4 sm:rounded-lg sm:border sm:p-5 lg:flex-row lg:items-stretch lg:gap-6">
        <span className="flex min-w-0 flex-1 items-center gap-4">
          {compte.avatar ? (
            <img src={compte.avatar} alt="" className="size-16 shrink-0 rounded-full object-cover ring-4 ring-primary-soft sm:size-20" />
          ) : (
            <LogoEcole nom={compte.name} genre="personne" civilite={compte.civilite} className="size-16 shrink-0 rounded-full ring-4 ring-primary-soft sm:size-20" />
          )}
          <span className="flex min-w-0 flex-col gap-1">
            <h1 className="text-titre-sm font-extrabold tracking-[-0.02em] text-foreground sm:text-titre">
              {t("bonjour", { prenom: compte.prenom || compte.name.split(" ")[0] })}
            </h1>
            <span className="text-sm text-foreground-soft">{t("texte")}</span>
          </span>
        </span>
        <EtatDossier profil={profil} />
      </section>
      <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4 lg:gap-3 max-sm:px-3">
        {tuiles.map((x) => (
          <li key={x.cle} className="min-w-0">
            {/* Une rubrique grisée (2026-12-30) : sa tuile se grise et ne mène nulle part. */}
            {lienGrise(x.to) ? (
              <div aria-disabled="true" className="h-full cursor-not-allowed opacity-60">
                <TuileChiffre nom={x.nom} valeur={x.valeur} detail={x.detail} icone={x.icone} ton={x.ton} className="h-full" />
              </div>
            ) : (
              <Lien to={x.to} className="block h-full rounded-lg no-underline outline-none hover:[&>span]:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
                <TuileChiffre nom={x.nom} valeur={x.valeur} detail={x.detail} icone={x.icone} ton={x.ton} className="h-full" />
              </Lien>
            )}
          </li>
        ))}
      </ul>
      <div className="grid gap-2 lg:grid-cols-3 lg:gap-3">
        <GraphiqueCompetences donnees={courbe} />
        <GraphiqueFormations lignes={anneau} />
        <GraphiqueCandidatures donnees={parEtat} />
      </div>
      <div className="grid gap-2 lg:grid-cols-2 lg:items-start lg:gap-3">
        <CarteAFaire taches={taches.map((x) => ({ ...x, desactive: lienGrise(x.to) }))} />
        <CartePro titre={t("prochains.titre")}>
          {prochains.length === 0 ? (
            <p className="border-t border-border pt-3.5 text-sm text-muted-foreground">
              {t("prochains.vide")}
            </p>
          ) : (
            <ul>
              {prochains.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center gap-3 border-t border-border py-3.5"
                >
                  <Pastille icone={p.icone} ton={p.ton} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <b className="text-ui break-words text-foreground">
                      {p.titre}
                    </b>
                    <span className="text-meta text-muted-foreground">
                      {formaterDate(p.quand, "dateHeure")} · {p.detail}
                    </span>
                  </span>
                  {/* Une rubrique grisée (« Mes formations ») : « Voir » grisé. */}
                  {lienGrise(p.to) ? (
                    <Button variant="secondary" size="sm" className="h-[34px] px-3.5" disabled>
                      {t("aFaire.voir")}
                    </Button>
                  ) : (
                    <Button
                      asChild
                      variant="secondary"
                      size="sm"
                      className="h-[34px] px-3.5"
                    >
                      <Lien to={p.to}>{t("aFaire.voir")}</Lien>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CartePro>
      </div>
      <section className="flex flex-col gap-3 border-y border-success-line bg-success-wash p-4 sm:rounded-lg sm:border sm:p-5 lg:flex-row lg:items-center lg:gap-6">
        <span className="flex min-w-0 flex-1 items-start gap-3">
          <Sparkles className="mt-0.5 size-6 shrink-0 text-success" aria-hidden />
          <span className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-base font-extrabold text-foreground">{t("conseil.titre")}</h2>
            <span className="text-sm text-foreground-soft">{t("conseil.texte")}</span>
          </span>
        </span>
        <span className="flex flex-col gap-2 border-success-line lg:border-l lg:pl-6">
          <Lien to={`${ROUTES.consultation}?vue=formations`} className="inline-flex items-center gap-2 text-sm font-bold text-primary underline">
            <GraduationCap className="size-4 shrink-0" aria-hidden />
            {t("conseil.formations")}
          </Lien>
          <Lien to={ROUTES.emploi} className="inline-flex items-center gap-2 text-sm font-bold text-primary underline">
            <BriefcaseBusiness className="size-4 shrink-0" aria-hidden />
            {t("conseil.offres")}
          </Lien>
        </span>
      </section>
      <div className="flex justify-center px-4 sm:px-0">
        <Button asChild size="lg" className="max-sm:w-full">
          <Lien to={ROUTES.emploi}>
            <Search aria-hidden />
            {t("parcourir")}
          </Lien>
        </Button>
      </div>
    </div>
  );
}

/**
 * L'état de son dossier de candidat, dans la carte du « Bonjour », à droite
 * (dessous sur téléphone ; image du client) :
 * vérifié et validé (vert), en cours de vérification, non validé (avec le
 * motif), ou à préparer ; avec le lien qui convient.
 */
function EtatDossier({ profil }: { profil?: ProfilPro }) {
  const { t } = useTranslation("espace", { keyPrefix: "tableau.dossier" });
  const etat = !profil ? "aPreparer" : profil.statut === "Validé" ? "valide" : profil.statut === "Refusé" ? "refuse" : "attente";
  const tons: Record<typeof etat, { cadre: string; icone: string; Icone: LucideIcon }> = {
    valide: { cadre: "border-success-line bg-success-wash", icone: "text-success", Icone: ShieldCheck },
    attente: { cadre: "border-warning bg-warning-soft", icone: "text-warning-strong", Icone: ShieldCheck },
    refuse: { cadre: "border-destructive bg-destructive-soft", icone: "text-destructive", Icone: CircleAlert },
    aPreparer: { cadre: "border-primary-line bg-primary-wash", icone: "text-primary", Icone: IdCard },
  };
  const { cadre, icone, Icone } = tons[etat];
  const lien: ReactNode = etat !== "valide" && (
    <Lien to={ROUTES.profilPro()} className="text-sm font-bold text-primary underline">
      {t(`${etat}.lien`)}
    </Lien>
  );
  return (
    <div className={cn("flex items-center gap-3 rounded-md border p-3.5 lg:w-[420px] lg:shrink-0", cadre)}>
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full bg-card", icone)}>
        <Icone className="size-7" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <h2 className="text-base font-extrabold text-foreground">{t(`${etat}.titre`)}</h2>
        <span className="text-sm text-foreground-soft">
          {etat === "refuse" && profil?.motifRefus ? t("refuse.motif", { motif: profil.motifRefus }) : t(`${etat}.texte`)}
        </span>
        {lien}
      </span>
    </div>
  );
}
