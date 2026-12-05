import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <LegalPage title="Privacy Policy" sections={[
      { h: "Information we collect", p: "When you place an order or contact us, we collect the details you provide, such as your name, phone number, delivery address, email and any notes. Your cart is stored only in your browser." },
      { h: "How we use it", p: "We use your information only to prepare and deliver your order, respond to your messages, and improve our service. We do not sell your personal information." },
      { h: "Sharing", p: "Orders placed via WhatsApp, Swiggy or Zomato are also subject to those platforms' privacy policies. We share delivery details with our delivery staff only as needed to complete your order." },
      { h: "Data retention", p: "We keep order records only as long as needed for service, accounting and legal requirements, after which they are deleted." },
      { h: "Your rights", p: "You can ask us to access, correct or delete your personal data at any time by contacting us using the details below." },
    ]} />
  );
}
