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
                <h4>Software Developer &amp; ML Engineer</h4>
                <h5>Alcatel-Lucent Enterprise</h5>
              </div>
              <h3>NOW</h3>
            </div>
            <p>
              Dec 2026 – Mar 2027. Building software and machine-learning features for enterprise
              networking and communication products. Working with Python and modern ML tooling on
              data pipelines, model training and evaluation, and shipping models as production-ready
              services and APIs. Collaborating with engineering teams through code reviews, testing
              and agile sprints.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Head of Growth &amp; Operations</h4>
                <h5>Planigo · Bengaluru</h5>
              </div>
              <h3>2025</h3>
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
