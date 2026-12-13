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
import AuroraField from "./AuroraField";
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
      onUpdate: (self) => {
        const skew = gsap.utils.clamp(-6, 6, self.getVelocity() / -400);
        setters.forEach((set) => set(skew));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <div className="container-main">
      <AuroraField />
      <ScrollProgress />
      <div className="grain" aria-hidden />
      <Cursor />
      <Navbar />
      <MenuOverlay />
      <SocialIcons />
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
            <Career />
            <MeetMe />
            <Achievements />
            <Work />
            <Suspense fallback={null}>
              <DomeGallery />
              <GitHubCarousel />
            </Suspense>
            {isDesktopView && (
              <Suspense fallback={<div>Loading....</div>}>
                <TechStack />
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
