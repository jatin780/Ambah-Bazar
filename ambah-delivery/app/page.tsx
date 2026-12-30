import { AppShell } from "@/components/AppShell";
import { CustomerApp } from "@/components/customer/CustomerApp";

export default function HomePage() {
  return (
    <AppShell>
      <CustomerApp />
    </AppShell>
  );
}
