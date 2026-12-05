import { Btn, ConeMark } from "@/components/ui";

export default function NotFound() {
  return (
    <section className="relative overflow-hidden">
      <ConeMark className="left-1/2 top-1/2 h-80 -translate-x-1/2 -translate-y-1/2 text-orange/[0.06]" />
      <div className="container-x relative flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow">404</p>
        <h1 className="h1 mt-3">This page got <span className="text-orange">eaten.</span></h1>
        <p className="mt-3 text-charcoal/70">Let&apos;s get you back to the good stuff.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Btn href="/menu" arrow>Explore Menu</Btn>
          <Btn href="/" variant="secondary">Go home</Btn>
        </div>
      </div>
    </section>
  );
}
