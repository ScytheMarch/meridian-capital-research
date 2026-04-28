import type { Metadata } from "next";
import { PhilosophyClient } from "./philosophy-client";

export const metadata: Metadata = {
  title: "Investment Philosophy | Meridian Capital Research",
  description:
    "A rigorous, transparent investment philosophy blending fundamental research and quantitative analysis across equities, fixed income, and macro.",
};

export default function PhilosophyPage() {
  return <PhilosophyClient />;
}
