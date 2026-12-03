import React, { useState } from 'react';
import { ArrowLeft, User, MapPin, Phone, Mail, Hash, BookOpen, Clock, HeartPulse, GraduationCap, Download, FileText, CheckCircle, XCircle, Users, X, Loader2, Edit2 } from 'lucide-react';
import { authFetch } from '../../../utils/auth';
import { motion, AnimatePresence } from 'motion/react';

import toast from 'react-hot-toast';
import { buildApplicationPDF } from '../../../utils/buildApplicationPDF';
import AuthenticatedImage from '../AuthenticatedImage';
import EditApplicationModal from '../modals/EditApplicationModal';


interface Props {
  app: any;
  onBack: () => void;
  onUpdate?: () => void;
  showResults?: boolean;
}

export default function ApplicationDetailsView({ app, onBack, onUpdate, showResults }: Props) {
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [isAcceptModalOpen, setIsAcceptModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [currentAppStatus, setCurrentAppStatus] = useState(app.status);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Inline rejection remarks state
  const [currentRemarks, setCurrentRemarks] = useState<string | null>(app.rejectionRemarks ?? null);
  const [isEditingRemarks, setIsEditingRemarks] = useState(false);
  const [remarksInput, setRemarksInput] = useState('');
  const [isSavingRemarks, setIsSavingRemarks] = useState(false);

  const candidate = app.candidate || {};
  const parent = app.parentDetails || {};
  const documents = app.documents || [];
  const additional = app.additionalInfo || {};
  const schools = app.schoolsAttended || [];
  const siblings = app.siblings || [];
  // Handle both possible relation names (assessmentResults from server, results as common alias)
  const results = app.assessmentResults || app.results || [];

  const formattedDob = candidate.dob ? new Date(candidate.dob).toLocaleDateString('en-GB') : 'N/A';

  const handleUpdateStatus = async (status: string, reason?: string) => {
    setIsProcessing(true);
    const toastId = toast.loading(`Updating status to ${status.replace('_', ' ')}...`);
    try {
      const res = await authFetch('/api/admin/applications/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: app.id, status, reason })
      });
      if (!res.ok) throw new Error('Failed to update');

      setCurrentAppStatus(status);
      toast.success(status === 'rejected' ? 'Application formally rejected.' : 'Application accepted & emails sent!', { id: toastId });
      setIsRejectModalOpen(false);
      setIsAcceptModalOpen(false);
      if (onUpdate) onUpdate();
    } catch (e) {
      toast.error('Network Error. Could not update.', { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    const toastId = toast.loading('Generating official report...');
    try {
      const doc = await buildApplicationPDF(app);
      doc.save(`Kianda_Report_${app.id}_${(candidate.fullName || 'Candidate').replace(/\s+/g, '_')}.pdf`);
      toast.success('Report downloaded successfully!', { id: toastId });
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast.error('Failed to export report. Please try again.', { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  const handleSecureDownload = async (url: string, documentName: string) => {
    if (!url) return;
    const toastId = toast.loading(`Downloading ${documentName}...`);
    try {
      // Route through /api/ to bypass NGINX static serving
      let fetchUrl = url;
      if (fetchUrl.startsWith('/uploads/')) {
        fetchUrl = `/api${fetchUrl}`;
      }

      const res = await fetch(fetchUrl, {
        credentials: 'include'
      });

      if (!res.ok) throw new Error('Download failed');

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);

      // Programmatic click to trigger browser download
      const a = document.createElement('a');
      a.href = objectUrl;

      // Extract file extension from URL if possible, otherwise default to .pdf
      const extMatch = url.match(/\.([^.]+)$/);
      const ext = extMatch ? extMatch[1] : 'pdf';
      a.download = `${candidate.fullName.replace(/\s+/g, '_')}_${documentName.replace(/\s+/g, '_')}.${ext}`;

      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);

      toast.success('Download complete', { id: toastId });
    } catch (error) {
      console.error('Secure Download Error:', error);
      toast.error('Failed to download document', { id: toastId });
    }
  };

  return (

    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="space-y-6 max-w-7xl mx-auto pb-12"
    >

      <div className="bg-surface-container-lowest p-1 rounded-[32px]">

        {/* Header Banner - Candidate Profile */}
        <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_-20px_rgba(24,33,109,0.1)] border border-outline-variant/10 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 rounded-full blur-[80px] -mr-32 -mt-32 pointer-events-none" />

          <div className="flex items-center gap-6 relative z-10 w-full md:w-auto">
            <button
              onClick={onBack}
              className="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-surface-container-low rounded-2xl border border-outline-variant/10 hover:bg-primary/5 hover:text-primary transition-all group shadow-sm"
            >
              <ArrowLeft className="text-primary/60 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div>
              <div className="flex items-center gap-4 mb-3">
                <h2 className="text-3xl font-extrabold text-primary font-headline tracking-tight">Application Details</h2>
                <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-md border ${currentAppStatus === 'accepted' ? 'bg-green-50 text-green-600 border-green-100' :
                    ['passed_assessment', 'interview_scheduled'].includes(currentAppStatus) ? 'bg-green-50 text-green-600 border-green-100' :
                      currentAppStatus === 'waitlisted' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                        currentAppStatus === 'assessment_scheduled' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                          currentAppStatus === 'rejected' ? 'bg-red-50 text-red-600 border-red-100' :
                            currentAppStatus === 'pending' ? 'bg-secondary/10 text-primary border-secondary/20' :
                              'bg-primary/5 text-primary border-primary/10'
                  }`}>
                  {['passed_assessment', 'interview_scheduled'].includes(currentAppStatus) ? 'Passed' :
                    currentAppStatus === 'assessment_scheduled' ? 'Pending' :
                      currentAppStatus === 'waitlisted' ? 'Waitlist' :
                        currentAppStatus.replace('_', ' ')}
                </span>
                <span className={`px-3 py-1 text-[10px] font-black uppercase tracking-widest rounded-md border ${app.admissionType === 'New' ? 'bg-purple-50 text-purple-600 border-purple-100' :
                    app.admissionType === 'Transfer' ? 'bg-indigo-50 text-indigo-600 border-indigo-100' :
                      'bg-surface-variant text-on-surface-variant border-outline-variant/20'
                  }`}>
                  {app.admissionType || 'Unknown Type'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-6 text-sm font-semibold text-on-surface-variant/70">
                <span className="font-mono text-[10px] uppercase font-black tracking-widest text-primary/40 bg-primary/5 px-3 py-1 rounded border border-primary/5">Application ID: APP-{app.id.toString().padStart(4, '0')}</span>
                <div className="flex items-center gap-2 text-primary/60">
                  <Clock size={12} className="text-secondary" />
                  <span className="text-[10px] font-black uppercase tracking-widest">
                    Applied On: {app.createdAt ? new Date(app.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Focus area right aligned in header */}
          <div className="md:border-l border-outline-variant/10 md:pl-8 relative z-10 w-full md:w-auto">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] mb-2 opacity-40 text-primary flex items-center gap-2">
              <Hash size={12} /> Transaction Code
            </h3>
            <div className={`text-2xl font-mono font-black tracking-widest flex items-center gap-3 ${app.paymentVerified ? 'text-primary' : 'text-red-500'}`}>
              {app.mpesaCode || 'PENDING'}
              {app.paymentVerified ? (
                <CheckCircle size={20} className="text-green-500" />
              ) : (
                <XCircle size={20} className="text-red-500" />
              )}
            </div>
          </div>

          <div className="flex flex-col items-stretch gap-3 min-w-[140px] z-20 relative">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-6 py-3 bg-white text-primary rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] hover:border-primary/30 hover:bg-primary/5 transition-all flex items-center justify-center gap-2 border-2 border-primary/10 shadow-sm hover:shadow-md"
            >
              <Edit2 size={14} /> Edit Details
            </button>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className="px-6 py-3 bg-primary text-secondary rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] hover:shadow-[0_15px_30px_rgba(24,33,109,0.25)] hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-70 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              {isExporting ? 'Exporting...' : 'Export PDF'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Left & Center Column (Main details) */}
          <div className="xl:col-span-2 space-y-6">

            {/* Candidate Information Module */}
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-outline-variant/10">
              <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary/50 mb-8 border-b border-primary/5 pb-4 flex items-center gap-3 w-fit pr-12">
                <User size={14} className="text-secondary" /> Candidate Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                {/* Left Column: Personal Info */}
                <div className="space-y-4 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary/50 rounded-full" />
                  <div className="pl-4">
                    <h4 className="text-sm font-bold text-primary mb-5 opacity-80 uppercase tracking-widest">Personal Details</h4>
                    <div className="space-y-5">
                      <DetailItem inline label="Full Name" value={candidate.fullName} />
                      <DetailItem inline label="Applying Grade" value={candidate.grade} />
                      <DetailItem inline label="Date of Birth" value={formattedDob} />
                      <DetailItem inline label="Birth Order" value={candidate.birthOrder} />
                      <DetailItem inline label="Religion" value={`${candidate.religion || ''} ${candidate.denomination ? `(${candidate.denomination})` : ''}`} />
                      {candidate.assessmentNo && <DetailItem inline label="Assessment No." value={candidate.assessmentNo} />}
                    </div>
                  </div>
                </div>

                {/* Right Column: Educational History */}
                <div className="space-y-4 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary/30 rounded-full" />
                  <div className="pl-4">
                    <h4 className="text-sm font-bold text-primary mb-5 opacity-80 uppercase tracking-widest">Educational History</h4>
                    <div className="space-y-5">

                      <div className="border-b border-outline-variant/5 pb-4">
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 flex items-center gap-2 mb-3">
                          <GraduationCap size={14} /> Schools Attended
                        </div>
                        <div className="space-y-3">
                          {schools.length > 0 ? schools.map((s: any, i: number) => (
                            <div key={i} className="bg-primary/5 p-3 rounded-xl border border-primary/10">
                              <div className="flex justify-between items-start mb-1.5">
                                <span className="text-xs font-bold text-primary">{s.schoolName}</span>
                                <span className="text-[8px] font-black uppercase tracking-widest text-primary/40 bg-white px-1.5 py-0.5 rounded shadow-sm">{s.schoolType}</span>
                              </div>
                              <div className="text-[10px] font-semibold text-secondary flex items-center gap-1.5"><Clock size={10} /> {s.yearsRange || 'Dates not specified'}</div>
                            </div>
                          )) : <div className="text-xs italic opacity-50 px-2">None registered</div>}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 flex items-center gap-2 mb-3">
                          <Users size={14} /> Siblings at Kianda
                        </div>
                        <div className="space-y-3">
                          {siblings.length > 0 ? siblings.map((s: any, i: number) => (
                            <div key={i} className="bg-primary/5 p-3 rounded-xl border border-primary/10">
                              <div className="flex justify-between items-start mb-1.5">
                                <span className="text-xs font-bold text-primary">{s.name}</span>
                                <span className="text-[10px] font-bold text-secondary bg-white px-1.5 py-0.5 rounded shadow-sm">{s.grade}</span>
                              </div>
                              {s.dob && <div className="text-[9px] font-black uppercase tracking-widest text-primary/50 mb-1.5">DOB: <span className="text-primary">{new Date(s.dob).toLocaleDateString('en-GB')}</span></div>}
                              <div className="flex justify-between items-center">
                                <div className="text-[9px] font-black uppercase tracking-widest text-primary/50">Relationship: <span className="text-primary">{s.relationship || 'Unspecified'}</span></div>
                                {s.kiandaOrder && <div className="text-[9px] font-black uppercase tracking-widest text-primary/50">Order: <span className="text-primary">{s.kiandaOrder}</span></div>}
                              </div>
                            </div>
                          )) : <div className="text-xs italic opacity-50 px-2">None registered</div>}
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              </div>

              {candidate.medicalInfo && (
                <div className="mt-10 pt-8 border-t border-outline-variant/10">
                  <h4 className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 flex items-center gap-2 mb-4">
                    <HeartPulse size={14} className="text-red-400" /> Medical History
                  </h4>
                  <div className="bg-primary/5 p-6 rounded-2xl border border-primary/5">
                    <p className="text-sm font-bold text-primary leading-relaxed whitespace-pre-wrap">
                      {candidate.medicalInfo}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Parent Details Module */}
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-outline-variant/10">
              <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary/50 mb-8 border-b border-primary/5 pb-4 flex items-center gap-3 w-fit pr-12">
                <Users size={14} className="text-secondary" /> Parent & Guardian Information
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                {/* Mother Block */}
                <div className="space-y-4 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary/50 rounded-full" />
                  <div className="pl-4">
                    <h4 className="text-sm font-bold text-primary mb-5 opacity-80 uppercase tracking-widest">Mother's Details</h4>
                    <div className="space-y-5">
                      <DetailItem inline label="Name" value={parent.motherName} />
                      <DetailItem inline icon={<Phone size={14} />} label="Phone" value={parent.motherPhone} />
                      <DetailItem inline icon={<Mail size={14} />} label="Email" value={parent.motherEmail} />
                      <DetailItem inline label="Profession" value={parent.motherProfession} />
                      <DetailItem inline label="Workplace" value={parent.motherWork} />
                      {!parent.residency && <DetailItem inline label="Residency" value={parent.motherResidency} />}

                      <div className="pt-4 border-t border-primary/5">
                        <h4 className="text-[10px] font-bold text-primary mb-3 opacity-60 uppercase tracking-widest">Alternative Contact</h4>
                        <DetailItem inline label="Name" value={parent.motherAltContactName} />
                        <DetailItem inline icon={<Phone size={14} />} label="Phone" value={parent.motherAltContactPhone} />
                        <DetailItem inline label="Relation" value={parent.motherAltContactRelation} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Father Block */}
                <div className="space-y-4 relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary/30 rounded-full" />
                  <div className="pl-4">
                    <h4 className="text-sm font-bold text-primary mb-5 opacity-80 uppercase tracking-widest">Father's Details</h4>
                    <div className="space-y-5">
                      <DetailItem inline label="Name" value={parent.fatherName} />
                      <DetailItem inline icon={<Phone size={14} />} label="Phone" value={parent.fatherPhone} />
                      <DetailItem inline icon={<Mail size={14} />} label="Email" value={parent.fatherEmail} />
                      <DetailItem inline label="Profession" value={parent.fatherProfession} />
                      <DetailItem inline label="Workplace" value={parent.fatherWork} />
                      {!parent.residency && <DetailItem inline label="Residency" value={parent.fatherResidency} />}

                      <div className="pt-4 border-t border-primary/5">
                        <h4 className="text-[10px] font-bold text-primary mb-3 opacity-60 uppercase tracking-widest">Alternative Contact</h4>
                        <DetailItem inline label="Name" value={parent.fatherAltContactName} />
                        <DetailItem inline icon={<Phone size={14} />} label="Phone" value={parent.fatherAltContactPhone} />
                        <DetailItem inline label="Relation" value={parent.fatherAltContactRelation} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Residency Display (Legacy Applications) */}
              {parent.residency && (
                <div className="mt-8 pt-6 border-t border-primary/5">
                  <div className="space-y-4 relative">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-secondary/30 rounded-full" />
                    <div className="pl-4">
                      <h4 className="text-sm font-bold text-primary mb-3 opacity-80 uppercase tracking-widest">Family Residency</h4>
                      <DetailItem inline={false} label="Physical Address / Estate" value={parent.residency} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Application & Medical Context */}
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-outline-variant/10">
              <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary/50 mb-8 border-b border-primary/5 pb-4 flex items-center gap-3 w-fit pr-12">
                <HeartPulse size={14} className="text-red-400" /> Additional Context
              </h3>

              <div className="space-y-8 pl-4">
                {/* Full-width block for large narratives */}
                <DetailItem fullBlock label="Motivation to join Kianda" value={additional.motivation} fallback="No motivation narrative provided." />

                {/* Smaller context flags */}
                <div className="grid grid-cols-1 gap-8 pt-4 border-t border-primary/5">
                  <div className="space-y-5">
                    {(() => {
                      const sourceMap: any = {
                        'Parent': 'Parent',
                        'School': "Through daughter's school",
                        'Friend': additional.sourceOther ? `Relative / Friend (${additional.sourceOther})` : 'Relative / Friend',
                        'Website': 'Kianda Website',
                        'SocialMedia': additional.sourceOther ? `Social Media - ${additional.sourceOther}` : 'Social Media',
                        'Other': additional.sourceOther || 'Other'
                      };
                      return <DetailItem inline label="How did you hear about us?" value={sourceMap[additional.source || ''] || additional.source} />;
                    })()}
                    {(() => {
                      let years = 'No';
                      if (additional.hasAppliedBefore) {
                        const yrs = additional.previousApplicationYears;
                        if (Array.isArray(yrs) && yrs.length > 0) {
                          years = `Yes, in ${yrs.join(', ')}`;
                        } else if (additional.previousApplicationYear) {
                          years = `Yes, in ${additional.previousApplicationYear}`;
                        } else {
                          years = 'Yes';
                        }
                      }
                      return <DetailItem inline label="Applied Before?" value={years} />;
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* Internal Rejection Note */}
            {(currentAppStatus === 'rejected' || currentAppStatus === 'failed') && (() => {
              const defaultRemark = currentAppStatus === 'failed' ? 'Failed Assessment' : null;
              const displayRemarks = currentRemarks ?? defaultRemark;

              return (
                <div className="bg-red-50/30 rounded-[32px] p-8 shadow-sm border border-red-100/50 animate-in fade-in slide-in-from-top-4 duration-500">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-red-500 mb-6 border-b border-red-500/10 pb-4 flex items-center gap-3 w-fit pr-12">
                    <X size={14} strokeWidth={3} /> Internal Rejection Note
                  </h3>

                  {isEditingRemarks ? (
                    /* ── Edit mode ── */
                    <div className="pl-4 space-y-3">
                      <textarea
                        value={remarksInput}
                        onChange={e => setRemarksInput(e.target.value)}
                        disabled={isSavingRemarks}
                        rows={4}
                        placeholder="Add an internal note (optional)…"
                        className="w-full p-4 bg-white border border-red-200/60 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-red-300/40 font-medium text-primary text-sm"
                      />
                      <div className="flex gap-3">
                        <button
                          disabled={isSavingRemarks}
                          onClick={() => setIsEditingRemarks(false)}
                          className="flex-1 py-3 text-[10px] font-black uppercase tracking-widest text-primary/50 hover:bg-primary/5 rounded-xl transition-colors"
                        >Cancel</button>
                        <button
                          disabled={isSavingRemarks}
                          onClick={async () => {
                            setIsSavingRemarks(true);
                            try {
                              const r = await authFetch(`/api/admin/applications/${app.id}/remarks`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ rejectionRemarks: remarksInput || null }),
                              });
                              if (!r.ok) throw new Error();
                              setCurrentRemarks(remarksInput.trim() || null);
                              setIsEditingRemarks(false);
                              toast.success('Note saved.');
                            } catch {
                              toast.error('Failed to save note.');
                            } finally {
                              setIsSavingRemarks(false);
                            }
                          }}
                          className="flex-[2] py-3 bg-red-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {isSavingRemarks ? <><Loader2 size={12} className="animate-spin" /> Saving…</> : 'Save Note'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* ── View mode ── */
                    <div className="pl-4">
                      {displayRemarks ? (
                        <div className="text-[13px] leading-relaxed font-bold text-primary italic bg-white/50 p-6 rounded-2xl border border-red-100 shadow-inner">
                          "{displayRemarks}"
                        </div>
                      ) : (
                        <p className="text-[12px] text-primary/30 italic">No internal note added yet.</p>
                      )}
                      {app.rejectionDate && (
                        <div className="mt-4 text-[10px] font-black uppercase tracking-widest text-primary/30 flex items-center gap-2">
                          <Clock size={12} /> Recorded on {new Date(app.rejectionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                      )}
                      <button
                        onClick={() => {
                          setRemarksInput(currentRemarks ?? (currentAppStatus === 'failed' ? 'Failed Assessment' : ''));
                          setIsEditingRemarks(true);
                        }}
                        className="mt-4 text-[10px] font-black uppercase tracking-widest text-red-400 hover:text-red-600 transition-colors"
                      >
                        {displayRemarks ? 'Edit Note' : 'Add Note'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

          </div>

          {/* Right Column (Actions & Documents) */}
          <div className="space-y-6">

            {/* Passport Photo Display */}
            {candidate.passportPhotoUrl && (
              <div className="bg-white rounded-[32px] p-6 shadow-sm border border-outline-variant/10 flex flex-col items-center justify-center">
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/40 mb-4 self-start">Passport Photo</h3>
                <div className="w-40 h-40 rounded-3xl overflow-hidden border-4 border-white shadow-xl shadow-primary/10 relative group bg-surface-variant/20">
                  <AuthenticatedImage
                    src={candidate.passportPhotoUrl}
                    alt="Passport Photo"
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-3xl" />
                </div>
              </div>
            )}


            {/* Quick Actions at Top */}
            <div className="bg-white rounded-[32px] p-8 shadow-sm border border-outline-variant/10">
              <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/40 mb-6">Administrative Actions</h3>
              <div className="space-y-3">
                {/* Accepted State */}
                {currentAppStatus === 'accepted' ? (
                  <>
                    <div className="w-full py-4 bg-green-50 text-green-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 border border-green-100">
                      <CheckCircle size={14} /> Accepted Student
                    </div>
                    <button
                      onClick={() => setIsRejectModalOpen(true)}
                      disabled={isProcessing}
                      className="w-full py-4 text-xs font-bold bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <X size={14} /> Revoke & Reject
                    </button>
                  </>
                ) : currentAppStatus === 'rejected' ? (
                  <>
                    <div className="w-full py-4 bg-red-50 text-red-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 border border-red-100">
                      <X size={14} strokeWidth={3} /> Rejected Candidate
                    </div>
                    <button
                      onClick={() => setIsAcceptModalOpen(true)}
                      disabled={isProcessing}
                      className="w-full py-4 text-xs font-bold bg-green-50 text-green-600 rounded-xl hover:bg-green-100 transition-colors flex items-center justify-center gap-2 border border-green-100/50"
                    >
                      <CheckCircle size={14} /> Grant Admission
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setIsAcceptModalOpen(true)}
                      disabled={isProcessing}
                      className="w-full py-4 text-xs font-bold bg-green-50 text-green-600 rounded-xl hover:bg-green-100 transition-colors flex items-center justify-center gap-2 border border-green-100/50"
                    >
                      <CheckCircle size={14} /> Accept Application
                    </button>
                    <button
                      onClick={() => setIsRejectModalOpen(true)}
                      disabled={isProcessing}
                      className="w-full py-4 text-xs font-bold bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors flex items-center justify-center gap-2"
                    >
                      <X size={14} /> Reject Application
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Documents Module shifted below Actions */}
            <div className="bg-white rounded-[32px] p-8 shadow-[0_15px_30px_-10px_rgba(24,33,109,0.05)] border border-primary/10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary opacity-5 rounded-full -mr-16 -mt-16 pointer-events-none" />
              <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-primary mb-6 flex items-center gap-2 relative z-10">
                <FileText size={14} className="text-secondary" /> Uploaded Documents
              </h3>

              <div className="space-y-3 relative z-10">
                {documents.length > 0 ? documents.map((doc: any, i: number) => (
                  <button
                    key={i}
                    onClick={() => handleSecureDownload(doc.fileUrl, doc.documentType || 'Document')}
                    className="w-full flex items-center justify-between p-4 bg-surface-container-low rounded-2xl hover:bg-primary/5 hover:border-primary/20 border border-transparent transition-all group cursor-pointer text-left"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center flex-shrink-0 text-primary shadow-sm">
                        <FileText size={14} />
                      </div>
                      <span className="text-xs font-bold text-primary truncate">{doc.documentType || 'Uploaded File'}</span>
                    </div>
                    <Download size={16} className="text-secondary opacity-0 group-hover:opacity-100 group-hover:-translate-y-0.5 transition-all" />
                  </button>
                )) : (

                  <p className="text-xs font-medium italic text-on-surface-variant/50 p-4 text-center bg-surface-container-lowest rounded-2xl border border-dashed border-outline-variant/20">No documents found.</p>
                )}
              </div>
            </div>

            {/* Assessment Results Card - Optional */}
            {showResults && (
              <div className="bg-white rounded-[32px] p-8 shadow-[0_20px_40px_-20px_rgba(24,33,109,0.1)] border border-outline-variant/10 relative overflow-hidden group animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none group-hover:bg-secondary/10 transition-colors" />
                <h3 className="text-[10px] font-black uppercase tracking-[0.3em] mb-6 opacity-40 text-primary flex items-center gap-2 relative z-10">
                  <CheckCircle size={12} className="text-secondary" /> Assessment Scores
                </h3>

                <div className="space-y-3 relative z-10">
                  {results.length > 0 ? (
                    results.map((res: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-primary/5 rounded-2xl border border-primary/5 hover:border-primary/10 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-white border border-outline-variant/10 flex items-center justify-center text-primary/60">
                            <GraduationCap size={16} />
                          </div>
                          <div>
                            <div className="text-[10px] font-black text-primary uppercase tracking-wider">{res.assessment?.title || 'Unknown Assessment'}</div>
                            <div className="text-[8px] font-bold text-on-surface-variant/60">Marks Awarded</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-mono font-black text-secondary">{res.marksObtained} <span className="text-[10px] opacity-30 text-primary">/ {res.assessment?.maxMarks || 100}</span></div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6 bg-surface-container-low rounded-2xl border border-dashed border-outline-variant/20">
                      <div className="text-[10px] font-bold text-on-surface-variant/40 italic">No assessment scores found</div>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Acceptance Modal Overlay */}
        <AnimatePresence>
          {isAcceptModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => !isProcessing && setIsAcceptModalOpen(false)} />
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white max-w-lg w-full rounded-[32px] p-8 relative z-10 shadow-2xl border border-outline-variant/10">
                <button disabled={isProcessing} onClick={() => setIsAcceptModalOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-primary/5 text-primary/40 hover:text-primary transition-colors disabled:opacity-50">
                  <X size={20} />
                </button>

                <div className="mb-6 pr-8 text-center">
                  <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center text-green-500 mx-auto mb-6">
                    <CheckCircle size={28} />
                  </div>
                  <h3 className="text-2xl font-black text-primary font-headline mb-2">Accept Application</h3>
                  <p className="text-sm font-medium text-on-surface-variant/70 leading-relaxed">Are you sure you want to officially admit <span className="font-bold text-primary">{candidate.fullName}</span>? This action will decrease the vacant spots for {candidate.grade} by 1 and dispatch the official admission offer email to the parents.</p>
                </div>

                <div className="flex gap-4">
                  <button disabled={isProcessing} onClick={() => setIsAcceptModalOpen(false)} className="flex-1 py-4 text-[11px] font-black uppercase tracking-widest text-primary/60 hover:bg-primary/5 rounded-xl disabled:opacity-50 transition-colors">Cancel</button>
                  <button
                    disabled={isProcessing}
                    onClick={() => {
                      setIsAcceptModalOpen(false);
                      handleUpdateStatus('accepted');
                    }}
                    className="flex-[2] py-4 bg-green-500 text-white shadow-lg shadow-green-500/20 text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-green-600 disabled:opacity-50 disabled:shadow-none transition-all flex justify-center items-center gap-2"
                  >
                    {isProcessing ? <><Loader2 size={14} className="animate-spin" /> Processing</> : 'Confirm & Send Email'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Rejection Modal Overlay */}
        <AnimatePresence>
          {isRejectModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => !isProcessing && setIsRejectModalOpen(false)} />
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white max-w-lg w-full rounded-[32px] p-8 relative z-10 shadow-2xl border border-outline-variant/10">
                <button disabled={isProcessing} onClick={() => setIsRejectModalOpen(false)} className="absolute top-6 right-6 p-2 rounded-full hover:bg-primary/5 text-primary/40 hover:text-primary transition-colors disabled:opacity-50">
                  <X size={20} />
                </button>

                <div className="mb-6 pr-8">
                  <h3 className="text-2xl font-black text-primary font-headline mb-2">Reject Application</h3>
                  <p className="text-sm font-medium text-on-surface-variant/70 leading-relaxed">This will send a regret email to the parents of <span className="font-bold text-primary">{candidate.fullName}</span>. You can add an internal note afterwards in the application card.</p>
                </div>

                <div className="flex gap-4">
                  <button disabled={isProcessing} onClick={() => setIsRejectModalOpen(false)} className="flex-1 py-4 text-[11px] font-black uppercase tracking-widest text-primary/60 hover:bg-primary/5 rounded-xl disabled:opacity-50 transition-colors">Cancel</button>
                  <button
                    disabled={isProcessing}
                    onClick={() => handleUpdateStatus('rejected')}
                    className="flex-[2] py-4 bg-red-500 text-white shadow-lg shadow-red-500/20 text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-red-600 disabled:opacity-50 disabled:shadow-none transition-all flex justify-center items-center gap-2"
                  >
                    {isProcessing ? <><Loader2 size={14} className="animate-spin" /> Processing</> : 'Confirm & Send Email'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isEditModalOpen && (
            <EditApplicationModal
              app={app}
              onClose={() => setIsEditModalOpen(false)}
              onUpdate={() => {
                setIsEditModalOpen(false);
                if (onUpdate) onUpdate();
              }}
            />
          )}
        </AnimatePresence>

      </div>
    </motion.div>
  );
}


function DetailItem({ label, value, icon, inline = false, fullBlock = false, fallback = 'Not provided' }: { label: string, value: any, icon?: React.ReactNode, inline?: boolean, fullBlock?: boolean, fallback?: string }) {
  if (fullBlock) {
    return (
      <div className="mb-6 last:mb-0">
        <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 mb-2 flex items-center gap-1.5">
          {icon} {label}
        </div>
        <div className={`text-[13px] leading-relaxed font-bold text-primary bg-primary/5 p-4 rounded-xl border border-primary/5 whitespace-pre-wrap ${!value ? 'opacity-50 italic text-center' : ''}`}>
          {value || fallback}
        </div>
      </div>
    );
  }

  if (inline) {
    return (
      <div className="flex items-center justify-between gap-4 border-b border-outline-variant/5 pb-2">
        <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 flex items-center gap-2 shrink-0">
          {icon} {label}
        </div>
        <div className={`text-sm font-bold text-primary text-right break-words ${!value ? 'opacity-40 italic' : ''}`}>
          {value || fallback}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-primary/40 mb-1.5 flex items-center gap-1.5">
        {icon} {label}
      </div>
      <div className={`text-[15px] font-bold text-primary ${!value ? 'opacity-40 italic' : ''}`}>
        {value || fallback}
      </div>
    </div>
  );
}
