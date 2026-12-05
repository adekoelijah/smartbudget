import { useEffect } from "react";
import { useLocation } from "react-router-dom";

import { CallToAction, LandingFooter, Pricing, Questions } from "../components/landing/Closing";
import { Security, Tools } from "../components/landing/Details";
import Hero from "../components/landing/Hero";
import IntroVideo from "../components/landing/IntroVideo";
import LandingNav from "../components/landing/LandingNav";
import MoneyFlow from "../components/landing/MoneyFlow";
import ProductTour from "../components/landing/ProductTour";
import { LINK } from "../components/landing/styles";

// The order answers a visitor's questions: what is it, what happens to my money,
// what does it look like, can I trust it, what does it cost.
const Landing = () => {
  const { hash } = useLocation();

  // The page loads lazily, so the browser cannot jump to a linked section itself.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="bg-white text-slate-900">
      <a href="#content" className={`sr-only z-50 bg-white px-4 py-3 text-sm font-bold focus:not-sr-only focus:absolute focus:left-3 focus:top-3 ${LINK}`}>
        Skip to content
      </a>
      <LandingNav />
      <main id="content">
        <Hero />
        <MoneyFlow />
        <ProductTour />
        <IntroVideo />
        <Tools />
        <Security />
        <Pricing />
        <Questions />
        <CallToAction />
      </main>
      <LandingFooter />
    </div>
  );
};

export default Landing;
