import { Link } from "react-router-dom";

export default function CadenceBrand({ to = "/", label = "Cadence home" }) {
  return (
    <Link to={to} className="cad-brand" aria-label={label}>
      <span className="cad-brand-mark" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="3.5" cy="8" r="2" fill="currentColor" />
          <circle cx="12.5" cy="3.5" r="2" fill="currentColor" />
          <circle cx="12.5" cy="12.5" r="2" fill="currentColor" />
          <path
            d="M5.2 7.1L10.8 4.4M5.2 8.9L10.8 11.6"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span>cadence</span>
    </Link>
  );
}
