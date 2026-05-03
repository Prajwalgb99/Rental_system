// frontend/src/pages/EditProperty.jsx
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import PropertyForm from '../components/PropertyForm';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

export default function EditProperty() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProperty = async () => {
      try {
        const { data } = await api.get(`/api/properties/${id}`);
        const prop = data.data;
        // Authorization check
        const ownerId = prop.ownerId?._id || prop.ownerId;
        if (ownerId !== user._id) {
          toast.error('Not authorized');
          navigate('/owner/dashboard');
          return;
        }
        setProperty(prop);
      } catch {
        toast.error('Property not found');
        navigate('/owner/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchProperty();
  }, [id, user._id, navigate]);

  if (loading) return <div className="page-container"><LoadingSpinner /></div>;
  if (!property) return null;

  return (
    <div className="page-container max-w-3xl animate-fade-in">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-100 mb-6 transition-colors">
        <ArrowLeft size={18} /> Back
      </button>
      <div className="card p-8">
        <h1 className="section-title mb-2">Edit Property</h1>
        <p className="text-slate-400 mb-8">Update the details for your property.</p>
        <PropertyForm initialData={property} isEdit />
      </div>
    </div>
  );
}
