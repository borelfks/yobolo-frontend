import { useState } from "react";
import { useTranslation } from "react-i18next";
import { isSameMonth, parseISO, startOfMonth, subMonths } from "date-fns";
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  CreditCard,
  FileSignature,
  GraduationCap,
  Handshake,
  IdCard,
  School,
  Search,
  Star,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useCollection } from "@/data";
import { useNotificationsCompte } from "@/data/hooks";
import { CadreMonCompte } from "@/modules/compte/auth/components/CadreMonCompte";
import {
  GraphiqueActivite,
  GraphiqueCandidatures,
  GraphiqueDepenses,
  GraphiqueProfil,
  type MoisActivite,
} from "@/modules/compte/mon-espace/components/GraphiquesTableau";
import { useEtatCandidature } from "@/shared/hooks/useEtatCandidature";
import { FILTRES_ETAT, filtreDeLEtat } from "@/shared/utils/entretiens";
import { useSession } from "@/modules/compte/auth/hooks/useSession";
import {
  BandeauChiffres,
  CartePro,
  SquelettePro,
  type Chiffre,
} from "@/shared/blocs/BlocsPro";
import {
  ActionsRapides,
  CarteAFaire,
  type Tache,
} from "@/shared/blocs/BlocsTableau";
import { CarteCompte, EnTeteCompte } from "@/shared/blocs/CadreCompte";
import { ChargementDonnees } from "@/shared/blocs/ChargementDonnees";
import { Pastille, type TonPastille } from "@/shared/blocs/Rangees";
import { Button } from "@/shared/shadcn/button";
import type { Compte } from "@/shared/types";
import { Lien } from "@/shared/ui/Lien";
import { formaterDate } from "@/shared/utils/dates";
import { num } from "@/shared/utils/format";
import { etatSession, participeA } from "@/shared/utils/formations";
import { mesConsultationsDe } from "@/shared/utils/rendezVous";
import { occupe } from "@/shared/utils/reservations";
import { ROUTES } from "@/shared/utils/routes";

/**
 * Le tableau de bord d'une personne (première page de « Mon compte », demande
 * du 2026-12-15) : ses chiffres (rendez-vous et formations à venir,
 * candidatures en cours, favoris), ce qui l'attend (« À faire » : entretien à
 * confirmer, rendez-vous à payer, proposition de mission, profil
 * professionnel, avis à donner, notifications), des graphiques (activité,
 * candidatures par état, profil professionnel, dépenses), ses prochains
 * rendez-vous, sessions et entretiens ; à droite, les actions rapides (comme
 * les autres espaces). Tout est calculé.
 */
export function TableauDeBord() {
  const { account } = useSession();
  if (!account) return null;
  return (
    <CadreMonCompte page="tableau">
      <ChargementDonnees fallback={<SquelettePro cartes={3} entete={false} />}>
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
  const favoris = useCollection("favoris").filter(
    (f) => f.compteId === compte.id,
  ).length;
  const nonLues = useNotificationsCompte(compte.id).filter((n) => !n.lu).length;
  const paiements = useCollection("paiementsConsultation").filter(
    (p) => p.clientCompteId === compte.id && p.statut === "paye",
  );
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
    (c) => c.statut !== "recrutee" && c.statut !== "refusee",
  );
  const aConfirmer = entretiens.filter(
    (e) => e.statut === "propose" && futur(e.quand),
  );
  const propositions = missions.filter((m) => m.statut === "proposee");
  const offreDe = (id: string) => offres.find((o) => o.id === id);
  const entrepriseDe = (id: string) =>
    entreprises.find((e) => e.id === id)?.nom ?? "";

  const chiffres: Chiffre[] = [
    {
      nom: t("chiffres.rendezVous"),
      valeur: num(rdvAVenir.length),
      to: ROUTES.mesConsultations,
    },
    {
      nom: t("chiffres.formations"),
      valeur: num(sessionsAVenir.length),
      to: ROUTES.mesFormations,
    },
    {
      nom: t("chiffres.candidatures"),
      valeur: num(enCours.length),
      to: ROUTES.candidatures,
    },
    { nom: t("chiffres.favoris"), valeur: num(favoris), to: ROUTES.favorites },
  ];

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

  // Les graphiques : les six derniers mois (celui-ci compris).
  const moisListe = Array.from({ length: 6 }, (_, k) =>
    startOfMonth(subMonths(maintenant, 5 - k)),
  );
  const duMois = (iso: string, m: Date) => isSameMonth(parseISO(iso), m);
  const activite: MoisActivite[] = moisListe.map((m) => ({
    mois: formaterDate(m, "moisCourt"),
    candidatures: candidatures.filter((c) => duMois(c.le, m)).length,
    consultations: rendezVous.filter(
      (r) => r.statut !== "annule" && duMois(r.quand, m),
    ).length,
    formations: mesSessions.filter(({ s }) => duMois(s.quand, m)).length,
  }));
  const depenses = moisListe.map((m) => ({
    mois: formaterDate(m, "moisCourt"),
    montant: paiements
      .filter((p) => duMois(p.le, m))
      .reduce((n, p) => n + p.montant, 0),
  }));
  const parEtat = FILTRES_ETAT.map((f) => ({
    etat: t(`graphiques.etats.${f}`),
    nombre: candidatures.filter((c) => filtreDeLEtat(etatDe(c)) === f).length,
  }));
  const etapesProfil = [
    { id: "poste", faite: !!profil?.metiers.length },
    { id: "domaines", faite: !!profil?.domaines.length },
    {
      id: "parcours",
      faite: !!(profil?.diplomes.length || profil?.experiences.length),
    },
    { id: "competences", faite: !!profil?.competences.length },
    { id: "langues", faite: !!profil?.langues.length },
    { id: "cv", faite: !!profil?.cvFichierId },
    { id: "valide", faite: profil?.statut === "Validé" },
  ].map((e) => ({
    ...e,
    nom: t(`graphiques.profil.etapes.${e.id as "poste"}`),
  }));

  return (
    <div className="flex flex-col gap-2 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-3">
      <div className="flex min-w-0 flex-col gap-2 lg:gap-3">
        <CarteCompte>
          <EnTeteCompte
            titre={t("bonjour", {
              prenom: compte.prenom || compte.name.split(" ")[0],
            })}
            texte={t("texte")}
          />
          <BandeauChiffres
            colonnes={4}
            colonnesMobile={2}
            chiffres={chiffres}
          />
        </CarteCompte>
        <CarteAFaire taches={taches} />
        <GraphiqueActivite donnees={activite} />
        <div className="grid gap-2 lg:gap-3 xl:grid-cols-2">
          <GraphiqueCandidatures donnees={parEtat} />
          <GraphiqueProfil etapes={etapesProfil} />
        </div>
        <GraphiqueDepenses donnees={depenses} />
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
                  <Button
                    asChild
                    variant="secondary"
                    size="sm"
                    className="h-[34px] px-3.5"
                  >
                    <Lien to={p.to}>{t("aFaire.voir")}</Lien>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CartePro>
      </div>
      <aside className="flex min-w-0 flex-col gap-2 lg:sticky lg:top-[84px]">
        <ActionsRapides
          items={[
            {
              id: "formation",
              icone: GraduationCap,
              libelle: t("rapides.formation"),
              to: `${ROUTES.consultation}?vue=formations`,
            },
            {
              id: "consultant",
              icone: Search,
              libelle: t("rapides.consultant"),
              to: ROUTES.consultation,
            },
            {
              id: "emploi",
              icone: BriefcaseBusiness,
              libelle: t("rapides.emploi"),
              to: ROUTES.emploi,
            },
            {
              id: "ecoles",
              icone: School,
              libelle: t("rapides.ecoles"),
              to: ROUTES.schools,
            },
            {
              id: "profil",
              icone: IdCard,
              libelle: t("rapides.profil"),
              to: ROUTES.profilPro(),
            },
            {
              id: "agenda",
              icone: CalendarDays,
              libelle: t("rapides.consultations"),
              to: ROUTES.mesConsultations,
            },
          ]}
        />
      </aside>
    </div>
  );
}
