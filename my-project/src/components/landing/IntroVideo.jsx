import { VIDEO } from "./content";
import { Section } from "./parts";
import { LINK } from "./styles";

const IntroVideo = () => (
  <Section id="tour" eyebrow="Short tour" title="SmartBudget in under a minute" intro="A silent walkthrough of real screens from the app, with captions.">
    {/* Nothing downloads or plays until the visitor asks. Captions are part of the picture. */}
    <video controls playsInline preload="none" poster={VIDEO.poster} className="aspect-video w-full rounded-3xl border border-slate-200 bg-slate-950">
      <source src={VIDEO.src} type="video/webm" />
      Your browser cannot play this video. The steps are written out below.
    </video>
    <details className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-5">
      <summary className={`flex min-h-12 cursor-pointer items-center text-sm font-semibold text-slate-800 ${LINK}`}>Read what the video shows</summary>
      <ol className="list-decimal space-y-2 pb-5 pl-5 text-sm leading-6 text-slate-600">
        {VIDEO.scenes.map((scene) => <li key={scene}>{scene}</li>)}
      </ol>
    </details>
  </Section>
);

export default IntroVideo;
