import type { Metadata } from "next";
import { AboutClient } from "./about-client";

export const metadata: Metadata = {
  title: "About Us | Meridian Capital Research",
  description:
    "Learn about Meridian Capital Research — our founding, mission, research philosophy, and the standards that define independent financial analysis.",
};

export default function AboutPage() {
  return <AboutClient />;
}
