"use client";

import {
  TerminalSquare,
  AppWindow,
  Smartphone,
} from "lucide-react";

export default function ConsoleFooter() {
  return (
    <footer className="console-footer">

      <div className="console-footer-left">

        <span>
          <TerminalSquare size={15} />
          CloudShell
        </span>

        <span>
          <AppWindow size={15} />
          Agent Toolkit for AWS
        </span>

        <span>Feedback</span>

        <span>
          <Smartphone size={15} />
          Console Mobile App
        </span>

      </div>

      <div className="console-footer-right">

        <span className="console-disclaimer">
          Unofficial AWS Route 53 simulation
        </span>

        <a
          href="https://aws.amazon.com/privacy/"
          target="_blank"
          rel="noreferrer"
        >
          Privacy
        </a>

        <a
          href="https://aws.amazon.com/terms/"
          target="_blank"
          rel="noreferrer"
        >
          Terms
        </a>

      </div>

    </footer>
  );
}