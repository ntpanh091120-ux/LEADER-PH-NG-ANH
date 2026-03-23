import LoginGate from "@/components/auth/login-gate";

export default function SaleVandonLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <LoginGate>{children}</LoginGate>
    );
}
