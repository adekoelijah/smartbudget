import { SECURITY, TOOLS } from "./content";
import { ICONS } from "./icons";
import { Section } from "./parts";

const Cards = ({ items }) => (
  <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    {items.map((item) => {
      const Icon = ICONS[item.icon];

      return (
        <li key={item.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-5 text-base font-bold text-slate-950">{item.title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
        </li>
      );
    })}
  </ul>
);

export const Tools = () => (
  <Section id="tools" eyebrow="Savings tools" title="Plan the next step" className="bg-slate-50">
    <Cards items={TOOLS} />
  </Section>
);

export const Security = () => (
  <Section id="security" eyebrow="Security" title="What protects your account" intro="Only what the app does today, in plain words.">
    <Cards items={SECURITY} />
  </Section>
);
