import { useTranslation } from "react-i18next";
import { Award, Languages, Pencil, Wrench } from "lucide-react";
import { useCollection } from "@/data";
import { CadreMonCompte } from "@/modules/compte/auth/components/CadreMonCompte";
import { useSession } from "@/modules/compte/auth/hooks/useSession";
import { CarteCompte, EnTeteCompte } from "@/shared/blocs/CadreCompte";
import { ChargementDonnees } from "@/shared/blocs/ChargementDonnees";
import { EmptyState } from "@/shared/blocs/Etats";
import { SkeletonList, SkeletonZone } from "@/shared/blocs/Squelettes";
import { Badge } from "@/shared/shadcn/badge";
import { Button } from "@/shared/shadcn/button";
import type { ProfilPro } from "@/shared/types";
import { Lien } from "@/shared/ui/Lien";
import { ROUTES } from "@/shared/utils/routes";

/**
 * « Mes compétences » (menu « Mon compte », demande du 2026-12-29) : les
 * compétences, les outils maîtrisés et les langues de son profil
 * professionnel, avec leur état (validées par YIBOLO, en cours de
 * vérification, non validées) ; « Modifier mes compétences » ouvre le profil.
 */
export function MesCompetences() {
  return (
    <CadreMonCompte page="competences">
      <ChargementDonnees
        fallback={
          <SkeletonZone>
            <SkeletonList rows={3} />
          </SkeletonZone>
        }
      >
        <Competences />
      </ChargementDonnees>
    </CadreMonCompte>
  );
}

function Competences() {
  const { t } = useTranslation("espace", { keyPrefix: "competences" });
  const { t: tc } = useTranslation();
  const { account } = useSession();
  const profil = useCollection("profilsPro").find(
    (p) => p.compteId === account?.id,
  );
  if (!profil)
    return (
      <CarteCompte>
        <EnTeteCompte titre={t("titre")} texte={t("texte")} />
        <EmptyState
          icone={Award}
          titre={t("vide.titre")}
          texte={t("vide.texte")}
          action={
            <Button asChild>
              <Lien to={ROUTES.profilPro()}>{t("vide.action")}</Lien>
            </Button>
          }
          className="rounded-none border-x-0 border-b-0 bg-transparent px-4 py-8"
        />
      </CarteCompte>
    );
  const sections = [
    { cle: "competences", icone: Award, elements: profil.competences },
    { cle: "outils", icone: Wrench, elements: profil.outils ?? [] },
    {
      cle: "langues",
      icone: Languages,
      elements: profil.langues.map(
        (l) => `${l.langue} · ${tc(`emploi.niveauxLangue.${l.niveau}`)}`,
      ),
    },
  ] as const;
  return (
    <CarteCompte>
      <EnTeteCompte
        titre={t("titre")}
        texte={t("texte")}
        action={
          <Button asChild variant="outline" size="md">
            <Lien to={ROUTES.profilPro("modifier")}>
              <Pencil aria-hidden />
              {t("modifier")}
            </Lien>
          </Button>
        }
      />
      <EtatCompetences profil={profil} />
      {sections.map(({ cle, icone: Icone, elements }) => (
        <section
          key={cle}
          aria-labelledby={`competences-${cle}`}
          className="flex flex-col gap-2.5 border-t border-border py-4"
        >
          <h2
            id={`competences-${cle}`}
            className="flex items-center gap-2 text-base font-bold text-foreground"
          >
            <Icone className="size-5 text-primary" aria-hidden />
            {t(`${cle}.titre`, { count: elements.length })}
          </h2>
          {elements.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {elements.map((x) => (
                <li key={x}>
                  <Badge
                    variant={profil.statut === "Validé" ? "green" : "blue"}
                    className="h-auto min-h-7 font-semibold whitespace-normal"
                  >
                    {x}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{t(`${cle}.vide`)}</p>
          )}
        </section>
      ))}
    </CarteCompte>
  );
}

/** L'état de ses compétences : celui de son profil professionnel (validé, en vérification, refusé, pas encore envoyé). */
function EtatCompetences({ profil }: { profil: ProfilPro }) {
  const { t } = useTranslation("espace", { keyPrefix: "competences.etat" });
  const etat =
    profil.statut === "Validé"
      ? "valide"
      : profil.statut === "Refusé"
        ? "refuse"
        : profil.statut === "En attente"
          ? "attente"
          : "brouillon";
  const ton = { valide: "green", attente: "amber", refuse: "red", brouillon: "gray" } as const;
  return (
    <p className="flex flex-wrap items-center gap-2 pb-4 text-sm text-foreground-soft">
      <Badge variant={ton[etat]}>{t(`${etat}.badge`)}</Badge>
      {t(`${etat}.texte`)}
    </p>
  );
}
