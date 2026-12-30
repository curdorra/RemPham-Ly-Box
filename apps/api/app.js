// Vercel's entry file. It has to import express to be recognised, and it serves the code
// `npm run vercel-build` compiled, the same as Render. Everywhere else, src/server.ts listens.
import "express";
import { createApp } from "./dist/app.js";

export default createApp();
