import { motion, useReducedMotion } from "framer-motion";
import { Activity, BarChart3, BrainCircuit, ShieldCheck, Sparkles, Target, Wallet } from "lucide-react";

// Class names are written in full so Tailwind can find them.
const FEATURES = Object.freeze([
  {
    title: "Smart budgeting",
    description: "Organize income, expenses and financial goals into a clear spending plan.",
    icon: Wallet,
    iconClassName: "bg-blue-50 text-blue-600",
    glowClassName: "bg-blue-400/20",
  },
  {
    title: "Real-time cashflow",
    description: "Follow every movement of money with an up-to-date view of what comes in and goes out.",
    icon: Activity,
    iconClassName: "bg-emerald-50 text-emerald-600",
    glowClassName: "bg-emerald-400/20",
  },
  {
    title: "Financial insights",
    description: "Understand your spending behaviour through recommendations and patterns.",
    icon: BrainCircuit,
    iconClassName: "bg-violet-50 text-violet-600",
    glowClassName: "bg-violet-400/20",
  },
  {
    title: "Reports and analytics",
    description: "Turn your financial activity into reports and trends that inform your next decision.",
    icon: BarChart3,
    iconClassName: "bg-amber-50 text-amber-600",
    glowClassName: "bg-amber-400/20",
  },
  {
    title: "Account security",
    description: "Secure sign-in and privacy controls help keep your financial information yours.",
    icon: ShieldCheck,
    iconClassName: "bg-teal-50 text-teal-600",
    glowClassName: "bg-teal-400/20",
  },
  {
    title: "Goal-based planning",
    description: "Set targets, track progress and build steady habits toward your financial goals.",
    icon: Target,
    iconClassName: "bg-rose-50 text-rose-600",
    glowClassName: "bg-rose-400/20",
  },
]);

const GRID_VARIANTS = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const CARD_VARIANTS = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const FeatureCard = ({ feature }) => {
  const Icon = feature.icon;

  return (
    <motion
      .li
      variants={CARD_VARIANTS}
      className="
        relative overflow-hidden
        p-7
        bg-white
        border border-slate-200 rounded-3xl
        shadow-sm hover:shadow-xl transition-shadow duration-300
        group
      "
    >
      <div
        aria-hidden="true"
        className={`absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-60 blur-3xl transition-opacity group-hover:opacity-100 ${feature.glowClassName}`}
      />
      <div className={`relative flex h-12 w-12 items-center justify-center rounded-2xl ${feature.iconClassName}`}>
        <Icon size={22} aria-hidden="true" />
      </div>
      <h3
        className="
          relative
          mt-6
          font-semibold text-slate-900 text-lg tracking-tight
        "
      >{feature.title}</h3>
      <p
        className="
          relative
          mt-2
          text-slate-600 text-sm leading-6
        "
      >{feature.description}</p>
    </motion.li>
  );
};

const Features = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="features-heading"
      className="
        relative overflow-hidden
        py-24 md:py-32
        bg-slate-50
      "
    >
      <div
        aria-hidden="true"
        className="
          absolute inset-0
          pointer-events-none
        "
      >
        <div
          className="
            absolute inset-0
            opacity-40
            [background-image:linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)]
            [background-size:70px_70px]
            [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]
          "
          /
        >
        <div
          className="
            left-1/2 absolute
            w-[600px] h-[600px]
            bg-blue-400/20
            rounded-full
            blur-[140px]
            -top-52 -translate-x-1/2
          "
          /
        >
      </div>

      <div
        className="
          relative
          max-w-6xl
          mx-auto px-6
        "
      >
        <header
          className="
            max-w-3xl
            mx-auto
            text-center
          "
        >
          <p
            className="
              inline-flex items-center
              px-4 py-2
              font-semibold text-slate-600 text-xs
              bg-white
              border border-slate-200 rounded-full
              shadow-sm
              gap-2
            "
          >
            <Sparkles
              size={14}
              className="
                text-blue-500
              "
              aria-hidden="true" /
            >
            Smart financial ecosystem
          </p>
          <h2
            id="features-heading"
            className="
              mt-7
              font-bold text-slate-900 text-4xl md:text-5xl tracking-tight
            "
          >
            Everything your money needs, in one place
          </h2>
          <p
            className="
              max-w-2xl
              mx-auto mt-5
              text-slate-600 text-base leading-7
            "
          >
            SmartBudget brings budgeting, financial analytics, security and goal planning together in
            one personal finance platform.
          </p>
        </header>

        <motion
          .ul
          variants={GRID_VARIANTS}
          // With reduced motion the cards start in their final state.
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          className="
            grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3
            mt-14
            gap-6
          "
        >
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.title} feature={feature} />
          ))}
        </motion.ul>
      </div>
    </section>
  );
};

export default Features;
