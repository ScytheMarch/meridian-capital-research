import type { Metadata } from "next";
import { DisclaimerClient } from "./disclaimer-client";

export const metadata: Metadata = {
  title: "Legal Disclaimer | Meridian Capital Research",
  description:
    "Full legal disclaimer and terms of use for Meridian Capital Research. Content is for informational and educational purposes only.",
};

export default function DisclaimerPage() {
  return <DisclaimerClient />;
}
