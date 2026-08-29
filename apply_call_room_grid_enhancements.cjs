const fs = require('fs');

let content = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add Participants Toggle Button in Full Screen Call Header
const healBtnTarget = `<button 
                        onClick={() => {
                          handleMaximizeAndFixBuffering();
                          setErrorMessage(isAr ? "تمت إعادة محاذاة مسارات الصوت والفيديو" : "Synthesizer pipeline realigned. Audio/video buffers synced.");
                          setTimeout(() => setErrorMessage(null), 3000);
                        }}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5",
                          callTheme.healBtn
                        )}
                        title="Resync video/audio pipeline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? "إصلاح التزامن" : "Fix Buffering"}</span>
                      </button>`;

const participantsBtnCode = `<button 
                        onClick={() => setShowParticipantsList(!showParticipantsList)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-1.5",
                          showParticipantsList ? "bg-cyan-500/30 text-cyan-200 border border-cyan-400/40" : callTheme.controlBtn
                        )}
                        title="View call participants"
                      >
                        <Users className="w-3.5 h-3.5 text-cyan-400" />
                        <span>{isAr ? "المشاركون" : "Participants"} ({Object.keys(activeChat?.activeCall?.joinedUsers || remoteStreams || {}).length || 1})</span>
                      </button>
                      ` + healBtnTarget;

if (content.includes(healBtnTarget) && !content.includes('View call participants')) {
  content = content.replace(healBtnTarget, participantsBtnCode);
  console.log('Added Participants Toggle Button');
}

// 2. Enhance Multi-User Grid & Audio Fallbacks & Camera Off Avatars
const oldGridBlock = `) : Object.keys(remoteStreams).length > 1 ? (
                      /* Multi-User Group Call Video Grid */
                      <div className="w-full h-full min-h-0 rounded-2xl border border-white/10 overflow-hidden bg-black relative p-2">
                        <div className={cn(
                          "w-full h-full grid gap-2",
                          Object.keys(remoteStreams).length === 2 ? "grid-cols-1 sm:grid-cols-2" :
                          Object.keys(remoteStreams).length <= 4 ? "grid-cols-2 grid-rows-2" :
                          "grid-cols-2 sm:grid-cols-3"
                        )}>
                          {Object.entries(remoteStreams).map(([uid, peerData]: [string, any]) => (
                            <div key={uid} className="relative rounded-xl overflow-hidden bg-zinc-900 border border-white/10 flex items-center justify-center min-h-0">
                              <video
                                autoPlay
                                playsInline
                                ref={(el) => {
                                  if (el && peerData.stream && el.srcObject !== peerData.stream) {
                                    el.srcObject = peerData.stream;
                                    el.play().catch(e => console.log("Stream play err:", e));
                                  }
                                }}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 flex items-center gap-1.5 z-10">
                                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-xs font-bold text-white truncate max-w-[120px]">{peerData.name || 'Participant'}</span>
                              </div>
                            </div>
                          ))}
                        </div>`;

const newGridBlock = `) : (Object.keys(remoteStreams).length >= 1 || calling?.isGroup) ? (
                      /* Multi-User Group Call Video Grid */
                      <div className="w-full h-full min-h-0 rounded-2xl border border-white/10 overflow-hidden bg-black relative p-2 flex flex-col">
                        <div className={cn(
                          "w-full h-full grid gap-2 flex-1 min-h-0 overflow-y-auto custom-scrollbar p-1",
                          Object.keys(remoteStreams).length <= 1 ? "grid-cols-1" :
                          Object.keys(remoteStreams).length === 2 ? "grid-cols-1 sm:grid-cols-2" :
                          Object.keys(remoteStreams).length <= 4 ? "grid-cols-2 grid-rows-2" :
                          "grid-cols-2 sm:grid-cols-3"
                        )}>
                          {Object.entries(remoteStreams).map(([uid, peerData]: [string, any]) => {
                            const pData = activeChat?.activeCall?.joinedUsers?.[uid];
                            const isAudioMuted = pData ? !!pData.isAudioMuted : !!peerData.isAudioMuted;
                            const isCamOff = pData ? !!pData.isVideoOff : !!peerData.isVideoOff;

                            return (
                              <div key={uid} className="relative rounded-xl overflow-hidden bg-zinc-900 border border-white/10 flex items-center justify-center min-h-[160px]">
                                <video
                                  autoPlay
                                  playsInline
                                  ref={(el) => {
                                    if (el && peerData.stream && el.srcObject !== peerData.stream) {
                                      el.srcObject = peerData.stream;
                                      el.play().catch(e => console.log("Stream play err:", e));
                                    }
                                  }}
                                  className={cn("w-full h-full object-cover", isCamOff && "hidden")}
                                />
                                <audio
                                  autoPlay
                                  ref={(el) => {
                                    if (el && peerData.stream && el.srcObject !== peerData.stream) {
                                      el.srcObject = peerData.stream;
                                    }
                                  }}
                                />

                                {isCamOff && (
                                  <div className="flex flex-col items-center justify-center gap-2 text-white/60 p-4 text-center">
                                    <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/20 shadow-xl">
                                      <img
                                        src={peerData.photoURL || \`https://api.dicebear.com/7.x/avataaars/svg?seed=\${uid}\`}
                                        className="w-full h-full object-cover"
                                        referrerPolicy="no-referrer"
                                      />
                                    </div>
                                    <span className="text-xs font-bold text-white/80 truncate max-w-[140px]">{peerData.name || 'Participant'}</span>
                                  </div>
                                )}

                                <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-between z-10">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <div className={cn("w-2 h-2 rounded-full shrink-0", isAudioMuted ? "bg-rose-500" : "bg-emerald-400 animate-pulse")} />
                                    <span className="text-xs font-bold text-white truncate max-w-[100px] sm:max-w-[140px]">{peerData.name || 'Participant'}</span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {isAudioMuted ? <MicOff className="w-3.5 h-3.5 text-rose-400" /> : <Mic className="w-3.5 h-3.5 text-emerald-400" />}
                                    {isCamOff ? <VideoOff className="w-3.5 h-3.5 text-rose-400" /> : <Video className="w-3.5 h-3.5 text-cyan-400" />}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>`;

if (content.includes(oldGridBlock)) {
  content = content.replace(oldGridBlock, newGridBlock);
  console.log('Updated Multi-User Call Grid');
}

// 3. Add Participant Drawer Panel inside main Call Viewport
const viewportTarget = `{/* Main Call Viewport (Call content) */}`;
const participantDrawerCode = `{/* Participant List Overlay Drawer */}
                    {showParticipantsList && (
                      <div className="absolute top-2 right-2 bottom-2 w-72 sm:w-80 bg-zinc-950/95 backdrop-blur-2xl border border-white/20 rounded-2xl p-4 shadow-2xl z-40 flex flex-col gap-3 overflow-hidden animate-in slide-in-from-right">
                        <div className="flex items-center justify-between pb-2 border-b border-white/10">
                          <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider">
                            <Users className="w-4 h-4" />
                            <span>{isAr ? "أعضاء المكالمة" : "Call Participants"}</span>
                          </div>
                          <button onClick={() => setShowParticipantsList(false)} className="text-white/60 hover:text-white p-1">
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-1">
                          {/* Current User Row */}
                          <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img src={user?.photoURL || \`https://api.dicebear.com/7.x/avataaars/svg?seed=\${user?.uid}\`} className="w-8 h-8 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{user?.displayName} <span className="text-[10px] text-cyan-400 font-mono">(You)</span></p>
                                <p className="text-[9px] text-zinc-400 font-mono uppercase">{activeChat?.activeCall?.callerId === user?.uid ? "Host" : "Participant"}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {isMuted ? <MicOff className="w-3.5 h-3.5 text-rose-400" /> : <Mic className="w-3.5 h-3.5 text-emerald-400" />}
                              {isCameraOff ? <VideoOff className="w-3.5 h-3.5 text-rose-400" /> : <Video className="w-3.5 h-3.5 text-cyan-400" />}
                            </div>
                          </div>

                          {/* Remote Participants Rows */}
                          {Object.entries(activeChat?.activeCall?.joinedUsers || {}).map(([pUid, pData]: [string, any]) => {
                            if (pUid === user?.uid) return null;
                            return (
                              <div key={pUid} className="p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <img src={pData.photoURL || \`https://api.dicebear.com/7.x/avataaars/svg?seed=\${pUid}\`} className="w-8 h-8 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-white truncate">{pData.name || 'Participant'}</p>
                                    <p className="text-[9px] text-zinc-400 font-mono uppercase">{activeChat?.activeCall?.callerId === pUid ? "Host" : "Participant"}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {pData.isAudioMuted ? <MicOff className="w-3.5 h-3.5 text-rose-400" /> : <Mic className="w-3.5 h-3.5 text-emerald-400" />}
                                  {pData.isVideoOff ? <VideoOff className="w-3.5 h-3.5 text-rose-400" /> : <Video className="w-3.5 h-3.5 text-cyan-400" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    `;

if (content.includes(viewportTarget) && !content.includes('Call Participants')) {
  content = content.replace(viewportTarget, viewportTarget + '\n' + participantDrawerCode);
  console.log('Added Participant List Overlay Drawer');
}

fs.writeFileSync('src/App.tsx', content, 'utf8');
