import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Head of Growth &amp; Operations</h4>
                <h5>Planigo · Bengaluru</h5>
              </div>
              <h3>NOW</h3>
            </div>
            <p>
              Aug 2025 – Present. Leading tech-driven growth initiatives using AI, automation,
              and data analytics. Optimizing user acquisition, retention, and monetization
              through data-driven strategies. Collaborating with product and engineering teams
              to build scalable, customer-centric solutions.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>BCA Student</h4>
                <h5>Christ (Deemed to be University) · Bengaluru</h5>
              </div>
              <h3>2024–27</h3>
            </div>
            <p>
              June 2024 – May 2027. Pursuing Bachelor of Computer Applications (BCA). Focused on
              AI/ML, Python, and Full-Stack Development. Active developer in hackathons and technical
              competitions, achieving 1st place awards in debugging and science day challenges.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;
