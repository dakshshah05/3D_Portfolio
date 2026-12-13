import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { MdArrowBack, MdArrowForward } from "react-icons/md";
import "./styles/Work.css";

interface Project {
  title: string;
  category: string;
  tools: string;
  image: string;
  link: string;
  content: React.ReactNode;
}

const projects: Project[] = [
  {
    title: "Know About India",
    category: "Interactive Geographic & Cultural Platform",
    tools: "JavaScript, Node.js, APIs, JSON, Git",
    image: "/images/know_about_india.png",
    link: "https://knowaboutindia-gamma.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          An interactive platform designed to explore and learn about the diverse states and territories of India.
          Featuring dynamic state-wise maps, demographic data, and rich cultural insights, this platform acts as an educational and informative geographic hub.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Dynamic state-wise maps and cultural insights.</li>
            <li>Real-time weather and forex API integrations for live data visualization.</li>
            <li>Fully responsive design built for both desktop and mobile viewports.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Served as the Full-Stack Developer, managing the frontend UI layout, interactive SVG map configurations, backend API services, and dataset integration.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Smart Energy Monitoring System",
    category: "IoT, Automation & Computer Vision Platform",
    tools: "Python, OpenCV, Automation, React.js",
    image: "/images/smart_energy.png",
    link: "https://smart-energy-system-beta.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          An intelligent hardware-software energy management solution built to monitor, analyze, and optimize electricity consumption in real-time.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Real-time appliance monitoring and power draw diagnostics.</li>
            <li>Integrated computer vision using OpenCV for automatic workflow triggers and active device detection.</li>
            <li>Automation scripts for smart power cut-offs to prevent over-consumption.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Designed the automation workflow pipelines, configured OpenCV capture systems for smart object detection, and built the React analytics dashboard interface.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Campus Resources",
    category: "Centralized Academic Sharing Portal",
    tools: "React, Supabase, JavaScript, Vercel",
    image: "/images/campus_resources.png",
    link: "https://alt-f4-christ-vtxx.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          Developed during a high-stakes 48-hour hackathon, this platform provides a centralized, secure repository for university students to share, find, and discuss study materials, exam notes, and syllabi.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Centralized file-sharing indexing for quick subject searches.</li>
            <li>Supabase cloud database storage integration for real-time downloads and uploads.</li>
            <li>Fully secure student authentication and resource authorization.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Coordinated the cloud databases configuration on Supabase, designed the frontend card layout, and successfully deployed the app to Vercel for public access.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Hojai Food Pvt Ltd",
    category: "Corporate Web Platform",
    tools: "React.js, HTML, CSS, JavaScript",
    image: "/images/hojai_food.png",
    link: "https://hojai-food.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          A modern digital platform developed to represent the operations, product catalog, and brand presence of Hojai Food Product Private Limited in the food processing and flour milling industry.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Comprehensive product catalog showcasing grain and flour milling variants.</li>
            <li>Detailed operational history and manufacturing process overview.</li>
            <li>Clean, responsive business communication pathways and inquiry forms.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Developed the frontend interface, styled the product grid layouts using modern UI guidelines, and optimized load times for corporate assets.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "SDG Registration & ID Generator",
    category: "Full-Stack Registration & Automation App",
    tools: "Node.js, Express, React, MongoDB, APIs",
    image: "/images/sdg_registration.png",
    link: "https://sdg-registration.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          A full-stack web application designed to automate event registration and ID card generation processes for SDG-related initiatives and academic gatherings.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Streamlined student registration forms with secure image upload capabilities.</li>
            <li>Automated ID card generation engine compiling user details into print-ready PDF/image layouts.</li>
            <li>Administrative dashboard panel to manage registrations and exports.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Configured the full-stack database schemas, designed the automated canvas rendering script for compiling ID card elements, and set up Express server routes.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Legal Saathi",
    category: "AI Chatbot & RAG Assistant",
    tools: "Python, LangChain, RAG, OpenAI API, Streamlit",
    image: "/images/legal_saathi.png",
    link: "https://legal-sathi-rho.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          A Retrieval-Augmented Generation (RAG) based legal assistant chatbot trained on legal codes and documents to answer complex inquiries and summarize statutes.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Intelligent legal query matching utilizing vector databases.</li>
            <li>Detailed citation of sources and legal codes supporting the chatbot answers.</li>
            <li>User-friendly dashboard interface for text queries and document uploads.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Built the RAG pipeline using LangChain, configured document parsing scripts, and integrated OpenAI API connections for structured summarizations.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Seva Setu",
    category: "NGO Coordination Platform",
    tools: "React, Node.js, SQL, Supabase",
    image: "/images/seva_setu.png",
    link: "https://seva-setu-pink.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          A centralized, feature-rich community portal connecting volunteers, donors, and non-profit organizations to streamline donation drives, campaigns, and scheduling.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Volunteering opportunity matching based on coordinates and interests.</li>
            <li>Secure donation portal integration with real-time campaign progression trackers.</li>
            <li>NGO registration system with verified catalog listings and resource sharing tables.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Managed database schema tables on Supabase, designed the map integrations for volunteering drives, and developed the donor checkout layouts.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Aura AI",
    category: "AI Task Automation Agent",
    tools: "Python, LLMs, Automation, SMTP, APIs",
    image: "/images/aura_ai.png",
    link: "https://nlp-project-kappa.vercel.app/",
    content: (
      <div className="project-detail-content">
        <p className="project-desc">
          A workflow automation AI agent designed to perform complex operations asynchronously, including gathering information, compiling research into PDFs, and emailing reports.
        </p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            <li>Dynamic PDF document compilation engine driven by user prompt parameters.</li>
            <li>Automated email delivery pipeline configured with SMTP routing.</li>
            <li>Multi-agent orchestration workflows allowing complex chain of thought execution.</li>
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>
            Constructed the core agent workflow pipeline, configured SMTP email dispatch libraries, and designed the PDF generator templates.
          </p>
        </div>
      </div>
    ),
  },
  ...[
    {
      title: "GoldenHour Router",
      category: "Algorithm Visualizer · Emergency Dispatch",
      tools: "JavaScript, Canvas, DP Bitmask, Branch & Bound",
      image: "/images/goldenhour.webp",
      link: "https://daa-woad.vercel.app/",
      desc: "An interactive solver for the Minimum Total Weighted Latency Problem (the Traveling Repairman Problem with priority weights), built for disaster-relief dispatch and triage logistics.",
      features: [
        "Tactical map canvas: add, drag and delete hospitals, clinics and shelters with urgency weights.",
        "Three solvers written from scratch: exact DP with bitmask, Branch & Bound backtracking and a greedy heuristic.",
        "Live ambulance simulation with a weighted-delay penalty counter and a “Greedy Trap” preset that shows where heuristics fail.",
      ],
      role: "Designed the algorithms, the visual urgency system and the real-time route animation.",
    },
    {
      title: "OWASP AI Security POC",
      category: "LLM & Agentic AI Security Research",
      tools: "Python, FastAPI, Claude, Gemini, MCP",
      image: "/images/owasp_ai.webp",
      link: "https://github.com/dakshshah05/owasp-ai-security-poc",
      desc: "A proof-of-concept that demonstrates the OWASP LLM Top 10 and Agentic AI Top 10 (2026) risks with live attack simulations and mitigations tested on Claude and Gemini.",
      features: [
        "11 risk categories and 35+ test cases: prompt injection, goal hijack, tool misuse, memory poisoning and MCP risks.",
        "Deliberately vulnerable chatbot and tool-using agent, paired with a mitigation layer for every risk.",
        "Live dashboard that runs the attacks and compares vulnerable and protected behaviour.",
      ],
      role: "Built the FastAPI backend, the agent with sandboxed tools, the mitigation suite and the automated test runner.",
    },
    {
      title: "ProofPilot AI",
      category: "Evidence-first Research Workspace",
      tools: "React, TypeScript, React Flow, Tailwind, Motion",
      image: "/images/proofpilot.webp",
      link: "https://github.com/dakshshah05/ProofPilot",
      desc: "A BharatCode submission: a research workspace where every claim is backed by sources, with an evidence graph, a source inspector and a printable Evidence Passport.",
      features: [
        "Cinematic landing page and a local research workspace with streaming progress UI.",
        "React Flow evidence graph that is lazy-loaded only when opened.",
        "Honest error handling: no fabricated success, clearly labelled demo data.",
      ],
      role: "Designed and built the full interface and the research-service client contract.",
    },
    {
      title: "Maitri — Homemade with Love",
      category: "Food Brand Website & Ordering",
      tools: "React 19, Vite, TypeScript, Motion",
      image: "/images/maitri.webp",
      link: "https://maitri-vert.vercel.app/",
      desc: "Website for a homemade vegetarian food brand, with a flip-book menu, a live cake designer and QR-linked cooking guides. Orders go straight to WhatsApp.",
      features: [
        "Cake designer: pick size, flavour and design, see a live drawing and an estimated price.",
        "Ready-to-eat guides with a water calculator and a cooking timer, linked from printable QR stickers.",
        "Static, fast and tested: cart maths and menu consistency covered by tests.",
      ],
      role: "Sole designer and developer, from brand feel to deployment.",
    },
    {
      title: "Search Agent Visualizer",
      category: "AI Search Algorithms, Animated",
      tools: "React, JavaScript, Graph Algorithms",
      image: "/images/search_agent.webp",
      link: "https://ai-cia-pearl.vercel.app/",
      desc: "A premium interactive visualizer showing how an AI agent searches a tree from start state to goal, step by step.",
      features: [
        "BFS, DFS, UCS, Depth-Limited, Iterative Deepening and Bidirectional search.",
        "Playback controls with frontier and explored-set highlighting.",
        "Comparison dashboard for path cost, nodes expanded and completeness.",
      ],
      role: "Implemented every algorithm and the animated graph renderer.",
    },
  ].map((p) => ({
    title: p.title,
    category: p.category,
    tools: p.tools,
    image: p.image,
    link: p.link,
    content: (
      <div className="project-detail-content">
        <p className="project-desc">{p.desc}</p>
        <div className="project-detail-section">
          <h4>Key Features</h4>
          <ul>
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div className="project-detail-section">
          <h4>Role & Contribution</h4>
          <p>{p.role}</p>
        </div>
      </div>
    ),
  })),
];

export { projects };

const Work = () => {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const targetRotation = useRef(0);

  const rotateTo = (index: number) => {
    let diff = index - currentIndex;
    const anglePerCard = 360 / projects.length;
    targetRotation.current = targetRotation.current - diff * anglePerCard;

    const wrappedIndex = ((index % projects.length) + projects.length) % projects.length;
    setCurrentIndex(wrappedIndex);

    if (trackRef.current) {
      gsap.to(trackRef.current, {
        rotateY: targetRotation.current,
        duration: 0.8,
        ease: "power2.out",
      });
    }
  };

  const handleNext = () => {
    rotateTo(currentIndex + 1);
  };

  const handlePrev = () => {
    rotateTo(currentIndex - 1);
  };

  const handleCardClick = (projectIndex: number, project: Project) => {
    if (projectIndex === currentIndex) {
      setActiveProject(project);
    } else {
      let diff = projectIndex - currentIndex;
      const half = projects.length / 2;
      if (diff > half) {
        diff -= projects.length;
      } else if (diff < -half) {
        diff += projects.length;
      }
      rotateTo(currentIndex + diff);
    }
  };

  return (
    <div className="work-section" id="work">
      <div className="work-container section-container">
        <h2>
          My <span>Projects</span>
        </h2>

        {/* 3D Carousel Scene */}
        <div className="carousel-3d-wrapper">
          {/* Prev Arrow */}
          <button
            className="carousel-3d-arrow carousel-3d-arrow-left"
            onClick={handlePrev}
            aria-label="Previous project"
            data-cursor="disable"
          >
            <MdArrowBack />
          </button>

          <div className="carousel-3d-scene">
            <div className="carousel-3d-track" ref={trackRef}>
              {projects.map((project, index) => {
                const angle = (360 / projects.length) * index;
                const isCurrent = index === currentIndex;
                return (
                  <div
                    key={index}
                    className={`carousel-3d-card ${isCurrent ? "active" : ""}`}
                    style={{
                      "--card-angle": `${angle}deg`,
                    } as React.CSSProperties}
                    onClick={() => handleCardClick(index, project)}
                    data-cursor="disable"
                  >
                    <div className="project-card-image-container">
                      <img
                        src={project.image}
                        alt={project.title}
                        className="project-card-img"
                      />
                      <div className="project-card-overlay" />
                    </div>

                    <div className="project-card-info">
                      <p className="project-card-category">{project.category}</p>
                      <h3 className="project-card-title">{project.title}</h3>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next Arrow */}
          <button
            className="carousel-3d-arrow carousel-3d-arrow-right"
            onClick={handleNext}
            aria-label="Next project"
            data-cursor="disable"
          >
            <MdArrowForward />
          </button>
        </div>

        {/* Expandable Details Modal Overlay */}
        {typeof document !== "undefined" &&
          createPortal(
            <AnimatePresence>
              {activeProject && (
                <div className="modal-root">
                  {/* Blur Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setActiveProject(null)}
                    className="modal-backdrop"
                  />

                  {/* Expanded Card Modal */}
                  <motion.div
                    layoutId={`expandable-card-${activeProject.title}`}
                    className="modal-card"
                  >
                    {/* Close Button */}
                    <button
                      onClick={() => setActiveProject(null)}
                      className="modal-close-btn"
                      aria-label="Close modal"
                    >
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>

                    {/* Left Side: Image */}
                    <div className="modal-image-side">
                      <motion.img
                        layoutId={`image-expandable-card-${activeProject.title}`}
                        src={activeProject.image}
                        alt={activeProject.title}
                      />
                      <div className="modal-image-gradient" />
                    </div>

                    {/* Right Side: Detailed Info */}
                    <div className="modal-info-side">
                      <motion.p
                        layoutId={`category-expandable-card-${activeProject.title}`}
                        className="modal-category"
                      >
                        {activeProject.category}
                      </motion.p>
                      <motion.h3
                        layoutId={`title-expandable-card-${activeProject.title}`}
                        className="modal-title"
                      >
                        {activeProject.title}
                      </motion.h3>

                      <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        transition={{ delay: 0.2 }}
                        className="modal-scroll-content"
                      >
                        {activeProject.content}

                        <div className="project-detail-section">
                          <h4>Technologies Used</h4>
                          <p className="project-detail-tools">{activeProject.tools}</p>
                        </div>

                        <a
                          href={activeProject.link}
                          target="_blank"
                          rel="noreferrer"
                          className="modal-action-btn"
                        >
                          Visit Live Site
                        </a>
                      </motion.div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>,
            document.body
          )}
      </div>
    </div>
  );
};

export default Work;
