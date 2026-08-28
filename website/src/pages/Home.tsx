import { useEffect } from "react";
import Runway from "../components/Runway";

export default function Home() {
  useEffect(() => {
    document.title = "MAFIA WORLDWIDE";
    document.body.classList.add("lock-scroll");
    return () => document.body.classList.remove("lock-scroll");
  }, []);

  return <Runway />;
}
