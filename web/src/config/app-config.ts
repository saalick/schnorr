import { t } from "@/i18n";

import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Schnorr",
  version: packageJson.version,
  copyright: `© ${currentYear}, Schnorr.`,
  meta: {
    title: t("Schnorr — AI Pentesting for Your Domains"),
    description: t(
      "Sign up, verify your domain, and let Schnorr's AI agents find vulnerabilities before attackers do.",
    ),
  },
};
