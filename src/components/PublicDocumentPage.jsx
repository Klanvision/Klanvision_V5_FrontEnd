import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Calendar, Tag, ShieldCheck, AlertCircle, ExternalLink } from 'lucide-react';
import { api } from '../utils/api';

export default function PublicDocumentPage({ shareToken }) {
  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!shareToken) {
      setError('Invalid document link.');
      setLoading(false);
      return;
    }
    setLoading(true);
    api.getPublicDocument(shareToken)
      .then(data => setDoc(data))
      .catch(() => setError('This document page is unavailable, archived, or private.'))
      .finally(() => setLoading(false));
  }, [shareToken]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#020617', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif" }}>
        Loading document page...
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div style={{ minHeight: '100vh', background: '#020617', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: "'Inter', sans-serif" }}>
        <div style={{ maxWidth: 460, width: '100%', background: 'rgba(15, 23, 42, 0.85)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: 20, padding: 32, textAlign: 'center' }}>
          <AlertCircle size={44} color="#F87171" style={{ margin: '0 auto 14px' }} />
          <h2 style={{ margin: '0 0 8px 0', fontSize: 20, fontWeight: 800 }}>Document Unavailable</h2>
          <p style={{ margin: 0, color: '#94A3B8', fontSize: 14, lineHeight: 1.6 }}>{error || 'Document not found.'}</p>
        </div>
      </div>
    );
  }

  const allFiles = [
    ...(doc.fileName ? [{ id: null, fileName: doc.fileName, fileSize: doc.fileSize, isPrimary: true }] : []),
    ...(Array.isArray(doc.attachments) ? doc.attachments.map(a => ({ ...a, isPrimary: false })) : []),
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'radial-gradient(circle at top, #0f172a 0%, #020617 70%)', color: 'white', padding: '48px 20px', fontFamily: "'Inter', sans-serif" }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          maxWidth: 860,
          margin: '0 auto',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(18px)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderTop: '4px solid #10B981',
          borderRadius: 24,
          padding: '36px 40px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)'
        }}
      >
        {/* Top Brand / Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24, paddingBottom: 18, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg, #10B981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={20} color="white" />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: '#34D399', letterSpacing: 1, textTransform: 'uppercase' }}>
                Klanvision Document Portal
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>Shared via Public Read-Only Link</div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {doc.categoryName && (
              <span style={{ padding: '5px 12px', borderRadius: 999, background: 'rgba(59, 130, 246, 0.14)', color: '#60A5FA', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Tag size={12} /> {doc.categoryName}
              </span>
            )}
            <span style={{ padding: '5px 12px', borderRadius: 999, background: 'rgba(99, 102, 241, 0.14)', color: '#818CF8', fontSize: 12, fontWeight: 700 }}>
              v{doc.currentVersion}
            </span>
          </div>
        </div>

        {/* Title & Summary */}
        <h1 style={{ fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 900, margin: '0 0 12px 0', color: 'white', lineHeight: 1.25 }}>
          {doc.title}
        </h1>
        {doc.description && doc.pageContent && doc.description !== doc.pageContent && (
          <p style={{ fontSize: 15, color: '#94A3B8', margin: '0 0 20px 0', lineHeight: 1.6 }}>
            {doc.description}
          </p>
        )}

        <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 12, color: '#64748B', marginBottom: 28 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={13} /> Updated: {doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : 'Recently'}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ShieldCheck size={13} color="#10B981" /> Verified Document Page
          </span>
        </div>

        {/* Page Explanation / Instructions */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>
            Document Explanation &amp; Instructions
          </div>
          <div
            style={{
              padding: 24,
              borderRadius: 16,
              background: 'rgba(2, 6, 23, 0.65)',
              border: '1px solid rgba(255,255,255,0.06)',
              color: '#E2E8F0',
              fontSize: 15,
              lineHeight: 1.75,
              whiteSpace: 'pre-wrap'
            }}
          >
            {doc.pageContent || doc.description || 'No additional explanation provided.'}
          </div>
        </div>

        {/* Attached Task Documents */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
            Attached Documents ({allFiles.length})
          </div>
          {allFiles.length === 0 ? (
            <div style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.02)', color: '#64748B', fontSize: 13 }}>
              No downloadable files attached to this page.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {allFiles.map((f, idx) => (
                <div
                  key={f.id || `primary-${idx}`}
                  style={{
                    padding: '14px 18px',
                    borderRadius: 14,
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ padding: 10, borderRadius: 10, background: 'rgba(16, 185, 129, 0.14)', color: '#34D399' }}>
                      <FileText size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, color: 'white', fontSize: 14 }}>{f.fileName}</div>
                      <div style={{ fontSize: 12, color: '#94A3B8' }}>
                        {Math.max(1, Math.round((f.fileSize || 0) / 1024))} KB
                      </div>
                    </div>
                  </div>
                  <a
                    href={api.getPublicDocumentDownloadUrl(doc.shareToken, f.id)}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: '9px 16px',
                      borderRadius: 10,
                      background: 'linear-gradient(135deg, #10B981, #059669)',
                      color: 'white',
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7
                    }}
                  >
                    <Download size={14} /> Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
