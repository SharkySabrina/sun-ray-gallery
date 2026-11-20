import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Log in - Sun Ray Gallery",
  description: "Sign in to Sunny's gallery.",
};

export default function LoginPage() {
  return (
      <main className="grid min-h-svh place-items-center p-6 font-mono">
        <LoginForm />
      </main>
  );
}
