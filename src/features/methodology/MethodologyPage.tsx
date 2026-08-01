import { ArrowRight, Brain, HeartHandshake, Move, Sparkles } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServices } from "../../app/services";
import type { MethodologyConcept } from "../../domain/model";
import { useTranslation } from "react-i18next";
import { methodologyEnglish } from "../../i18n/methodology.en";
import { Link } from "react-router-dom";
import { cardHasMethodologyConcept } from "./methodologyCardLinks";

const groups: MethodologyConcept["conceptType"][] = ["abcPhase", "techniqueMoment", "proposalType", "trainingMethod", "coachingProcess"];

export function MethodologyPage() {
  const { t, i18n } = useTranslation();
  const english = i18n.resolvedLanguage === "en";
  const { bundled, unified } = useServices();
  const { data: concepts = [] } = useQuery({
    queryKey: ["methodology"],
    queryFn: () => bundled.getMethodologyConcepts(),
  });
  const { data: cards = [] } = useQuery({
    queryKey: ["cards", "methodology"],
    queryFn: () => unified.listCards(),
  });
  return (
    <main className="page methodology-page">
      <header className="methodology-hero">
        <p className="eyebrow">{t("methodology.eyebrow")}</p>
        <h1>{t("methodology.title").split("\n").map((line, index) => <span key={line}>{index > 0 && <br />}{line}</span>)}</h1>
        <p>{t("methodology.intro")}</p>
        <div className="abc-ribbon">
          <Phase icon={<Move />} letter="A" name="Act" meaning={t("methodology.responsibility")} />
          <ArrowRight />
          <Phase icon={<HeartHandshake />} letter="B" name="Breathe" meaning={t("methodology.order")} />
          <ArrowRight />
          <Phase icon={<Brain />} letter="C" name="Connect" meaning={t("methodology.availability")} />
        </div>
      </header>
      {groups.map((group, groupIndex) => {
        const groupConcepts = concepts.filter((concept) => concept.conceptType === group);
        return (
          <section className="method-group" key={group}>
            <div className="method-group__heading">
              <span>{String(groupIndex + 1).padStart(2, "0")}</span>
              <div><h2>{t(`methodology.groups.${group}.title`)}</h2><p>{t(`methodology.groups.${group}.intro`)}</p></div>
            </div>
            <div className={`concept-grid concept-grid--${group}`}>
              {groupConcepts.map((concept) => (
                <article className="concept-card" key={concept.conceptId}>
                  <Sparkles size={17} />
                  <h3>{english ? methodologyEnglish[concept.conceptId]?.name ?? concept.name : concept.name}</h3>
                  <p>{english ? methodologyEnglish[concept.conceptId]?.definition ?? concept.definition : concept.definition}</p>
                  <small>{t("methodology.page")} {concept.sourceLocator.pageStart}{concept.sourceLocator.pageEnd !== concept.sourceLocator.pageStart ? `–${concept.sourceLocator.pageEnd}` : ""}</small>
                  <Link to={`/theory-exercises?concept=${concept.conceptId}`}>{t("methodology.viewExercises", { count: cards.filter((card) => cardHasMethodologyConcept(card, concept.conceptId)).length })}</Link>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

function Phase({
  icon,
  letter,
  name,
  meaning,
}: {
  icon: React.ReactNode;
  letter: string;
  name: string;
  meaning: string;
}) {
  return <div className="phase"><span>{icon}</span><strong>{letter}</strong><div><b>{name}</b><small>{meaning}</small></div></div>;
}
