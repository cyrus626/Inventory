import { useAuth } from "@/context/AuthContext";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-bold">Welcome, {user.full_name}</h1>
      <p className="text-muted-foreground">Your dashboard will appear here.</p>
    </div>
  );
}