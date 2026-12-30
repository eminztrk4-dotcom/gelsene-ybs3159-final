import { cpSync } from "node:fs";

cpSync("dist", "public", { recursive: true });
console.log("Copied the static site from dist/ to public/ for Vercel.");
