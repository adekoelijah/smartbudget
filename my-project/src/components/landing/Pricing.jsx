import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Clock3, Crown, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";

// A plan without `href` cannot be bought yet. Billing has no backend, so the
// paid plan is shown as coming soon instead of opening a checkout that fails.
const PLANS = Object.freeze([
  {
    id: "free",
    name: "Smart Start",
    tagline: "Your personal money system",
    price: "₦0",
    description:
      "Start with a clear view of your income, spending and savings habits, so your budget feels steady instead of stressful.",
    icon: Zap,
    features: [
      "Expense and income tracking",
      "Simple budget planning",
      "Personal savings goals",
      "Essential financial reports",
    ],
    cta: "Start building your budget",
    href: "/signup",
  },
  {
    id: "pro",
    name: "Smart Intelligence",
    tagline: "For a financially disciplined lifestyle",
    price: "₦5,000",
    period: "per month",
    description:
      "Closer budget control, deeper insights and guidance that keeps your money decisions intentional.",
    icon: Crown,
    features: [
      "Live cashflow monitoring",
      "AI spending recommendations",
      "Automated budget alerts",
      "Advanced reporting and trends",
      "Priority SmartBudget tools",
    ],
    cta: "Coming soon",
    featured: true,
  },
]);

const THEMES = Object.freeze({
  standard: {
    card: "border-white/10 bg-white/[0.06]",
    iconBox: "bg-white/10 text-slate-200",
    title: "text-white",
    muted: "text-slate-300",
    divider: "border-white/10",
    feature: "text-slate-200",
    check: "text-cyan-300",
  },
  featured: {
    card: "border-blue-300 bg-white shadow-[0_30px_100px_rgba(37,99,235,0.25)]",
    iconBox: "bg-blue-50 text-blue-600",
    title: "text-slate-950",
    muted: "text-slate-600",
    divider: "border-slate-200",
    feature: "text-slate-700",
    check: "text-blue-600",
  },
});

const BUTTON = "flex h-14 w-full items-center justify-center gap-3 rounded-2xl font-semibold";

const PlanAction = ({ plan }) => {
  if (!plan.href) {
    return (
      <button type="button" disabled className={`${BUTTON} cursor-not-allowed bg-slate-100 text-slate-500`}>
        <Clock3 size={17} aria-hidden="true" />
        {plan.cta}
      </button>
    );
  }

  return (
    <Link
      to={plan.href}
      className={`${BUTTON} bg-white text-slate-900 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300`}
    >
      {plan.cta}
      <ArrowRight size={17} aria-hidden="true" />
    </Link>
  );
};

const PricingCard = ({ plan }) => {
  const reduceMotion = useReducedMotion();
  const theme = plan.featured ? THEMES.featured : THEMES.standard;
  const Icon = plan.icon;
  const headingId = `plan-${plan.id}`;

  return (
    <motion.article
      aria-labelledby={headingId}
      whileHover={reduceMotion ? undefined : { y: -6 }}
      transition={{ duration: 0.25 }}
      className={`flex h-full flex-col rounded-3xl border p-7 md:p-9 ${theme.card}`}
    >
      <header>
        <div
          className="flex flex-wrap justify-between items-center gap-3"
        >
          <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${theme.iconBox}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          {plan.featured && (
            <span
              className="bg-blue-600 px-3 py-1 rounded-full font-bold text-[11px] text-white uppercase tracking-[0.18em]"
            >
              Coming soon
            </span>
          )}
        </div>
        <h3 id={headingId} className={`mt-5 text-2xl font-bold tracking-tight ${theme.title}`}>
          {plan.name}
        </h3>
        <p className={`mt-1 text-sm ${theme.muted}`}>{plan.tagline}</p>
      </header>

      <p
        className="flex flex-wrap items-baseline gap-2 mt-7"
      >
        <span className={`text-5xl font-bold tracking-tight ${theme.title}`}>{plan.price}</span>
        <span className={`text-sm ${theme.muted}`}>{plan.period ?? "free to use"}</span>
      </p>

      <p className={`mt-5 text-sm leading-7 ${theme.muted}`}>{plan.description}</p>

      <ul className={`mb-9 mt-7 space-y-4 border-t pt-7 ${theme.divider}`}>
        {plan.features.map((feature) => (
          <li key={feature} className={`flex items-start gap-3 text-sm ${theme.feature}`}>
            <CheckCircle2 size={18} className={`mt-px shrink-0 ${theme.check}`} aria-hidden="true" />
            {feature}
          </li>
        ))}
      </ul>

      <div
        className="mt-auto"
      >
        <PlanAction plan={plan} />
      </div>
    </motion.article>
  );
};

const Pricing = () => (
  <section
    aria-labelledby="pricing-heading"
    className="relative bg-[radial-gradient(circle_at_top,rgba(59,130,246,0.2),transparent_35%),linear-gradient(180deg,#020617_0%,#0f172a_48%,#020617_100%)] py-24 md:py-32 overflow-hidden"
  >
    <div
      className="relative mx-auto px-6 max-w-5xl"
    >
      <header
        className="mx-auto max-w-3xl text-center"
      >
        <p
          className="inline-flex items-center gap-2 bg-white/10 px-4 py-2 border border-white/10 rounded-full font-semibold text-[11px] text-blue-100 uppercase tracking-[0.2em]"
        >
          <Sparkles
            size={14}
            className="text-cyan-300"
            aria-hidden="true" /
          >
          Plans built for real money habits
        </p>
        <h2
          id="pricing-heading"
          className="mt-8 font-semibold text-white text-4xl md:text-5xl tracking-tight"
        >
          Choose the plan that fits your money rhythm
        </h2>
        <p
          className="mx-auto mt-5 max-w-2xl text-slate-300 text-base leading-7"
        >
          Start free and build consistency. Paid upgrades are on the way for when you want smarter
          visibility into what you earn and spend.
        </p>
      </header>

      <div
        className="gap-6 grid md:grid-cols-2 mt-14"
      >
        {PLANS.map((plan) => (
          <PricingCard key={plan.id} plan={plan} />
        ))}
      </div>

      <p
        className="flex justify-center items-center gap-2 mt-10 text-slate-400 text-sm text-center"
      >
        <ShieldCheck
          size={16}
          className="text-emerald-400 shrink-0"
          aria-hidden="true" /
        >
        Paid plans are not on sale yet. Nothing on this page will charge you.
      </p>
    </div>
  </section>
);

export default Pricing;
