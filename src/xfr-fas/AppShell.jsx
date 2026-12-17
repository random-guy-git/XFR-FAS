
import { useState } from "react";
import StarterApp from "../App.jsx";
import XfrApp from "./XfrApp.jsx";

export default function AppShell() {
  const [showStarter, setShowStarter] = useState(false);

  if (showStarter) {
    return (
      <div className="starter-preview">
        <div className="starter-preview-bar">
          <span>Original Vite starter screen</span>

          <button onClick={() => setShowStarter(false)}>
            Return to XFR-FAS
          </button>
        </div>

        <StarterApp />
      </div>
    );
  }

  return (
    <XfrApp
      onShowStarter={() => setShowStarter(true)}
    />
  );
}
