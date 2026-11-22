import { LegalDocument } from "@/components/legal/LegalDocument";
import { openSourceLicence } from "@/lib/legal";

export const metadata = { title: "Open source licence" };

export default function LicencePage() {
  return <LegalDocument doc={openSourceLicence} />;
}
