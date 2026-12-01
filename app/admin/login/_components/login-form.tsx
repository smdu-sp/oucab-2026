"use client";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { loginAdmin } from "../../actions";

const formSchema = z.object({
  login: z.string().min(1, "Informe o usuário ou e-mail."),
  senha: z.string().min(1, "Informe a senha."),
});

export function LoginFormAdmin() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { login: "", senha: "" },
  });

  async function onSubmit({ login, senha }: z.infer<typeof formSchema>) {
    try {
      const result = await loginAdmin(login, senha);
      if (result?.error) toast.error(result.error);
    } catch (error) {
      if (error instanceof Error && "digest" in error && String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) return;
      toast.error("Não foi possível realizar o login.");
    }
  }

  return (
    <Form {...form}>
      <form className="p-6 md:p-8" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center text-center gap-1">
            <h1 className="text-2xl font-bold">Admin Geral</h1>
            <p className="text-muted-foreground text-sm">Gerenciamento das entidades eleitorais</p>
          </div>
          <FormField
            control={form.control}
            name="login"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Usuário</FormLabel>
                <FormControl><Input {...field} placeholder="usuário ou e-mail" /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="senha"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Senha</FormLabel>
                <FormControl><Input {...field} type="password" /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button disabled={form.formState.isSubmitting} type="submit" className="w-full">
            {form.formState.isSubmitting ? <><Loader2 className="animate-spin" />Entrando...</> : "Entrar"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
