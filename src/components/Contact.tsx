import { MdArrowOutward, MdCopyright } from "react-icons/md";
import "./styles/Contact.css";

const Contact = () => {
  return (
    <div className="contact-section section-container" id="contact">
      <div className="contact-container">
        <h3>Contact</h3>
        <div className="contact-flex">
          <div className="contact-box">
            <h4>Connect</h4>
            <p>
              <a
                href="mailto:dakshshah215@gmail.com"
                data-cursor="disable"
              >
                dakshshah215@gmail.com
              </a>
            </p>
            <p>
              <a
                href="tel:7665424588"
                data-cursor="disable"
              >
                +91 7665424588
              </a>
            </p>
            <p>
              <a
                href="https://linkedin.com/in/daksh-kumar-shah"
                target="_blank"
                rel="noreferrer"
                data-cursor="disable"
              >
                LinkedIn — daksh-kumar-shah
              </a>
            </p>
            <h4>Education</h4>
            <p>
              Bachelor of Computer Applications (BCA), Christ (Deemed to be University), Bengaluru — 2024–2027
            </p>
          </div>
          <div className="contact-box">
            <h4>Social</h4>
            <a
              href="https://github.com/dakshshah05"
              target="_blank"
              rel="noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              GitHub <MdArrowOutward />
            </a>
            <a
              href="https://linkedin.com/in/daksh-kumar-shah"
              target="_blank"
              rel="noreferrer"
              data-cursor="disable"
              className="contact-social"
            >
              LinkedIn <MdArrowOutward />
            </a>
          </div>
          <div className="contact-box">
            <h2>
              Designed and Developed <br /> by <span>Daksh Kumar Shah</span>
            </h2>
            <h5>
              <MdCopyright /> 2026
            </h5>
            <p className="contact-credit">
              Spider-Man model:{" "}
              <a href="https://sketchfab.com/3d-models/spiderman-no-way-home-4e33ff9ba0404d3abf60cc3e069b4dcd" target="_blank" rel="noreferrer">
                "Spiderman no way home"
              </a>{" "}
              by GavrielBaryshnikov,{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                CC BY 4.0
              </a>
              , rigged and animated for this site.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
