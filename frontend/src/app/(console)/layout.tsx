import ConsoleLayout from "@/components/layout/ConsoleLayout";

export default function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ConsoleLayout>
      {children}
    </ConsoleLayout>
  );
}