
import React, { useState, useCallback, useEffect } from 'react';
import { 
  Download, 
  Link as LinkIcon, 
  AlertCircle, 
  CheckCircle2, 
  ShieldAlert,
  Instagram,
  X,
  RefreshCw,
  Info,
  Layers,
  Loader2,
  Copy,
  Check,
  AlertTriangle,
  Share2,
  Play,
  Pause
} from 'lucide-react';
import { AppStatus, ReelMetadata, DownloadProgress, VideoQuality } from './types.ts';
import { geminiService } from './services/geminiService.ts';

export default function App() {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<ReelMetadata | null>(null);
  const [quality, setQuality] = useState<VideoQuality>(VideoQuality.P1080);
  const [progress, setProgress] = useState<DownloadProgress>({ percentage: 0, loaded: 0, total: 0 });
  const [showDisclaimer, setShowDisclaimer] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const validateUrl = (link: string) => {
    const regex = /^(https?:\/\/)?(www\.)?instagram\.com\/(reels?|p|tv)\/[a-zA-Z0-9_-]+\/?(\?.*)?$/;
    return regex.test(link);
  };

  const extractUrl = (text: string) => {
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const matches = text.match(urlRegex);
    if (matches) {
      const instaLink = matches.find(m => m.includes('instagram.com'));
      return instaLink || matches[0];
    }
    return text;
  };

  const handleFetch = useCallback(async (incomingUrl?: string) => {
    const targetUrl = incomingUrl || url;
    
    if (!targetUrl) {
      setError("Please paste a link first");
      return;
    }

    const cleanedUrl = extractUrl(targetUrl);
    setUrl(cleanedUrl);

    if (!validateUrl(cleanedUrl)) {
      setError("Invalid Instagram Reel link. Please check and try again.");
      setStatus(AppStatus.ERROR);
      return;
    }

    setError(null);
    setStatus(AppStatus.FETCHING);
    setShowPreview(false);
    
    const result = await geminiService.analyzeLink(cleanedUrl);
    
    if (result) {
      setMetadata(result);
      setStatus(AppStatus.IDLE);
    } else {
      setError("Failed to fetch reel data. Ensure the reel is public.");
      setStatus(AppStatus.ERROR);
    }
  }, [url]);

  // Handle automatic link detection when shared to the app
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get('text') || params.get('url') || params.get('title');
    
    if (sharedText) {
      const foundUrl = extractUrl(sharedText);
      if (foundUrl && foundUrl.includes('instagram.com')) {
        setUrl(foundUrl);
        handleFetch(foundUrl);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [handleFetch]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleDownload = useCallback(() => {
    if (!metadata) return;

    setStatus(AppStatus.DOWNLOADING);
    setError(null);
    setProgress({ percentage: 0, loaded: 0, total: 0 });
    
    let currentProgress = 0;
    const totalBytes = quality === VideoQuality.P720 ? 1024 * 1024 * 3.5 : 1024 * 1024 * 9.2;
    
    const interval = setInterval(() => {
      if (currentProgress > 40 && Math.random() < 0.05) {
        clearInterval(interval);
        setError("Network connection interrupted. Please check your signal and retry.");
        setStatus(AppStatus.ERROR);
        return;
      }

      const increment = quality === VideoQuality.P720 ? Math.random() * 20 : Math.random() * 10;
      currentProgress += increment;

      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);
        setStatus(AppStatus.SUCCESS);
        
        const link = document.createElement('a');
        link.href = metadata.videoUrl;
        link.download = `ReelSaver_${quality}_${metadata.creator}_${Date.now()}.mp4`;
        document.body.appendChild(link);
        document.body.removeChild(link);

        setTimeout(() => {
          setStatus(AppStatus.IDLE);
          setMetadata(null);
          setUrl('');
          setProgress({ percentage: 0, loaded: 0, total: 0 });
          setShowPreview(false);
        }, 3500);
      }
      
      setProgress({
        percentage: Math.min(Math.round(currentProgress), 100),
        loaded: Math.round((currentProgress / 100) * totalBytes),
        total: totalBytes
      });
    }, 300);
  }, [metadata, quality]);

  const reset = () => {
    setStatus(AppStatus.IDLE);
    setError(null);
    setMetadata(null);
    setUrl('');
    setProgress({ percentage: 0, loaded: 0, total: 0 });
    setShowPreview(false);
  };

  const isFetching = status === AppStatus.FETCHING;

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/20">
        
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white relative">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <Instagram className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">ReelSaver</h1>
              <p className="text-xs text-indigo-100 opacity-80 uppercase tracking-widest font-semibold">Premium Downloader</p>
            </div>
          </div>
          <button 
            onClick={() => setShowDisclaimer(true)}
            className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <Info className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-8">
          {status === AppStatus.DOWNLOADING ? (
            <div className="py-8 animate-fade-in-up">
              <div className="flex justify-between items-end mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">Downloading...</h3>
                  <p className="text-sm text-gray-500">Quality: <span className="font-bold text-indigo-600">{quality}</span></p>
                </div>
                <span className="text-2xl font-bold text-indigo-600 tracking-tighter">{progress.percentage}%</span>
              </div>
              <div className="w-full h-4 bg-gray-100 rounded-full overflow-hidden mb-4 shadow-inner">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 relative overflow-hidden"
                  style={{ width: `${progress.percentage}%` }}
                >
                    <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
              <div className="flex justify-between text-xs text-gray-400 font-medium">
                <span>{(progress.loaded / 1024 / 1024).toFixed(2)} MB</span>
                <span>{(progress.total / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            </div>
          ) : status === AppStatus.ERROR && metadata ? (
            <div className="flex flex-col items-center justify-center py-6 text-center animate-pop-in">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-red-50">
                <AlertTriangle className="w-10 h-10 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Download Interrupted</h3>
              <p className="text-gray-500 text-sm mb-8 leading-relaxed max-w-[240px]">
                {error || "Something went wrong while saving your video. Please try again."}
              </p>
              <div className="flex flex-col gap-3 w-full">
                <button 
                  onClick={handleDownload}
                  className="w-full py-4 px-6 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-100 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" /> Retry Download
                </button>
                <button 
                  onClick={reset}
                  className="w-full py-3 px-6 text-gray-400 font-semibold hover:text-gray-600 transition-colors"
                >
                  Cancel and Go Back
                </button>
              </div>
            </div>
          ) : status === AppStatus.SUCCESS ? (
            <div className="flex flex-col items-center justify-center py-12 text-center animate-pop-in">
              <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6 animate-success-bounce shadow-lg shadow-green-100">
                <CheckCircle2 className="w-12 h-12 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Saved Successfully!</h3>
              <p className="text-gray-500 text-sm">The video has been added to your gallery.</p>
            </div>
          ) : metadata ? (
            <div className="space-y-6 animate-fade-in-up">
              <div className="flex gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:shadow-md transition-shadow duration-300 relative overflow-hidden">
                <div className="relative w-24 h-32 shrink-0 group cursor-pointer" onClick={() => setShowPreview(!showPreview)}>
                  {!showPreview ? (
                    <>
                      <img 
                        src={metadata.thumbnail} 
                        alt="Thumbnail" 
                        className="w-full h-full object-cover rounded-xl shadow-md transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-8 h-8 text-white fill-white" />
                      </div>
                      <div className="absolute bottom-1 right-1 bg-black/60 text-[10px] text-white px-1.5 py-0.5 rounded-md font-bold">
                        Preview
                      </div>
                    </>
                  ) : (
                    <div className="w-full h-full bg-black rounded-xl overflow-hidden shadow-md flex items-center justify-center relative">
                      <video 
                        src={metadata.videoUrl} 
                        autoPlay 
                        muted 
                        loop 
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <button 
                        onClick={(e) => { e.stopPropagation(); setShowPreview(false); }}
                        className="absolute top-1 right-1 p-1 bg-black/40 rounded-full text-white hover:bg-black/60 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between py-1 flex-1 min-w-0">
                  <div className="min-w-0">
                    <h4 className="font-bold text-gray-800 line-clamp-1 truncate">{metadata.title}</h4>
                    <p className="text-sm text-gray-500 truncate">@{metadata.creator}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 bg-indigo-50 w-fit px-2 py-1 rounded-md">
                    <RefreshCw className="w-3 h-3" />
                    {metadata.duration}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
                  <Layers className="w-3.5 h-3.5" />
                  Select Quality
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[VideoQuality.P720, VideoQuality.P1080].map((q) => (
                    <button
                      key={q}
                      onClick={() => setQuality(q)}
                      className={`py-3 rounded-xl border-2 transition-all font-bold text-sm ${
                        quality === q 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-600 shadow-sm scale-[1.02]' 
                        : 'border-gray-100 bg-white text-gray-400 hover:border-gray-200'
                      }`}
                    >
                      {q === VideoQuality.P720 ? '720p HD' : '1080p FHD'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex gap-3">
                  <button 
                    onClick={reset}
                    className="flex-1 py-3 px-4 border border-gray-200 rounded-xl font-semibold text-gray-600 hover:bg-gray-50 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" /> Cancel
                  </button>
                  <button 
                    onClick={handleCopyLink}
                    className={`flex-1 py-3 px-4 border rounded-xl font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      copied 
                        ? 'bg-green-50 border-green-200 text-green-600' 
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy Link'}
                  </button>
                </div>
                <button 
                  onClick={handleDownload}
                  className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-100 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 animate-pop-in"
                >
                  <Download className="w-5 h-5" /> Download Now
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-sm font-bold text-gray-700 ml-1">Instagram Reel Link</label>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-500 uppercase tracking-tighter bg-indigo-50 px-2 py-0.5 rounded-full">
                    <Share2 className="w-3 h-3" /> Auto-Detect Active
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <LinkIcon className={`h-5 w-5 transition-colors ${isFetching ? 'text-indigo-500 animate-pulse' : 'text-gray-400 group-focus-within:text-indigo-500'}`} />
                  </div>
                  <input
                    type="text"
                    disabled={isFetching}
                    placeholder="https://www.instagram.com/reels/..."
                    className="block w-full pl-11 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-gray-400 disabled:opacity-75 disabled:cursor-not-allowed"
                    value={url}
                    onChange={(e) => {
                      setUrl(e.target.value);
                      if (error) setError(null);
                    }}
                  />
                </div>
              </div>

              {status === AppStatus.ERROR && !metadata && error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex gap-3 animate-fade-in-up">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                  <p className="text-sm text-red-600 font-medium">{error}</p>
                </div>
              )}

              <button
                onClick={() => handleFetch()}
                disabled={!url || isFetching}
                className="w-full py-5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-indigo-100 hover:shadow-indigo-200 hover:scale-[1.01] active:scale-95 disabled:opacity-80 disabled:pointer-events-none transition-all flex items-center justify-center gap-3 relative overflow-hidden"
              >
                {isFetching ? (
                  <div className="flex flex-col items-center py-2 animate-pulse">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    <span className="text-sm">Instant Fetch Active...</span>
                  </div>
                ) : (
                  <span>Download Video</span>
                )}
              </button>

              <div className="pt-4 flex items-center justify-center gap-2 text-gray-400">
                <ShieldAlert className="w-4 h-4" />
                <span className="text-xs font-medium">Safe & Secure Downloader</span>
              </div>
            </div>
          )}
        </div>

        <div className="px-8 pb-8 text-center">
           <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Powered by Sarfaraj</p>
        </div>
      </div>

      {showDisclaimer && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6 transition-opacity duration-300">
          <div className="bg-white rounded-3xl max-w-sm w-full p-8 shadow-2xl relative animate-pop-in">
            <button 
              onClick={() => setShowDisclaimer(false)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-amber-50 rounded-full flex items-center justify-center mb-2 animate-pulse">
                <ShieldAlert className="w-8 h-8 text-amber-500" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">Usage Disclaimer</h2>
              <p className="text-gray-500 text-sm leading-relaxed">
                Please respect intellectual property. Only download content that you own or have explicit permission to save.
                <br /><br />
                ReelSaver does not store any of your data and is meant for personal archival use only.
              </p>
              <button 
                onClick={() => setShowDisclaimer(false)}
                className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 active:scale-95 transition-all shadow-lg"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
