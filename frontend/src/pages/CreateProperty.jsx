// frontend/src/pages/CreateProperty.jsx
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PropertyForm from '../components/PropertyForm';

export default function CreateProperty() {
  const navigate = useNavigate();
  return (
    <div className="page-container max-w-3xl animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-100 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back to Dashboard
      </button>
      <div className="card p-8">
        <h1 className="section-title mb-2">List a New Property</h1>
        <p className="text-slate-400 mb-8">Fill in the details to list your property for rent.</p>
        <PropertyForm />
      </div>
    </div>
  );
}
