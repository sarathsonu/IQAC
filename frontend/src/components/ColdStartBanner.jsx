import { Loader2 } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function ColdStartBanner() {
  const { serverReady, serverError } = useAuth();

  if (serverReady) return null;

  return (
    <div className="mb-4 flex items-center gap-2.5 rounded-lg border border-[#c8bfff] bg-[#ede9fe] px-3.5 py-2.5 text-xs text-[#4b00fb]">
      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
      <span>
        {serverError
          ? `Waiting for backend (${api.defaults.baseURL}/health/ — ${serverError}).`
          : 'Connecting to IQAC backend server... If hosted on Render free tier, it may take a few seconds to wake up.'}
      </span>
    </div>
  );
}
