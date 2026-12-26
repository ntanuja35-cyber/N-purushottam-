import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Camera,
  Radio,
  Settings,
  RefreshCw
} from 'lucide-react';
import { LanguageCode } from '../i18n/types';

interface MediaPermissionsManagerViewProps {
  language: LanguageCode;
}

export const MediaPermissionsManagerView: React.FC<MediaPermissionsManagerViewProps> = ({
  language,
}) => {
  const [cameraAllowed, setCameraAllowed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_global_cam') === 'true';
    } catch {
      return false;
    }
  });

  const [micAllowed, setMicAllowed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_global_mic') === 'true';
    } catch {
      return false;
    }
  });

  const [activeTest, setActiveTest] = useState<'none' | 'cam' | 'mic'>('none');
  const [streamError, setStreamError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const featuresList = [
    { name: 'AI Face Recognition Login', cam: true, mic: false },
    { name: 'Face Unlock Biometrics', cam: true, mic: false },
    { name: 'AI Video Teacher & Masterclass', cam: true, mic: true },
    { name: 'Avatar Video Calls & Classes', cam: true, mic: true },
    { name: 'Student Collaboration Rooms', cam: true, mic: true },
    { name: 'Profile Photo Capture', cam: true, mic: false },
    { name: 'Document & Homework Scanner', cam: true, mic: false },
    { name: 'AI Voice Assistant & Chat', cam: false, mic: true },
    { name: 'Real-time Voice Translation', cam: false, mic: true },
  ];

  const requestCamStream = async () => {
    setStreamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: micAllowed });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraAllowed(true);
      setActiveTest('cam');
      localStorage.setItem('studyflow_global_cam', 'true');
    } catch (err: any) {
      setStreamError(err?.message || 'Camera permission denied.');
      setCameraAllowed(false);
      localStorage.setItem('studyflow_global_cam', 'false');
    }
  };

  const requestMicStream = async () => {
    setStreamError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: cameraAllowed });
      streamRef.current = stream;
      setMicAllowed(true);
      setActiveTest('mic');
      localStorage.setItem('studyflow_global_mic', 'true');
    } catch (err: any) {
      setStreamError(err?.message || 'Microphone permission denied.');
      setMicAllowed(false);
      localStorage.setItem('studyflow_global_mic', 'false');
    }
  };

  const stopAllMedia = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActiveTest('none');
  };

  useEffect(() => {
    return () => {
      stopAllMedia();
    };
  }, []);

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 flex flex-col min-h-screen font-sans">
      
      {/* Header */}
      <header className="px-6 py-4 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-900/40 text-white">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-white tracking-wide">
              Global Camera & Microphone Access Manager
            </h1>
            <p className="text-xs text-slate-400">
              Centralized hardware permissions across all 12+ AI video, voice & collaboration modules
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <span className={`w-2.5 h-2.5 rounded-full ${cameraAllowed || micAllowed ? 'bg-emerald-500 animate-ping' : 'bg-slate-500'}`} />
            <span className="text-slate-300 font-semibold">{cameraAllowed || micAllowed ? 'Hardware Connected' : 'Hardware Idle'}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-[1200px] w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* Global Toggles Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Camera Permission Box */}
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white ${cameraAllowed ? 'bg-emerald-600' : 'bg-slate-800'}`}>
                  {cameraAllowed ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5 text-slate-400" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Global Camera Access</h3>
                  <p className="text-[10px] text-slate-400">Used for face ID, video teachers & scanner</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={cameraAllowed}
                  onChange={(e) => {
                    const val = e.target.checked;
                    if (val) requestCamStream();
                    else {
                      setCameraAllowed(false);
                      stopAllMedia();
                      localStorage.setItem('studyflow_global_cam', 'false');
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Test Video Stream */}
            <div className="relative h-40 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${activeTest === 'cam' ? 'block' : 'hidden'}`}
              />
              {activeTest !== 'cam' && (
                <p className="text-xs text-slate-500">Camera preview inactive. Turn on switch to test.</p>
              )}
            </div>
          </div>

          {/* Microphone Permission Box */}
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white ${micAllowed ? 'bg-purple-600' : 'bg-slate-800'}`}>
                  {micAllowed ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5 text-slate-400" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Global Microphone Access</h3>
                  <p className="text-[10px] text-slate-400">Used for voice assistant & voice chat</p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={micAllowed}
                  onChange={(e) => {
                    const val = e.target.checked;
                    if (val) requestMicStream();
                    else {
                      setMicAllowed(false);
                      localStorage.setItem('studyflow_global_mic', 'false');
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            <div className="p-6 rounded-2xl bg-slate-950 border border-slate-800 text-center flex flex-col items-center justify-center">
              <Mic className={`w-10 h-10 mb-2 ${micAllowed ? 'text-purple-400 animate-pulse' : 'text-slate-600'}`} />
              <p className="text-xs text-slate-400">{micAllowed ? 'Microphone active and listening to voice prompts' : 'Microphone permission disabled'}</p>
            </div>
          </div>

        </div>

        {/* Features Integration List */}
        <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
          <h3 className="text-base font-display font-bold text-white">Feature Hardware Permission Matrix</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {featuresList.map((f, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-200">{f.name}</span>
                <div className="flex items-center gap-1.5">
                  {f.cam && <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${cameraAllowed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}`}>CAM</span>}
                  {f.mic && <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${micAllowed ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-500'}`}>MIC</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {streamError && (
          <div className="p-4 rounded-2xl bg-red-600/20 border border-red-500/40 text-red-300 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 shrink-0" /> {streamError}
          </div>
        )}

      </div>
    </div>
  );
};
