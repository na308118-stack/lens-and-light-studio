#!/usr/bin/env python3
"""============================================================
   Lens & Light Studio — Development Server
   Serves static files and handles contact/booking form submissions
   ============================================================"""

import json
import os
import mimetypes
from datetime import datetime
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

# Directory where website files are located
WEB_ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(WEB_ROOT, 'data')
PORT = int(os.environ.get('PORT', 8080))
HOST = os.environ.get('HOST', '0.0.0.0')


class RequestHandler(BaseHTTPRequestHandler):
    """HTTP request handler serving static files and API endpoints."""

    # ---- API Handlers ----

    def do_POST(self):
        """Handle POST requests for contact and booking form submissions."""
        parsed = urlparse(self.path)
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')

        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            self._send_json(400, {'error': 'Invalid JSON'})
            return

        # Add timestamp if not present
        if 'timestamp' not in data:
            data['timestamp'] = datetime.now().isoformat()

        os.makedirs(DATA_DIR, exist_ok=True)

        if parsed.path == '/api/contact':
            self._handle_contact(data)
        elif parsed.path == '/api/booking':
            self._handle_booking(data)
        else:
            self._send_json(404, {'error': 'Not found'})

    def _handle_contact(self, data):
        """Store contact form submission to JSON file."""
        filepath = os.path.join(DATA_DIR, 'contact-submissions.json')
        submissions = self._load_json_file(filepath)
        submissions.append(data)
        self._save_json_file(filepath, submissions)
        print(f"[Contact] New submission from {data.get('name', 'Unknown')}")
        self._send_json(200, {'success': True, 'message': 'Contact form submitted'})

    def _handle_booking(self, data):
        """Store booking inquiry to JSON file."""
        filepath = os.path.join(DATA_DIR, 'booking-submissions.json')
        bookings = self._load_json_file(filepath)
        bookings.append(data)
        self._save_json_file(filepath, bookings)
        print(f"[Booking] New inquiry from {data.get('name', 'Unknown')} - Package: {data.get('package', 'N/A')}")
        self._send_json(200, {'success': True, 'message': 'Booking inquiry submitted'})

    # ---- Static File Serving ----

    def do_GET(self):
        """Serve static files."""
        parsed = urlparse(self.path)
        path = parsed.path

        # Default to index.html for root
        if path == '/' or path == '':
            path = '/index.html'

        # Build file path
        filepath = os.path.join(WEB_ROOT, path.lstrip('/'))

        # Security: prevent directory traversal
        real_path = os.path.realpath(filepath)
        if not real_path.startswith(os.path.realpath(WEB_ROOT)):
            self._send_error(403, 'Forbidden')
            return

        # Check if file exists
        if not os.path.isfile(real_path):
            self._send_error(404, 'Not Found')
            return

        # Determine content type
        content_type, _ = mimetypes.guess_type(real_path)
        if content_type is None:
            content_type = 'application/octet-stream'

        # Read and send file
        try:
            with open(real_path, 'rb') as f:
                content = f.read()

            self.send_response(200)
            self.send_header('Content-Type', content_type)
            self.send_header('Content-Length', str(len(content)))
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(content)

        except IOError:
            self._send_error(500, 'Internal Server Error')

    # ---- Helper Methods ----

    def _load_json_file(self, filepath):
        """Load JSON data from a file, returning an empty list if not found."""
        if os.path.exists(filepath):
            try:
                with open(filepath, 'r') as f:
                    return json.load(f)
            except (json.JSONDecodeError, IOError):
                return []
        return []

    def _save_json_file(self, filepath, data):
        """Save JSON data to a file."""
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2)

    def _send_json(self, status, data):
        """Send a JSON response."""
        body = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_error(self, status, message):
        """Send a plain text error response."""
        body = message.encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'text/plain')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, format, *args):
        """Override default logging with cleaner output."""
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {args[0]} {args[1]} {args[2]}")


def main():
    """Start the development server."""
    server = HTTPServer((HOST, PORT), RequestHandler)
    print(f"╔══════════════════════════════════════════════╗")
    print(f"║  Lens & Light Studio — Dev Server Running    ║")
    print(f"║                                              ║")
    print(f"║  Local:   http://{HOST}:{PORT}                 ║")
    print(f"║                                              ║")
    print(f"║  Serving: {WEB_ROOT}                      ║")
    print(f"║  Data:    {DATA_DIR}                       ║")
    print(f"║                                              ║")
    print(f"║  Press Ctrl+C to stop                         ║")
    print(f"╚══════════════════════════════════════════════╝")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
        server.server_close()


if __name__ == '__main__':
    main()