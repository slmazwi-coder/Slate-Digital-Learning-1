import Link from 'next/link';
import {
  BookOpen,
  Users,
  BarChart2,
  Shield,
  GraduationCap,
  Brain,
  Globe,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/layout/ThemeToggle';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <nav className="sticky top-0 z-50 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600">
                <span className="text-white font-bold text-base">S</span>
              </div>
              <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                SLATE
              </span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm text-slate-600 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">Features</a>
              <a href="#roles" className="text-sm text-slate-600 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">Who It&apos;s For</a>
              <a href="#about" className="text-sm text-slate-600 dark:text-slate-400 hover:text-green-600 dark:hover:text-green-400 transition-colors">About</a>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Link href="/login">
                <Button variant="ghost" size="sm">Sign In</Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get Started</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 h-96 w-96 rounded-full bg-green-500/10 blur-3xl" />
          <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-yellow-500/10 blur-3xl" />
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 md:py-32">
          <div className="text-center max-w-4xl mx-auto animate-fade-in">
            <div className="inline-flex items-center gap-2 rounded-full bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 px-4 py-1.5 mb-8">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-sm text-green-700 dark:text-green-400 font-medium">
                Built for South African Education
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 dark:text-white mb-6">
              Your Digital{' '}
              <span className="text-green-600 dark:text-green-400">Learning</span>{' '}
              Slate
            </h1>
            <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
              SLATE reimagines education for the digital age — connecting learners,
              teachers, parents, and administrators in one modern platform inspired
              by the humble classroom slate.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" className="min-w-44">
                  Start Learning Free
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg" className="min-w-44">
                  Sign In
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate-500 dark:text-slate-500">
              No credit card required · Free for learners
            </p>
          </div>

          <div className="mt-20 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 max-w-2xl mx-auto">
            {[
              { value: '50K+', label: 'Learners' },
              { value: '2.4K+', label: 'Teachers' },
              { value: '180+', label: 'Schools' },
              { value: '9 Provinces', label: 'Coverage' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-2xl md:text-3xl font-bold text-green-600 dark:text-green-400">
                  {stat.value}
                </div>
                <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 bg-slate-50 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              Everything Education Needs
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              A complete platform built for the realities of South African schools,
              scalable for the future of AI-powered learning.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <BookOpen className="h-6 w-6" />,
                title: 'Smart Assignments',
                description: 'Create, distribute, and grade assignments with AI assistance. Support for multiple formats and automatic feedback.',
                color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
              },
              {
                icon: <BarChart2 className="h-6 w-6" />,
                title: 'Progress Analytics',
                description: 'Real-time dashboards for learners, teachers, and parents. Track performance trends and identify areas for improvement.',
                color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
              },
              {
                icon: <Users className="h-6 w-6" />,
                title: 'Parent Engagement',
                description: 'Keep parents informed with automatic updates on grades, attendance, and school announcements.',
                color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
              },
              {
                icon: <Brain className="h-6 w-6" />,
                title: 'AI-Ready Architecture',
                description: 'Built for the future with AI integration points throughout — personalized learning paths, intelligent feedback, and more.',
                color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
              },
              {
                icon: <Shield className="h-6 w-6" />,
                title: 'Secure & Private',
                description: 'POPIA-compliant data handling. Role-based access ensures every user sees only what they should.',
                color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
              },
              {
                icon: <Globe className="h-6 w-6" />,
                title: 'All 11 Languages',
                description: 'Built with South Africa\'s linguistic diversity in mind. Multi-language support coming with AI translation.',
                color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400',
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 hover:shadow-md transition-shadow"
              >
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${feature.color}`}
                >
                  {feature.icon}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="roles" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">
              One Platform, Every Role
            </h2>
            <p className="text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
              SLATE gives every member of the school community a tailored experience.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                role: 'Learner',
                icon: <GraduationCap className="h-8 w-8" />,
                color: 'border-green-500 dark:border-green-600',
                bg: 'bg-green-50 dark:bg-green-900/20',
                iconColor: 'text-green-600 dark:text-green-400',
                features: ['View assignments', 'Track grades', 'Class schedule', 'Submit work'],
              },
              {
                role: 'Teacher',
                icon: <BookOpen className="h-8 w-8" />,
                color: 'border-blue-500 dark:border-blue-600',
                bg: 'bg-blue-50 dark:bg-blue-900/20',
                iconColor: 'text-blue-600 dark:text-blue-400',
                features: ['Manage classes', 'Create assignments', 'Grade submissions', 'Track progress'],
              },
              {
                role: 'Parent',
                icon: <Users className="h-8 w-8" />,
                color: 'border-yellow-500 dark:border-yellow-600',
                bg: 'bg-yellow-50 dark:bg-yellow-900/20',
                iconColor: 'text-yellow-600 dark:text-yellow-400',
                features: ["Monitor child's grades", 'View attendance', 'School announcements', 'Message teachers'],
              },
              {
                role: 'Administrator',
                icon: <Shield className="h-8 w-8" />,
                color: 'border-red-500 dark:border-red-600',
                bg: 'bg-red-50 dark:bg-red-900/20',
                iconColor: 'text-red-600 dark:text-red-400',
                features: ['Manage school', 'User management', 'View reports', 'Announcements'],
              },
            ].map((item) => (
              <div
                key={item.role}
                className={`rounded-2xl border-2 ${item.color} ${item.bg} p-6 flex flex-col`}
              >
                <div className={`mb-4 ${item.iconColor}`}>{item.icon}</div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                  {item.role}
                </h3>
                <ul className="space-y-2 flex-1">
                  {item.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${item.iconColor}`} />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="mt-6">
                  <Button variant="outline" size="sm" className="w-full">
                    Join as {item.role}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="py-20 bg-green-600 dark:bg-green-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              The Story Behind SLATE
            </h2>
            <p className="text-lg text-green-100 leading-relaxed mb-8">
              The name SLATE draws inspiration from the hand-held writing boards used in South African
              classrooms for generations — a symbol of learning, erasure, and new beginnings.
              We&apos;re taking that humble slate into the digital era, making quality education
              technology accessible to every South African school.
            </p>
            <Link href="/register">
              <Button
                size="lg"
                className="bg-white text-green-700 hover:bg-green-50 focus-visible:ring-white"
              >
                Start Your Journey
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-600">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="font-bold text-slate-900 dark:text-white">SLATE</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              © {new Date().getFullYear()} SLATE Education Platform. Built for South Africa.
            </p>
            <div className="flex items-center gap-6">
              <a href="#" className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">Privacy</a>
              <a href="#" className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">Terms</a>
              <a href="#" className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
