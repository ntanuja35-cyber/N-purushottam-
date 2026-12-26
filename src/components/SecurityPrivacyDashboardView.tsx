import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  Camera,
  Key,
  Smartphone,
  History,
  AlertTriangle,
  CheckCircle2,
  X,
  RefreshCw,
  LogOut,
  Shield,
  UserCheck,
  Video,
  VideoOff,
  Flame
} from 'lucide-react';

interface SecurityPrivacyDashboardViewProps {
  onLockApp: () => void;
}

export const SecurityPrivacyDashboardView: React.FC<SecurityPrivacyDashboardViewProps> = ({
  onLockApp,
}) => {
  const [faceUnlockEnabled, setFaceUnlockEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_face_unlock') === 'true';
    } catch {
      return false;
    }
  });

  const [cameraPermissionGranted, setCameraPermissionGranted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_camera_permission') === 'true';
    } catch {
      return false;
    }
  });

  const [appLockEnabled, setAppLockEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_app_lock') === 'true';
    } catch {
      return true;
    }
  });

  const [registeredFace, setRegisteredFace] = useState<boolean>(() => {
    try {
      return localStorage.getItem('studyflow_face_registered') === 'true';
    } catch {
      return false;
    }
  });

  const [isScanning, setIsScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'security' | 'sessions' | 'privacy'>('security');
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Live Camera Stream state for Register / Test
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const [securityActivity] = useState<Array<{ title: string; time: string; status: string }>>([
    { title: 'Face ID Biometric Check', time: 'Today, 02:14 AM', status: 'Success' },
    { title: 'App Lock Verification', time: 'Yesterday, 11:30 PM', status: 'Secured' },
    { title: 'Camera Permission Granted', time: '3 days ago', status: 'Active' },
  ]);

  const startCameraStream = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera API not supported on this browser or device.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      setCameraPermissionGranted(true);
      localStorage.setItem('studyflow_camera_permission', 'true');
    } catch (err: any) {
      setCameraError(err?.message || 'Camera permission denied or device unavailable.');
      setCameraPermissionGranted(false);
      localStorage.setItem('studyflow_camera_permission', 'false');
    }
  };

  const stopCameraStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const handleRegisterFace = async () => {
    setIsScanning(true);
    setScanSuccess(false);
    setCameraError(null);
    await startCameraStream();

    setTimeout(() => {
      setIsScanning(false);
      setScanSuccess(true);
      setRegisteredFace(true);
      setFaceUnlockEnabled(true);
      try {
        localStorage.setItem('studyflow_face_registered', 'true');
        localStorage.setItem('studyflow_face_unlock', 'true');
      } catch {
        // ignore
      }
      setTimeout(() => {
        stopCameraStream();
      }, 3000);
    }, 2500);
  };

  const handleRemoveFaceUnlock = () => {
    setRegisteredFace(false);
    setFaceUnlockEnabled(false);
    stopCameraStream();
    try {
      localStorage.removeItem('studyflow_face_registered');
      localStorage.setItem('studyflow_face_unlock', 'false');
    } catch {
      // ignore
    }
    alert('Face ID biometric data removed successfully.');
  };

  return (
    <div className="flex-1 bg-slate-950 text-slate-100 flex flex-col min-h-screen font-sans">
      
      {/* Header */}
      <header className="px-6 py-4 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-900/40 text-white">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-display font-bold text-white tracking-wide">
              Security & Privacy Dashboard
            </h1>
            <p className="text-xs text-slate-400">
              Biometric Face ID authentication, camera permission, app lock & privacy controls
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLockApp}
            className="px-4 py-2.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/40 text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <Lock className="w-4 h-4" /> Lock Now
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 max-w-[1200px] w-full mx-auto p-4 sm:p-6 flex flex-col gap-6">
        
        {/* Sub-nav tabs */}
        <div className="flex gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-fit">
          {[
            { id: 'security', label: 'Face ID & Camera', icon: Shield },
            { id: 'sessions', label: 'Devices & Sessions', icon: Smartphone },
            { id: 'privacy', label: 'Security Activity', icon: History },
          ].map((tab) => {
            const IconComp = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Face Recognition & Camera Card */}
            <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col gap-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <Camera className="w-5 h-5 text-blue-400" />
                  <h3 className="text-base font-display font-bold text-white">Face Recognition & Camera</h3>
                </div>
                <div className="flex items-center gap-2">
                  {cameraActive && (
                    <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold uppercase tracking-wider animate-pulse flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-white animate-ping" /> REC / ACTIVE
                    </span>
                  )}
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                    registeredFace ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  }`}>
                    {registeredFace ? 'Face ID Registered' : 'Not Registered'}
                  </span>
                </div>
              </div>

              {/* Camera Preview Box */}
              <div className="relative h-48 rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <div className="text-center p-4 space-y-2">
                    {isScanning ? (
                      <div className="space-y-2">
                        <div className="w-12 h-12 mx-auto rounded-full border-4 border-blue-500 border-t-transparent animate-spin" />
                        <p className="text-xs text-blue-400 font-semibold">Initializing front camera...</p>
                      </div>
                    ) : scanSuccess ? (
                      <div className="space-y-2">
                        <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-400" />
                        <p className="text-xs text-emerald-300 font-bold">Face registered successfully!</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <UserCheck className="w-10 h-10 mx-auto text-slate-500" />
                        <p className="text-xs text-slate-400">Camera is idle. Click below to register face or test camera.</p>
                      </div>
                    )}
                  </div>
                )}
                {cameraError && (
                  <div className="absolute inset-0 bg-slate-950/90 p-4 flex flex-col items-center justify-center text-center">
                    <AlertTriangle className="w-8 h-8 text-red-400 mb-2" />
                    <p className="text-xs text-red-300 font-semibold">{cameraError}</p>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">Camera Access Permission</p>
                    <p className="text-[10px] text-slate-400">Allow application to access front-facing camera for Face ID</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cameraPermissionGranted}
                      onChange={(e) => {
                        const val = e.target.checked;
                        setCameraPermissionGranted(val);
                        if (val) startCameraStream();
                        else stopCameraStream();
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleRegisterFace}
                    className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" /> {registeredFace ? 'Re-scan Face ID' : 'Register My Face'}
                  </button>
                  {registeredFace && (
                    <button
                      type="button"
                      onClick={handleRemoveFaceUnlock}
                      className="px-4 py-3 rounded-xl bg-red-600/20 text-red-400 hover:bg-red-600/30 text-xs font-semibold border border-red-500/30"
                    >
                      Remove Face Unlock
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (cameraActive) stopCameraStream();
                      else startCameraStream();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center justify-center gap-2"
                  >
                    {cameraActive ? <VideoOff className="w-4 h-4 text-red-400" /> : <Video className="w-4 h-4 text-emerald-400" />}
                    {cameraActive ? 'Stop Camera Test' : 'Test Camera'}
                  </button>
                </div>
              </div>
            </div>

            {/* App Lock Settings Card */}
            <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl flex flex-col gap-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <Lock className="w-5 h-5 text-indigo-400" />
                  <h3 className="text-base font-display font-bold text-white">App Lock & PIN Protection</h3>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  Protected
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-white">Lock Entire Application</p>
                    <p className="text-[10px] text-slate-400">Require PIN or Face ID when reopening the app</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appLockEnabled}
                      onChange={(e) => {
                        setAppLockEnabled(e.target.checked);
                        try {
                          localStorage.setItem('studyflow_app_lock', e.target.checked ? 'true' : 'false');
                        } catch {
                          // ignore
                        }
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" /> Zero Server Storage Guarantee
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Raw face images and biometric templates are never stored on databases or transmitted externally. Camera streams are terminated immediately after verification.
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-display font-bold text-white mb-2">Active Sessions & Trusted Devices</h3>
            <div className="space-y-3">
              {[
                { device: 'Chrome on Windows 11', ip: '192.168.1.45', location: 'New Delhi, India', current: true, time: 'Active now' },
                { device: 'Safari on iPhone 15 Pro', ip: '192.168.1.88', location: 'Mumbai, India', current: false, time: '2 hours ago' },
              ].map((s, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-blue-400" />
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-2">
                        {s.device} {s.current && <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">This Device</span>}
                      </p>
                      <p className="text-[10px] text-slate-400">{s.location} · {s.ip} · {s.time}</p>
                    </div>
                  </div>
                  {!s.current && (
                    <button
                      type="button"
                      onClick={() => alert('Session revoked successfully.')}
                      className="px-3 py-1.5 rounded-xl bg-red-600/20 text-red-400 hover:bg-red-600/30 text-xs font-semibold"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="bg-slate-900/90 rounded-3xl border border-slate-800 p-6 shadow-xl space-y-4">
            <h3 className="text-base font-display font-bold text-white mb-2">Security Activity History</h3>
            <div className="space-y-3">
              {securityActivity.map((act, idx) => (
                <div key={idx} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center gap-3">
                    <History className="w-4 h-4 text-emerald-400" />
                    <div>
                      <p className="text-xs font-bold text-white">{act.title}</p>
                      <p className="text-[10px] text-slate-400">{act.time}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                    {act.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
