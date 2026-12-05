import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Page() {
  return (
    <LegalPage title="Terms & Conditions" sections={[
      { h: "Using this website", p: "By using shawarma.in you agree to these terms. Menu items, prices and offers shown on the website may change without notice and are subject to availability." },
      { h: "Orders", p: "An order is confirmed only once we acknowledge it on WhatsApp or phone. We may decline or cancel an order if items are unavailable or delivery is not possible to your location." },
      { h: "Pricing & payment", p: "All prices are in Indian Rupees (₹) and include applicable taxes unless stated otherwise. Delivery charges, if any, are confirmed before your order is prepared." },
      { h: "Allergens", p: "Our food is prepared in a kitchen that handles dairy, egg, gluten, soy and other allergens. Please tell us about allergies in your order notes." },
      { h: "Liability", p: "We take every care to serve safe, quality food. Our liability for any order is limited to the value of that order." },
    ]} />
  );
}
