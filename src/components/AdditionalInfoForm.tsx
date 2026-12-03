import { AdditionalInfo, Sibling } from '../types';
import { ArrowLeft, ArrowRight, Plus, Trash2, Users, ChevronDown, Calendar, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import toast from 'react-hot-toast';
import { useState, useRef, useEffect } from 'react';
import DatePicker from './DatePicker';

interface Props {
  data: AdditionalInfo;
  updateData: (data: Partial<AdditionalInfo>) => void;
  onNext: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

export default function AdditionalInfoForm({ data, updateData, onNext, onBack, onCancel }: Props) {
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Answer to "has siblings?": defaults to Yes so the first sibling row is open straight away
  const hasSiblingsAnswer: boolean = data.hasSiblings ?? true;

  useEffect(() => {
    if (data.hasSiblings == null) {
      updateData({
        hasSiblings: true,
        siblings: data.siblings.length > 0 ? data.siblings : [{ name: '', grade: '', relationship: '' }],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseSiblings = (answer: boolean) => {
    if (answer) {
      updateData({
        hasSiblings: true,
        siblings: data.siblings.length > 0 ? data.siblings : [{ name: '', grade: '', relationship: '' }],
      });
    } else {
      updateData({ hasSiblings: false, siblings: [] });
    }
  };

  const addSibling = () => {
    updateData({ siblings: [...data.siblings, { name: '', grade: '', relationship: '' }] });
  };

  const removeSibling = (index: number) => {
    updateData({ siblings: data.siblings.filter((_, i) => i !== index) });
  };

  const updateSibling = (index: number, field: keyof Sibling, value: string) => {
    const newSiblings = [...data.siblings];
    newSiblings[index] = { ...newSiblings[index], [field]: value };
    updateData({ siblings: newSiblings });
  };

  const years = [...Array(10)].map((_, i) => String(2026 - i));

  const sourceOptions = [
    { label: 'Parent', value: 'Parent' },
    { label: "Through daughter's school", value: 'School' },
    { label: 'Relative / Friend', value: 'Friend' },
    { label: 'Kianda Website', value: 'Website' },
    { label: 'Social Media', value: 'SocialMedia' },
    { label: 'Other', value: 'Other' },
  ];
  const selectedSource = sourceOptions.find(o => o.value === data.source);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="bg-transparent md:bg-surface-container-lowest p-0 md:p-12 rounded-none md:rounded-2xl shadow-none md:shadow-sm border-none md:border md:border-outline-variant/5"
    >
      <div className="relative z-10" ref={dropdownRef}>
        <div className="mb-8 md:mb-10 flex items-start md:items-center gap-3 md:gap-4">
          <div className="w-10 h-10 md:w-12 md:h-12 bg-secondary-container rounded-full flex items-center justify-center text-primary shrink-0">
            <Users size={18} className="md:w-6 md:h-6" />
          </div>
          <div>
            <h3 className="text-lg md:text-2xl font-bold text-primary leading-tight mb-0.5">Additional Information</h3>
            <p className="text-[11px] md:text-sm text-on-surface-variant font-medium leading-snug">Help us understand your family's connection to Kianda School.</p>
          </div>
        </div>

        <form className="space-y-12" onSubmit={(e) => { 
          e.preventDefault();
          // Drop untouched empty rows (e.g. "Yes" chosen, then nothing filled in)
          const isBlank = (s: Sibling) => !s.name.trim() && !s.dob && !s.grade && !s.relationship && !s.schoolType;
          const filledSiblings = hasSiblingsAnswer ? data.siblings.filter(s => !isBlank(s)) : [];
          if (hasSiblingsAnswer) {
            if (filledSiblings.length === 0) {
              return toast.error('Please enter the sibling\'s details, or choose "No".');
            }
            if (filledSiblings.length !== data.siblings.length) updateData({ siblings: filledSiblings });
          }
          for (let i = 0; i < filledSiblings.length; i++) {
            const sib = filledSiblings[i];
            if (!sib.dob) {
              return toast.error(`Please select the Date of Birth for Sibling ${i + 1}.`);
            }
            if (sib.schoolType === 'Kianda School' && !sib.kiandaOrder) {
              return toast.error(`Please select the Order in Kianda for Sibling ${i + 1}.`);
            }
          }
          if (data.hasAppliedBefore && (!data.previousApplicationYears || data.previousApplicationYears.length === 0)) {
            return toast.error('Please select the year(s) you previously applied.');
          }
          if ((data.source === 'Other' || data.source === 'Friend') && !data.sourceOther) {
            return toast.error(data.source === 'Friend' ? 'Please provide the name of the relative/friend.' : 'Please specify how you heard about us.');
          }
          onNext(); 
        }}>
          {/* Siblings */}
          <div className="space-y-6">
            <div className="border-b border-outline-variant/10 pb-3 flex flex-wrap items-center gap-x-6 gap-y-3">
              <h4 className="text-[10px] md:text-xs font-bold uppercase tracking-widest leading-relaxed text-secondary">Does the candidate have any siblings?</h4>
              <div className="inline-flex bg-surface-container-low p-1.5 rounded-full border border-outline-variant/5" role="radiogroup" aria-label="Does the candidate have any siblings?">
                {([true, false] as const).map(val => (
                  <button
                    key={String(val)}
                    type="button"
                    role="radio"
                    aria-checked={hasSiblingsAnswer === val}
                    onClick={() => chooseSiblings(val)}
                    className={`px-8 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 cursor-pointer ${hasSiblingsAnswer === val ? 'bg-secondary text-primary shadow-lg shadow-secondary/10' : 'text-on-surface-variant/40 hover:text-on-surface-variant'}`}
                  >
                    {val ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {hasSiblingsAnswer === true && data.siblings.map((sibling, index) => (
                <div key={index} className="space-y-4 p-6 bg-white rounded-3xl border-2 border-outline-variant/40 shadow-sm relative group">
                   <div className="flex justify-between items-center mb-2">
                     <h5 className="text-[11px] font-bold uppercase tracking-widest text-primary/60">
                       Sibling {index + 1}
                     </h5>
                     <button type="button" onClick={() => removeSibling(index)} className="p-2 text-red-400 hover:text-red-500 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100 bg-white rounded-full shadow-sm" title="Remove Sibling">
                       <Trash2 size={14} />
                     </button>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <div className="space-y-1.5">
                       <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                         Full Name <span className="text-red-500">*</span>
                       </label>
                       <input 
                         type="text"
                         placeholder="Enter Full Name" 
                         value={sibling.name} 
                         onChange={(e) => updateSibling(index, 'name', e.target.value)} 
                         className="w-full bg-white border-2 border-outline-variant/40 rounded-xl p-3.5 text-xs font-bold focus:ring-2 focus:ring-secondary focus:border-secondary transition-all placeholder:text-primary/30 text-primary shadow-sm" 
                       />
                     </div>

                     <DatePicker
                       label={<>Date of Birth <span className="text-red-500">*</span></>}
                       value={sibling.dob || ''}
                       onChange={(val) => updateSibling(index, 'dob', val)}
                       placeholder="Select Date of Birth"
                       maxDate={new Date()}
                     />

                     <div className="space-y-1.5 relative">
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                          Relationship <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown(activeDropdown === `sib-${index}-rel` ? null : `sib-${index}-rel`)}
                          className={`w-full flex items-center justify-between bg-white p-3.5 rounded-xl border-2 transition-all group ${
                            activeDropdown === `sib-${index}-rel` 
                              ? 'border-secondary shadow-lg shadow-secondary/10' 
                              : 'border-outline-variant/40 hover:border-secondary/40'
                          }`}
                        >
                          <span className={`text-xs font-bold tracking-tight ${sibling.relationship ? 'text-primary' : 'text-primary/30'}`}>
                            {sibling.relationship || 'Select Relationship'}
                          </span>
                          <ChevronDown 
                            size={14} 
                            className={`text-primary/20 transition-transform ${activeDropdown === `sib-${index}-rel` ? 'rotate-180 text-secondary' : ''}`} 
                          />
                        </button>
                        <AnimatePresence>
                          {activeDropdown === `sib-${index}-rel` && (
                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.95 }}
                              className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100] max-h-56 overflow-y-auto"
                            >
                              {['Brother', 'Sister'].map(rel => (
                                <button
                                  key={rel}
                                  type="button"
                                  onClick={() => { 
                                    const newSiblings = [...data.siblings];
                                    newSiblings[index] = { ...newSiblings[index], relationship: rel };
                                    updateData({ siblings: newSiblings });
                                    setActiveDropdown(null); 
                                  }}
                                  className={`w-full px-5 py-2.5 text-left text-xs font-bold tracking-wider hover:bg-secondary/10 transition-colors flex items-center justify-between ${
                                    sibling.relationship === rel ? 'bg-secondary/5 text-secondary' : 'text-primary'
                                  }`}
                                >
                                  {rel}
                                  {sibling.relationship === rel && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                     </div>
                     
                     <div className="space-y-1.5 relative">
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                          Class / Grade <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown(activeDropdown === `sib-${index}-grade` ? null : `sib-${index}-grade`)}
                          className={`w-full flex items-center justify-between bg-white p-3.5 rounded-xl border-2 transition-all group ${
                            activeDropdown === `sib-${index}-grade` 
                              ? 'border-secondary shadow-lg shadow-secondary/10' 
                              : 'border-outline-variant/40 hover:border-secondary/40'
                          }`}
                        >
                          <span className={`text-xs font-bold tracking-tight ${sibling.grade ? 'text-primary' : 'text-primary/30'}`}>
                            {sibling.grade || 'Select Class / Grade'}
                          </span>
                          <ChevronDown 
                            size={14} 
                            className={`text-primary/20 transition-transform ${activeDropdown === `sib-${index}-grade` ? 'rotate-180 text-secondary' : ''}`} 
                          />
                        </button>
                        <AnimatePresence>
                          {activeDropdown === `sib-${index}-grade` && (
                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.95 }}
                              className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100] max-h-56 overflow-y-auto"
                            >
                              {['Playgroup', 'PP1', 'PP2', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Form 3', 'Form 4'].map(g => (
                                <button
                                  key={g}
                                  type="button"
                                  onClick={() => { updateSibling(index, 'grade', g); setActiveDropdown(null); }}
                                  className={`w-full px-5 py-2.5 text-left text-xs font-bold tracking-wider hover:bg-secondary/10 transition-colors flex items-center justify-between ${
                                    sibling.grade === g ? 'bg-secondary/5 text-secondary' : 'text-primary'
                                  }`}
                                >
                                  {g}
                                  {sibling.grade === g && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                     </div>
                   </div>

                   <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 items-start`}>
                     <div className="space-y-1.5 relative">
                        <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                          School <span className="text-red-500">*</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown(activeDropdown === `sib-${index}-sch` ? null : `sib-${index}-sch`)}
                          className={`w-full flex items-center justify-between bg-white p-3.5 rounded-xl border-2 transition-all group ${
                            activeDropdown === `sib-${index}-sch` 
                              ? 'border-secondary shadow-lg shadow-secondary/10' 
                              : 'border-outline-variant/40 hover:border-secondary/40'
                          }`}
                        >
                          <span className={`text-xs font-bold tracking-tight ${sibling.schoolType ? 'text-primary' : 'text-primary/30'}`}>
                            {sibling.schoolType || 'Select School'}
                          </span>
                          <ChevronDown 
                            size={14} 
                            className={`text-primary/20 transition-transform ${activeDropdown === `sib-${index}-sch` ? 'rotate-180 text-secondary' : ''}`} 
                          />
                        </button>
                        <AnimatePresence>
                          {activeDropdown === `sib-${index}-sch` && (
                            <motion.div
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.95 }}
                              className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100] max-h-56 overflow-y-auto"
                            >
                              {['Kianda School', 'Other'].map(st => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => { updateSibling(index, 'schoolType', st); setActiveDropdown(null); }}
                                  className={`w-full px-5 py-2.5 text-left text-xs font-bold tracking-wider hover:bg-secondary/10 transition-colors flex items-center justify-between ${
                                    sibling.schoolType === st ? 'bg-secondary/5 text-secondary' : 'text-primary'
                                  }`}
                                >
                                  {st}
                                  {sibling.schoolType === st && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                     </div>
                     
                     {sibling.schoolType === 'Other' && (
                        <div className="space-y-1.5">
                          <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                            School Name <span className="text-red-500">*</span>
                          </label>
                          <input 
                            type="text"
                            placeholder="Enter School Name" 
                            value={sibling.schoolName || ''} 
                            onChange={(e) => updateSibling(index, 'schoolName', e.target.value)} 
                            className="w-full bg-white border-2 border-outline-variant/40 rounded-xl p-3.5 text-xs font-bold focus:ring-2 focus:ring-secondary focus:border-secondary transition-all placeholder:text-primary/30 text-primary shadow-sm" 
                            required
                          />
                        </div>
                     )}
                     
                     {sibling.schoolType === 'Kianda School' && (
                       <div className="space-y-1.5 relative">
                          <label className="block text-[10px] font-extrabold uppercase tracking-widest text-primary">
                            Order in Kianda <span className="text-red-500">*</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setActiveDropdown(activeDropdown === `sib-${index}-ord` ? null : `sib-${index}-ord`)}
                            className={`w-full flex items-center justify-between bg-white p-3.5 rounded-xl border-2 transition-all group ${
                              activeDropdown === `sib-${index}-ord` 
                                ? 'border-secondary shadow-lg shadow-secondary/10' 
                                : 'border-outline-variant/40 hover:border-secondary/40'
                            }`}
                          >
                            <span className={`text-xs font-bold tracking-tight ${sibling.kiandaOrder ? 'text-primary' : 'text-primary/30'}`}>
                              {[{label: '1st Born', value: '1st'},{label: '2nd Born', value: '2nd'},{label: '3rd Born', value: '3rd'},{label: '4th Born', value: '4th'},{label: '5th Born', value: '5th'}].find(o => o.value === sibling.kiandaOrder)?.label || 'Select Order'}
                            </span>
                            <ChevronDown 
                              size={14} 
                              className={`text-primary/20 transition-transform ${activeDropdown === `sib-${index}-ord` ? 'rotate-180 text-secondary' : ''}`} 
                            />
                          </button>
                          <AnimatePresence>
                            {activeDropdown === `sib-${index}-ord` && (
                              <motion.div
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100] max-h-56 overflow-y-auto"
                              >
                                {[{label: '1st Born', value: '1st'},{label: '2nd Born', value: '2nd'},{label: '3rd Born', value: '3rd'},{label: '4th Born', value: '4th'},{label: '5th Born', value: '5th'}].map(ko => (
                                  <button
                                    key={ko.value}
                                    type="button"
                                    onClick={() => { updateSibling(index, 'kiandaOrder', ko.value); setActiveDropdown(null); }}
                                    className={`w-full px-5 py-2.5 text-left text-xs font-bold tracking-wider hover:bg-secondary/10 transition-colors flex items-center justify-between ${
                                      sibling.kiandaOrder === ko.value ? 'bg-secondary/5 text-secondary' : 'text-primary'
                                    }`}
                                  >
                                    {ko.label}
                                    {sibling.kiandaOrder === ko.value && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                       </div>
                     )}
                   </div>
                </div>
              ))}
              {hasSiblingsAnswer === true && (
                <button
                  type="button"
                  onClick={addSibling}
                  className="text-[10px] font-bold uppercase tracking-widest text-primary flex items-center gap-1 hover:text-secondary transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Add another sibling
                </button>
              )}
            </div>
          </div>

          {/* Motivation */}
          <div className="space-y-6 pt-6">
            <h4 className="text-sm font-extrabold uppercase tracking-[0.3em] text-secondary border-b border-outline-variant/10 pb-2">Enrollment Motivation</h4>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-widest text-primary">Reason for choosing Kianda <span className="text-red-500">*</span></label>
                <textarea
                  rows={4}
                  value={data.motivation}
                  onChange={(e) => updateData({ motivation: e.target.value })}
                  className="w-full bg-white border-2 border-outline-variant/40 rounded-xl p-4 focus:ring-2 focus:ring-primary focus:border-primary transition-all text-sm font-medium shadow-sm placeholder:opacity-40"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2 relative">
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-primary">How did you hear about us? <span className="text-red-500">*</span></label>
                  <button
                    type="button"
                    onClick={() => setActiveDropdown(activeDropdown === 'source' ? null : 'source')}
                    className={`w-full flex items-center justify-between bg-white p-4 rounded-xl border-2 transition-all group ${activeDropdown === 'source' ? 'border-secondary shadow-lg shadow-secondary/10' : 'border-outline-variant/40 hover:border-secondary/40'}`}
                  >
                    <div className="flex items-center gap-3">
                       <MessageCircle size={16} className={`${data.source ? 'text-secondary' : 'text-primary/20'}`} />
                       <span className={`text-sm font-black tracking-tight ${data.source ? 'text-primary' : 'text-primary/30'}`}>
                         {selectedSource ? selectedSource.label : 'Select Source'}
                       </span>
                    </div>
                    <ChevronDown size={14} className={`text-primary/20 transition-transform ${activeDropdown === 'source' ? 'rotate-180 text-secondary' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {activeDropdown === 'source' && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100]"
                      >
                        {sourceOptions.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => { updateData({ source: opt.value, sourceOther: (opt.value === 'Other' || opt.value === 'SocialMedia' || opt.value === 'Friend') ? data.sourceOther : '' }); setActiveDropdown(null); }}
                            className={`w-full px-6 py-3 text-left text-xs font-black tracking-widest hover:bg-secondary/10 transition-colors flex items-center justify-between ${data.source === opt.value ? 'bg-secondary/5 text-secondary' : 'text-primary'}`}
                          >
                            {opt.label}
                            {data.source === opt.value && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <AnimatePresence>
                  {data.source === 'SocialMedia' && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="space-y-2 relative"
                    >
                      <label className="block text-[11px] font-bold uppercase tracking-widest text-primary">Which platform?</label>
                      <button
                        type="button"
                        onClick={() => setActiveDropdown(activeDropdown === 'platform' ? null : 'platform')}
                        className={`w-full flex items-center justify-between bg-white p-4 rounded-xl border-2 transition-all group ${activeDropdown === 'platform' ? 'border-secondary shadow-lg shadow-secondary/10' : 'border-outline-variant/40 hover:border-secondary/40'}`}
                      >
                         <span className={`text-sm font-black tracking-tight ${data.sourceOther ? 'text-primary' : 'text-primary/30'}`}>
                           {data.sourceOther || 'Select Platform'}
                         </span>
                         <ChevronDown size={14} className={`text-primary/20 transition-transform ${activeDropdown === 'platform' ? 'rotate-180 text-secondary' : ''}`} />
                      </button>

                      <AnimatePresence>
                        {activeDropdown === 'platform' && (
                          <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] border border-outline-variant/5 py-3 z-[100]"
                          >
                            {['Instagram', 'Facebook', 'LinkedIn', 'TikTok'].map((platform) => (
                              <button
                                key={platform}
                                type="button"
                                onClick={() => { updateData({ sourceOther: platform }); setActiveDropdown(null); }}
                                className={`w-full px-6 py-3 text-left text-xs font-black tracking-widest hover:bg-secondary/10 transition-colors flex items-center justify-between ${data.sourceOther === platform ? 'bg-secondary/5 text-secondary' : 'text-primary'}`}
                              >
                                {platform}
                                {data.sourceOther === platform && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                  
                  {(data.source === 'Other' || data.source === 'Friend') && (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="space-y-2"
                    >
                      <label className="block text-[11px] font-bold uppercase tracking-widest text-primary">
                        {data.source === 'Friend' ? "Relative/Friend's Name" : "Please specify"}
                      </label>
                      <input
                        type="text"
                        placeholder={data.source === 'Friend' ? "Enter full name" : "E.g. Billboard, Radio..."}
                        value={data.sourceOther}
                        onChange={(e) => updateData({ sourceOther: e.target.value })}
                        className="w-full bg-white border-2 border-outline-variant/40 rounded-xl p-4 focus:ring-2 focus:ring-secondary focus:border-secondary transition-all text-sm font-medium shadow-sm placeholder:opacity-40"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Prior Applications */}
          <div className="space-y-6 pt-6">
            <h4 className="text-sm font-extrabold uppercase tracking-[0.3em] text-secondary border-b border-outline-variant/10 pb-2">Prior Applications</h4>
            <div className="flex flex-wrap items-center gap-12">
              <div className="flex items-center gap-6">
                <span className="text-[11px] font-black uppercase tracking-widest text-on-surface-variant opacity-80">Have you applied before? <span className="text-red-500">*</span></span>
                <div className="flex bg-surface-container-low p-1.5 rounded-full border border-outline-variant/5">
                  {([true, false] as const).map(val => (
                    <button
                      key={String(val)}
                      type="button"
                      onClick={() => updateData({ hasAppliedBefore: val })}
                      className={`px-8 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 ${data.hasAppliedBefore === val ? 'bg-secondary text-primary shadow-lg shadow-secondary/10' : 'text-on-surface-variant/40 hover:text-on-surface-variant'}`}
                    >
                      {val ? 'Yes' : 'No'}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {data.hasAppliedBefore && (
                  <motion.div 
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="flex items-center gap-4 group/year"
                  >
                    <span className="text-[11px] font-black uppercase tracking-widest text-on-surface-variant opacity-80">Year</span>
                    <div className="relative">
                       <button
                         type="button"
                         onClick={() => setActiveDropdown(activeDropdown === 'year' ? null : 'year')}
                         className="flex items-center gap-4 bg-surface-container-low px-6 py-2.5 rounded-2xl border border-outline-variant/5 hover:border-secondary transition-all shadow-sm group-hover/year:shadow-md"
                       >
                         <Calendar size={14} className="text-secondary" />
                         <span className="text-xs font-black text-primary tracking-widest truncate max-w-[200px]">
                           {data.previousApplicationYears?.length ? data.previousApplicationYears.join(', ') : 'Select Years'}
                         </span>
                         <ChevronDown size={14} className={`text-primary/20 transition-transform duration-300 ${activeDropdown === 'year' ? 'rotate-180 text-secondary' : ''}`} />
                       </button>

                       <AnimatePresence>
                         {activeDropdown === 'year' && (
                           <motion.div
                             initial={{ opacity: 0, y: 10, scale: 0.95 }}
                             animate={{ opacity: 1, y: 0, scale: 1 }}
                             exit={{ opacity: 0, y: 10, scale: 0.95 }}
                             className="absolute top-full mt-2 w-40 bg-white rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.12)] border border-outline-variant/5 py-2 z-[100] overflow-hidden max-h-60 overflow-y-auto"
                           >
                              {years.map(year => {
                                const isSelected = data.previousApplicationYears?.includes(year);
                                return (
                                <button
                                  key={year}
                                  type="button"
                                  onClick={() => {
                                    const current = data.previousApplicationYears || [];
                                    if (isSelected) {
                                      updateData({ previousApplicationYears: current.filter(y => y !== year) });
                                    } else {
                                      updateData({ previousApplicationYears: [...current, year] });
                                    }
                                  }}
                                  className={`w-full px-6 py-2.5 text-left text-xs font-black tracking-widest transition-colors flex items-center justify-between hover:bg-secondary/10 ${isSelected ? 'text-secondary bg-secondary/5' : 'text-primary'}`}
                                >
                                  {year}
                                  {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                </button>
                                );
                              })}
                           </motion.div>
                         )}
                       </AnimatePresence>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex flex-col-reverse md:flex-row justify-between items-stretch md:items-center gap-6 md:gap-0 pt-8 w-full">
            <div className="flex flex-row gap-2 md:gap-4 w-full md:w-auto">
              <button
                type="button"
                onClick={onBack}
                className="flex-1 md:flex-none justify-center px-4 md:px-8 py-4 text-on-surface-variant font-bold uppercase tracking-[0.2em] text-[10px] hover:text-primary transition-colors flex items-center gap-1 md:gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 md:flex-none text-center px-4 md:px-8 py-4 text-on-surface-variant/30 font-black uppercase tracking-[0.2em] md:tracking-[0.3em] text-[10px] hover:text-primary transition-all md:hover:translate-x-[-4px]"
              >
                Cancel
              </button>
            )}
            </div>
            <button
              type="submit"
              className="w-full md:w-auto justify-center px-10 py-5 bg-secondary text-primary rounded-[28px] font-black shadow-[0_20px_40px_rgba(255,196,37,0.25)] hover:shadow-[0_25px_50px_rgba(255,196,37,0.35)] hover:-translate-y-1 active:scale-95 transition-all flex items-center gap-4 group border border-white/20 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <span className="tracking-[0.25em] uppercase text-[11px] relative z-10">Continue to Documents</span>
              <div className="w-8 h-8 rounded-full bg-primary/5 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all relative z-10 shadow-inner">
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
}
