/** Panoramic banner for Destinos: real Chocó photo (public/images) + green gradient. */
export function DestinosHero() {
  return (
    <section className="dz-hero" aria-labelledby="destinos-title">
      <img
        className="dz-hero__img"
        src="/images/hero-atrato.webp"
        alt=""
        width={1600}
        height={899}
        fetchPriority="high"
        decoding="async"
      />
      <div className="dz-hero__shade" aria-hidden="true" />
      <div className="container dz-hero__content">
        <p className="dz-hero__eyebrow">Conectividad turística del Chocó</p>
        <h1 id="destinos-title" className="dz-hero__title">
          Destinos del Chocó
        </h1>
        <p className="dz-hero__text">
          Descubre los lugares más representativos del territorio chocoano, su naturaleza, cultura e historia.
        </p>
      </div>
      <svg className="dz-hero__wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path className="dz-hero__wave-gold" d="M0 58C260 18 470 22 720 46s520 30 720-14v58H0Z" />
        <path className="dz-hero__wave-paper" d="M0 72c250-34 480-30 730-8s510 26 710-12v38H0Z" />
      </svg>
    </section>
  );
}
