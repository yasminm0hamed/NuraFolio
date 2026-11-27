import { useRef, useState } from 'react';
import Icon from '../common/Icon.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { friendlyError } from '../../lib/errors.js';
import { parseCvFile } from '../../services/cvService.js';
import { getCvSignedUrl, uploadCv } from '../../services/profileService.js';

// Uploads the PDF to the PRIVATE `cvs` bucket, then extracts + structures it. The result is
// returned to the caller to REVIEW — nothing is saved to the profile automatically.
export default function CvUploader({ userId, profile, onProfileChanged, onParsed, compact = false }) {
  const ref = useRef(null);
  const toast = useToast();
  const { lang } = useI18n();
  const [busy, setBusy] = useState('');

  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setBusy('Uploading…');
      await uploadCv(userId, profile, file);
      onProfileChanged?.();
      setBusy('Reading your CV with AI…');
      const res = await parseCvFile(file, lang);
      onParsed?.(res.info, res.counts);
      toast.success('CV read. Review the extracted details before saving.');
    } catch (err) {
      toast.error(friendlyError(err));
    } finally { setBusy(''); }
  };

  const view = async () => {
    try { window.open(await getCvSignedUrl(profile.cv_path), '_blank', 'noopener'); }
    catch (err) { toast.error(friendlyError(err)); }
  };

  return (
    <div className={`nf-card nf-profile-card ${compact ? 'nf-card--inner' : ''}`}>
      <div className="nf-avatar" style={{ borderRadius: 12, color: 'var(--nf-cyan)', background: 'var(--nf-cyan-dim)' }}><Icon name="file" size={22} /></div>
      <div className="info">
        <strong>{profile?.cv_filename || 'No CV uploaded yet'}</strong>
        <p className="nf-muted" style={{ fontSize: 13 }}>
          {profile?.cv_path ? `Uploaded ${new Date(profile.cv_uploaded_at).toLocaleDateString()} · private to you` : 'Upload a PDF and we will fill your profile for you to review.'}
        </p>
      </div>
      <div className="nf-actions">
        <input ref={ref} type="file" accept="application/pdf,.pdf" hidden onChange={pick} />
        {profile?.cv_path && <button type="button" className="nf-btn nf-btn--sm" onClick={view}>View CV</button>}
        <button type="button" className="nf-btn nf-btn--sm nf-btn--soft" disabled={!!busy} onClick={() => ref.current?.click()}>
          {busy ? <><span className="nf-spin" />{busy}</> : <><Icon name="upload" size={14} />{profile?.cv_path ? 'Replace CV' : 'Upload CV'}</>}
        </button>
      </div>
    </div>
  );
}
