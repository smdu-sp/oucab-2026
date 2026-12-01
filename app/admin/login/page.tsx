import { Card, CardContent } from "@/components/ui/card";
import { LoginFormAdmin } from "./_components/login-form";
import { auth } from "@/auth/core";
import { redirect } from "next/navigation";

export default async function AdminLoginPage() {
  const session = await auth();
  if (session) redirect("/admin/entidades");

  return (
    <div className="flex min-h-svh flex-col items-center justify-center p-6 bg-muted dark:bg-background">
      <div className="w-full max-w-sm">
        <Card className="overflow-hidden py-0">
          <CardContent className="p-0">
            <LoginFormAdmin />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
