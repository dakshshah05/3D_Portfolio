/** A clear stretch of page where the camera reaches an island before its section begins. */
const Arrival = ({ island, title, note }: { island: string; title: string; note: string }) => (
  <div className="arrival" data-island={island}>
    <div>
      <h2>{title}</h2>
      <p>{note}</p>
    </div>
  </div>
);

export default Arrival;
