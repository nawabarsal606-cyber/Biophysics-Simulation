import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  FolderArchive,
  Laptop,
  Loader2,
  WifiOff,
  X,
} from "lucide-react";
import { useOnlineStatus, usePWAInstall } from "../hooks/usePWAInstall";

interface DownloadPlatformModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DownloadPlatformModal: React.FC<DownloadPlatformModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    setDownloadStatus(null);
    try {
      const res = await fetch("/api/download-project");
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || `Download failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "foldatlas-platform.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadStatus("foldatlas-platform.zip downloaded to your laptop.");
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : "Could not download project archive."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs text-slate-500">
              Local Laptop Package · Offline PWA Install
            </div>
            <h2
              id="download-modal-title"
              className="mt-1 text-2xl font-semibold text-slate-900"
            >
              Download &amp; Install FoldAtlas on Your Laptop
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download dialog"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Option 1: Complete Source Code ZIP */}
          <div className="flex flex-col justify-between rounded-md border border-slate-200 bg-slate-50 p-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FolderArchive className="h-4 w-4 text-blue-600" />
                <span>Full Source Code Package (.zip)</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Downloads the complete FoldAtlas project (React frontend, Three.js 3D engine,
                Q-CBio simulator, Express backend, and README) to run locally on your laptop.
              </p>

              <div className="mt-3 rounded border border-slate-200 bg-white p-2.5 font-mono text-[11px] text-slate-700 space-y-1">
                <div>1. Unzip foldatlas-platform.zip</div>
                <div>2. npm install</div>
                <div>3. npm run dev (localhost:3000)</div>
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isDownloading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              >
                {isDownloading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Packaging ZIP...
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Download foldatlas-platform.zip
                  </>
                )}
              </button>

              {downloadStatus && (
                <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{downloadStatus}</span>
                </div>
              )}
              {downloadError && (
                <div className="mt-2 text-[11px] font-medium text-rose-700">
                  {downloadError}
                </div>
              )}
            </div>
          </div>

          {/* Option 2: Desktop / Offline App (PWA) */}
          <div className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Laptop className="h-4 w-4 text-teal-600" />
                <span>Install as Standalone Desktop App</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                Install FoldAtlas directly onto your laptop desktop or dock as a Progressive Web
                App with offline caching for the simulator, 3D viewer, physics matrix, and
                blueprint builder.
              </p>

              {isInstalled ? (
                <div className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-2.5 text-xs font-medium text-emerald-800">
                  ● FoldAtlas is already running as an installed desktop app.
                </div>
              ) : isIOS ? (
                <div className="mt-3 rounded border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-700">
                  <strong>Safari on Apple devices:</strong> Click <strong>Share</strong> in the
                  toolbar, then choose <strong>Add to Dock</strong> or{" "}
                  <strong>Add to Home Screen</strong>.
                </div>
              ) : !isInstallable ? (
                <div className="mt-3 rounded border border-slate-200 bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-700">
                  If running inside an embedded preview frame, open the app URL in a standalone
                  Chrome or Edge tab and click the <strong>Install</strong> icon in the address
                  bar—or use the ZIP download on the left.
                </div>
              ) : null}
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <Laptop className="h-3.5 w-3.5" />
                Install FoldAtlas App
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-900 shadow-sm"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-700" />
      <span>Offline Mode — Local simulators &amp; cached workbench data remain active.</span>
    </div>
  );
};
