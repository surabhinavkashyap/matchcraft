import { ShieldCheck, Sparkles, UserCheck, Mail, Briefcase, User } from "lucide-react";
import { loginAsDemoAction, loginWithEmailAction } from "@/lib/auth";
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

export default function LoginPage() {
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

                {/* 1-Click Demo Candidate Card */}
                <Card className="border-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/20">
                    <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                            <Badge variant="strong" className="text-[11px]">
                                <Sparkles className="h-3 w-3 mr-1" />
                                Instant Sandbox
                            </Badge>
                            <span className="text-[11px] text-slate-500">Pre-seeded Data</span>
                        </div>
                        <CardTitle className="text-base mt-2">
                            Explore as Demo Candidate
                        </CardTitle>
                        <CardDescription className="text-xs">
                            Sign in as <strong>Alex Morgan</strong> with 3 pre-loaded resumes, Stripe &amp; Linear job postings, and a verified 88% match report.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form action={loginAsDemoAction}>
                            <Button type="submit" className="w-full gap-2">
                                <UserCheck className="h-4 w-4" />
                                <span>Continue as Alex Morgan (1-Click)</span>
                            </Button>
                        </form>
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
                        <CardTitle className="text-base">Sign In / Create Profile</CardTitle>
                        <CardDescription className="text-xs">
                            Enter your details to start a clean workspace in PostgreSQL
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form action={loginWithEmailAction} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                                    Email Address *
                                </label>
                                <Input
                                    name="email"
                                    type="email"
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
                                    placeholder="Full-Stack Developer"
                                />
                            </div>

                            <Button type="submit" variant="outline" className="w-full">
                                Sign In with Email
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}