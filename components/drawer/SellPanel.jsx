export default function SellPanel({ busy, onSubmit, device, assessed }) {
  return (
    <form onSubmit={onSubmit} className="mt-5 grid gap-3">
      <input required name="name" placeholder="Your name" />
      <input required name="phone" pattern="[0-9]{10}" placeholder="Mobile number" />
      <input required name="device" aria-label="Device brand and model" placeholder="Device brand and model" defaultValue={device} readOnly={assessed} />
      <select name="condition">
        <option>Excellent</option>
        <option>Good</option>
        <option>Fair</option>
        <option>Damaged</option>
      </select>
      <button className="btn-primary w-full" disabled={busy}>Request a quote</button>
    </form>
  );
}
