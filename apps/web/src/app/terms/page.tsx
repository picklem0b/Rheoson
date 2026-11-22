import { LegalDocument } from "@/components/legal/LegalDocument";
import { termsOfService } from "@/lib/legal";

export const metadata = { title: "Terms of service" };

export default function TermsPage() {
  return <LegalDocument doc={termsOfService} />;
}
