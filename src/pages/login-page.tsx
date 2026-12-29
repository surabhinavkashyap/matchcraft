import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Sparkles,
  UserCheck,
  Mail,
  Briefcase,
  User,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export function LoginPage() {
  const navigate = useNavigate();
  const { loginAsDemo, loginWithEmail } = useAuth();

  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [loadingDemo, setLoadingDemo] = React.useState(false);
  const [loadingEmail, setLoadingEmail] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleDemoLogin() {
    setError(null);
    setLoadingDemo(true);
    try {
      await loginAsDemo();
      navigate("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not sign in as demo user."
      );
    } finally {
      setLoadingDemo(false);
    }
  }

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    setLoadingEmail(true);
    try {
      await loginWithEmail({ email: email.trim(), name: name.trim(), role: role.trim() });
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sign in.");
    } finally {
      setLoadingEmail(false);
    }
  }

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center py-8 px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Branding Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20 mb-2">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Welcome to MatchCraft
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Evidence-backed resume matching with zero hallucinated experience
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1-Click Demo Candidate Card */}
        <Card className="border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge variant="strong" className="text-[11px]">
                <Sparkles className="h-3 w-3 mr-1" />
                Instant Sandbox
              </Badge>
              <span className="text-[11px] text-slate-500">
                Pre-seeded Data
              </span>
            </div>
            <CardTitle className="text-base mt-2">
              Explore as Demo Candidate
            </CardTitle>
            <CardDescription className="text-xs">
              Sign in as <strong>Alex Morgan</strong> with 3 pre-loaded resumes,
              Stripe &amp; Linear job postings, and a verified 88% match report.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              onClick={handleDemoLogin}
              disabled={loadingDemo}
              className="w-full gap-2"
            >
              {loadingDemo ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Continue as Alex Morgan (1-Click)</span>
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Divider */}
        <div className="relative flex items-center justify-center">
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
          <span className="bg-slate-50 dark:bg-slate-950 px-3 text-xs uppercase tracking-wider text-slate-400">
            Or your own profile
          </span>
          <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
        </div>

        {/* Email / Custom Candidate Sign-In */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">
              Sign In / Create Profile
            </CardTitle>
            <CardDescription className="text-xs">
              Enter your details to start your MatchCraft workspace
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-slate-400" />
                  Email Address *
                </label>
                <Input
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  Full Name
                </label>
                <Input
                  name="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Abhinav Kashyap"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-slate-400" />
                  Target Role
                </label>
                <Input
                  name="role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Full-Stack Developer"
                />
              </div>

              <Button
                type="submit"
                variant="outline"
                disabled={loadingEmail}
                className="w-full"
              >
                {loadingEmail ? "Signing In..." : "Sign In with Email"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
