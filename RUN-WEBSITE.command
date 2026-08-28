#!/bin/bash
# Double-click to start the MAFIA WORLDWIDE site.
# Runs the copy sitting next to this file.
cd "$(dirname "$0")/website" || {
  echo "Could not find the 'website' folder next to this launcher."
  echo "Press any key to close."; read -n 1; exit 1;
}
echo "Starting MAFIA WORLDWIDE..."
echo "Open your browser at: http://localhost:5173"
echo "Close this window to stop the site."
echo
npm run dev
