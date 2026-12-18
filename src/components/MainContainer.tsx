import { lazy, PropsWithChildren, Suspense, useEffect, useState } from "react";
import About from "./About";
import Career from "./Career";
import Contact from "./Contact";
import Cursor from "./Cursor";
import Landing from "./Landing";
import Navbar from "./Navbar";
import SocialIcons from "./SocialIcons";
import WhatIDo from "./WhatIDo";
import Work from "./Work";
import setSplitText from "./utils/splitText";
import Marquee from "react-fast-marquee";
import MeetMe from "./MeetMe";
import Achievements from "./Achievements";
import MenuOverlay from "./MenuOverlay";
import ScrollProgress from "./ScrollProgress";
import Journey from "./journey/Journey";
import ScreenWeb from "./ScreenWeb";
import JourneyNav from "./journey/JourneyNav";
import { WHOLE_PAGE } from "./journey/stations";
import Depth from "./journey/Depth";
import Arrival from "./journey/Arrival";
import Manifesto from "./Manifesto";
import Outro from "./Outro";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const DomeGallery = lazy(() => import("./DomeGallery"));
const GitHubCarousel = lazy(() => import("./GitHubCarousel"));

const TechStack = lazy(() => import("./TechStack"));

const MainContainer = ({ children }: PropsWithChildren) => {
  const [isDesktopView, setIsDesktopView] = useState<boolean>(
    window.innerWidth > 1024
  );

  useEffect(() => {
    const resizeHandler = () => {
      setSplitText();
      setIsDesktopView(window.innerWidth > 1024);
    };
    resizeHandler();
    window.addEventListener("resize", resizeHandler);
    return () => {
      window.removeEventListener("resize", resizeHandler);
    };
  }, [isDesktopView]);

  // Scroll-velocity motion: marquee and [data-skew] blocks lean and stretch
  // with how hard you scroll, then settle back.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = gsap.utils.toArray<HTMLElement>(".marquee-divider, [data-skew]");
    const setters = targets.map((t) => gsap.quickTo(t, "skewY", { duration: 0.5, ease: "power3" }));
    const st = ScrollTrigger.create({
      start: 0,
      end: WHOLE_PAGE,
      onUpdate: (self) => {
        const skew = gsap.utils.clamp(-6, 6, self.getVelocity() / -400);
        setters.forEach((set) => set(skew));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <div className="container-main">
      <Journey />
      <ScreenWeb />
      <ScrollProgress />
      <div className="grain" aria-hidden />
      <Cursor />
      <Navbar />
      <MenuOverlay />
      <SocialIcons />
      <JourneyNav />
      {isDesktopView && children}
      <div id="smooth-wrapper">
        <div id="smooth-content">
          <div className="container-main">
            <Landing>{!isDesktopView && children}</Landing>
            <About />
            <WhatIDo />
            <Manifesto />
            <div className="marquee-divider">
              <Marquee speed={65} gradient={false} direction="left">
                <span className="marquee-text">AI &amp; MACHINE LEARNING • LLM SECURITY • FULL-STACK DEVELOPMENT • SOFTWARE &amp; ML @ ALCATEL-LUCENT ENTERPRISE • GROWTH @ PLANIGO • COMPUTER VISION • ALGORITHMS • PYTHON • REACT • TYPESCRIPT • FASTAPI • &nbsp;</span>
              </Marquee>
            </div>
            <Arrival island="career" title="Bengaluru" note="The offices where I build software and machine learning." />
            <Depth>
              <Career />
            </Depth>
            <Arrival island="meet" title="Say cheese" note="The person behind the projects." />
            <Depth>
              <MeetMe />
            </Depth>
            <Arrival island="wins" title="The trophy shelf" note="Two first places, a hackathon and a certificate from NASA." />
            <Achievements />
            <Work />
            <Suspense fallback={null}>
              <Depth>
                <DomeGallery />
              </Depth>
              <Arrival island="github" title="Built block by block" note="Every repository adds to the skyline." />
              <Depth>
                <GitHubCarousel />
              </Depth>
            </Suspense>
            {isDesktopView && (
              <Suspense fallback={<div>Loading....</div>}>
                <Arrival island="tech" title="Under the hood" note="The languages, frameworks and tools I work with." />
                <Depth>
                  <TechStack />
                </Depth>
              </Suspense>
            )}
            <Outro />
            <Contact />
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainContainer;
