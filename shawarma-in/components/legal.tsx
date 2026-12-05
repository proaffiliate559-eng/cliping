import { PageHero } from "./ui";
import { SITE, telLink } from "@/lib/site";

export function LegalPage({ title, sections }: { title: string; sections: { h: string; p: string }[] }) {
  return (
    <>
      <PageHero eyebrow="Legal" title={title} intro="Last updated: 1 January 2026" />
      <div className="container-x py-12 md:py-16">
        <article className="mx-auto max-w-3xl rounded-[24px] bg-white p-6 shadow-soft md:p-10">
          <p className="rounded-2xl bg-highlight/20 p-4 text-sm text-charcoal/80">
            This is placeholder text. Please have it reviewed by a legal professional before publishing.
          </p>
          {sections.map((s, i) => (
            <section key={s.h} className="mt-8">
              <h2 className="text-lg font-semibold md:text-xl">{i + 1}. {s.h}</h2>
              <p className="mt-2 text-charcoal/80">{s.p}</p>
            </section>
          ))}
          <section className="mt-8 border-t border-charcoal/10 pt-6">
            <h2 className="text-lg font-semibold md:text-xl">Contact</h2>
            <p className="mt-2 text-charcoal/80">
              Questions? Reach {SITE.name} at {SITE.address}, or call <a href={telLink} className="font-semibold text-orange">{SITE.phoneDisplay}</a>.
            </p>
          </section>
        </article>
      </div>
    </>
  );
}
