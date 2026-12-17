import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import XfrApp from "./xfr-fas/XfrApp.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <XfrApp />
  </StrictMode>
);