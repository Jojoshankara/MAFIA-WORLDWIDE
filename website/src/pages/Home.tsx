import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Hero from "../components/Hero";
import Runway from "../components/Runway";
import { useStore } from "../store/useStore";

export default function Home() {
  const settings = useStore((s) => s.settings);
  const session = useStore((s) => s.session);
  const [params] = useSearchParams();

  /* "/?preview=hero" shows the owner their unpublished draft on the real
     page. Gated on the owner session so a shared link can never expose
     work in progress to a customer. */
  const previewing =
    params.get("preview") === "hero" && session?.role === "owner";
  const hero = previewing ? settings.heroDraft ?? settings.hero : settings.hero;

  useEffect(() => {
    document.title = "MAFIA WORLDWIDE";
  }, []);

  return (
    <>
      {previewing && (
        <div className="preview-bar" role="status">
          Previewing unpublished hero changes — visitors still see the live
          version.
        </div>
      )}
      <Hero hero={hero} />
      <Runway />
    </>
  );
}
