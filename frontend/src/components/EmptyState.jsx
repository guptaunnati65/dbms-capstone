import { Inbox } from 'lucide-react';

const EmptyState = ({ icon: Icon = Inbox, title = 'No records found', description, action }) => (
  <div className="card-surface p-10 flex flex-col items-center justify-center text-center">
    <div className="w-14 h-14 rounded-2xl bg-lavender-100 text-lavender-700 flex items-center justify-center mb-4">
      <Icon className="w-7 h-7" />
    </div>
    <h3 className="text-base font-bold text-navy-900">{title}</h3>
    {description && <p className="text-sm text-slate-500 mt-1 max-w-md">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
