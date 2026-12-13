import type { Metadata } from "next";
import { LumenShop } from "@/components/lumen-shop";

export const metadata: Metadata = {
  title: "Lux Shop — Galaxy × Lumen OS",
  description: "Claim daily Lux, redeem promo codes, and customize your avatar, aura ring, tag, and name color.",
};

export default function ShopPage() {
  return <LumenShop />;
}
