import "./DoctorProfileCopy.css";

export function DoctorProfileParagraphs({ value }: { value: string }) {
  const paragraphs = value.split(/\n\s*\n/).filter((part) => part.trim()).flatMap((part) => {
    if (part.length < 320 || part.includes("\n")) return [part];
    const sentences = part.split(/(?<=[।.!?])\s+/);
    const chunks: string[] = [];
    let current = "";
    for (const sentence of sentences) {
      if (current && current.length + sentence.length > 260) {
        chunks.push(current);
        current = "";
      }
      current += `${current ? " " : ""}${sentence}`;
    }
    if (current) chunks.push(current);
    return chunks;
  });
  return <div className="doctor-detail-copy">{paragraphs.map((part, i) => <p key={i}>{part}</p>)}</div>;
}

export function DoctorServiceList({ value }: { value: string }) {
  const items = value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  return <ul className="doctor-service-list">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>;
}
