import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Hero from "../components/Hero";
import Runway from "../components/Runway";
import { useStore } from "../store/useStore";

export default function Home() {
  const settings = useStore((s) => s.settings);
  const session = useStore((s) => s.session);
  const [params] = useSearchParams();

  /* "?preview=hero" and "?preview=carousel" show the owner their unapplied
     draft on the real page. Gated on the owner session so a shared link can
     never expose work in progress to a customer. */
  const isOwner = session?.role === "owner";
  const preview = params.get("preview");
  const previewingHero = preview === "hero" && isOwner;
  const previewingCarousel = preview === "carousel" && isOwner;

  const hero = previewingHero ? settings.heroDraft ?? settings.hero : settings.hero;
  const carousel = previewingCarousel
    ? settings.carouselDraft ?? undefined
    : undefined;

  useEffect(() => {
    document.title = "MAFIA WORLDWIDE";
  }, []);

  return (
    <>
      {(previewingHero || previewingCarousel) && (
        <div className="preview-bar" role="status">
          Previewing unpublished {previewingHero ? "hero" : "carousel"} changes
          — visitors still see the live version.
        </div>
      )}
      <Hero hero={hero} />
      <Runway settings={carousel} />
    </>
  );
}
