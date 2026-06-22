import { PropsWithChildren } from "react";
import "./styles/Landing.css";

const Landing = ({ children }: PropsWithChildren) => {
  return (
    <>
      <div className="landing-section" id="landingDiv">
        <div className="landing-container">
          <div className="landing-intro">
            <h2>Hello! I'm</h2>
            <h1>
              DAKSH
              <br />
              <span>KUMAR SHAH</span>
            </h1>
          </div>
          <div className="landing-info">
            <h3>BCA Student &</h3>
            <h2 className="landing-info-h2">
              <div className="landing-h2-1">AI/ML</div>
              <div className="landing-h2-2">Full-Stack</div>
            </h2>
            <h2>
              <div className="landing-h2-info">Full-Stack</div>
              <div className="landing-h2-info-1">AI/ML</div>
            </h2>
          </div>
        </div>
        {children}
      </div>
    </>
  );
};

export default Landing;
