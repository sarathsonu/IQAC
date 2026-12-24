import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail, Send } from 'lucide-react';
import api from '../api/axios';

export default function ForgotPassword() {
  const [identifier, setIdentifier] = useState('');
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedMessage('');
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/forgot-password/', { identifier });
      setSubmittedMessage(data.message);
    } catch (err) {
      setError(
        err.response?.data?.identifier?.[0] ||
          'Unable to process recovery request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-[448px] bg-white border border-[#e2e8f0] rounded-[16px] p-8 shadow-xs space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-[8px] bg-[#ede9fe] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5 text-[#4b00fb]" />
          </div>
          <div>
            <h1 className="text-[20px] font-semibold leading-[28px] tracking-[-0.25px] text-[#0f172a]">
              Reset Password
            </h1>
            <p className="text-[12px] leading-[16px] text-[#475569]">
              IQAC Audit Management Portal
            </p>
          </div>
        </div>

        {/* Instructions Box */}
        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[8px] p-4 space-y-1.5">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Password Recovery Instructions
          </h2>
          <p className="text-[12px] leading-[16px] text-[#475569]">
            Enter your university Login ID or registered institutional email
            address. A secure password reset link will be sent to your inbox, or
            contact the IQAC Audit Coordinator for manual credential reset.
          </p>
        </div>

        {submittedMessage && (
          <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
            {submittedMessage}
          </div>
        )}

        {error && (
          <div className="rounded-[8px] border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="recovery-identifier"
              className="block text-[12px] font-medium text-[#0f172a]"
            >
              Login ID / Registered Email
            </label>
            <div className="relative">
              <Mail className="w-[18px] h-[18px] text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="recovery-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g., priya.sharma@dsu.edu.in or FAC-PRIYA-042"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-white pl-10 pr-3.5 py-2.5 text-[14px] text-[#0f172a] placeholder:text-[#94a3b8] focus:border-[#4b00fb] focus:outline-none focus:ring-2 focus:ring-[#4b00fb]/15"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#4b00fb] hover:bg-[#3f00d4] disabled:opacity-60 px-4 py-3 text-[14px] font-medium text-white transition cursor-pointer"
          >
            <Send className="w-[16px] h-[16px]" />
            <span>{submitting ? 'Sending...' : 'Send Recovery Link'}</span>
          </button>
        </form>

        {/* Footer */}
        <div className="border-t border-[#e2e8f0] pt-4 flex items-center justify-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#4b00fb] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
