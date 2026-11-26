import { Loader2 } from 'lucide-react';

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F5FC] gap-3">
        <Loader2 className="w-9 h-9 text-lavender-600 animate-spin" />
        <p className="text-sm font-semibold text-navy-800">{label}</p>
      </div>
    );
  }
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3">
      <Loader2 className="w-8 h-8 text-lavender-600 animate-spin" />
      <p className="text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
};

export default LoadingSpinner;
