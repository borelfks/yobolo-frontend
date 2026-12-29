import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { parseISO, startOfDay } from "date-fns";
import { GraduationCap, Video } from "lucide-react";
import { useCollection } from "@/data";
import { CadreMonCompte } from "@/modules/compte/auth/components/CadreMonCompte";
import { useSession } from "@/modules/compte/auth/hooks/useSession";
import { CarteCompte, EnTeteCompte } from "@/shared/blocs/CadreCompte";
import { ChargementDonnees } from "@/shared/blocs/ChargementDonnees";
import { Pastille } from "@/shared/blocs/Rangees";
import { SkeletonList, SkeletonZone } from "@/shared/blocs/Squelettes";
import { Badge } from "@/shared/shadcn/badge";
import { Button } from "@/shared/shadcn/button";
import { Lien } from "@/shared/ui/Lien";
import { formaterDate } from "@/shared/utils/dates";
import { peutRejoindre } from "@/shared/utils/entretiens";
import { finSession, participeA, peutRejoindreSession } from "@/shared/utils/formations";
import { ROUTES } from "@/shared/utils/routes";

/**
 * « Mon bureau privé » (menu « Mon compte », image du client, 2026-12-29) :
 * l'espace de ses rendez-vous en ligne, ses entretiens d'embauche et ses
 * sessions de formation en ligne à venir ; « Rejoindre » le jour prévu (la
 * salle de l'entretien, celle de la session), sinon « Voir ».
 */
export function BureauPrive() {
  return (
    <CadreMonCompte page="bureau">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <Bureau />
      </ChargementDonnees>
    </CadreMonCompte>
  );
}

function Bureau() {
  const { t } = useTranslation("espace", { keyPrefix: "bureau" });
  const { account } = useSession();
  const [maintenant] = useState(() => new Date());
  const offres = useCollection("offres");
  const entreprises = useCollection("entreprises");
  const services = useCollection("servicesConsultant");
  const experts = useCollection("experts");
  const sessions = useCollection("sessionsFormation");
  const debutDuJour = startOfDay(maintenant);
  // Ses entretiens en ligne, proposés ou confirmés, d'aujourd'hui ou à venir.
  const entretiens = useCollection("entretiens")
    .filter(
      (e) =>
        e.compteId === account?.id &&
        e.format === "enLigne" &&
        (e.statut === "propose" || e.statut === "confirme") &&
        parseISO(e.quand) >= debutDuJour,
    )
    .toSorted((a, b) => a.quand.localeCompare(b.quand));
  // Ses sessions de formation en ligne pas encore finies (payées ou suivies comme participant).
  const mesSessions = useCollection("inscriptionsFormation")
    .filter((i) => !!account && participeA(i, account.id))
    .flatMap((i) => sessions.filter((s) => s.id === i.sessionId))
    .filter((s) => s.mode === "enLigne" && finSession(s) > maintenant)
    .toSorted((a, b) => a.quand.localeCompare(b.quand));

  return (
    <CarteCompte>
      <EnTeteCompte titre={t("titre")} texte={t("texte")} />
      <Rubrique id="entretiens" titre={t("entretiens.titre", { count: entretiens.length })} vide={t("entretiens.vide")}>
        {entretiens.map((e) => {
          const offre = offres.find((o) => o.id === e.offreId);
          const ouvert = peutRejoindre(e, maintenant);
          return (
            <Ligne
              key={e.id}
              icone={Video}
              titre={offre?.titre ?? "—"}
              detail={`${entreprises.find((x) => x.id === e.entrepriseId)?.nom ?? ""} · ${formaterDate(e.quand, "dateHeure")}`}
              badge={e.statut === "propose" ? <Badge variant="amber">{t("aConfirmer")}</Badge> : <Badge variant="green">{t("confirme")}</Badge>}
              action={
                <Button asChild size="md" variant={ouvert ? "default" : "secondary"}>
                  <Lien to={ROUTES.entretienCandidature(e.id, ouvert)}>{ouvert ? t("entretiens.rejoindre") : t("voir")}</Lien>
                </Button>
              }
            />
          );
        })}
      </Rubrique>
      <Rubrique id="formations" titre={t("formations.titre", { count: mesSessions.length })} vide={t("formations.vide")}>
        {mesSessions.map((s) => {
          const ouvert = peutRejoindreSession(s, maintenant);
          return (
            <Ligne
              key={s.id}
              icone={GraduationCap}
              titre={services.find((x) => x.id === s.serviceId)?.titre ?? "—"}
              detail={`${experts.find((x) => x.id === s.expertId)?.nom ?? ""} · ${formaterDate(s.quand, "dateHeure")}`}
              badge={ouvert ? <Badge variant="green">{t("formations.enCours")}</Badge> : undefined}
              action={
                <Button asChild size="md" variant={ouvert ? "default" : "secondary"}>
                  <Lien to={ouvert ? `${ROUTES.mesFormations}?rejoindre=${encodeURIComponent(s.id)}` : ROUTES.mesFormations}>
                    {ouvert ? t("formations.rejoindre") : t("voir")}
                  </Lien>
                </Button>
              }
            />
          );
        })}
      </Rubrique>
    </CarteCompte>
  );
}

/** Une rubrique du bureau : son titre et ses lignes, ou une phrase quand elle est vide. */
function Rubrique({ id, titre, vide, children }: { id: string; titre: string; vide: string; children: ReactNode[] }) {
  return (
    <section aria-labelledby={`bureau-${id}`} className="flex flex-col border-t border-border pt-4">
      <h2 id={`bureau-${id}`} className="pb-1 text-base font-bold text-foreground">
        {titre}
      </h2>
      {children.length > 0 ? <ul>{children}</ul> : <p className="py-3 text-sm text-muted-foreground">{vide}</p>}
    </section>
  );
}

/** Un rendez-vous en ligne : la pastille, le titre, avec qui et quand, son état et son action. */
function Ligne({ icone, titre, detail, badge, action }: { icone: typeof Video; titre: string; detail: string; badge?: ReactNode; action: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-border py-3.5 first:border-t-0">
      <Pastille icone={icone} ton="bleu" />
      <span className="flex min-w-0 flex-[1_1_220px] flex-col gap-0.5">
        <b className="text-ui [overflow-wrap:anywhere] text-foreground">{titre}</b>
        <span className="text-meta text-muted-foreground">{detail}</span>
      </span>
      {badge}
      {action}
    </li>
  );
}
