import "./DoctorProfileCopy.css";

type Variant = "bio" | "education" | "experience" | "certification" | "list";

function lines(value: string) {
  return value.split(/\r?\n/).flatMap((line) => line.trim().split(/(?<=[।!?])\s+|(?<=\.)\s+(?=[A-Z])/)).map((line) => line.trim()).filter(Boolean);
}

export function DoctorProfileFacts({ value, variant = "list", bn }: { value: string; variant?: Variant; bn: boolean }) {
  if (variant === "experience") return <p className="doctor-experience-value">{value}</p>;
  if (variant === "bio") {
    const paragraphs = value.split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.replace(/\s*\r?\n\s*/g, " ").trim()).filter(Boolean);
    return <div className="doctor-profile-bio">{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
  }
  let note = "";
  let clean = value;
  if (variant === "certification") {
    const prefix = clean.match(/^(প্রদত্ত তথ্য অনুযায়ী|As provided):\s*/i);
    if (prefix) { note = prefix[1] || ""; clean = clean.slice(prefix[0].length); }
  }
  const certificateMatches = variant === "certification"
    ? [...clean.matchAll(/([^;\n]+?)\s*[—-]?\s*(?:রেজিস্ট্রেশন(?: নম্বর)?|Registration(?: No\.?)?)\s*[:：]?\s*((?:[A-Z]{2,8}\s*[-–]?\s*)?[০-৯0-9]+)[।.]?/gi)]
    : [];
  const items = variant === "certification" && certificateMatches.length
    ? certificateMatches.map((match) => `${match[1]?.trim()} — ${bn ? "রেজিস্ট্রেশন" : "Registration"}: ${match[2]?.replace(/\s+/g, "")}`)
    : variant === "certification" ? clean.split(/;|\n/).map((s) => s.trim()).filter(Boolean) : lines(clean);
  return <div className={`doctor-facts doctor-facts-${variant}`}>
    {note && <p className="doctor-facts-note">{note}</p>}
    <ul className="doctor-facts-list">
      {items.map((item, index) => {
        const registration = item.match(/\s*[—-]?\s*(?:রেজিস্ট্রেশন(?: নম্বর)?|Registration(?: No\.?)?)\s*[:：]?\s*((?:[A-Z]{2,8}\s*[-–]?\s*)?[০-৯0-9]+)[।.]?$/i);
        if (registration && registration.index !== undefined) {
          return <li key={index} className="doctor-credential-fact">
            <span className="doctor-fact-label">{item.slice(0, registration.index).replace(/[\s—-]+$/, "")}</span>
            <dl className="doctor-registration-row"><dt>{bn ? "রেজিস্ট্রেশন" : "Registration"}</dt><dd>{registration[1]}</dd></dl>
          </li>;
        }
        return <li key={index}><span>{item}</span></li>;
      })}
    </ul>
  </div>;
}

export function DoctorServiceList({ value }: { value: string }) {
  const items = value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return <ul className="doctor-service-list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}
