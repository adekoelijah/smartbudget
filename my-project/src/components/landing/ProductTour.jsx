import { Check } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { TOUR } from "./content";
import { Screen, Section } from "./parts";
import { LINK } from "./styles";
import { readTour } from "./landingView";

const ProductTour = () => {
  const [params, setParams] = useSearchParams();
  const active = readTour(params, TOUR);

  return (
    <Section id="product" eyebrow="Product" title="See it before you sign up" intro="These are screenshots of the working app." className="bg-slate-50">
      <div role="group" aria-label="Choose a screen" className="flex flex-wrap gap-2">
        {TOUR.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === active.id}
            onClick={() => setParams({ screen: id }, { replace: true, preventScrollReset: true })}
            className={`min-h-11 rounded-full px-5 text-sm font-semibold transition ${LINK} ${
              id === active.id ? "bg-slate-950 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div aria-live="polite">
          <h3 className="text-2xl font-extrabold tracking-tight text-slate-950">{active.title}</h3>
          <ul className="mt-5 space-y-3">
            {active.points.map((point) => (
              <li key={point} className="flex gap-3 text-sm leading-6 text-slate-600">
                <Check className="mt-1 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <figure className="mx-auto w-full max-w-xs sm:max-w-none">
          <a href={active.image} target="_blank" rel="noreferrer" aria-label={`Open the ${active.label} screenshot full size`} className={`block ${LINK}`}>
            <Screen src={active.image} phoneSrc={active.phoneImage} alt={`${active.label} screen in SmartBudget`} />
          </a>
          <figcaption className="mt-3 text-center text-xs text-slate-500">Sample data. Select the picture to open it full size.</figcaption>
        </figure>
      </div>
    </Section>
  );
};

export default ProductTour;
