import { createFileRoute } from "@tanstack/react-router";
import { Shell } from "@/components/Shell";
import { AboutEcory } from "@/components/AboutEcory";
import { useStore } from "@/lib/store";
export const Route=createFileRoute("/about")({component:About});
function About(){const {lang}=useStore();return <Shell title={lang==="bn"?"আমাদের সম্পর্কে":"About"}><AboutEcory bn={lang==="bn"}/></Shell>;}
