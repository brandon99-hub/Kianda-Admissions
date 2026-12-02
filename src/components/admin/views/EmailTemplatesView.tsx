import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Save, Eye, Send, RotateCcw, Loader2, X, PenLine, Braces, AlertTriangle } from 'lucide-react';
import AdminPageHeader from '../AdminPageHeader';
import RichTextEditor, { type RichTextEditorHandle } from '../RichTextEditor';
import {
  useEmailTemplates, useSaveEmailTemplate, useResetEmailTemplate, usePreviewEmailTemplate, useSendTestEmail,
  type EmailTemplate,
} from '../../../hooks/useAdminData';

const LOGO_URL = '/kianda-school-logo-removebg-preview.png';

/** TipTap serialises an empty document as <p></p>; treat formatting-only differences as equal. */
const normalise = (html: string) => html.replace(/\s+/g, ' ').trim();

const formatUpdated = (t: EmailTemplate) => {
  if (!t.updatedAt) return null;
  const when = new Date(t.updatedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return t.updatedBy ? `${when} · ${t.updatedBy}` : when;
};

export default function EmailTemplatesView() {
  const { data, isLoading, isError } = useEmailTemplates();
  const saveMutation = useSaveEmailTemplate();
  const resetMutation = useResetEmailTemplate();
  const previewMutation = usePreviewEmailTemplate();
  const testMutation = useSendTestEmail();

  const templates = data?.templates ?? [];
  const variableLabels = data?.variableLabels ?? {};
  const emailTemplates = templates.filter(t => t.key !== 'footer');
  const footerTemplate = templates.find(t => t.key === 'footer');

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [editorVersion, setEditorVersion] = useState(0);
  const [lastFocused, setLastFocused] = useState<'subject' | 'body'>('body');
  const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const editorRef = useRef<RichTextEditorHandle>(null);
  const subjectRef = useRef<HTMLInputElement>(null);

  const selected = templates.find(t => t.key === selectedKey) ?? null;
  const isFooter = selected?.key === 'footer';

  const isDirty = useMemo(() => {
    if (!selected) return false;
    return subject !== selected.subject || normalise(bodyHtml) !== normalise(selected.bodyHtml);
  }, [selected, subject, bodyHtml]);

  const loadTemplate = (t: EmailTemplate) => {
    setSelectedKey(t.key);
    setSubject(t.subject);
    setBodyHtml(t.bodyHtml);
    setEditorVersion(v => v + 1);
    setLastFocused('body');
  };

  // Select the first template once data arrives.
  useEffect(() => {
    if (!selectedKey && emailTemplates.length > 0) loadTemplate(emailTemplates[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailTemplates.length]);

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const selectTemplate = (t: EmailTemplate) => {
    if (t.key === selectedKey) return;
    if (isDirty && !window.confirm('You have unsaved changes to this email. Discard them?')) return;
    loadTemplate(t);
  };

  const insertVariable = (name: string) => {
    const token = `{{${name}}}`;
    if (lastFocused === 'subject' && !isFooter && subjectRef.current) {
      const input = subjectRef.current;
      const start = input.selectionStart ?? subject.length;
      const end = input.selectionEnd ?? subject.length;
      const next = subject.slice(0, start) + token + subject.slice(end);
      setSubject(next);
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(start + token.length, start + token.length);
      });
    } else {
      editorRef.current?.insertText(token);
    }
  };

  const draft = () => ({ key: selectedKey!, subject, bodyHtml });

  const handleSave = () => {
    if (!selected) return;
    saveMutation.mutate(draft(), {
      onSuccess: (saved: { subject: string; bodyHtml: string }) => {
        // Show exactly what the server stored (after sanitising).
        setSubject(saved.subject);
        if (normalise(saved.bodyHtml) !== normalise(bodyHtml)) {
          setBodyHtml(saved.bodyHtml);
          setEditorVersion(v => v + 1);
        }
      },
    });
  };

  const handlePreview = () => {
    if (!selected) return;
    previewMutation.mutate(draft(), { onSuccess: setPreview });
  };

  const handleReset = () => {
    if (!selected) return;
    resetMutation.mutate(selected.key, {
      onSuccess: () => {
        setConfirmReset(false);
        // Defaults come back on refetch; selected stays the same key, so reload when it arrives.
        setSelectedKey(null);
      },
    });
  };

  // After a reset, reload the template's fresh (default) content.
  useEffect(() => {
    if (selectedKey === null && resetMutation.isSuccess && resetMutation.variables) {
      const fresh = templates.find(t => t.key === resetMutation.variables);
      if (fresh && !fresh.isCustomized) loadTemplate(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, selectedKey]);

  const previewHtml = preview?.html.replaceAll('cid:kiandalogo', `${window.location.origin}${LOGO_URL}`);

  const renderListItem = (t: EmailTemplate) => {
    const active = t.key === selectedKey;
    return (
      <button
        key={t.key}
        onClick={() => selectTemplate(t)}
        className={`w-full text-left px-4 py-4 rounded-2xl transition-all cursor-pointer border ${
          active
            ? 'bg-secondary/15 border-secondary/60 shadow-sm'
            : 'bg-white border-transparent hover:border-outline-variant/30 hover:bg-surface-container-low/60'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-[13px] font-bold text-primary leading-snug">{t.name}</span>
          {t.isCustomized && (
            <span className="shrink-0 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-primary/10 text-primary">Edited</span>
          )}
        </div>
        <p className="mt-1 text-[11px] leading-snug text-on-surface-variant/70 line-clamp-2">{t.description}</p>
        {active && isDirty && (
          <span className="mt-1.5 inline-block text-[10px] font-bold text-amber-700">● Unsaved changes</span>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Email Templates"
        description="Edit the wording of the emails the system sends to parents."
        icon={Mail}
      />

      {isLoading && (
        <div className="flex items-center gap-3 text-primary/60 font-bold text-sm"><Loader2 className="animate-spin" size={18} /> Loading templates…</div>
      )}
      {isError && (
        <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold">Could not load email templates. Please refresh the page.</div>
      )}

      {!isLoading && !isError && (
        <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Template list */}
          <div className="bg-white/70 rounded-3xl p-3 border border-outline-variant/10 shadow-sm space-y-1.5 xl:sticky xl:top-0">
            <div className="px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-widest text-primary/50">System emails</div>
            {emailTemplates.map(renderListItem)}
            {footerTemplate && (
              <>
                <div className="px-3 pt-4 pb-1 text-[10px] font-black uppercase tracking-widest text-primary/50">Shared</div>
                {renderListItem(footerTemplate)}
              </>
            )}
          </div>

          {/* Editor */}
          {selected && (
            <div className="bg-white rounded-3xl border border-outline-variant/10 shadow-sm p-6 md:p-8 space-y-7 min-w-0">
              {/* Title + description: full width so it never wraps word-by-word */}
              <header className="space-y-3">
                <h3 className="text-2xl font-headline font-black text-primary leading-tight">{selected.name}</h3>
                <p className="text-[15px] leading-relaxed text-on-surface-variant max-w-3xl">{selected.description}</p>
                <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant/60">
                  <span className={`inline-block w-2 h-2 rounded-full ${selected.isCustomized ? 'bg-primary' : 'bg-outline-variant'}`} />
                  {selected.isCustomized ? <>Edited · last saved {formatUpdated(selected)}</> : 'Using the built-in default wording'}
                </div>
              </header>

              {/* Actions: own row, stays visible while scrolling the editor */}
              <div className="sticky top-0 z-10 -mx-6 md:-mx-8 px-6 md:px-8 py-3 bg-white/95 backdrop-blur border-y border-outline-variant/10 flex flex-wrap items-center gap-2">
                <button
                  onClick={handlePreview}
                  disabled={previewMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-primary bg-primary/5 hover:bg-primary/10 border border-primary/15 transition-all cursor-pointer disabled:opacity-50"
                >
                  {previewMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Eye size={15} />} Preview
                </button>
                <button
                  onClick={() => testMutation.mutate(draft())}
                  disabled={testMutation.isPending}
                  title="Sends this version, filled with sample data, to your own admin email address"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-primary bg-primary/5 hover:bg-primary/10 border border-primary/15 transition-all cursor-pointer disabled:opacity-50"
                >
                  {testMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Send test to me
                </button>
                <div className="flex-grow" />
                {isDirty && <span className="text-[11px] font-bold text-amber-700 mr-1">● Unsaved changes</span>}
                <button
                  onClick={handleSave}
                  disabled={!isDirty || saveMutation.isPending}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-primary bg-secondary hover:brightness-95 shadow-lg shadow-secondary/20 transition-all cursor-pointer disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
                >
                  {saveMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
                </button>
              </div>

              {!isFooter && (
                <div className="space-y-2">
                  <label htmlFor="email-subject" className="text-[11px] font-black uppercase tracking-widest text-primary/60">Subject</label>
                  <input
                    id="email-subject"
                    ref={subjectRef}
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    onFocus={() => setLastFocused('subject')}
                    maxLength={300}
                    className="w-full px-4 py-3 rounded-xl border border-outline-variant/25 bg-white text-sm font-semibold text-primary focus:outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15 transition-all"
                  />
                </div>
              )}

              {selected.variables.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-primary/60">
                    <Braces size={13} /> Insert a field
                    <span className="normal-case tracking-normal font-medium text-on-surface-variant/60">
                      — goes into the {lastFocused === 'subject' && !isFooter ? 'subject' : 'body'} at the cursor
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selected.variables.map(v => (
                      <button
                        key={v}
                        onMouseDown={e => e.preventDefault()}
                        onClick={() => insertVariable(v)}
                        title={variableLabels[v] || v}
                        className="px-3 py-1.5 rounded-lg bg-secondary/15 hover:bg-secondary/30 border border-secondary/40 text-[12px] font-bold text-primary transition-all cursor-pointer"
                      >
                        {variableLabels[v] || v}
                        <span className="ml-1.5 font-mono text-[10px] text-primary/50">{`{{${v}}}`}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2" onFocusCapture={() => setLastFocused('body')}>
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-primary/60">
                  <PenLine size={13} /> {isFooter ? 'Signature' : 'Message'}
                </div>
                <RichTextEditor
                  key={`${selected.key}-${editorVersion}`}
                  ref={editorRef}
                  value={bodyHtml}
                  onChange={setBodyHtml}
                />
                <p className="text-xs text-on-surface-variant/60">
                  {isFooter
                    ? 'Shown next to the school logo at the bottom of every email.'
                    : 'The school logo header, the subject heading and the signature are added automatically.'}
                </p>
              </div>

              <div className="pt-4 border-t border-outline-variant/10 flex justify-end">
                <button
                  onClick={() => setConfirmReset(true)}
                  disabled={!selected.isCustomized || resetMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-red-600 bg-red-50 hover:bg-red-100/80 border border-red-200/60 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw size={14} /> Reset to default
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview modal */}
      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setPreview(null)}
          >
            <motion.div
              initial={{ scale: 0.96, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, y: 10 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-outline-variant/15">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-primary/50">Preview with sample data</div>
                  <div className="text-sm font-bold text-primary truncate">Subject: {preview.subject}</div>
                </div>
                <button onClick={() => setPreview(null)} aria-label="Close preview" className="p-2 rounded-xl hover:bg-surface-container-low text-primary/70 cursor-pointer"><X size={18} /></button>
              </div>
              <iframe title="Email preview" sandbox="" srcDoc={previewHtml} className="w-full flex-grow min-h-[60vh] bg-[#f4f7f9]" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset confirmation */}
      <AnimatePresence>
        {confirmReset && selected && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setConfirmReset(false)}
          >
            <motion.div
              initial={{ scale: 0.96 }} animate={{ scale: 1 }} exit={{ scale: 0.96 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-7 space-y-5"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center"><AlertTriangle size={20} /></div>
                <h4 className="text-lg font-headline font-black text-primary">Reset to default?</h4>
              </div>
              <p className="text-sm text-on-surface-variant">
                Your edited version of <strong>{selected.name}</strong> will be discarded and the system will go back to the original wording. This can't be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button onClick={() => setConfirmReset(false)} className="px-4 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-primary bg-primary/5 hover:bg-primary/10 cursor-pointer">Cancel</button>
                <button
                  onClick={handleReset}
                  disabled={resetMutation.isPending}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-white bg-red-600 hover:bg-red-700 cursor-pointer disabled:opacity-50"
                >
                  {resetMutation.isPending && <Loader2 size={14} className="animate-spin" />} Reset
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
