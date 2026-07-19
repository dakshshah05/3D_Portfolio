import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { createPortal } from "react-dom";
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
    link: "https://github.com/dakshshah05",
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
    link: "https://github.com/dakshshah05",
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
    link: "https://github.com/dakshshah05",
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
];

const Work = () => {
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  return (
    <div className="work-section" id="work">
      <div className="work-container section-container">
        <h2>
          My <span>Projects</span>
        </h2>

        {/* Projects Grid */}
        <div className="project-grid">
          {projects.map((project, index) => {
            const layoutId = `expandable-card-${project.title}`;
            return (
              <motion.div
                key={index}
                layoutId={layoutId}
                onClick={() => setActiveProject(project)}
                className="project-card"
                whileHover="hover"
                data-cursor="disable"
              >
                <div className="project-card-image-container">
                  <motion.img
                    layoutId={`image-${layoutId}`}
                    src={project.image}
                    alt={project.title}
                    className="project-card-img"
                    variants={{
                      hover: { scale: 1.05 },
                    }}
                    transition={{ duration: 0.3 }}
                  />
                  <div className="project-card-overlay" />
                </div>
                
                <div className="project-card-info">
                  <motion.p
                    layoutId={`category-${layoutId}`}
                    className="project-card-category"
                  >
                    {project.category}
                  </motion.p>
                  <motion.h3
                    layoutId={`title-${layoutId}`}
                    className="project-card-title"
                  >
                    {project.title}
                  </motion.h3>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Expandable Details Modal Overlay */}
        {typeof document !== "undefined" && createPortal(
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
                        View Source Code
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
