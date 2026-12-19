"""Opens the Navigation Suite window (pywebview) around the web interface."""
import os
import sys
from pathlib import Path

import webview

from . import __version__
from .api import Api

_TITLE = f"Navigation Suite {__version__}"


def web_dir():
    """Folder holding index.html, in the source tree or inside a PyInstaller bundle."""
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
    return base / "navsuite" / "web"


def data_dir():
    """Per-user folder where the window keeps saved routes and the night-mode choice."""
    root = os.environ.get("APPDATA") or str(Path.home())
    path = Path(root) / "NavigationSuite"
    path.mkdir(parents=True, exist_ok=True)
    return str(path)


def main():
    window = None

    def ask_path(filename):
        kind = filename.rsplit(".", 1)[-1]
        types = {"csv": ("CSV file (*.csv)",), "gpx": ("GPX route (*.gpx)",)}[kind]
        picked = window.create_file_dialog(webview.FileDialog.SAVE, save_filename=filename, file_types=types)
        if not picked:
            return None
        return picked if isinstance(picked, str) else picked[0]

    window = webview.create_window(
        _TITLE, str(web_dir() / "index.html"), js_api=Api(ask_path),
        width=1280, height=900, min_size=(1000, 720))
    webview.start(storage_path=data_dir(), private_mode=False)
