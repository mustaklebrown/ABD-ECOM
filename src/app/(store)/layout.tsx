import React from "react";
import { StoreHeader, StoreFooter } from "@/components/store/store-header";
import { WhatsAppFloatButton } from "@/components/store/whatsapp-float";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      <StoreHeader />
      <main className="flex-1">{children}</main>
      <StoreFooter />
      <WhatsAppFloatButton />
    </div>
  );
}
