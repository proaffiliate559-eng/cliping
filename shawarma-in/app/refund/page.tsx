import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Refund Policy" };

export default function Page() {
  return (
    <LegalPage title="Refund Policy" sections={[
      { h: "Order issues", p: "If something is wrong with your order (missing items, wrong item or a quality problem), please contact us within 2 hours of delivery or pickup with your order details and, if possible, a photo." },
      { h: "Resolution", p: "Depending on the issue, we will replace the item, offer store credit, or issue a refund for the affected item(s)." },
      { h: "Cancellations", p: "Orders can be cancelled free of charge before preparation begins. Once your food is being prepared, cancellations may not be possible." },
      { h: "Refund timelines", p: "Approved refunds for online payments are processed to the original payment method within 5–7 working days. Cash orders are refunded in cash or store credit." },
      { h: "Third-party platforms", p: "Orders placed via Swiggy or Zomato are refunded according to the policy of that platform. Please raise the request in their app." },
    ]} />
  );
}
