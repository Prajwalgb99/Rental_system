// frontend/src/components/BookingStatusBadge.jsx
import { Clock, CheckCircle2, XCircle } from 'lucide-react';

export default function BookingStatusBadge({ status }) {
  switch (status) {
    case 'pending':
      return (
        <span className="badge-pending">
          <Clock size={11} />
          Pending
        </span>
      );
    case 'approved':
      return (
        <span className="badge-approved">
          <CheckCircle2 size={11} />
          Approved
        </span>
      );
    case 'rejected':
      return (
        <span className="badge-rejected">
          <XCircle size={11} />
          Rejected
        </span>
      );
    default:
      return <span className="text-slate-400 text-xs">{status}</span>;
  }
}
